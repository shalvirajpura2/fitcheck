// pure booking maths + validation, shared by the booking sheet and the server action.
// relative .ts imports only so node --test can run it without next.
import { daysInclusive, isDateStr, overlaps, returnDate } from "../../lib/dates.ts";
import { MAX_RENTAL_DAYS } from "../../lib/constants.ts";
import type { BusyRange } from "../../lib/types.ts";

export const EVENT_NAME_MAX = 60;

export const isBusyDay = (day: string, busy: BusyRange[]) => busy.some((b) => b.start_date <= day && day <= b.end_date);

/** null when [start, end] is bookable, otherwise a friendly reason */
export function rangeError(start: unknown, end: unknown, busy: BusyRange[], today: string): string | null {
  if (!isDateStr(start) || !isDateStr(end)) return "pick your dates first";
  if (start < today) return "that start date is in the past";
  if (end < start) return "end date is before the start";
  if (daysInclusive(start, end) > MAX_RENTAL_DAYS) return `max ${MAX_RENTAL_DAYS} days per rental`;
  if (busy.some((b) => overlaps(b.start_date, b.end_date, start, end))) return "some of those days are already booked";
  return null;
}

/** what the renter pays at handover. display only — the db trigger is the source of truth. */
export function quote(pricePerDay: number, deposit: number, start: string, end: string) {
  const days = daysInclusive(start, end);
  const rent_total = pricePerDay * days;
  return { days, rent_total, deposit, pay_at_handover: rent_total + deposit, return_by: returnDate(end) };
}

/** a booking can be cancelled while it's confirmed and hasn't started yet */
export const canCancel = (b: { status: string; start_date: string }, today: string) => b.status === "confirmed" && b.start_date > today;
