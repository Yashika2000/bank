import type { FastifyInstance } from "fastify";
import { statementQuerySchema } from "@bank/shared";
import { AppError } from "../../lib/errors.js";
import { currentUser, requireSession } from "../../lib/session.js";
import type { RouteOptions } from "../auth/routes.js";
import { getAccountByUserId } from "../transfers/ledger.js";
import { getStatement } from "./service.js";

export default async function statementRoutes(app: FastifyInstance, opts: RouteOptions): Promise<void> {
  const { db } = opts;

  app.get("/api/statement", { preHandler: requireSession(db) }, async (req) => {
    const q = statementQuerySchema.parse(req.query);
    const account = getAccountByUserId(db, currentUser(req).id);
    if (!account) throw new AppError("SESSION_EXPIRED");
    return getStatement(db, account.id, q);
  });
}
