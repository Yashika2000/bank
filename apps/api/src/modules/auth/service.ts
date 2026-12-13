import { randomBytes, randomInt } from "node:crypto";
import {
  DEFAULT_BRANCH_CODE,
  OPENING_DEPOSIT_YEN,
  SESSION_MINUTES,
  SYSTEM_ACCOUNT_NUMBER,
  SYSTEM_BRANCH_CODE,
} from "@bank/shared/constants";
import type { Db } from "../../db/connection.js";
import { AppError } from "../../lib/errors.js";
import { yenText } from "../../lib/money.js";
import { addMinutesIso, nowIso } from "../../lib/time.js";
import { insertNotification } from "../notifications/service.js";
import { moveMoney, type AccountRow } from "../transfers/ledger.js";

export interface UserRow {
  id: number;
  username: string;
  full_name: string;
  password_hash: string;
}

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
}

export function findUserByUsername(db: Db, username: string): UserRow | undefined {
  return db.prepare(`SELECT * FROM users WHERE username = ?`).get(username) as UserRow | undefined;
}

// Creates the user, a new account number, and the opening deposit (a normal transfer from the
// system account), all in one transaction. The password is hashed by the caller (hashing is async).
export function createUserWithAccount(
  db: Db,
  p: { username: string; fullName: string; passwordHash: string },
): { user: UserRow; account: AccountRow } {
  const run = db.transaction(() => {
    if (findUserByUsername(db, p.username)) throw new AppError("USERNAME_TAKEN");

    const info = db
      .prepare(`INSERT INTO users (username, full_name, password_hash) VALUES (?, ?, ?)`)
      .run(p.username, p.fullName, p.passwordHash);
    const userId = Number(info.lastInsertRowid);

    // 7 random digits under branch 001. Try again if the number already exists.
    let accountNumber = "";
    for (let tries = 0; tries < 50; tries++) {
      const candidate = String(randomInt(1, 10_000_000)).padStart(7, "0");
      const taken = db
        .prepare(`SELECT 1 FROM accounts WHERE branch_code = ? AND account_number = ?`)
        .get(DEFAULT_BRANCH_CODE, candidate);
      if (!taken) {
        accountNumber = candidate;
        break;
      }
    }
    if (!accountNumber) throw new Error("Could not find a free account number");

    const accInfo = db
      .prepare(`INSERT INTO accounts (user_id, branch_code, account_number, balance_yen, is_system) VALUES (?, ?, ?, 0, 0)`)
      .run(userId, DEFAULT_BRANCH_CODE, accountNumber);
    const accountId = Number(accInfo.lastInsertRowid);

    const system = db
      .prepare(`SELECT id FROM accounts WHERE branch_code = ? AND account_number = ?`)
      .get(SYSTEM_BRANCH_CODE, SYSTEM_ACCOUNT_NUMBER) as { id: number };
    const moved = moveMoney(db, {
      fromId: system.id,
      toId: accountId,
      amountYen: OPENING_DEPOSIT_YEN,
      type: "OPENING_DEPOSIT",
      idempotencyKey: null,
    });
    insertNotification(db, {
      userId,
      type: "ACCOUNT_OPENED",
      message: `Your starting deposit of ${yenText(OPENING_DEPOSIT_YEN)} yen is in`,
      amountYen: OPENING_DEPOSIT_YEN,
      transferId: moved.transferId,
      createdAt: moved.createdAt,
    });

    const user = db.prepare(`SELECT * FROM users WHERE id = ?`).get(userId) as UserRow;
    const account = db.prepare(`SELECT * FROM accounts WHERE id = ?`).get(accountId) as AccountRow;
    return { user, account };
  });
  return run.immediate();
}

export function createSession(db: Db, userId: number): string {
  const id = randomBytes(32).toString("hex");
  const now = nowIso();
  db.prepare(`INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)`).run(
    id,
    userId,
    now,
    addMinutesIso(now, SESSION_MINUTES),
  );
  return id;
}

// Returns the logged-in user for a session id, or undefined if it is unknown or expired.
// Every use pushes the expiry forward, so sessions end after 30 minutes of INACTIVITY.
export function getSessionUser(db: Db, sessionId: string): AuthUser | undefined {
  const row = db
    .prepare(
      `SELECT s.expires_at, u.id, u.username, u.full_name
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
    )
    .get(sessionId) as { expires_at: string; id: number; username: string; full_name: string } | undefined;
  if (!row) return undefined;

  const now = nowIso();
  if (row.expires_at <= now) {
    deleteSession(db, sessionId);
    return undefined;
  }
  db.prepare(`UPDATE sessions SET expires_at = ? WHERE id = ?`).run(addMinutesIso(now, SESSION_MINUTES), sessionId);
  return { id: row.id, username: row.username, fullName: row.full_name };
}

export function deleteSession(db: Db, sessionId: string): void {
  db.prepare(`DELETE FROM sessions WHERE id = ?`).run(sessionId);
}

export function deleteExpiredSessions(db: Db): number {
  return Number(db.prepare(`DELETE FROM sessions WHERE expires_at <= ?`).run(nowIso()).changes);
}
