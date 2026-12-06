// pure repeat-radar logic: no db, no ai, no "@/" imports, so node:test can run it directly.
import type { Outfit } from "../../lib/types.ts";
import type { RadarHit, RadarRule } from "./actions.ts";
import { addDays, daysInclusive, formatDate, overlaps } from "../../lib/dates.ts";

export type FriendBooking = { outfit_id: string; renter_id: string; start_date: string; end_date: string };
type VibeOutfit = Pick<Outfit, "id" | "category" | "style_tags">;

const SEVERITY: Record<RadarRule, RadarHit["severity"]> = {
  same_outfit_same_date: "high",
  same_outfit_recently_worn: "medium",
  same_outfit_upcoming: "medium",
  same_vibe_same_date: "low",
};
const RANK = { high: 0, medium: 1, low: 2 } as const;
export const RECENT_DAYS = 180;

export const tagOverlap = (a: Pick<Outfit, "style_tags">, b: Pick<Outfit, "style_tags">) =>
  a.style_tags.filter((t) => b.style_tags.includes(t)).length;

/**
 * hits for outfit x. `friends` maps friend id -> display name; bookings by anyone else (me, strangers) are ignored.
 * without start/end only recently_worn + upcoming apply (outfit page badge).
 */
export function detectHits(args: {
  x: VibeOutfit;
  friends: Record<string, string>;
  bookings: FriendBooking[];
  outfits: VibeOutfit[];
  today: string;
  start?: string;
  end?: string;
}): RadarHit[] {
  const { x, friends, bookings, today, start, end } = args;
  const byId = new Map(args.outfits.map((o) => [o.id, o]));
  const hasDates = !!(start && end);
  const hits: RadarHit[] = [];

  for (const b of bookings) {
    const name = friends[b.renter_id];
    if (!name) continue;
    const hitsDates = hasDates && overlaps(b.start_date, b.end_date, start!, end!);
    let rule: RadarRule | null = null;
    if (b.outfit_id === x.id) {
      if (hitsDates) rule = "same_outfit_same_date";
      else if (b.end_date < today && b.end_date >= addDays(today, -RECENT_DAYS)) rule = "same_outfit_recently_worn";
      else if (b.start_date >= today) rule = "same_outfit_upcoming";
    } else if (hitsDates) {
      const o = byId.get(b.outfit_id);
      if (o && o.category === x.category && tagOverlap(o, x) >= 2) rule = "same_vibe_same_date";
    }
    if (rule) {
      hits.push({ rule, severity: SEVERITY[rule], friend_name: firstName(name), outfit_id: b.outfit_id, start_date: b.start_date, end_date: b.end_date });
    }
  }
  return hits.sort((a, b) => RANK[a.severity] - RANK[b.severity] || a.start_date.localeCompare(b.start_date));
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || "a friend";

/** candidates within ±40% of x's price, best tag overlap first, max 20 */
export function rankPool<T extends Pick<Outfit, "price_per_day" | "style_tags">>(x: T, pool: T[]): T[] {
  return pool
    .filter((o) => o.price_per_day >= x.price_per_day * 0.6 && o.price_per_day <= x.price_per_day * 1.4)
    .sort((a, b) => tagOverlap(b, x) - tagOverlap(a, x))
    .slice(0, 20);
}

/** deterministic top-2 alternatives with a short reason */
export function fallbackAlternatives<T extends Pick<Outfit, "price_per_day" | "style_tags">>(x: T, ranked: T[]) {
  return ranked.slice(0, 2).map((outfit) => {
    const shared = outfit.style_tags.filter((t) => x.style_tags.includes(t));
    return { outfit, reason: shared.length ? `same ${shared.slice(0, 2).join(" + ")} energy, zero repeat risk` : "similar price, zero repeat risk" };
  });
}

/** "3 weeks ago", "5 days ago", "yesterday" */
export function agoText(date: string, today: string) {
  const days = daysInclusive(date, today) - 1;
  if (days <= 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  return `${Math.round(days / 7)} weeks ago`;
}

/** short line describing a hit, e.g. "riya wore this 3 weeks ago" */
export function describeHit(h: RadarHit, today: string) {
  const when = `${formatDate(h.start_date)}${h.end_date !== h.start_date ? ` – ${formatDate(h.end_date)}` : ""}`.toLowerCase();
  switch (h.rule) {
    case "same_outfit_same_date":
      return `${h.friend_name} has this exact fit booked ${when}`;
    case "same_outfit_recently_worn":
      return `${h.friend_name} wore this ${agoText(h.end_date, today)}`;
    case "same_outfit_upcoming":
      return `${h.friend_name} has this booked ${when}`;
    case "same_vibe_same_date":
      return `${h.friend_name} booked a very similar vibe for ${when}`;
  }
}

/** templated message when gemini is off; stays under 160 chars */
export function fallbackMessage(top: RadarHit, today: string, altCount: number) {
  const tail =
    altCount >= 2 ? "here are 2 other options" : altCount === 1 ? "here's another option" : "nothing similar is free rn tho 😭";
  const lead = top.rule === "same_outfit_same_date" ? "pick another fit for that day bestie" : "your call bestie";
  return `${describeHit(top, today)} 👀 ${lead} — ${tail}`.slice(0, 160);
}
