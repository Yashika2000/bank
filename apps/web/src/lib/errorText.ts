import { ApiError } from "../api/client";
import { formatYen } from "./format";

// Turns any error into the title and message shown in the error dialog.
export function describeError(err: unknown): { title: string; message: string } {
  if (err instanceof ApiError) {
    if (err.code === "INSUFFICIENT_BALANCE") {
      const d = err.details as { balanceYen?: number; amountYen?: number } | undefined;
      if (typeof d?.balanceYen === "number" && typeof d.amountYen === "number") {
        return {
          title: "Insufficient balance",
          message: `Your balance is ${formatYen(d.balanceYen)}, but you tried to transfer ${formatYen(d.amountYen)}.`,
        };
      }
    }
    return { title: err.message, message: "" };
  }
  return { title: "Cannot reach the server", message: "Check your connection and try again." };
}
