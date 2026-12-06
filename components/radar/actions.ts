"use server";
// owner: feat/radar. STUB from step 2 — the signature is the contract, the body gets replaced.
import type { Outfit } from "@/lib/types";

export type RadarRule = "same_outfit_same_date" | "same_outfit_recently_worn" | "same_outfit_upcoming" | "same_vibe_same_date";
export type RadarHit = {
  rule: RadarRule;
  severity: "high" | "medium" | "low";
  friend_name: string;
  outfit_id: string;
  start_date: string;
  end_date: string;
};
export type RadarResult = {
  hits: RadarHit[];
  /** friendly one-liner, null when no hits */
  message: string | null;
  alternatives: { outfit: Outfit; reason: string }[];
  has_friends: boolean;
};

/** start/end are "YYYY-MM-DD"; omit them to check "any date" (outfit page badge) */
export async function checkRadar(input: { outfitId: string; start?: string; end?: string }): Promise<RadarResult> {
  void input;
  return { hits: [], message: null, alternatives: [], has_friends: true };
}
