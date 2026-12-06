// pure feed assembly for /circle. no "@/" or server-only imports so node --test can run it.
import type { Booking, Outfit, Profile } from "../../lib/types.ts";
import { addDays } from "../../lib/dates.ts";

export const PAGE_SIZE = 20;
const WINDOW_MS = 30 * 86_400_000;

export type Friend = Pick<Profile, "id" | "name" | "avatar_url">;
export type Heart = { user_id: string; outfit_id: string; created_at: string };
export type FeedItem = {
  key: string;
  kind: "renting" | "rented" | "hearted";
  created_at: string;
  friend: Friend;
  outfit: Outfit;
  /** only for "renting" */
  start_date?: string;
};

/** friends' bookings + hearts → newest-first items, first `page` pages (load more is cumulative) */
export function buildFeed(input: {
  bookings: Pick<Booking, "id" | "outfit_id" | "renter_id" | "start_date" | "status" | "created_at">[];
  hearts: Heart[];
  outfits: Outfit[];
  profiles: Friend[];
  today: string;
  now: Date;
  page?: number;
}): { items: FeedItem[]; hasMore: boolean } {
  const { today, now, page = 1 } = input;
  const outfits = new Map(input.outfits.map((o) => [o.id, o]));
  const people = new Map(input.profiles.map((p) => [p.id, p]));
  const since = now.getTime() - WINDOW_MS;
  const maxStart = addDays(today, 60);
  const recent = (iso: string) => Date.parse(iso) >= since;

  const all: FeedItem[] = [];
  for (const b of input.bookings) {
    const outfit = outfits.get(b.outfit_id);
    const friend = people.get(b.renter_id);
    // low-key: never show dates more than 60 days out
    if (!outfit || !friend || b.status !== "confirmed" || !recent(b.created_at) || b.start_date > maxStart) continue;
    const upcoming = b.start_date >= today;
    all.push({
      key: `b-${b.id}`, kind: upcoming ? "renting" : "rented", created_at: b.created_at, friend, outfit,
      ...(upcoming && { start_date: b.start_date }),
    });
  }
  for (const h of input.hearts) {
    const outfit = outfits.get(h.outfit_id);
    const friend = people.get(h.user_id);
    if (!outfit || !friend || !recent(h.created_at)) continue;
    all.push({ key: `h-${h.user_id}-${h.outfit_id}`, kind: "hearted", created_at: h.created_at, friend, outfit });
  }
  all.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const n = Math.max(1, Math.floor(page) || 1) * PAGE_SIZE;
  return { items: all.slice(0, n), hasMore: all.length > n };
}
