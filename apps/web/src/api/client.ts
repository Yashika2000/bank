import type { ApiErrorBody, ErrorCode } from "@bank/shared";

// Every error from the API becomes an ApiError with the code from the server.
export class ApiError extends Error {
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(body: ApiErrorBody) {
    super(body.message);
    this.code = body.code;
    this.details = body.details;
  }
}

interface Options {
  method?: "GET" | "POST";
  body?: unknown;
  headers?: Record<string, string>;
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = { ...opts.headers };
  const hasBody = opts.body !== undefined;
  if (hasBody) headers["Content-Type"] = "application/json"; // only when there is a body

  const res = await fetch("/api" + path, {
    method: opts.method ?? "GET",
    credentials: "include",
    headers,
    body: hasBody ? JSON.stringify(opts.body) : undefined,
  });

  if (!res.ok) {
    let body: ApiErrorBody;
    try {
      body = (await res.json()) as ApiErrorBody;
    } catch {
      body = { code: "INTERNAL_ERROR", message: "Something went wrong, please try again" };
    }
    throw new ApiError(body);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
