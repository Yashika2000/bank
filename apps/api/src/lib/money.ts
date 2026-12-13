// Money is always whole yen as an integer. This only formats it for messages.
export const yenText = (n: number): string => n.toLocaleString("en-US");
