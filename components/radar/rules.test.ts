// run: node --test components/radar/rules.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays } from "../../lib/dates.ts";
import { detectHits, fallbackAlternatives, fallbackMessage, rankPool, type FriendBooking } from "./rules.ts";

// seed scenarios (scripts/seed.ts)
const T = "2026-12-06";
const o = (id: string, category: string, tags: string[], price = 500) =>
  ({ id, category, style_tags: tags, price_per_day: price }) as never as { id: string; category: "kurta_set"; style_tags: string[]; price_per_day: number };
const o3 = o("o3", "kurta_set", ["pastel", "sequin", "glam"], 550);
const o7 = o("o7", "indo_western", ["jewel-tone", "velvet", "glam"], 1000);
const o8 = o("o8", "indo_western", ["jewel-tone", "velvet", "festive"], 900);
const o2 = o("o2", "kurta_set", ["pastel", "chikankari", "minimal"], 300);
const outfits = [o2, o3, o7, o8];
const friends = { riya: "Riya", kabir: "Kabir Shah", isha: "Isha" };
const bookings: FriendBooking[] = [
  { renter_id: "riya", outfit_id: "o3", start_date: addDays(T, -21), end_date: addDays(T, -20) },
  { renter_id: "kabir", outfit_id: "o7", start_date: addDays(T, 14), end_date: addDays(T, 15) },
  { renter_id: "isha", outfit_id: "o8", start_date: addDays(T, 14), end_date: addDays(T, 14) },
  { renter_id: "stranger", outfit_id: "o7", start_date: addDays(T, -5), end_date: addDays(T, -4) },
  { renter_id: "me", outfit_id: "o3", start_date: addDays(T, -50), end_date: addDays(T, -49) },
];
const run = (x: typeof o3, start?: string, end?: string) => detectHits({ x, friends, bookings, outfits, today: T, start, end });

test("riya wore #3 three weeks ago -> recently worn (with and without dates)", () => {
  for (const hits of [run(o3), run(o3, addDays(T, 20), addDays(T, 20))]) {
    assert.equal(hits.length, 1);
    assert.equal(hits[0].rule, "same_outfit_recently_worn");
    assert.equal(hits[0].severity, "medium");
    assert.equal(hits[0].friend_name, "Riya");
  }
});

test("kabir booked #7 -> same date (high) when overlapping, upcoming otherwise; strangers ignored", () => {
  const same = run(o7, addDays(T, 15), addDays(T, 16));
  assert.equal(same[0].rule, "same_outfit_same_date");
  assert.equal(same[0].severity, "high");
  assert.equal(same[0].friend_name, "Kabir");
  assert.equal(same.length, 1); // isha's #8 is only on +14

  const both = run(o7, addDays(T, 14), addDays(T, 14));
  assert.deepEqual(both.map((h) => h.rule), ["same_outfit_same_date", "same_vibe_same_date"]);

  for (const hits of [run(o7), run(o7, addDays(T, 20), addDays(T, 21))]) {
    assert.deepEqual(hits.map((h) => [h.rule, h.severity]), [["same_outfit_upcoming", "medium"]]);
  }
});

test("isha booked #8 same vibe same date -> low; no vibe hits without dates", () => {
  const hits = run(o8, addDays(T, 14), addDays(T, 14));
  // kabir's #7 shares category + jewel-tone + velvet
  assert.deepEqual(hits.map((h) => [h.rule, h.severity, h.friend_name]), [
    ["same_outfit_same_date", "high", "Isha"],
    ["same_vibe_same_date", "low", "Kabir"],
  ]);
  assert.deepEqual(run(o8).map((h) => h.rule), ["same_outfit_upcoming"]);
});

test("clean outfit and old wears -> no hits", () => {
  assert.deepEqual(run(o2, addDays(T, 14), addDays(T, 14)), []);
  const old = detectHits({ x: o3, friends, outfits, today: T, bookings: [{ ...bookings[0], start_date: addDays(T, -200), end_date: addDays(T, -181) }] });
  assert.deepEqual(old, []);
});

test("alternatives: ±40% price, sorted by tag overlap; fallback message", () => {
  const pool = [o("a", "kurta_set", ["bright"], 500), o("b", "kurta_set", ["pastel", "glam"], 400), o("c", "kurta_set", ["pastel"], 700), o("d", "kurta_set", ["pastel", "glam"], 1000)];
  const ranked = rankPool(o3, pool);
  assert.deepEqual(ranked.map((p) => p.id), ["b", "c", "a"]);
  const alts = fallbackAlternatives(o3, ranked);
  assert.equal(alts.length, 2);
  assert.match(alts[0].reason, /pastel \+ glam/);

  const [hit] = run(o3);
  const msg = fallbackMessage(hit, T, 2);
  assert.match(msg, /^Riya wore this 3 weeks ago 👀 your call bestie — here are 2 other options$/);
  assert.match(fallbackMessage(hit, T, 0), /nothing similar is free/);
  assert.ok(msg.length <= 160);
});
