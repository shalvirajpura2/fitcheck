import "server-only";
import { createClient } from "./supabase/server";
import { overlaps } from "./dates";
import type { BusyRange, Outfit, Size } from "./types";

export type OutfitQuery = {
  sizes?: Size[];
  maxPrice?: number;
  maxDeposit?: number;
  categories?: string[];
  occasions?: string[];
  /** only outfits free on every day of [from, to] */
  from?: string;
  to?: string;
  excludeOwner?: string;
  excludeIds?: string[];
  limit?: number;
};

/** shared outfit search used by browse, map, stylist and radar. size filter also matches free_size. */
export async function findOutfits(q: OutfitQuery = {}): Promise<Outfit[]> {
  const supabase = await createClient();
  let query = supabase.from("outfits").select("*").eq("is_active", true).order("created_at", { ascending: false });
  if (q.sizes?.length) query = query.in("size", [...q.sizes, "free_size"]);
  if (q.maxPrice) query = query.lte("price_per_day", q.maxPrice);
  if (q.maxDeposit) query = query.lte("deposit", q.maxDeposit);
  if (q.categories?.length) query = query.in("category", q.categories);
  if (q.occasions?.length) query = query.overlaps("occasions", q.occasions);
  if (q.excludeOwner) query = query.neq("owner_id", q.excludeOwner);
  if (q.excludeIds?.length) query = query.not("id", "in", `(${q.excludeIds.join(",")})`);
  const { data, error } = await query.limit(200);
  if (error) throw error;
  let rows = (data ?? []) as Outfit[];

  if (q.from && q.to) {
    const busy = await busyRanges(rows.map((o) => o.id));
    rows = rows.filter((o) => !busy.some((b) => b.outfit_id === o.id && overlaps(b.start_date, b.end_date, q.from!, q.to!)));
  }
  return q.limit ? rows.slice(0, q.limit) : rows;
}

export async function getOutfit(id: string): Promise<Outfit | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("outfits").select("*").eq("id", id).maybeSingle();
  return (data as Outfit) ?? null;
}

/** confirmed booked ranges, without renter identity */
export async function busyRanges(outfitIds: string[]): Promise<BusyRange[]> {
  if (!outfitIds.length) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("outfit_busy_dates").select("*").in("outfit_id", outfitIds);
  return (data ?? []) as BusyRange[];
}

/** number of style tags two outfits share */
export const tagOverlap = (a: Outfit, b: Outfit) => a.style_tags.filter((t) => b.style_tags.includes(t)).length;
