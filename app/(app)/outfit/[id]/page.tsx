import { notFound } from "next/navigation";
import { getOutfit, busyRanges } from "@/lib/outfits";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { todayIn } from "@/lib/dates";
import { inr } from "@/lib/constants";
import { label, type Profile } from "@/lib/types";
import { Notice } from "@/components/outfit-card";
import { RadarPanel } from "@/components/radar/radar-panel";
import { MiniMap } from "@/components/booking/mini-map";
import { Availability } from "@/components/booking/availability";
import { BookPanel } from "@/components/booking/book-panel";
import { rangeError } from "@/components/booking/booking-logic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OutfitPage({ params, searchParams }: PageProps<"/outfit/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound(); // a non-uuid would make postgres error instead of 404
  const [me, outfit] = await Promise.all([requireProfile(), getOutfit(id)]);
  if (!outfit) notFound();

  const supabase = await createClient();
  const [busy, { data: owner }] = await Promise.all([
    busyRanges([outfit.id]),
    supabase.from("profiles").select("name, avatar_url, area").eq("id", outfit.owner_id).maybeSingle<Pick<Profile, "name" | "avatar_url" | "area">>(),
  ]);
  const today = todayIn(me.timezone);
  const mine = outfit.owner_id === me.id;

  // deep link ?book=1&from=&to= — prefill only when the range is actually bookable
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const from = one(sp.from);
  const to = one(sp.to);
  const initial = from && to && !rangeError(from, to, busy, today) ? { start: from, end: to } : null;

  return (
    <div className="grid gap-6 pb-24 md:grid-cols-2 md:gap-10 md:pb-0">
      <div className="brutal overflow-hidden rounded-2xl bg-muted md:sticky md:top-24 md:self-start">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={outfit.photo_url} alt={outfit.title} className="aspect-[4/5] w-full object-cover" />
      </div>

      <div className="space-y-5">
        <div>
          <h1 className="text-3xl leading-tight font-bold tracking-tight md:text-4xl">
            <span className="hl">{outfit.title.toLowerCase()}</span>
          </h1>
          <p className="mt-2 font-mono text-lg font-bold">
            {inr(outfit.price_per_day)}/day <span className="text-sm font-medium text-muted-foreground">· {inr(outfit.deposit)} deposit</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="chip" data-on="true">size {outfit.size === "free_size" ? "free" : outfit.size}</span>
          <span className="chip">{label(outfit.category)}</span>
          {outfit.occasions.map((o) => (
            <span key={o} className="chip">{label(o)}</span>
          ))}
        </div>

        <p className="text-sm font-semibold">{outfit.style_tags.map((t) => `#${t}`).join("  ")}</p>

        {outfit.care_notes && (
          <div>
            <h2 className="text-sm font-bold">care notes</h2>
            <p className="text-sm text-muted-foreground">{outfit.care_notes}</p>
          </div>
        )}

        <RadarPanel outfitId={outfit.id} />

        {mine ? (
          <Notice tone="lime">this is yours 💅 renters see a book button here</Notice>
        ) : !outfit.is_active ? (
          <Notice>not available right now — check back later</Notice>
        ) : (
          <BookPanel outfit={outfit} busy={busy} today={today} initial={initial} initialOpen={one(sp.book) === "1"} />
        )}

        <div className="brutal-sm flex items-center gap-3 rounded-xl p-3">
          {owner?.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={owner.avatar_url} alt="" className="size-10 rounded-full border-2 border-black object-cover" />
          ) : (
            <span className="grid size-10 place-items-center rounded-full border-2 border-black bg-lime font-bold">
              {(owner?.name ?? "?").slice(0, 1).toLowerCase()}
            </span>
          )}
          <div className="text-sm">
            <p className="font-bold">{mine ? "you" : (owner?.name ?? "someone").toLowerCase()}</p>
            <p className="text-muted-foreground">{outfit.area} · meet at a public spot</p>
          </div>
        </div>

        <div>
          {/* isolate: keeps leaflet's z-indexed panes under the booking sheet */}
          <div className="brutal-sm isolate h-44 overflow-hidden rounded-xl">
            <MiniMap lat={outfit.approx_lat} lng={outfit.approx_lng} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">approx area only — never a home address</p>
        </div>

        <div className="space-y-2">
          <h2 className="font-bold">availability</h2>
          <Availability busy={busy} today={today} />
          <p className="text-xs text-muted-foreground">struck-through days are already booked</p>
        </div>
      </div>
    </div>
  );
}
