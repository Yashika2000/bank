import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";
import { createDb, type Db } from "../src/db/connection.js";

// A fresh in-memory database and server for every test file.
export function makeApp(rateLimit = false): { app: FastifyInstance; db: Db } {
  const db = createDb(":memory:");
  const app = buildApp({ db, rateLimit });
  return { app, db };
}

export interface Customer {
  cookie: string;
  branch: string;
  number: string;
}

export const PASSWORD = "correct-horse-battery";

export async function signup(app: FastifyInstance, username: string, fullName = username.toUpperCase()): Promise<Customer> {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/signup",
    payload: { fullName, username, password: PASSWORD },
  });
  if (res.statusCode !== 201) throw new Error(`signup failed: ${res.body}`);
  const cookie = res.cookies.find((c) => c.name === "sid")?.value;
  if (!cookie) throw new Error("no session cookie");
  const body = res.json();
  return { cookie, branch: body.account.branchCode, number: body.account.accountNumber };
}

export const auth = (c: Customer) => ({ cookie: `sid=${c.cookie}` });

export function sendMoney(app: FastifyInstance, from: Customer, to: Customer, amountYen: number, key: string) {
  return app.inject({
    method: "POST",
    url: "/api/transfers",
    headers: { ...auth(from), "idempotency-key": key },
    payload: { toBranch: to.branch, toAccountNumber: to.number, amountYen },
  });
}

export async function balanceOf(app: FastifyInstance, c: Customer): Promise<number> {
  const res = await app.inject({ method: "GET", url: "/api/me", headers: auth(c) });
  return res.json().account.balanceYen;
}

// Every yen that leaves one account arrives in another, so all balances (including the
// system account that pays the opening deposits) always add up to exactly zero.
export function totalOfAllBalances(db: Db): number {
  return (db.prepare("SELECT SUM(balance_yen) AS s FROM accounts").get() as { s: number }).s;
}
