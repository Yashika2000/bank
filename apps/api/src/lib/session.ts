import type { FastifyReply, FastifyRequest } from "fastify";
import type { Db } from "../db/connection.js";
import { getSessionUser, type AuthUser } from "../modules/auth/service.js";
import { setSessionCookie } from "./cookies.js";
import { AppError } from "./errors.js";

declare module "fastify" {
  interface FastifyRequest {
    user: AuthUser | null;
  }
}

// Use as a route's preHandler. Rejects with 401 SESSION_EXPIRED unless the cookie
// belongs to a live session, otherwise puts the user on the request.
export function requireSession(db: Db) {
  return async function (req: FastifyRequest, reply: FastifyReply): Promise<void> {
    const sid = req.cookies.sid;
    const user = sid ? getSessionUser(db, sid) : undefined;
    if (!sid || !user) throw new AppError("SESSION_EXPIRED");
    req.user = user;
    setSessionCookie(reply, sid); // the session moved forward, so the cookie does too
  };
}

export function currentUser(req: FastifyRequest): AuthUser {
  if (!req.user) throw new AppError("SESSION_EXPIRED");
  return req.user;
}
