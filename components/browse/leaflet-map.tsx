"use client";
import { useState } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvent } from "react-leaflet";
import { LocateFixed, X } from "lucide-react";
import { toast } from "sonner";
import { CITY_CENTER, inr } from "@/lib/constants";
import type { Outfit } from "@/lib/types";

export type Pin = Pick<Outfit, "id" | "title" | "photo_url" | "size" | "area" | "price_per_day" | "approx_lat" | "approx_lng">;

// divIcon avoids leaflet's broken default marker images under bundlers
const pill = (price: number, on: boolean) =>
  L.divIcon({
    className: "",
    iconSize: [0, 0],
    html: `<span class="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border-2 border-black px-2 py-0.5 font-mono text-xs font-bold shadow-[2px_2px_0_0_#000] ${on ? "bg-black text-lime" : "bg-lime text-black"}">${inr(price)}</span>`,
  });

export default function LeafletMap({ pins }: { pins: Pin[] }) {
  const [sel, setSel] = useState<Pin | null>(null);
  const [tilesDown, setTilesDown] = useState(false);

  return (
    <div className="relative isolate h-full w-full bg-neutral-200">
      <MapContainer center={CITY_CENTER} zoom={12} className="h-full w-full bg-neutral-200" attributionControl>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          eventHandlers={{ tileerror: () => setTilesDown(true) }}
        />
        {pins.map((p) => (
          <Marker
            key={p.id}
            position={[p.approx_lat, p.approx_lng]}
            icon={pill(p.price_per_day, sel?.id === p.id)}
            zIndexOffset={sel?.id === p.id ? 1000 : 0}
            eventHandlers={{ click: () => setSel(p) }}
            title={p.title}
          />
        ))}
        <ClearOnMapClick onClear={() => setSel(null)} />
        <LocateButton />
      </MapContainer>

      {tilesDown && (
        <p className="brutal-sm absolute top-3 left-3 z-[1001] rounded-full px-3 py-1 text-xs font-bold">map tiles offline · try list view</p>
      )}

      {sel && (
        <div className="brutal fixed right-20 bottom-[calc(76px+env(safe-area-inset-bottom))] left-3 z-[1001] flex items-center gap-3 rounded-2xl p-2 md:right-4 md:bottom-4 md:left-auto md:w-96">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={sel.photo_url} alt={sel.title} className="size-20 shrink-0 rounded-xl border-2 border-black object-cover" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="line-clamp-1 font-bold leading-tight">{sel.title}</p>
            <p className="text-xs font-medium text-muted-foreground">
              <span className="font-mono font-bold text-black">{inr(sel.price_per_day)}/day</span> · {sel.size === "free_size" ? "free size" : sel.size} · {sel.area}
            </p>
            <Link href={`/outfit/${sel.id}`} className="chip bg-lime py-0.5 text-xs">
              view →
            </Link>
          </div>
          <button type="button" aria-label="close" onClick={() => setSel(null)} className="self-start p-1">
            <X className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function ClearOnMapClick({ onClear }: { onClear: () => void }) {
  useMapEvent("click", onClear);
  return null;
}

/** recentres on the user's position; the position is never stored or sent anywhere */
function LocateButton() {
  const map = useMap();
  return (
    <button
      type="button"
      className="chip absolute top-3 right-3 z-[1001] shadow-[2px_2px_0_0_#000]"
      onClick={(e) => {
        e.stopPropagation();
        if (!navigator.geolocation) return toast("location isn't available on this browser");
        navigator.geolocation.getCurrentPosition(
          (pos) => map.flyTo([pos.coords.latitude, pos.coords.longitude], 14),
          () => toast("couldn't get your location, check permissions"),
          { timeout: 10000 },
        );
      }}
    >
      <LocateFixed className="size-4" /> locate me
    </button>
  );
}
