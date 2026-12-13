// Dates are Japan dates ("YYYY-MM-DD"), to match what the API expects.
export function daysAgo(days: number, now: Date = new Date()): string {
  const jst = new Date(now.getTime() + 9 * 3_600_000);
  jst.setUTCDate(jst.getUTCDate() - days);
  return jst.toISOString().slice(0, 10);
}
