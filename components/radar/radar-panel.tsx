"use client";
// owner: feat/radar. props are the contract.
import Link from "next/link";
import { useEffect, useEffectEvent, useState } from "react";
import { OutfitCard } from "@/components/outfit-card";
import { todayIn } from "@/lib/dates";
import { checkRadar, type RadarResult } from "./actions";
import { describeHit } from "./rules";

export type RadarPanelProps = {
  outfitId: string;
  start?: string;
  end?: string;
  /** booking sheet uses this to disable confirm on a high-severity hit */
  onResult?: (r: { blocking: boolean }) => void;
};

const HINT_KEY = "fitcheck:radar-friends-hint";
type Loaded = { key: string; r: RadarResult | null; hint: boolean };

export function RadarPanel({ outfitId, start, end, onResult }: RadarPanelProps) {
  const key = `${outfitId}|${start ?? ""}|${end ?? ""}`;
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [open, setOpen] = useState(false);
  const report = useEffectEvent((blocking: boolean) => onResult?.({ blocking }));

  useEffect(() => {
    let live = true;
    checkRadar({ outfitId, start, end })
      .then((r) => {
        if (!live) return;
        const hint = !r.has_friends && !localStorage.getItem(HINT_KEY);
        if (hint) localStorage.setItem(HINT_KEY, "1");
        setLoaded({ key, r, hint });
        report(r.hits.some((h) => h.severity === "high"));
      })
      .catch(() => {
        // radar is advisory; never block booking because it failed
        if (!live) return;
        setLoaded({ key, r: null, hint: false });
        report(false);
      });
    return () => {
      live = false;
    };
  }, [key, outfitId, start, end]);

  if (loaded?.key !== key) {
    return <div aria-busy className="h-14 animate-pulse rounded-xl border-2 border-black bg-muted" />;
  }
  const { r, hint } = loaded;
  if (!r) return null;
  if (!r.has_friends) {
    return hint ? (
      <p className="text-xs font-medium text-muted-foreground">
        psst — <Link href="/circle" className="underline">add friends</Link> to unlock repeat radar 📡
      </p>
    ) : null;
  }
  if (!r.hits.length) {
    return <p className="brutal-sm inline-block rounded-full px-3 py-1 text-xs font-bold">no repeats in your circle ✅</p>;
  }

  const today = todayIn();
  const [top, ...rest] = r.hits;
  const dates = start && end ? `?book=1&from=${start}&to=${end}` : "";

  return (
    <section aria-label="repeat radar" className="brutal space-y-3 rounded-2xl p-4">
      <div className="flex items-center gap-2">
        <span className="rounded-full border-2 border-black bg-lime px-2 py-0.5 text-xs font-bold">repeat radar 📡</span>
        {top.severity === "high" && <span className="text-xs font-bold">taken those days</span>}
      </div>
      <p className="font-bold leading-snug">{r.message}</p>
      <p className="text-sm font-medium">
        <span className="hl">{describeHit(top, today)}</span>
      </p>
      {rest.length > 0 && (
        <div className="text-sm">
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="font-semibold underline">
            {open ? "show less" : `+${rest.length} more`}
          </button>
          {open && (
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {rest.map((h, i) => (
                <li key={i}>{describeHit(h, today)}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {r.alternatives.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {r.alternatives.map(({ outfit, reason }) => (
            <OutfitCard
              key={outfit.id}
              outfit={outfit}
              compact
              footer={
                <div className="space-y-2">
                  <p className="line-clamp-2 text-xs text-muted-foreground">{reason}</p>
                  <Link href={`/outfit/${outfit.id}${dates}`} className="chip press w-full justify-center bg-lime">
                    swap →
                  </Link>
                </div>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
}
