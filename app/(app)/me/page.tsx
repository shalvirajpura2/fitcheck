import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate, returnDate, todayIn } from "@/lib/dates";
import { inr } from "@/lib/constants";
import type { Booking, Outfit } from "@/lib/types";
import { Notice, OutfitCard, PageTitle } from "@/components/outfit-card";
import { Button } from "@/components/ui/button";
import { CancelButton } from "@/components/booking/cancel-button";
import { canCancel } from "@/components/booking/booking-logic";
import { signOut } from "@/app/login/actions";

type Rental = Booking & { outfit: Pick<Outfit, "id" | "title" | "photo_url" | "area"> | null };

export default async function MePage() {
  const me = await requireProfile();
  const supabase = await createClient();
  const [{ data: rentals }, { data: listings }] = await Promise.all([
    supabase
      .from("bookings")
      .select("*, outfit:outfits(id, title, photo_url, area)")
      .eq("renter_id", me.id)
      .order("start_date", { ascending: true })
      .returns<Rental[]>(),
    supabase.from("outfits").select("*").eq("owner_id", me.id).order("created_at", { ascending: false }).returns<Outfit[]>(),
  ]);
  const today = todayIn(me.timezone);
  const upcoming = (rentals ?? []).filter((b) => b.end_date >= today);
  const past = (rentals ?? []).filter((b) => b.end_date < today).reverse();

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center gap-4">
        {me.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.avatar_url} alt="" className="brutal size-16 rounded-full object-cover" />
        ) : (
          <span className="brutal grid size-16 place-items-center rounded-full bg-lime text-2xl font-bold">{me.name.slice(0, 1).toLowerCase()}</span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
            hey <span className="hl">{me.name.toLowerCase()}</span>
          </h1>
          <div className="mt-2 flex flex-wrap gap-2">
            {me.area && <span className="chip">{me.area}</span>}
            {me.usual_size && <span className="chip" data-on="true">usually {me.usual_size === "free_size" ? "free size" : me.usual_size}</span>}
          </div>
        </div>
        <form action={signOut}>
          <Button variant="outline" size="sm" type="submit">switch user</Button>
        </form>
      </div>

      <section className="space-y-3">
        <PageTitle sub="what you're wearing next">
          my <span className="hl">rentals</span>
        </PageTitle>
        <h2 className="font-bold">upcoming</h2>
        {upcoming.length ? (
          <ul className="grid gap-3 md:grid-cols-2">{upcoming.map((b) => <RentalRow key={b.id} b={b} today={today} />)}</ul>
        ) : (
          <Notice>
            nothing booked yet — <Link href="/" className="underline">find a fit</Link> ✨
          </Notice>
        )}
        {past.length > 0 && (
          <>
            <h2 className="pt-3 font-bold">past</h2>
            <ul className="grid gap-3 md:grid-cols-2">{past.map((b) => <RentalRow key={b.id} b={b} today={today} />)}</ul>
          </>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <PageTitle sub="fits you lend out">
            my <span className="hl">listings</span>
          </PageTitle>
          <Button asChild variant="secondary" size="sm" className="mb-4">
            <Link href="/list">+ list a fit</Link>
          </Button>
        </div>
        {listings?.length ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {listings.map((o) => (
              <OutfitCard key={o.id} outfit={o} compact badge={!o.is_active && <span className="chip text-xs">paused</span>} />
            ))}
          </div>
        ) : (
          <Notice tone="lime">your wardrobe is earning ₹0 rn — list a fit 💸</Notice>
        )}
      </section>
    </div>
  );
}

function RentalRow({ b, today }: { b: Rental; today: string }) {
  const cancelled = b.status === "cancelled";
  return (
    <li className={`brutal-sm flex gap-3 rounded-xl p-3 ${cancelled ? "opacity-60" : ""}`}>
      {b.outfit && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={b.outfit.photo_url} alt="" className="size-20 shrink-0 rounded-lg border-2 border-black object-cover" />
      )}
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <Link href={`/outfit/${b.outfit_id}`} className="line-clamp-1 font-bold hover:underline">
          {b.outfit?.title.toLowerCase() ?? "a fit"}
        </Link>
        <p className={cancelled ? "line-through" : ""}>
          {b.start_date === b.end_date ? formatDate(b.start_date) : `${formatDate(b.start_date)} → ${formatDate(b.end_date)}`}
          {b.event_name && <span className="text-muted-foreground"> · {b.event_name}</span>}
        </p>
        <p className="font-mono text-xs">
          {inr(b.rent_total)} + {inr(b.deposit)} deposit
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip text-xs" data-on={!cancelled}>{b.status}</span>
          {!cancelled && <span className="text-xs text-muted-foreground">return by {formatDate(returnDate(b.end_date))}</span>}
          {canCancel(b, today) && <CancelButton bookingId={b.id} />}
        </div>
      </div>
    </li>
  );
}
