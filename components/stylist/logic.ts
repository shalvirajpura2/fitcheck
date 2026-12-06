// pure stylist logic (no server-only, no "@/" imports) so node --test can run it.
import { z } from "zod";
import { OCCASIONS, SIZES, type Outfit, type Size } from "../../lib/types.ts";
import { isDateStr } from "../../lib/dates.ts";

export type ChatTurn = { role: "user" | "assistant"; text: string };

const TurnSchema = z.object({ role: z.enum(["user", "assistant"]), text: z.string() });

/** untrusted client history -> last 10 turns, each ≤500 chars */
export function trimHistory(history: unknown): ChatTurn[] {
  const parsed = z.array(TurnSchema).safeParse(history);
  if (!parsed.success) return [];
  return parsed.data.slice(-10).map((t) => ({ role: t.role, text: t.text.slice(0, 500) }));
}

export const FIELDS = ["event", "date", "size", "budget"] as const;
export type Field = (typeof FIELDS)[number];

export const IntentSchema = z.object({
  event: z.string().max(120).nullable(),
  occasion: z.enum(OCCASIONS).nullable(),
  date: z.string().nullable(),
  end_date: z.string().nullable(),
  size: z.enum(SIZES).nullable(),
  budget_per_day: z.number().int().positive().nullable(),
  style_note: z.string().max(200).nullable(),
  missing: z.array(z.enum(FIELDS)),
  follow_up: z.string().max(200).nullable(),
});
export type Intent = z.infer<typeof IntentSchema>;

export const EMPTY_INTENT: Intent = {
  event: null, occasion: null, date: null, end_date: null, size: null,
  budget_per_day: null, style_note: null, missing: [...FIELDS], follow_up: null,
};

/** new values win, nulls fall back to what we already knew */
export function mergeIntent(prev: Intent | null, next: Intent): Intent {
  if (!prev) return next;
  const out = { ...prev };
  for (const k of Object.keys(next) as (keyof Intent)[]) {
    if (next[k] !== null) (out as Record<string, unknown>)[k] = next[k];
  }
  return out;
}

export const PAST_DATE_MSG = "that date's gone — pick a future one?";

/** drop bad dates, recompute `missing` from the fields themselves (don't trust the model's list) */
export function normalizeIntent(i: Intent, today: string): { intent: Intent; dateError: string | null } {
  let { date, end_date } = i;
  let dateError: string | null = null;
  if (date !== null && !isDateStr(date)) date = null;
  if (date !== null && date < today) {
    date = null;
    dateError = PAST_DATE_MSG;
  }
  if (end_date !== null && (!isDateStr(end_date) || date === null || end_date < date)) end_date = null;
  if (end_date === date) end_date = null;
  const fixed = { ...i, date, end_date };
  const missing = FIELDS.filter((f) =>
    f === "event" ? !fixed.event && !fixed.occasion : f === "budget" ? fixed.budget_per_day === null : fixed[f] === null,
  );
  return { intent: { ...fixed, missing }, dateError };
}

export const FOLLOW_UPS: Record<Field, string> = {
  event: "what's the occasion?",
  date: "when's the event?",
  size: "what size do you usually wear?",
  budget: "what's your budget per day?",
};

export type SearchStep = { sizes?: Size[]; maxPrice?: number; note: string | null };

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

/** filters to try in order until one returns something: exact, budget +25%, any size, closest */
export function relaxPlan(size: Size, budget: number): SearchStep[] {
  const stretched = Math.round(budget * 1.25);
  const sz = size === "free_size" ? "free size" : size;
  return [
    { sizes: [size], maxPrice: budget, note: null },
    { sizes: [size], maxPrice: stretched, note: `nothing under ${inr(budget)}, so i stretched to ${inr(stretched)} 👀` },
    { maxPrice: stretched, note: `nothing in ${sz} that day — these are other sizes under ${inr(stretched)}` },
    { note: `nothing free in ${sz} under ${inr(budget)} that day 😭 here's the closest` },
  ];
}

/** occasion match first, then cheapest, capped at 30 */
export function sortCandidates<T extends Pick<Outfit, "occasions" | "price_per_day">>(rows: T[], occasion: string | null, cap = 30): T[] {
  const hit = (o: T) => (occasion && o.occasions.includes(occasion as Outfit["occasions"][number]) ? 0 : 1);
  return [...rows].sort((a, b) => hit(a) - hit(b) || a.price_per_day - b.price_per_day).slice(0, cap);
}

export const compactCandidate = (o: Outfit) => ({
  id: o.id, title: o.title, category: o.category, occasions: o.occasions, style_tags: o.style_tags, price_per_day: o.price_per_day,
});

export const RankSchema = z.object({
  picks: z.array(z.object({ outfit_id: z.string(), reason: z.string() })),
  message: z.string(),
});
export type Rank = z.infer<typeof RankSchema>;

export const GENERIC_REASON = "fits your size, budget and date";

/** whitelist ids, de-dupe, clip reasons, fill to 3 from candidate order */
export function finalizePicks(picks: Rank["picks"], candidateIds: string[], n = 3): { outfit_id: string; reason: string }[] {
  const allowed = new Set(candidateIds);
  const out: { outfit_id: string; reason: string }[] = [];
  for (const p of picks) {
    if (out.length >= n) break;
    if (!allowed.has(p.outfit_id) || out.some((o) => o.outfit_id === p.outfit_id)) continue;
    const reason = p.reason.trim().slice(0, 90);
    out.push({ outfit_id: p.outfit_id, reason: reason || GENERIC_REASON });
  }
  for (const id of candidateIds) {
    if (out.length >= n) break;
    if (!out.some((o) => o.outfit_id === id)) out.push({ outfit_id: id, reason: GENERIC_REASON });
  }
  return out;
}
