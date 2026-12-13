import type { StatementResponse } from "@bank/shared";
import type { Db } from "../../db/connection.js";
import { addDaysToDate, jstDateStartToUtc, jstToday, toJst } from "../../lib/time.js";

interface Row {
  id: number;
  created_at: string;
  direction: "DEBIT" | "CREDIT";
  amount_yen: number;
  balance_after: number;
  type: "TRANSFER" | "OPENING_DEPOSIT";
  other_name: string | null;
}

export function getStatement(
  db: Db,
  accountId: number,
  q: { from?: string; to?: string; page: number; pageSize: number },
): StatementResponse {
  // Dates are Japan dates and both ends are inclusive. Default: the last 30 days.
  const to = q.to ?? jstToday();
  const from = q.from ?? addDaysToDate(to, -30);
  const startUtc = jstDateStartToUtc(from);
  const endUtc = jstDateStartToUtc(addDaysToDate(to, 1));

  const rows = db
    .prepare(
      `SELECT le.id, le.created_at, le.direction, le.amount_yen, le.balance_after, t.type,
              other_user.full_name AS other_name
       FROM ledger_entries le
       JOIN transfers t ON t.id = le.transfer_id
       JOIN ledger_entries other_le ON other_le.transfer_id = le.transfer_id AND other_le.id <> le.id
       JOIN accounts other_acc ON other_acc.id = other_le.account_id
       LEFT JOIN users other_user ON other_user.id = other_acc.user_id
       WHERE le.account_id = ? AND le.created_at >= ? AND le.created_at < ?
       ORDER BY le.created_at DESC, le.id DESC
       LIMIT ? OFFSET ?`,
    )
    .all(accountId, startUtc, endUtc, q.pageSize, (q.page - 1) * q.pageSize) as Row[];

  const total = (
    db
      .prepare(`SELECT COUNT(*) AS n FROM ledger_entries WHERE account_id = ? AND created_at >= ? AND created_at < ?`)
      .get(accountId, startUtc, endUtc) as { n: number }
  ).n;

  return {
    items: rows.map((r) => ({
      id: r.id,
      occurredAt: toJst(r.created_at),
      description:
        r.type === "OPENING_DEPOSIT"
          ? "Opening deposit"
          : r.direction === "CREDIT"
            ? `Transfer from ${r.other_name}`
            : `Transfer to ${r.other_name}`,
      withdrawalYen: r.direction === "DEBIT" ? r.amount_yen : null,
      depositYen: r.direction === "CREDIT" ? r.amount_yen : null,
      balanceYen: r.balance_after,
    })),
    page: q.page,
    pageSize: q.pageSize,
    total,
  };
}
