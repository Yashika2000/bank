import Fastify from "fastify";
import cookie from "@fastify/cookie";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import webRoutes from "./modules/web/routes.js";
import { ZodError } from "zod";
import type { Db } from "./db/connection.js";
import { AppError } from "./lib/errors.js";
import accountRoutes from "./modules/accounts/routes.js";
import authRoutes from "./modules/auth/routes.js";
import notificationRoutes from "./modules/notifications/routes.js";
import statementRoutes from "./modules/statement/routes.js";
import transferRoutes from "./modules/transfers/routes.js";

export interface AppOptions {
  db: Db;
  rateLimit?: boolean; // turn on per-address limits (off in tests)
  logger?: boolean;
  webRoot?: string; // Vite's production output; omitted for API-only development and tests.
}

const isZodError = (e: unknown): e is ZodError =>
  e instanceof ZodError || (e as { name?: string } | null)?.name === "ZodError";

// Builds the server without starting it, so tests can call app.inject() with no open port.
export function buildApp(opts: AppOptions) {
  const app = Fastify({ logger: opts.logger ?? false });
  const useRateLimit = opts.rateLimit ?? false;

  app.register(helmet);
  app.register(cookie);
  if (useRateLimit) app.register(rateLimit, { global: false });
  app.decorateRequest("user", null);

  if (opts.webRoot) {
    app.register(webRoutes, { webRoot: opts.webRoot });
  }

  // Every error leaves the API in the same shape: { code, message, details? }
  app.setErrorHandler((error: unknown, req, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.status).send({ code: error.code, message: error.message, details: error.details });
    }
    if (isZodError(error)) {
      const e = new AppError("VALIDATION_ERROR", { fields: error.flatten().fieldErrors });
      return reply.status(400).send({ code: e.code, message: e.message, details: e.details });
    }
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 429) {
      const e = new AppError("TOO_MANY_REQUESTS");
      return reply.status(429).send({ code: e.code, message: e.message });
    }
    if (typeof status === "number" && status >= 400 && status < 500) {
      // bad JSON, wrong content type, empty body and similar
      const e = new AppError("VALIDATION_ERROR");
      return reply.status(status).send({ code: e.code, message: e.message });
    }
    req.log.error(error);
    const e = new AppError("INTERNAL_ERROR");
    return reply.status(500).send({ code: e.code, message: e.message });
  });

  app.setNotFoundHandler((_req, reply) => {
    const e = new AppError("NOT_FOUND");
    return reply.status(404).send({ code: e.code, message: e.message });
  });

  app.get("/api/health", async () => ({ status: "ok" }));

  const routeOpts = { db: opts.db, rateLimit: useRateLimit };
  app.register(authRoutes, routeOpts);
  app.register(accountRoutes, routeOpts);
  app.register(transferRoutes, routeOpts);
  app.register(statementRoutes, routeOpts);
  app.register(notificationRoutes, routeOpts);

  return app;
}
