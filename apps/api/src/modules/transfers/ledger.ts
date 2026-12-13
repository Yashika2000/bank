import type { Db } from "../../db/connection.js";
import { nowIso } from "../../lib/time.js";

export interface AccountRow {
  id: number;
  user_id: number | null;
  branch_code: string;
  account_number: string;
  balance_yen: number;
  is_system: number;
}

export function getAccountById(db: Db, id: number): AccountRow {
  const row = db.prepare(`SELECT * FROM accounts WHERE id = ?`).get(id) as AccountRow | undefined;
  if (!row) throw new Error(`Account ${id} does not exist`);
  return row;
}

export function getAccountByUserId(db: Db, userId: number): AccountRow | undefined {
  return db.prepare(`SELECT * FROM accounts WHERE user_id = ?`).get(userId) as AccountRow | undefined;
}

export interface MoveResult {
  transferId: number;
  createdAt: string;
  fromBalanceAfter: number;
  toBalanceAfter: number;
}

// The one place where money actually moves.
// It must be called INSIDE a database transaction, after the caller has checked
// that the sender has enough balance. It writes the two balances, the transfer row
// and the two ledger rows (one debit, one credit).
export function moveMoney(
  db: Db,
  p: {
    fromId: number;
    toId: number;
    amountYen: number;
    type: "TRANSFER" | "OPENING_DEPOSIT";
    idempotencyKey: string | null;
  },
): MoveResult {
  const from = getAccountById(db, p.fromId);
  const to = getAccountById(db, p.toId);
  const fromAfter = from.balance_yen - p.amountYen;
  const toAfter = to.balance_yen + p.amountYen;
  const createdAt = nowIso();

  db.prepare(`UPDATE accounts SET balance_yen = ? WHERE id = ?`).run(fromAfter, from.id);
  db.prepare(`UPDATE accounts SET balance_yen = ? WHERE id = ?`).run(toAfter, to.id);

  const info = db
    .prepare(
      `INSERT INTO transfers (type, from_account_id, to_account_id, amount_yen, idempotency_key, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(p.type, from.id, to.id, p.amountYen, p.idempotencyKey, createdAt);
  const transferId = Number(info.lastInsertRowid);

  const insertLedger = db.prepare(
    `INSERT INTO ledger_entries (transfer_id, account_id, direction, amount_yen, balance_after, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
  );
  insertLedger.run(transferId, from.id, "DEBIT", p.amountYen, fromAfter, createdAt);
  insertLedger.run(transferId, to.id, "CREDIT", p.amountYen, toAfter, createdAt);

  return { transferId, createdAt, fromBalanceAfter: fromAfter, toBalanceAfter: toAfter };
}
