import type { ErrorCode } from "@bank/shared";
import { MAX_TRANSFER_YEN } from "@bank/shared/constants";

const TABLE: Record<ErrorCode, { status: number; message: string }> = {
  VALIDATION_ERROR: { status: 400, message: "Please check the highlighted fields" },
  INVALID_AMOUNT: { status: 400, message: "Amount must be a whole number of yen" },
  LIMIT_EXCEEDED: {
    status: 422,
    message: `Amount is over the \u00a5${MAX_TRANSFER_YEN.toLocaleString("en-US")} limit`,
  },
  INSUFFICIENT_BALANCE: { status: 422, message: "Insufficient balance" },
  ACCOUNT_NOT_FOUND: { status: 404, message: "Account not found, check branch and account number" },
  SELF_TRANSFER: { status: 422, message: "You cannot transfer to your own account" },
  INVALID_CREDENTIALS: { status: 401, message: "Username or password is incorrect" },
  USERNAME_TAKEN: { status: 409, message: "That username is already taken" },
  IDEMPOTENCY_CONFLICT: { status: 409, message: "Something went wrong, please start the transfer again" },
  SESSION_EXPIRED: { status: 401, message: "Your session expired, please log in again" },
  TOO_MANY_REQUESTS: { status: 429, message: "Too many attempts, please wait a minute" },
  NOT_FOUND: { status: 404, message: "Not found" },
  INTERNAL_ERROR: { status: 500, message: "Something went wrong, please try again" },
};

// The one error type the services throw. The error handler in app.ts turns it into
// { code, message, details } with the right HTTP status.
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: ErrorCode, details?: Record<string, unknown>) {
    super(TABLE[code].message);
    this.code = code;
    this.details = details;
  }

  get status(): number {
    return TABLE[this.code].status;
  }
}
