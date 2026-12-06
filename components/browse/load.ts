import "server-only";
import { requireProfile } from "@/lib/auth";
import { todayIn } from "@/lib/dates";
import { findOutfits, getOutfit } from "@/lib/outfits";
import { createClient } from "@/lib/supabase/server";
import { parseFilters, rankVibe, type SearchParams } from "./filters";

/** one query for browse and map so both views narrow identically */
export async function loadBrowse(sp: SearchParams) {
  const profile = await requireProfile();
  const today = todayIn(profile.timezone);
  const filters = parseFilters(sp, today, profile.usual_size);
  const vibe = filters.vibe ? await getOutfit(filters.vibe) : null;
  if (filters.vibe && !vibe) filters.vibe = undefined;

  let outfits = await findOutfits({
    sizes: filters.sizes,
    maxPrice: filters.max,
    maxDeposit: filters.maxdep,
    categories: vibe ? [vibe.category] : filters.cats,
    occasions: filters.occs,
    from: filters.from,
    to: filters.to,
    excludeOwner: profile.id,
    excludeIds: vibe ? [vibe.id] : undefined,
  });
  if (vibe) outfits = rankVibe(vibe, outfits);

  const supabase = await createClient();
  const { data } = await supabase.from("hearts").select("outfit_id").eq("user_id", profile.id);
  const hearted = new Set((data ?? []).map((h) => h.outfit_id as string));

  return { profile, today, filters, vibe, outfits, hearted };
}
