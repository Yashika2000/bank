import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { currentUser, requireSession } from "../../lib/session.js";
import type { RouteOptions } from "../auth/routes.js";
import { listNotifications, markAllRead, setNotificationRead } from "./service.js";

export default async function notificationRoutes(app: FastifyInstance, opts: RouteOptions): Promise<void> {
  const { db } = opts;

  app.get("/api/notifications", { preHandler: requireSession(db) }, async (req) => {
    return listNotifications(db, currentUser(req).id);
  });

  app.post("/api/notifications/read-all", { preHandler: requireSession(db) }, async (req, reply) => {
    markAllRead(db, currentUser(req).id);
    return reply.status(204).send();
  });

  app.post("/api/notifications/:id/read-state", { preHandler: requireSession(db) }, async (req, reply) => {
    const { id } = z.object({ id: z.coerce.number().int().positive().max(Number.MAX_SAFE_INTEGER) }).parse(req.params);
    const { read } = z.object({ read: z.boolean() }).strict().parse(req.body);
    setNotificationRead(db, currentUser(req).id, id, read);
    return reply.status(204).send();
  });
}
