// Times are stored as UTC text like 2026-12-06T05:20:11Z.
// The API shows them in Japan time (+09:00).

export const nowIso = (): string => new Date().toISOString().slice(0, 19) + "Z";

export function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString().slice(0, 19) + "Z";
}

// "2026-12-06T05:20:11Z" -> "2026-12-06T14:20:11+09:00"
export function toJst(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + 9 * 3_600_000);
  return shifted.toISOString().slice(0, 19) + "+09:00";
}

// Today's date in Japan, as "YYYY-MM-DD".
export function jstToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}

// Pure calendar math on "YYYY-MM-DD" strings.
export function addDaysToDate(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Midnight (Japan time) at the start of a Japan date, as a UTC timestamp string.
export function jstDateStartToUtc(date: string): string {
  return new Date(`${date}T00:00:00+09:00`).toISOString().slice(0, 19) + "Z";
}
