import type { FastifyInstance } from "fastify";
import { lookupQuerySchema } from "@bank/shared";
import { AppError } from "../../lib/errors.js";
import { currentUser, requireSession } from "../../lib/session.js";
import type { RouteOptions } from "../auth/routes.js";
import { getMe, lookupHolderName } from "./service.js";

export default async function accountRoutes(app: FastifyInstance, opts: RouteOptions): Promise<void> {
  const { db } = opts;

  app.get("/api/me", { preHandler: requireSession(db) }, async (req) => {
    return getMe(db, currentUser(req).id);
  });

  // Lets the transfer screen show the account holder's name before the user confirms.
  app.get(
    "/api/accounts/lookup",
    {
      preHandler: requireSession(db),
      config: { rateLimit: opts.rateLimit ? { max: 30, timeWindow: "1 minute" } : false },
    },
    async (req) => {
      const q = lookupQuerySchema.parse(req.query);
      const holderName = lookupHolderName(db, q.branch, q.number);
      if (!holderName) throw new AppError("ACCOUNT_NOT_FOUND");
      return { holderName };
    },
  );
}
