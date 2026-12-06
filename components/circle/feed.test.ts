// run: node --test components/circle/feed.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildFeed, PAGE_SIZE } from "./feed.ts";
import type { Outfit } from "../../lib/types.ts";

const now = new Date("2026-12-06T12:00:00Z");
const today = "2026-12-06";
const ago = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
const outfit = (id: string) => ({ id, title: `fit ${id}`, is_active: true }) as Outfit;
const profiles = [{ id: "riya", name: "riya", avatar_url: null }, { id: "kabir", name: "kabir", avatar_url: null }];
const bk = (id: string, renter: string, start: string, h: number, status: "confirmed" | "cancelled" = "confirmed") =>
  ({ id, outfit_id: "o1", renter_id: renter, start_date: start, status, created_at: ago(h) });

test("kinds, sort order and filters", () => {
  const { items, hasMore } = buildFeed({
    bookings: [
      bk("up", "riya", "2026-12-20", 5),
      bk("past", "kabir", "2026-11-20", 10),
      bk("today", "kabir", today, 1),
      bk("far", "riya", "2027-02-05", 2), // 61 days out -> hidden
      bk("edge", "riya", "2027-02-04", 3), // exactly 60 days -> shown
      bk("old", "riya", "2026-12-10", 24 * 31), // created > 30 days ago
      bk("cx", "riya", "2026-12-10", 4, "cancelled"),
      bk("stranger", "nb", "2026-12-10", 4),
      { ...bk("gone", "riya", "2026-12-10", 4), outfit_id: "missing" },
    ],
    hearts: [{ user_id: "riya", outfit_id: "o1", created_at: ago(7) }, { user_id: "kabir", outfit_id: "o1", created_at: ago(24 * 40) }],
    outfits: [outfit("o1")],
    profiles,
    today,
    now,
  });
  assert.deepEqual(items.map((i) => [i.key, i.kind]), [
    ["b-today", "renting"], ["b-edge", "renting"], ["b-up", "renting"], ["h-riya-o1", "hearted"], ["b-past", "rented"],
  ]);
  assert.equal(items[2].start_date, "2026-12-20");
  assert.equal(items[4].start_date, undefined);
  assert.equal(hasMore, false);
});

test("pagination is cumulative", () => {
  const bookings = Array.from({ length: 45 }, (_, i) => bk(`b${i}`, "riya", "2026-11-01", i));
  const base = { bookings, hearts: [], outfits: [outfit("o1")], profiles, today, now };
  const p1 = buildFeed(base);
  assert.equal(p1.items.length, PAGE_SIZE);
  assert.equal(p1.hasMore, true);
  assert.equal(p1.items[0].key, "b-b0");
  const p3 = buildFeed({ ...base, page: 3 });
  assert.equal(p3.items.length, 45);
  assert.equal(p3.hasMore, false);
  assert.equal(buildFeed({ ...base, page: NaN }).items.length, PAGE_SIZE);
});
