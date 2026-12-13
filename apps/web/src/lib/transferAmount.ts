import { MAX_TRANSFER_YEN, MIN_TRANSFER_YEN } from "@bank/shared/constants";

export function transferAmountError(text: string, balanceYen: number): string | undefined {
  const yen = Number(text);
  if (!/^\d+$/.test(text) || !Number.isSafeInteger(yen) || yen < MIN_TRANSFER_YEN) {
    return "Enter a whole number of yen greater than zero.";
  }
  if (yen > MAX_TRANSFER_YEN) {
    return `Enter ${new Intl.NumberFormat("en-US", { style: "currency", currency: "JPY" }).format(MAX_TRANSFER_YEN)} or less per transfer.`;
  }
  if (yen > balanceYen) return "Insufficient balance. Enter an amount within your available balance.";
}
