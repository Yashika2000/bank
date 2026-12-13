import type { ErrorCode } from "./constants.js";

// Shapes of the JSON the API returns.

export interface ApiErrorBody {
  code: ErrorCode;
  message: string;
  details?: Record<string, unknown>;
}

export interface MeResponse {
  user: { username: string; fullName: string };
  account: { branchCode: string; accountNumber: string; balanceYen: number };
  unreadCount: number;
}

export interface LookupResponse {
  holderName: string;
}

export interface TransferResponse {
  transferId: number;
  amountYen: number;
  toHolderName: string;
  balanceAfterYen: number;
  createdAt: string;
}

export interface StatementItem {
  id: number;
  occurredAt: string;
  description: string;
  withdrawalYen: number | null;
  depositYen: number | null;
  balanceYen: number;
}

export interface StatementResponse {
  items: StatementItem[];
  page: number;
  pageSize: number;
  total: number;
}

export type NotificationType = "MONEY_RECEIVED" | "ACCOUNT_OPENED";

export interface NotificationItem {
  id: number;
  type: NotificationType;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationsResponse {
  unreadCount: number;
  items: NotificationItem[];
}
