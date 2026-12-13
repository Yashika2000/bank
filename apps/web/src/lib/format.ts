// Money is always an integer number of yen. These only turn it into text.
const yen = new Intl.NumberFormat("en-US", { style: "currency", currency: "JPY" });

export const formatYen = (n: number): string => yen.format(n);

export const formatSignedYen = (n: number, direction: "in" | "out"): string =>
  `${direction === "in" ? "+" : "-"}${formatYen(n)}`;

// "2026-12-06T14:20:11+09:00" -> "2026-12-06  14:20"
export const formatDateTime = (iso: string): string => `${iso.slice(0, 10)}  ${iso.slice(11, 16)}`;

export function timeAgo(iso: string, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  return formatDateTime(iso);
}
