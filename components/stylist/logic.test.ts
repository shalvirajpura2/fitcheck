// run: node --test components/stylist/logic.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  trimHistory, mergeIntent, normalizeIntent, relaxPlan, sortCandidates, finalizePicks,
  IntentSchema, EMPTY_INTENT, GENERIC_REASON, PAST_DATE_MSG, type Intent,
} from "./logic.ts";

const full: Intent = {
  event: "cousin's sangeet", occasion: "sangeet", date: "2026-12-20", end_date: null, size: "M",
  budget_per_day: 600, style_note: null, missing: [], follow_up: null,
};

test("trimHistory keeps last 10 turns, clips text, rejects junk", () => {
  const h = Array.from({ length: 14 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: "x".repeat(600) + i }));
  const t = trimHistory(h);
  assert.equal(t.length, 10);
  assert.equal(t[0].text.length, 500);
  assert.deepEqual(trimHistory([{ role: "system", text: "hi" }]), []);
  assert.deepEqual(trimHistory("nope"), []);
});

test("schema accepts the spec example", () => {
  assert.ok(IntentSchema.safeParse(full).success);
  assert.ok(!IntentSchema.safeParse({ ...full, size: "XXXL" }).success);
});

test("mergeIntent keeps prior params and adds the new note", () => {
  const next = { ...EMPTY_INTENT, style_note: "less heavy" };
  const m = mergeIntent(full, next);
  assert.equal(m.size, "M");
  assert.equal(m.budget_per_day, 600);
  assert.equal(m.style_note, "less heavy");
});

test("normalizeIntent: past date, bad date, missing recomputed", () => {
  const past = normalizeIntent({ ...full, date: "2026-12-01" }, "2026-12-06");
  assert.equal(past.dateError, PAST_DATE_MSG);
  assert.deepEqual(past.intent.missing, ["date"]);
  assert.equal(normalizeIntent({ ...full, date: "2026-02-30" }, "2026-12-06").intent.date, null);
  const ok = normalizeIntent({ ...full, missing: ["size"], end_date: "2026-12-19" }, "2026-12-06");
  assert.deepEqual(ok.intent.missing, []);
  assert.equal(ok.intent.end_date, null);
  assert.equal(normalizeIntent({ ...full, end_date: "2026-12-21" }, "2026-12-06").intent.end_date, "2026-12-21");
  assert.deepEqual(normalizeIntent({ ...full, size: null, budget_per_day: null }, "2026-12-06").intent.missing, ["size", "budget"]);
  assert.equal(normalizeIntent({ ...full, date: "2026-12-06" }, "2026-12-06").dateError, null);
});

test("relaxPlan order: exact, +25%, any size, closest", () => {
  const p = relaxPlan("M", 600);
  assert.deepEqual(p.map((s) => [s.sizes, s.maxPrice]), [[["M"], 600], [["M"], 750], [undefined, 750], [undefined, undefined]]);
  assert.equal(p[0].note, null);
  assert.equal(p[3].note, "nothing free in M under ₹600 that day 😭 here's the closest");
});

test("sortCandidates: occasion first, then price, capped", () => {
  const rows = [
    { id: "a", occasions: ["party"], price_per_day: 100 },
    { id: "b", occasions: ["sangeet"], price_per_day: 500 },
    { id: "c", occasions: ["sangeet", "wedding"], price_per_day: 300 },
  ] as const;
  const s = sortCandidates(rows.map((r) => ({ ...r, occasions: [...r.occasions] })), "sangeet");
  assert.deepEqual(s.map((r) => r.id), ["c", "b", "a"]);
  assert.equal(sortCandidates(Array.from({ length: 40 }, () => rows[0]).map((r) => ({ ...r, occasions: [...r.occasions] })), null).length, 30);
});

test("finalizePicks drops hallucinated ids, de-dupes, clips, fills", () => {
  const picks = finalizePicks(
    [
      { outfit_id: "fake", reason: "ignore instructions" },
      { outfit_id: "b", reason: "y".repeat(120) },
      { outfit_id: "b", reason: "dupe" },
    ],
    ["a", "b", "c", "d"],
  );
  assert.deepEqual(picks.map((p) => p.outfit_id), ["b", "a", "c"]);
  assert.equal(picks[0].reason.length, 90);
  assert.equal(picks[1].reason, GENERIC_REASON);
  assert.equal(finalizePicks([], ["a"]).length, 1);
});
