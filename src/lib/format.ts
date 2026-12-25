const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const relative = new Intl.RelativeTimeFormat("en-US", { numeric: "auto" });
const DAY = 86_400_000;

export const formatCount = (n: number) => (n < 10_000 ? n.toLocaleString("en-US") : compact.format(n));

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many}`;

export const timeAgo = (iso: string | null, now = Date.now()) => {
  if (!iso) return "Unknown";
  const days = (Date.parse(iso) - now) / DAY;
  const age = Math.abs(days);
  if (age < 1 / 24) return "just now";
  if (age < 1) return relative.format(Math.round(days * 24), "hour");
  if (age < 45) return relative.format(Math.round(days), "day");
  if (age < 330) return relative.format(Math.round(days / 30.4), "month");
  return relative.format(Math.round(days / 365.25) || -1, "year");
};

/** Week starts are plain dates, so format them in UTC or they slip a day. */
export const formatDay = (date: string) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
