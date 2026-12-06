"use server";
import { createClient } from "@/lib/supabase/server";

/** heart or un-heart an outfit as the signed-in user. returns false on failure. */
export async function setHeart(outfitId: string, on: boolean): Promise<boolean> {
  if (typeof outfitId !== "string" || !outfitId) return false;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  const { error } = on
    ? await supabase.from("hearts").upsert({ user_id: user.id, outfit_id: outfitId }, { ignoreDuplicates: true })
    : await supabase.from("hearts").delete().eq("user_id", user.id).eq("outfit_id", outfitId);
  return !error;
}
