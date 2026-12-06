"use client";
import { useState } from "react";
import Link from "next/link";
import { OutfitCard } from "@/components/outfit-card";
import { RadarPanel } from "@/components/radar/radar-panel";
import { Button } from "@/components/ui/button";
import type { Outfit } from "@/lib/types";

type Pick = { outfit: Outfit; reason: string };

/** the 3 stylist picks as a horizontal swipe row */
export function PicksRow({ picks, from, to }: { picks: Pick[]; from: string; to: string }) {
  return (
    <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-1 pb-3 md:mx-0 md:px-1">
      {picks.map((p) => (
        <PickCard key={p.outfit.id} pick={p} from={from} to={to} />
      ))}
    </div>
  );
}

function PickCard({ pick, from, to }: { pick: Pick; from: string; to: string }) {
  const [radar, setRadar] = useState(false);
  const { outfit, reason } = pick;
  return (
    <div className="w-[78%] max-w-72 shrink-0 snap-start sm:w-64">
      <OutfitCard
        outfit={outfit}
        compact
        footer={
          <div className="space-y-2">
            <p className="line-clamp-2 text-sm font-medium">{reason}</p>
            <div className="flex gap-2">
              <Button asChild size="sm" className="flex-1">
                <Link href={`/outfit/${outfit.id}?book=1&from=${from}&to=${to}`}>book</Link>
              </Button>
              <Button size="sm" variant={radar ? "secondary" : "outline"} className="flex-1" aria-pressed={radar} onClick={() => setRadar((r) => !r)}>
                check radar
              </Button>
            </div>
          </div>
        }
      />
      {radar && (
        <div className="mt-3">
          <RadarPanel outfitId={outfit.id} start={from} end={to} />
        </div>
      )}
    </div>
  );
}
