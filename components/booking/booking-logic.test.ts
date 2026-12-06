// run: node --test components/booking/booking-logic.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { rangeError, quote, isBusyDay, canCancel } from "./booking-logic.ts";
import { dateToStr, formatDate, todayIn } from "../../lib/dates.ts";

const busy = [{ outfit_id: "o", start_date: "2026-12-20", end_date: "2026-12-21" }];
const today = "2026-12-06";

test("valid range passes, busy overlap / past / reversed / too long fail", () => {
  assert.equal(rangeError("2026-12-18", "2026-12-19", busy, today), null);
  assert.equal(rangeError("2026-12-22", "2026-12-28", busy, today), null); // exactly 7 days
  assert.match(rangeError("2026-12-19", "2026-12-20", busy, today)!, /booked/);
  assert.match(rangeError("2026-12-15", "2026-12-25", [], today)!, /max 7/);
  assert.match(rangeError("2026-12-05", "2026-12-06", [], today)!, /past/);
  assert.match(rangeError("2026-12-10", "2026-12-09", [], today)!, /before/);
  assert.ok(rangeError("2026-02-30", "2026-03-01", [], "2026-01-01"));
  assert.ok(rangeError(undefined, "2026-12-09", [], today));
  assert.equal(rangeError(today, today, [], today), null); // today is bookable
});

test("busy day lookup", () => {
  assert.ok(isBusyDay("2026-12-21", busy));
  assert.ok(!isBusyDay("2026-12-22", busy));
});

test("quote: total, deposit, return date", () => {
  const q = quote(450, 2000, "2026-12-20", "2026-12-21");
  assert.deepEqual(q, { days: 2, rent_total: 900, deposit: 2000, pay_at_handover: 2900, return_by: "2026-12-22" });
  assert.equal(formatDate(q.return_by), "Tue, 22 Dec");
  assert.equal(quote(100, 0, "2026-12-31", "2027-01-01").return_by, "2027-01-02");
});

test("picking 20–21 dec stores 2026-12-20 / 2026-12-21 in any browser zone", () => {
  const orig = process.env.TZ;
  for (const tz of ["Asia/Kolkata", "America/Los_Angeles", "Pacific/Kiritimati", "UTC"]) {
    process.env.TZ = tz;
    // react-day-picker hands us local-midnight Dates
    assert.equal(dateToStr(new Date(2026, 11, 20)), "2026-12-20", tz);
    assert.equal(dateToStr(new Date(2026, 11, 21)), "2026-12-21", tz);
  }
  if (orig === undefined) delete process.env.TZ;
  else process.env.TZ = orig;
});

test("today in IST at 23:30 still blocks yesterday, allows today", () => {
  const t = todayIn("Asia/Kolkata", new Date("2026-12-19T18:00:00Z"));
  assert.equal(t, "2026-12-19");
  assert.equal(rangeError("2026-12-19", "2026-12-19", [], t), null);
  assert.ok(rangeError("2026-12-18", "2026-12-19", [], t));
});

test("cancel only confirmed bookings that haven't started", () => {
  assert.ok(canCancel({ status: "confirmed", start_date: "2026-12-07" }, today));
  assert.ok(!canCancel({ status: "confirmed", start_date: today }, today));
  assert.ok(!canCancel({ status: "cancelled", start_date: "2026-12-07" }, today));
});
