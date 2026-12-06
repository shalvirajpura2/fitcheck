"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** befriend someone both ways (rpc add_friend uses auth.uid()), then refresh the feed */
export async function addFriend(otherId: string): Promise<{ ok: boolean }> {
  if (typeof otherId !== "string" || !UUID.test(otherId)) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_friend", { other: otherId });
  if (error) return { ok: false };
  revalidatePath("/circle");
  return { ok: true };
}
