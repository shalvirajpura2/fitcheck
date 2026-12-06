// zod schemas + prompt for photo → listing. no "server-only" / "@/" imports so `node --test` can load it.
import { z } from "zod";
import { CATEGORIES, OCCASIONS, SIZES } from "../../lib/types.ts";
import { AREA_NAMES } from "../../lib/constants.ts";

export const DESCRIBE_PROMPT =
  "You are a fashion rental pricing assistant for Ahmedabad, India. Describe this outfit for a rental listing. " +
  "Price per day in INR should be 3–8% of the likely retail price. Deposit should be about 1–1.5× the 3-day rent and at least ₹500. " +
  "Size is a guess from the garment's proportions. " +
  "If the photo is not clothing (a selfie without a visible outfit, food, a wall), set is_outfit to false and still fill every other field with placeholder values. " +
  "style_tags are exactly 3 short lowercase words. Return JSON only.";

// refine (not regex) so the json schema sent to gemini stays simple; zod still enforces it
const tag = z.string().trim().min(1).max(20).refine((s) => s === s.toLowerCase(), "tags must be lowercase");

const fields = {
  title: z.string().trim().min(3).max(60),
  category: z.enum(CATEGORIES),
  occasions: z.array(z.enum(OCCASIONS)).min(1).max(3),
  price_per_day: z.number().int().min(50).max(10000),
  deposit: z.number().int().min(0).max(50000),
  style_tags: z.array(tag).length(3),
  care_notes: z.string().trim().max(200),
};

/** what gemini must return for describeOutfit (spec §1) */
export const describeSchema = z.object({ is_outfit: z.boolean(), ...fields, size_guess: z.enum(SIZES) });
export type Description = z.infer<typeof describeSchema>;

/** what publish accepts from the client — re-validated on the server */
export const listingSchema = z.object({
  ...fields,
  occasions: fields.occasions.refine((a) => new Set(a).size === a.length, "pick each occasion once"),
  size: z.enum(SIZES),
  area: z.enum(AREA_NAMES as [string, ...string[]]),
  photo_url: z.url(),
});
export type Listing = z.infer<typeof listingSchema>;
