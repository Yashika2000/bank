import type { FastifyReply } from "fastify";
import { SESSION_MINUTES } from "@bank/shared/constants";
import { config } from "../config.js";

// The session cookie holds only a random id. httpOnly means JavaScript in the page can never read it.
export function setSessionCookie(reply: FastifyReply, sessionId: string): void {
  reply.setCookie("sid", sessionId, {
    httpOnly: true,
    sameSite: "strict",
    path: "/",
    secure: config.isProd,
    maxAge: SESSION_MINUTES * 60,
  });
}

export function clearSessionCookie(reply: FastifyReply): void {
  reply.clearCookie("sid", { path: "/" });
}
