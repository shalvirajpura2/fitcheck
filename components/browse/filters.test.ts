// run: node --test components/browse/filters.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFilters, toQuery, loosen, rankVibe, hasFilters } from "./filters.ts";

const today = "2026-12-06";

test("parses lists, drops junk", () => {
  const f = parseFilters({ size: "M,L,XXXL", max: "800", maxdep: "-3", cat: "lehenga,nope", occ: "sangeet" }, today);
  assert.deepEqual(f.sizes, ["M", "L"]);
  assert.equal(f.max, 800);
  assert.equal(f.maxdep, undefined);
  assert.deepEqual(f.cats, ["lehenga"]);
  assert.deepEqual(f.occs, ["sangeet"]);
});

test("dates: swap, clamp past, single day, invalid", () => {
  assert.deepEqual(pick(parseFilters({ from: "2026-12-21", to: "2026-12-20" }, today)), ["2026-12-20", "2026-12-21"]);
  assert.deepEqual(pick(parseFilters({ from: "2026-12-01", to: "2026-12-10" }, today)), [today, "2026-12-10"]);
  assert.deepEqual(pick(parseFilters({ from: "2026-11-01", to: "2026-11-02" }, today)), [today, today]);
  assert.deepEqual(pick(parseFilters({ to: "2026-12-20" }, today)), ["2026-12-20", "2026-12-20"]);
  assert.deepEqual(pick(parseFilters({ from: "2026-02-30", to: "x" }, today)), [undefined, undefined]);
});
const pick = (f: { from?: string; to?: string }) => [f.from, f.to];

test("vibe defaults size to usual_size unless size given", () => {
  assert.deepEqual(parseFilters({ vibe: "abc" }, today, "M").sizes, ["M"]);
  assert.deepEqual(parseFilters({ vibe: "abc", size: "L" }, today, "M").sizes, ["L"]);
  assert.deepEqual(parseFilters({ vibe: "abc", size: "any" }, today, "M").sizes, []);
  assert.deepEqual(parseFilters({}, today, "M").sizes, []);
});

test("toQuery round-trips", () => {
  const sp = { size: "M,L", max: "800", maxdep: "3000", from: "2026-12-20", to: "2026-12-21", cat: "saree", occ: "wedding" };
  const q = toQuery(parseFilters(sp, today));
  assert.deepEqual(Object.fromEntries(new URLSearchParams(q)), sp);
  assert.equal(toQuery(parseFilters({ vibe: "abc", size: "any" }, today, "M")), "vibe=abc&size=any");
});

test("loosen drops dates, then budget, then size", () => {
  let f = parseFilters({ size: "M", max: "800", from: "2026-12-20" }, today);
  f = loosen(f);
  assert.equal(f.from, undefined);
  assert.equal(f.max, 800);
  f = loosen(f);
  assert.equal(f.max, undefined);
  assert.deepEqual(f.sizes, ["M"]);
  f = loosen(f);
  assert.equal(hasFilters(f), false);
});

test("rankVibe: same category, >=2 tags, by overlap, excludes target, falls back", () => {
  const t = { id: "t", category: "lehenga", style_tags: ["pastel", "mirror", "light"] };
  const os = [
    { id: "t", category: "lehenga", style_tags: ["pastel", "mirror", "light"] },
    { id: "a", category: "lehenga", style_tags: ["pastel", "mirror", "x"] },
    { id: "b", category: "lehenga", style_tags: ["pastel", "mirror", "light"] },
    { id: "c", category: "lehenga", style_tags: ["pastel", "y", "z"] },
    { id: "d", category: "saree", style_tags: ["pastel", "mirror", "light"] },
  ];
  assert.deepEqual(rankVibe(t, os).map((o) => o.id), ["b", "a"]);
  assert.deepEqual(rankVibe(t, os.filter((o) => o.id === "c" || o.id === "d")).map((o) => o.id), ["c"]);
});
