"use server";
import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { busyRanges, getOutfit } from "@/lib/outfits";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/dates";
import type { Booking, BusyRange } from "@/lib/types";
import { EVENT_NAME_MAX, canCancel, rangeError } from "./booking-logic";

export type BookResult =
  | { ok: true; booking: Pick<Booking, "id" | "start_date" | "end_date" | "rent_total" | "deposit" | "event_name"> }
  | { ok: false; message: string; busy?: BusyRange[] };

export async function bookOutfit(input: { outfitId: string; start: string; end: string; eventName?: string }): Promise<BookResult> {
  const me = await requireProfile();
  const outfit = typeof input?.outfitId === "string" ? await getOutfit(input.outfitId) : null;
  if (!outfit) return { ok: false, message: "this fit doesn't exist anymore" };
  if (outfit.owner_id === me.id) return { ok: false, message: "this one's yours — you can't rent it" };
  if (!outfit.is_active) return { ok: false, message: "this fit isn't available right now" };

  const eventName = typeof input.eventName === "string" ? input.eventName.trim() : "";
  if (eventName.length > EVENT_NAME_MAX) return { ok: false, message: `event name is max ${EVENT_NAME_MAX} characters` };

  const busy = await busyRanges([outfit.id]);
  const err = rangeError(input.start, input.end, busy, todayIn(me.timezone));
  if (err) return { ok: false, message: err, busy };

  // totals come from the db trigger, never from the client
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .insert({ outfit_id: outfit.id, renter_id: me.id, start_date: input.start, end_date: input.end, event_name: eventName || null })
    .select("id, start_date, end_date, rent_total, deposit, event_name")
    .single();
  if (error?.code === "23P01") {
    return { ok: false, message: "someone just grabbed those dates 😭 pick others", busy: await busyRanges([outfit.id]) };
  }
  if (error || !data) return { ok: false, message: "couldn't book that — try again in a sec" };

  revalidatePath(`/outfit/${outfit.id}`);
  revalidatePath("/me");
  return { ok: true, booking: data };
}

export async function cancelBooking(bookingId: string): Promise<{ ok: boolean; message?: string }> {
  const me = await requireProfile();
  const supabase = await createClient();
  const { data: b } = await supabase.from("bookings").select("id, outfit_id, status, start_date").eq("id", bookingId).eq("renter_id", me.id).maybeSingle();
  if (!b || !canCancel(b, todayIn(me.timezone))) return { ok: false, message: "this booking can't be cancelled anymore" };
  const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", b.id);
  if (error) return { ok: false, message: "couldn't cancel — try again" };
  revalidatePath("/me");
  revalidatePath(`/outfit/${b.outfit_id}`);
  return { ok: true };
}
