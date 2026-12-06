// pure browse filter logic: url <-> filters, loosening, vibe ranking. no server imports so node:test can run it.
import { SIZES, CATEGORIES, OCCASIONS, type Size, type Category, type Occasion } from "../../lib/types.ts";
import { isDateStr } from "../../lib/dates.ts";

export type Filters = {
  sizes: Size[];
  max?: number;
  maxdep?: number;
  from?: string;
  to?: string;
  cats: Category[];
  occs: Occasion[];
  vibe?: string;
  /** size param was in the url (even "any"), so the vibe default size doesn't apply */
  sizeGiven?: boolean;
};

export type SearchParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const list = <T extends string>(v: string | undefined, allowed: readonly T[]) =>
  [...new Set((v ?? "").split(",").map((s) => s.trim()).filter((s): s is T => (allowed as readonly string[]).includes(s)))];
const posInt = (v: string | undefined) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

export function parseFilters(sp: SearchParams, today: string, usualSize?: Size | null): Filters {
  const size = one(sp.size);
  const f: Filters = {
    sizes: list(size, SIZES),
    max: posInt(one(sp.max)),
    maxdep: posInt(one(sp.maxdep)),
    cats: list(one(sp.cat), CATEGORIES),
    occs: list(one(sp.occ), OCCASIONS),
    vibe: one(sp.vibe) || undefined,
    sizeGiven: size !== undefined,
  };
  let from = isDateStr(one(sp.from)) ? one(sp.from) : undefined;
  let to = isDateStr(one(sp.to)) ? one(sp.to) : undefined;
  from ??= to;
  to ??= from;
  if (from && to) {
    if (to < from) [from, to] = [to, from];
    if (from < today) from = today;
    if (to < from) to = from;
    f.from = from;
    f.to = to;
  }
  if (f.vibe && !f.sizeGiven && usualSize) f.sizes = [usualSize];
  return f;
}

export function toQuery(f: Filters): string {
  const p = new URLSearchParams();
  if (f.vibe) p.set("vibe", f.vibe);
  if (f.sizes.length) p.set("size", f.sizes.join(","));
  else if (f.vibe) p.set("size", "any"); // keep "any size" from snapping back to usual_size
  if (f.max) p.set("max", String(f.max));
  if (f.maxdep) p.set("maxdep", String(f.maxdep));
  if (f.from && f.to) {
    p.set("from", f.from);
    p.set("to", f.to);
  }
  if (f.cats.length) p.set("cat", f.cats.join(","));
  if (f.occs.length) p.set("occ", f.occs.join(","));
  return p.toString();
}

export const hasFilters = (f: Filters) =>
  !!(f.sizes.length || f.max || f.maxdep || f.from || f.cats.length || f.occs.length);

/** drop the most restrictive filter: dates, then budget, then size, then category, then occasion */
export function loosen(f: Filters): Filters {
  if (f.from) return { ...f, from: undefined, to: undefined };
  if (f.max || f.maxdep) return { ...f, max: undefined, maxdep: undefined };
  if (f.sizes.length) return { ...f, sizes: [] };
  if (f.cats.length) return { ...f, cats: [] };
  return { ...f, occs: [] };
}

type Vibey = { id: string; category: string; style_tags: string[] };
const overlap = (a: Vibey, b: Vibey) => a.style_tags.filter((t) => b.style_tags.includes(t)).length;

/** same category + >=2 shared tags, most overlap first; falls back to same category when none match */
export function rankVibe<T extends Vibey>(target: Vibey, candidates: T[]): T[] {
  const same = candidates.filter((o) => o.id !== target.id && o.category === target.category);
  const scored = same.map((o) => ({ o, n: overlap(target, o) }));
  const close = scored.filter((s) => s.n >= 2).sort((a, b) => b.n - a.n).map((s) => s.o);
  return close.length ? close : same;
}
