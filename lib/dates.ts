// all rental-date maths on "YYYY-MM-DD" strings. never pass these through local-time Date parsing.
import { DEFAULT_TZ } from "./constants.ts";

const DAY = 86_400_000;
const toUtcMs = (d: string) => Date.parse(d + "T00:00:00Z");
const fromUtcMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export const isDateStr = (s: unknown): s is string =>
  typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromUtcMs(toUtcMs(s)) === s;

/** today's calendar date in a timezone, e.g. 23:30 IST -> that IST date */
export function todayIn(tz: string = DEFAULT_TZ, now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const addDays = (d: string, n: number) => fromUtcMs(toUtcMs(d) + n * DAY);
export const daysInclusive = (start: string, end: string) => Math.round((toUtcMs(end) - toUtcMs(start)) / DAY) + 1;
/** outfit goes back the day after the last rental day */
export const returnDate = (end: string) => addDays(end, 1);
export const overlaps = (aStart: string, aEnd: string, bStart: string, bEnd: string) => aStart <= bEnd && bStart <= aEnd;

/** "Sun, 22 Dec" — formats a calendar date without shifting it */
export function formatDate(d: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("en-IN", { ...opts, timeZone: "UTC" }).format(new Date(toUtcMs(d)));
}

/** a moment (timestamptz) shown in the user's zone */
export function formatMoment(iso: string, tz: string = DEFAULT_TZ) {
  return new Intl.DateTimeFormat("en-IN", { timeZone: tz, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

export function timeAgo(iso: string, now: Date = new Date()) {
  const s = Math.max(0, (now.getTime() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** react-day-picker gives local-midnight Dates; read the calendar fields, not UTC */
export const dateToStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const strToLocalDate = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
