"use client";
import dynamic from "next/dynamic";

// leaflet touches window, so it only loads in the browser
export const MiniMap = dynamic(() => import("./mini-map-inner"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-muted" />,
});
