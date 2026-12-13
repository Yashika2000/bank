import type { TransferResponse } from "@bank/shared";
import { MAX_TRANSFER_YEN, MIN_TRANSFER_YEN } from "@bank/shared/constants";
import type { Db } from "../../db/connection.js";
import { AppError } from "../../lib/errors.js";
import { yenText } from "../../lib/money.js";
import { toJst } from "../../lib/time.js";
import { insertNotification } from "../notifications/service.js";
import { getAccountById, getAccountByUserId, moveMoney, type AccountRow } from "./ledger.js";

export interface TransferInput {
  toBranch: string;
  toAccountNumber: string;
  amountYen: number;
}

interface EarlierTransfer {
  id: number;
  to_account_id: number;
  amount_yen: number;
  created_at: string;
}

// Sends money from the logged-in user's account to another account.
// Everything happens inside ONE database transaction (BEGIN IMMEDIATE), so a transfer is
// either fully saved (balances, ledger rows, notification) or not saved at all.
export function createTransfer(
  db: Db,
  userId: number,
  idempotencyKey: string,
  input: TransferInput,
): TransferResponse {
  const run = db.transaction((): TransferResponse => {
    const from = getAccountByUserId(db, userId);
    if (!from) throw new AppError("SESSION_EXPIRED");

    // 1. Same key used before? Then this is a retry: return the original result, move nothing.
    const earlier = db
      .prepare(
        `SELECT id, to_account_id, amount_yen, created_at FROM transfers
         WHERE from_account_id = ? AND idempotency_key = ?`,
      )
      .get(from.id, idempotencyKey) as EarlierTransfer | undefined;
    if (earlier) return replayResult(db, from, earlier, input);

    // 2. Validate the amount.
    const amount = input.amountYen;
    if (!Number.isInteger(amount) || amount < MIN_TRANSFER_YEN) throw new AppError("INVALID_AMOUNT");
    if (amount > MAX_TRANSFER_YEN) throw new AppError("LIMIT_EXCEEDED");

    // 3. Find the recipient. The system account is never a valid recipient.
    const to = db
      .prepare(
        `SELECT a.*, u.full_name AS holder_name FROM accounts a
         LEFT JOIN users u ON u.id = a.user_id
         WHERE a.branch_code = ? AND a.account_number = ? AND a.is_system = 0`,
      )
      .get(input.toBranch, input.toAccountNumber) as (AccountRow & { holder_name: string }) | undefined;
    if (!to || to.user_id === null) throw new AppError("ACCOUNT_NOT_FOUND");
    if (to.id === from.id) throw new AppError("SELF_TRANSFER");

    // 4. Enough balance?
    if (from.balance_yen < amount) {
      throw new AppError("INSUFFICIENT_BALANCE", { balanceYen: from.balance_yen, amountYen: amount });
    }

    // 5. Move the money, then 6. tell the recipient.
    const moved = moveMoney(db, {
      fromId: from.id,
      toId: to.id,
      amountYen: amount,
      type: "TRANSFER",
      idempotencyKey,
    });
    const sender = db.prepare(`SELECT full_name FROM users WHERE id = ?`).get(userId) as { full_name: string };
    insertNotification(db, {
      userId: to.user_id,
      type: "MONEY_RECEIVED",
      message: `You received ${yenText(amount)} yen from ${sender.full_name}`,
      amountYen: amount,
      transferId: moved.transferId,
      createdAt: moved.createdAt,
    });

    return {
      transferId: moved.transferId,
      amountYen: amount,
      toHolderName: to.holder_name,
      balanceAfterYen: moved.fromBalanceAfter,
      createdAt: toJst(moved.createdAt),
    };
  });
  return run.immediate();
}

function replayResult(db: Db, from: AccountRow, earlier: EarlierTransfer, input: TransferInput): TransferResponse {
  const to = getAccountById(db, earlier.to_account_id);
  const same =
    to.branch_code === input.toBranch &&
    to.account_number === input.toAccountNumber &&
    earlier.amount_yen === input.amountYen;
  if (!same) throw new AppError("IDEMPOTENCY_CONFLICT");

  const holder = db.prepare(`SELECT full_name FROM users WHERE id = ?`).get(to.user_id) as { full_name: string };
  const ledger = db
    .prepare(`SELECT balance_after FROM ledger_entries WHERE transfer_id = ? AND account_id = ?`)
    .get(earlier.id, from.id) as { balance_after: number };
  return {
    transferId: earlier.id,
    amountYen: earlier.amount_yen,
    toHolderName: holder.full_name,
    balanceAfterYen: ledger.balance_after,
    createdAt: toJst(earlier.created_at),
  };
}
