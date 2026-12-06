"use client";
import { MapContainer, TileLayer, Circle } from "react-leaflet";

/** static map with a ~600m circle around the approximate spot — never a pin */
export default function MiniMapInner({ lat, lng }: { lat: number; lng: number }) {
  return (
    <MapContainer
      center={[lat, lng]}
      zoom={14}
      className="h-full w-full bg-muted"
      dragging={false}
      zoomControl={false}
      scrollWheelZoom={false}
      doubleClickZoom={false}
      touchZoom={false}
      boxZoom={false}
      keyboard={false}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <Circle center={[lat, lng]} radius={600} pathOptions={{ color: "#000", weight: 2, fillColor: "#d4ff00", fillOpacity: 0.45 }} />
    </MapContainer>
  );
}
