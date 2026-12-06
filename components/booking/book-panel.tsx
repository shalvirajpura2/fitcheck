"use client";
import { useState, useSyncExternalStore, useTransition } from "react";
import Link from "next/link";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadarPanel } from "@/components/radar/radar-panel";
import { dateToStr, formatDate, returnDate, strToLocalDate } from "@/lib/dates";
import { MAX_RENTAL_DAYS, inr } from "@/lib/constants";
import type { BusyRange, Outfit } from "@/lib/types";
import { EVENT_NAME_MAX, quote, rangeError } from "./booking-logic";
import { bookOutfit, type BookResult } from "./actions";
import { busyClass, busyMatchers } from "./availability";
import { Confetti } from "./confetti";

type Range = { start: string; end: string };
type Booked = Extract<BookResult, { ok: true }>["booking"];

const MD = "(min-width: 768px)";
function useDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(MD);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(MD).matches,
    () => false,
  );
}

const fmtRange = (r: Range) => (r.start === r.end ? formatDate(r.start) : `${formatDate(r.start)} → ${formatDate(r.end)}`);

/** sticky book bar + booking sheet (dialog on md+). `initial` comes from a validated ?book=1 deep link. */
export function BookPanel({
  outfit,
  busy: serverBusy,
  today,
  initial,
  initialOpen,
}: {
  outfit: Pick<Outfit, "id" | "title" | "price_per_day" | "deposit">;
  busy: BusyRange[];
  today: string;
  initial: Range | null;
  initialOpen: boolean;
}) {
  const desktop = useDesktop();
  const [open, setOpen] = useState(initialOpen);
  const [range, setRange] = useState<Range | null>(initial);
  const [eventName, setEventName] = useState("");
  const [blocking, setBlocking] = useState(false);
  const [freshBusy, setFreshBusy] = useState<BusyRange[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [booked, setBooked] = useState<Booked | null>(null);
  const [pending, start] = useTransition();

  const busy = freshBusy ?? serverBusy;
  const invalid = range ? rangeError(range.start, range.end, busy, today) : "pick your dates first";
  const q = range && !invalid ? quote(outfit.price_per_day, outfit.deposit, range.start, range.end) : null;
  const t = strToLocalDate(today);

  function pick(r: { from?: Date; to?: Date } | undefined) {
    setError(null);
    setBlocking(false);
    setRange(r?.from ? { start: dateToStr(r.from), end: dateToStr(r.to ?? r.from) } : null);
  }

  function confirm() {
    if (!range || invalid || blocking) return;
    start(async () => {
      const res = await bookOutfit({ outfitId: outfit.id, start: range.start, end: range.end, eventName });
      if (res.ok) return setBooked(res.booking);
      setError(res.message);
      if (res.busy) {
        setFreshBusy(res.busy);
        if (rangeError(range.start, range.end, res.busy, today)) setRange(null);
      }
    });
  }

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (!o && booked) {
      // fresh start next time; the page already re-rendered with the new busy dates
      setBooked(null);
      setRange(null);
      setFreshBusy(null);
      setEventName("");
    }
  }

  const body = booked ? (
    <div className="relative space-y-4 p-4 text-center md:p-0">
      <Confetti />
      <p className="text-4xl font-bold">
        <span className="hl">booked</span> ✨
      </p>
      <p className="font-semibold">{fmtRange({ start: booked.start_date, end: booked.end_date })}</p>
      {booked.event_name && <p className="text-sm text-muted-foreground">for {booked.event_name}</p>}
      <div className="brutal-sm space-y-1 rounded-xl p-3 text-left text-sm">
        <Row k="rent" v={inr(booked.rent_total)} />
        <Row k="deposit (refundable)" v={inr(booked.deposit)} />
        <Row k="pay at handover" v={inr(booked.rent_total + booked.deposit)} bold />
        <p className="pt-1 font-semibold">return by {formatDate(returnDate(booked.end_date))}</p>
      </div>
      <Button asChild variant="secondary" className="w-full">
        <Link href="/me">see my rentals</Link>
      </Button>
    </div>
  ) : (
    <div className="space-y-4 overflow-y-auto px-4 pb-4 md:px-0 md:pb-0">
      <Calendar
        mode="range"
        className="brutal-sm mx-auto rounded-xl [--cell-size:--spacing(9)]"
        selected={range ? { from: strToLocalDate(range.start), to: strToLocalDate(range.end) } : undefined}
        onSelect={pick}
        defaultMonth={range ? strToLocalDate(range.start) : t}
        startMonth={t}
        disabled={[{ before: t }, ...busyMatchers(busy)]}
        excludeDisabled
        max={MAX_RENTAL_DAYS - 1}
        modifiers={{ busy: busyMatchers(busy) }}
        modifiersClassNames={{ busy: busyClass }}
      />
      <p className="text-center text-xs text-muted-foreground">struck-through = already booked · max {MAX_RENTAL_DAYS} days</p>

      <div className="space-y-1.5">
        <Label htmlFor="event">what&apos;s the event? (optional)</Label>
        <Input
          id="event"
          value={eventName}
          maxLength={EVENT_NAME_MAX}
          placeholder="cousin's sangeet"
          onChange={(e) => setEventName(e.target.value)}
          className="h-10 border-2 border-black"
        />
      </div>

      {range && q && (
        <div className="brutal-sm space-y-1 rounded-xl p-3 text-sm">
          <p className="font-semibold">{fmtRange(range)}</p>
          <Row k={`${inr(outfit.price_per_day)} × ${q.days} day${q.days > 1 ? "s" : ""}`} v={inr(q.rent_total)} />
          <Row k="deposit (refundable)" v={inr(q.deposit)} />
          <p className="pt-1 font-semibold">
            pay at handover: <span className="font-mono">{inr(q.pay_at_handover)}</span>{" "}
            <span className="font-normal text-muted-foreground">({inr(q.deposit)} refundable)</span>
          </p>
          <p className="font-semibold">return by {formatDate(q.return_by)}</p>
        </div>
      )}

      {range && q && (
        <RadarPanel key={`${range.start}_${range.end}`} outfitId={outfit.id} start={range.start} end={range.end} onResult={(r) => setBlocking(r.blocking)} />
      )}

      {error && <p className="brutal-sm rounded-xl bg-lime p-3 text-sm font-semibold" role="alert">{error}</p>}
      {blocking && <p className="text-sm font-semibold">a friend is wearing this on those dates — pick other dates or another fit 👀</p>}

      <Button className="w-full" size="lg" disabled={!q || blocking || pending} onClick={confirm}>
        {pending ? "booking…" : q ? `confirm · ${inr(q.pay_at_handover)}` : (invalid ?? "pick your dates")}
      </Button>
    </div>
  );

  const title = booked ? "you're set" : `book ${outfit.title.toLowerCase()}`;
  const desc = booked ? "see you at the handover" : "no payment now — pay at handover";

  return (
    <>
      <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-[999] flex items-center gap-3 border-t-2 border-black bg-white p-3 pr-20 md:static md:border-0 md:p-0">
        <Button size="lg" variant="secondary" className="flex-1 md:w-full" onClick={() => setOpen(true)}>
          book it · <span className="font-mono">{inr(outfit.price_per_day)}/day</span>
        </Button>
      </div>

      {desktop ? (
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent className="brutal z-[1001] max-h-[90vh] overflow-y-auto rounded-2xl ring-0 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">{title}</DialogTitle>
              <DialogDescription>{desc}</DialogDescription>
            </DialogHeader>
            {body}
          </DialogContent>
        </Dialog>
      ) : (
        <Sheet open={open} onOpenChange={onOpenChange}>
          <SheetContent side="bottom" className="z-[1001] max-h-[92dvh] rounded-t-2xl border-t-2 border-black pb-[env(safe-area-inset-bottom)]">
            <SheetHeader className="pb-0">
              <SheetTitle className="pr-8 text-xl font-bold">{title}</SheetTitle>
              <SheetDescription>{desc}</SheetDescription>
            </SheetHeader>
            {body}
          </SheetContent>
        </Sheet>
      )}
    </>
  );
}

function Row({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <p className={`flex justify-between gap-3 ${bold ? "font-bold" : ""}`}>
      <span>{k}</span>
      <span className="font-mono">{v}</span>
    </p>
  );
}
