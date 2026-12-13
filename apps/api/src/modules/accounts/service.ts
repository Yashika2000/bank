import type { MeResponse } from "@bank/shared";
import type { Db } from "../../db/connection.js";
import { AppError } from "../../lib/errors.js";
import { getAccountByUserId } from "../transfers/ledger.js";

export function getMe(db: Db, userId: number): MeResponse {
  const user = db.prepare(`SELECT username, full_name FROM users WHERE id = ?`).get(userId) as
    | { username: string; full_name: string }
    | undefined;
  const account = getAccountByUserId(db, userId);
  if (!user || !account) throw new AppError("SESSION_EXPIRED");
  const unread = db
    .prepare(`SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL`)
    .get(userId) as { n: number };
  return {
    user: { username: user.username, fullName: user.full_name },
    account: {
      branchCode: account.branch_code,
      accountNumber: account.account_number,
      balanceYen: account.balance_yen,
    },
    unreadCount: unread.n,
  };
}

// Name of the person who owns an account, or undefined if there is no such customer account.
export function lookupHolderName(db: Db, branch: string, number: string): string | undefined {
  const row = db
    .prepare(
      `SELECT u.full_name FROM accounts a JOIN users u ON u.id = a.user_id
       WHERE a.branch_code = ? AND a.account_number = ? AND a.is_system = 0`,
    )
    .get(branch, number) as { full_name: string } | undefined;
  return row?.full_name;
}
