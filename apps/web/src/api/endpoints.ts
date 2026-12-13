import type {
  LoginInput,
  LookupResponse,
  MeResponse,
  NotificationsResponse,
  SignupInput,
  StatementResponse,
  TransferInput,
  TransferResponse,
} from "@bank/shared";
import { api } from "./client";

export const signup = (input: SignupInput) => api<{ user: { username: string } }>("/auth/signup", { method: "POST", body: input });
export const login = (input: LoginInput) => api<{ user: { username: string } }>("/auth/login", { method: "POST", body: input });
export const logout = () => api<void>("/auth/logout", { method: "POST" });

export const getMe = () => api<MeResponse>("/me");

export const lookupAccount = (branch: string, number: string) =>
  api<LookupResponse>(`/accounts/lookup?branch=${encodeURIComponent(branch)}&number=${encodeURIComponent(number)}`);

export const sendTransfer = (idempotencyKey: string, input: TransferInput) =>
  api<TransferResponse>("/transfers", { method: "POST", body: input, headers: { "Idempotency-Key": idempotencyKey } });

export interface StatementParams {
  from?: string;
  to?: string;
  page: number;
  pageSize: number;
}

export function getStatement(p: StatementParams) {
  const q = new URLSearchParams({ page: String(p.page), pageSize: String(p.pageSize) });
  if (p.from) q.set("from", p.from);
  if (p.to) q.set("to", p.to);
  return api<StatementResponse>(`/statement?${q.toString()}`);
}

export const getNotifications = () => api<NotificationsResponse>("/notifications");
export const readAllNotifications = () => api<void>("/notifications/read-all", { method: "POST" });
export const setNotificationRead = (id: number, read: boolean) =>
  api<void>(`/notifications/${id}/read-state`, { method: "POST", body: { read } });
