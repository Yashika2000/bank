import type { FastifyInstance } from "fastify";
import { idempotencyKeySchema, transferSchema } from "@bank/shared";
import { currentUser, requireSession } from "../../lib/session.js";
import type { RouteOptions } from "../auth/routes.js";
import { createTransfer } from "./service.js";

export default async function transferRoutes(app: FastifyInstance, opts: RouteOptions): Promise<void> {
  const { db } = opts;

  app.post("/api/transfers", { preHandler: requireSession(db) }, async (req, reply) => {
    const key = idempotencyKeySchema.parse(req.headers["idempotency-key"]);
    const input = transferSchema.parse(req.body);
    const result = createTransfer(db, currentUser(req).id, key, input);
    return reply.status(201).send(result);
  });
}
