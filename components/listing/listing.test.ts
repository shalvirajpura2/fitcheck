// run: node --test components/listing/listing.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { describeSchema, listingSchema } from "./schema.ts";

const example = {
  is_outfit: true,
  title: "Mint chikankari kurta set",
  category: "kurta_set",
  occasions: ["mehendi", "festive"],
  size_guess: "M",
  price_per_day: 350,
  deposit: 1500,
  style_tags: ["pastel", "chikankari", "minimal"],
  care_notes: "Dry clean only. Steam, don't iron directly on embroidery.",
};

test("describeSchema accepts the spec example", () => {
  assert.equal(describeSchema.safeParse(example).success, true);
});

test("describeSchema rejects bad data", () => {
  const bad: Record<string, unknown>[] = [
    { title: "ab" },
    { title: "x".repeat(61) },
    { category: "tshirt" },
    { occasions: [] },
    { occasions: ["wedding", "party", "date", "casual"] },
    { occasions: ["rave"] },
    { size_guess: "XXXL" },
    { price_per_day: 49 },
    { price_per_day: 10001 },
    { price_per_day: 350.5 },
    { deposit: -1 },
    { deposit: 50001 },
    { style_tags: ["a", "b"] },
    { style_tags: ["a", "b", "c", "d"] },
    { style_tags: ["Pastel", "b", "c"] },
    { style_tags: ["x".repeat(21), "b", "c"] },
    { care_notes: "x".repeat(201) },
    { is_outfit: "yes" },
  ];
  for (const patch of bad) assert.equal(describeSchema.safeParse({ ...example, ...patch }).success, false, JSON.stringify(patch));
});

test("listingSchema validates publish payload", () => {
  const { is_outfit: _, size_guess, ...rest } = example;
  const ok = { ...rest, size: size_guess, area: "Navrangpura", photo_url: "https://x.supabase.co/storage/v1/object/public/outfit-photos/u/a.jpg" };
  assert.equal(listingSchema.safeParse(ok).success, true);
  assert.equal(listingSchema.safeParse({ ...ok, area: "Mumbai" }).success, false);
  assert.equal(listingSchema.safeParse({ ...ok, photo_url: "nope" }).success, false);
  assert.equal(listingSchema.safeParse({ ...ok, occasions: ["date", "date"] }).success, false);
});
