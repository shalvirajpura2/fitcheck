import Link from "next/link";
import { Notice, OutfitCard, PageTitle } from "@/components/outfit-card";
import { Button } from "@/components/ui/button";
import { FilterBar } from "@/components/browse/filter-bar";
import { HeartButton } from "@/components/browse/heart-button";
import { hasFilters, loosen, toQuery } from "@/components/browse/filters";
import { loadBrowse } from "@/components/browse/load";
import { label } from "@/lib/types";

export default async function BrowsePage({ searchParams }: PageProps<"/">) {
  const { today, filters, vibe, outfits, hearted } = await loadBrowse(await searchParams);
  const looser = toQuery(loosen(filters));
  const n = outfits.length;
  const fits = `${n} fit${n === 1 ? "" : "s"}`;

  return (
    <>
      {vibe ? (
        <PageTitle sub={`${fits} · ${label(vibe.category)} with the same energy, zero repeat`}>
          same <span className="hl">vibe</span> as {vibe.title.toLowerCase()}
        </PageTitle>
      ) : (
        <PageTitle sub={`${fits} near you in ahmedabad`}>
          browse <span className="hl">fits</span>
        </PageTitle>
      )}
      <FilterBar filters={filters} today={today} />

      {n === 0 ? (
        <div className="mt-6 space-y-3">
          <Notice tone="lime">nothing matches rn 😭 {hasFilters(filters) ? "loosen a filter and try again" : "check back soon"}</Notice>
          {hasFilters(filters) && (
            <Button asChild variant="outline">
              <Link href={looser ? `/?${looser}` : "/"}>loosen filters</Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 xl:grid-cols-4">
          {outfits.map((o) => (
            <OutfitCard key={o.id} outfit={o} badge={<HeartButton outfitId={o.id} initial={hearted.has(o.id)} />} />
          ))}
        </div>
      )}
    </>
  );
}
