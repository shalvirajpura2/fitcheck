import Link from "next/link";
import { Notice } from "@/components/outfit-card";
import { FilterBar } from "@/components/browse/filter-bar";
import { MapView } from "@/components/browse/map-view";
import { hasFilters, loosen, toQuery } from "@/components/browse/filters";
import { loadBrowse } from "@/components/browse/load";

export default async function MapPage({ searchParams }: PageProps<"/map">) {
  const { today, filters, outfits } = await loadBrowse(await searchParams);
  const pins = outfits.map(({ id, title, photo_url, size, area, price_per_day, approx_lat, approx_lng }) => ({
    id, title, photo_url, size, area, price_per_day, approx_lat, approx_lng,
  }));
  const looser = toQuery(loosen(filters));

  return (
    <>
      <h1 className="sr-only">map of fits</h1>
      <FilterBar filters={filters} today={today} className="fixed inset-x-0 top-0 mx-0 md:top-[66px] md:mx-0" />
      {/* full height between the filter bar (54px) and the nav: 64px tab bar on phones, 66px top bar on desktop */}
      <div className="fixed inset-x-0 top-[54px] bottom-[calc(64px+env(safe-area-inset-bottom))] z-0 md:top-[120px] md:bottom-0">
        <MapView pins={pins} />
      </div>
      {pins.length === 0 && (
        <div className="fixed inset-x-3 top-[70px] z-[999] mx-auto max-w-md space-y-2 md:top-[136px]">
          <Notice tone="lime">
            nothing on the map rn 😭{" "}
            {hasFilters(filters) && (
              <Link href={looser ? `/map?${looser}` : "/map"} className="underline underline-offset-2">
                loosen filters
              </Link>
            )}
          </Notice>
        </div>
      )}
    </>
  );
}
