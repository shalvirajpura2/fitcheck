"use client";
import dynamic from "next/dynamic";
import type { Pin } from "./leaflet-map";

// leaflet touches window on import, so it only loads in the browser
const LeafletMap = dynamic(() => import("./leaflet-map"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center bg-neutral-200 text-sm font-bold">loading map…</div>,
});

export function MapView({ pins }: { pins: Pin[] }) {
  return <LeafletMap pins={pins} />;
}
