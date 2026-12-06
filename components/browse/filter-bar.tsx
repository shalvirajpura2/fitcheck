"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { List, Map as MapIcon, X } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { CATEGORIES, OCCASIONS, SIZES, label } from "@/lib/types";
import { inr } from "@/lib/constants";
import { dateToStr, formatDate, strToLocalDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { hasFilters, toQuery, type Filters } from "./filters";

type Panel = "size" | "budget" | "dates" | "cat" | "occ";
const TITLES: Record<Panel, string> = { size: "size", budget: "budget", dates: "dates", cat: "category", occ: "occasion" };
const DEPOSITS = [1000, 2000, 3000, 5000, 10000];
const sizeLabel = (s: string) => (s === "free_size" ? "free size" : s);
const toggle = <T,>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x]);

/** sticky filter chips; every change goes to the url so back works and links are shareable */
export function FilterBar({ filters, today, className }: { filters: Filters; today: string; className?: string }) {
  const router = useRouter();
  const path = usePathname();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [draft, setDraft] = useState(filters);
  const qs = toQuery(filters);

  const open = (p: Panel) => {
    setDraft(filters);
    setPanel(p);
  };
  const go = (f: Filters) => {
    setPanel(null);
    const q = toQuery(f);
    router.push(q ? `${path}?${q}` : path);
  };

  const chips: { p: Panel; text: string; on: boolean }[] = [
    { p: "size", on: filters.sizes.length > 0, text: filters.sizes.length ? filters.sizes.map(sizeLabel).join(", ") : "size" },
    {
      p: "budget",
      on: !!(filters.max || filters.maxdep),
      text: filters.max ? `≤ ${inr(filters.max)}/day` : filters.maxdep ? `dep ≤ ${inr(filters.maxdep)}` : "budget",
    },
    {
      p: "dates",
      on: !!filters.from,
      text: filters.from && filters.to
        ? filters.from === filters.to ? formatDate(filters.from) : `${formatDate(filters.from, { day: "numeric", month: "short" })} – ${formatDate(filters.to, { day: "numeric", month: "short" })}`
        : "dates",
    },
    { p: "cat", on: filters.cats.length > 0, text: filters.cats.length ? filters.cats.map(label).join(", ") : "category" },
    { p: "occ", on: filters.occs.length > 0, text: filters.occs.length ? filters.occs.map(label).join(", ") : "occasion" },
  ];

  const isMap = path.startsWith("/map");
  return (
    <div className={cn("sticky top-0 z-[999] -mx-4 border-b-2 border-black bg-white px-4 py-2 md:top-16 md:-mx-6 md:px-6", className)}>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
        <Link href={(isMap ? "/" : "/map") + (qs ? `?${qs}` : "")} className="chip bg-black text-white">
          {isMap ? <List className="size-4" /> : <MapIcon className="size-4" />} {isMap ? "list" : "map"}
        </Link>
        {chips.map((c) => (
          <button key={c.p} type="button" className="chip" data-on={c.on} onClick={() => open(c.p)}>
            {c.text}
          </button>
        ))}
        {hasFilters(filters) && (
          <button type="button" className="chip" onClick={() => go({ sizes: [], cats: [], occs: [], vibe: filters.vibe })}>
            <X className="size-4" /> clear
          </button>
        )}
      </div>

      <Sheet open={panel !== null} onOpenChange={(o) => !o && setPanel(null)}>
        <SheetContent side="bottom" className="z-[1001] max-h-[85dvh] overflow-y-auto rounded-t-2xl border-t-2 border-black">
          <div className="mx-auto w-full max-w-lg">
            <SheetHeader>
              <SheetTitle className="text-xl font-bold">{panel && TITLES[panel]}</SheetTitle>
              <SheetDescription>{panel === "dates" ? "only fits free every day you pick" : "pick what works for you"}</SheetDescription>
            </SheetHeader>
            <div className="px-4 pb-2">
              {panel === "size" && (
                <ChipSet all={SIZES} on={draft.sizes} text={sizeLabel} onToggle={(s) => setDraft({ ...draft, sizes: toggle(draft.sizes, s) })} />
              )}
              {panel === "cat" && (
                <ChipSet all={CATEGORIES} on={draft.cats} text={label} onToggle={(c) => setDraft({ ...draft, cats: toggle(draft.cats, c) })} />
              )}
              {panel === "occ" && (
                <ChipSet all={OCCASIONS} on={draft.occs} text={label} onToggle={(o) => setDraft({ ...draft, occs: toggle(draft.occs, o) })} />
              )}
              {panel === "budget" && (
                <div className="space-y-5">
                  <label className="block space-y-2">
                    <span className="flex justify-between text-sm font-bold">
                      max per day <span className="font-mono">{draft.max ? inr(draft.max) : "any"}</span>
                    </span>
                    <input
                      type="range"
                      min={100}
                      max={3000}
                      step={50}
                      value={Math.min(3000, Math.max(100, draft.max ?? 3000))}
                      onChange={(e) => setDraft({ ...draft, max: Number(e.target.value) >= 3000 ? undefined : Number(e.target.value) })}
                      className="w-full accent-black"
                    />
                  </label>
                  <div className="space-y-2">
                    <span className="text-sm font-bold">max deposit</span>
                    <div className="flex flex-wrap gap-2">
                      {[undefined, ...DEPOSITS].map((d) => (
                        <button key={d ?? 0} type="button" className="chip font-mono" data-on={draft.maxdep === d} onClick={() => setDraft({ ...draft, maxdep: d })}>
                          {d ? inr(d) : "any"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {panel === "dates" && (
                <Calendar
                  mode="range"
                  className="mx-auto"
                  selected={draft.from ? { from: strToLocalDate(draft.from), to: draft.to ? strToLocalDate(draft.to) : undefined } : undefined}
                  defaultMonth={draft.from ? strToLocalDate(draft.from) : strToLocalDate(today)}
                  disabled={{ before: strToLocalDate(today) }}
                  onSelect={(r) => setDraft({ ...draft, from: r?.from && dateToStr(r.from), to: r?.to ? dateToStr(r.to) : r?.from && dateToStr(r.from) })}
                />
              )}
            </div>
            <div className="flex gap-2 p-4">
              <Button variant="outline" className="flex-1" onClick={() => go(clearPanel(draft, panel))}>
                reset
              </Button>
              <Button className="flex-[2]" onClick={() => go(draft)}>
                show fits
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function clearPanel(f: Filters, p: Panel | null): Filters {
  if (p === "size") return { ...f, sizes: [] };
  if (p === "budget") return { ...f, max: undefined, maxdep: undefined };
  if (p === "dates") return { ...f, from: undefined, to: undefined };
  if (p === "cat") return { ...f, cats: [] };
  if (p === "occ") return { ...f, occs: [] };
  return f;
}

function ChipSet<T extends string>({ all, on, text, onToggle }: { all: readonly T[]; on: T[]; text: (t: T) => string; onToggle: (t: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {all.map((t) => (
        <button key={t} type="button" className="chip" data-on={on.includes(t)} aria-pressed={on.includes(t)} onClick={() => onToggle(t)}>
          {text(t)}
        </button>
      ))}
    </div>
  );
}
