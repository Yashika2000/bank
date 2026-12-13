import type { FastifyInstance } from "fastify";
import { loginSchema, signupSchema } from "@bank/shared";
import type { Db } from "../../db/connection.js";
import { clearSessionCookie, setSessionCookie } from "../../lib/cookies.js";
import { AppError } from "../../lib/errors.js";
import { createLoginLimiter } from "../../lib/loginLimiter.js";
import { createSession, createUserWithAccount, deleteSession, findUserByUsername } from "./service.js";
import { hashPassword, verifyAgainstDummy, verifyPassword } from "./passwords.js";

export interface RouteOptions {
  db: Db;
  rateLimit: boolean;
}

export default async function authRoutes(app: FastifyInstance, opts: RouteOptions): Promise<void> {
  const { db } = opts;
  const limiter = createLoginLimiter();

  app.post(
    "/api/auth/signup",
    { config: { rateLimit: opts.rateLimit ? { max: 10, timeWindow: "1 minute" } : false } },
    async (req, reply) => {
      const input = signupSchema.parse(req.body);
      const passwordHash = await hashPassword(input.password);
      const { user, account } = createUserWithAccount(db, {
        username: input.username,
        fullName: input.fullName,
        passwordHash,
      });
      setSessionCookie(reply, createSession(db, user.id));
      return reply.status(201).send({
        user: { username: user.username, fullName: user.full_name },
        account: {
          branchCode: account.branch_code,
          accountNumber: account.account_number,
          balanceYen: account.balance_yen,
        },
      });
    },
  );

  app.post("/api/auth/login", async (req, reply) => {
    const input = loginSchema.parse(req.body);
    const key = `${req.ip}|${input.username}`;
    limiter.check(key);

    const user = findUserByUsername(db, input.username);
    let ok = false;
    if (user) ok = await verifyPassword(user.password_hash, input.password);
    else await verifyAgainstDummy(input.password);

    // Same error for "no such user" and "wrong password".
    if (!user || !ok) {
      limiter.fail(key);
      throw new AppError("INVALID_CREDENTIALS");
    }
    limiter.reset(key);
    setSessionCookie(reply, createSession(db, user.id));
    return reply.send({ user: { username: user.username, fullName: user.full_name } });
  });

  app.post("/api/auth/logout", async (req, reply) => {
    const sid = req.cookies.sid;
    if (sid) deleteSession(db, sid);
    clearSessionCookie(reply);
    return reply.status(204).send();
  });
}
