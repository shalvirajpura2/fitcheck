"use server";

import { askJson, type AiResult } from "@/lib/ai";
import { requireProfile } from "@/lib/auth";
import { jitter } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { describeSchema, DESCRIBE_PROMPT, listingSchema, type Description } from "./schema";

const BUCKET = "outfit-photos";
const MAX_BYTES = 1024 * 1024; // client re-encodes to ≤ ~900kb; next's server action body cap is 1mb anyway

export type UploadResult = { ok: false; error: string } | { ok: true; photo_url: string; ai: AiResult<Description> };

async function describeOutfit(bytes: Uint8Array): Promise<AiResult<Description>> {
  return askJson({ prompt: DESCRIBE_PROMPT, schema: describeSchema, image: { data: bytes, mimeType: "image/jpeg" }, temperature: 0.3 });
}

/** upload the resized jpeg to <user_id>/<uuid>.jpg, then ask gemini to describe it. never throws. */
export async function uploadAndDescribe(form: FormData): Promise<UploadResult> {
  const profile = await requireProfile();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "no photo came through — try again?" };
  if (file.size > MAX_BYTES) return { ok: false, error: "that photo's too big, try another" };

  const bytes = new Uint8Array(await file.arrayBuffer());
  // jpeg magic bytes: never trust the client's content-type
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return { ok: false, error: "pick a jpeg or png" };

  const supabase = await createClient();
  const path = `${profile.id}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: "image/jpeg" });
  if (error) {
    console.error("[listing] upload failed:", error.message);
    return { ok: false, error: "upload failed — check your connection and try again" };
  }
  const photo_url = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  return { ok: true, photo_url, ai: await describeOutfit(bytes) };
}

/** re-validate everything and insert the outfit. returns the new id, or a friendly error. */
export async function publishListing(input: unknown): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const profile = await requireProfile();
  const parsed = listingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "some fields look off — check the form" };
  const l = parsed.data;

  const supabase = await createClient();
  // the photo must be one this user uploaded to their own folder
  const prefix = supabase.storage.from(BUCKET).getPublicUrl(`${profile.id}/`).data.publicUrl;
  if (!l.photo_url.startsWith(prefix) || !/^[\w-]+\.jpg$/.test(l.photo_url.slice(prefix.length))) {
    return { ok: false, error: "that photo isn't yours — upload it again" };
  }

  const { data, error } = await supabase
    .from("outfits")
    .insert({
      owner_id: profile.id,
      title: l.title,
      category: l.category,
      occasions: l.occasions,
      size: l.size,
      price_per_day: l.price_per_day,
      deposit: l.deposit,
      style_tags: l.style_tags,
      care_notes: l.care_notes,
      photo_url: l.photo_url,
      area: l.area,
      ...jitter(l.area),
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("[listing] insert failed:", error?.message);
    return { ok: false, error: "couldn't publish — try again in a sec" };
  }
  return { ok: true, id: data.id as string };
}
