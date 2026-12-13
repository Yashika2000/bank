import { AppError } from "./errors.js";

// Blocks a username + address after too many wrong passwords in a short time.
// Kept in memory, which is fine for one practice server.
export function createLoginLimiter(maxFailures = 5, windowMs = 60_000) {
  const failures = new Map<string, { count: number; resetAt: number }>();

  return {
    check(key: string): void {
      const entry = failures.get(key);
      if (entry && entry.resetAt > Date.now() && entry.count >= maxFailures) {
        throw new AppError("TOO_MANY_REQUESTS");
      }
    },
    fail(key: string): void {
      const now = Date.now();
      const entry = failures.get(key);
      if (!entry || entry.resetAt <= now) failures.set(key, { count: 1, resetAt: now + windowMs });
      else entry.count += 1;
    },
    reset(key: string): void {
      failures.delete(key);
    },
  };
}
