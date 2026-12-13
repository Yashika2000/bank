// Values used by both the API and the web app.
// This file has no imports, so it is safe to load anywhere.

export const OPENING_DEPOSIT_YEN = 10_000;
export const MIN_TRANSFER_YEN = 1;
export const MAX_TRANSFER_YEN = 100_000;

export const DEFAULT_BRANCH_CODE = "001";
export const SYSTEM_BRANCH_CODE = "000";
export const SYSTEM_ACCOUNT_NUMBER = "0000000";

export const SESSION_MINUTES = 30;

export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "INVALID_AMOUNT",
  "LIMIT_EXCEEDED",
  "INSUFFICIENT_BALANCE",
  "ACCOUNT_NOT_FOUND",
  "SELF_TRANSFER",
  "INVALID_CREDENTIALS",
  "USERNAME_TAKEN",
  "IDEMPOTENCY_CONFLICT",
  "SESSION_EXPIRED",
  "TOO_MANY_REQUESTS",
  "NOT_FOUND",
  "INTERNAL_ERROR",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
