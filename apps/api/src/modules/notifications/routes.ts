import type { FastifyInstance } from "fastify";
import { currentUser, requireSession } from "../../lib/session.js";
import type { RouteOptions } from "../auth/routes.js";
import { listNotifications, markAllRead } from "./service.js";

export default async function notificationRoutes(app: FastifyInstance, opts: RouteOptions): Promise<void> {
  const { db } = opts;

  app.get("/api/notifications", { preHandler: requireSession(db) }, async (req) => {
    return listNotifications(db, currentUser(req).id);
  });

  app.post("/api/notifications/read-all", { preHandler: requireSession(db) }, async (req, reply) => {
    markAllRead(db, currentUser(req).id);
    return reply.status(204).send();
  });
}
