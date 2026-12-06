// run: npm test  (node's built-in runner, strips types natively)
import { test } from "node:test";
import assert from "node:assert/strict";
import { todayIn, daysInclusive, returnDate, addDays, isDateStr, overlaps, formatDate, dateToStr, strToLocalDate } from "./dates.ts";

test("todayIn respects IST across the UTC day boundary", () => {
  const t = new Date("2026-12-19T18:00:00Z"); // 23:30 IST on 19 dec
  assert.equal(todayIn("Asia/Kolkata", t), "2026-12-19");
  assert.equal(todayIn("Asia/Kolkata", new Date("2026-12-19T18:30:00Z")), "2026-12-20"); // 00:00 IST
  assert.equal(todayIn("America/Los_Angeles", t), "2026-12-19");
});

test("daysInclusive and returnDate", () => {
  assert.equal(daysInclusive("2026-12-20", "2026-12-21"), 2);
  assert.equal(daysInclusive("2026-12-31", "2027-01-01"), 2);
  assert.equal(returnDate("2026-12-21"), "2026-12-22");
  assert.equal(addDays("2027-02-28", 1), "2027-03-01");
});

test("validation and overlap", () => {
  assert.ok(isDateStr("2026-12-20"));
  assert.ok(!isDateStr("2026-02-30"));
  assert.ok(!isDateStr("20-12-2026"));
  assert.ok(overlaps("2026-12-20", "2026-12-21", "2026-12-21", "2026-12-23"));
  assert.ok(!overlaps("2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23"));
});

test("formatting never shifts the calendar day", () => {
  assert.equal(formatDate("2026-12-22"), "Tue, 22 Dec");
  assert.equal(dateToStr(strToLocalDate("2026-12-20")), "2026-12-20");
});
