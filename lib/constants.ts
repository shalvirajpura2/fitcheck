// ahmedabad areas. we store area centre + jitter, never a real address.
export const AREAS: Record<string, [number, number]> = {
  Navrangpura: [23.0365, 72.5611],
  Bodakdev: [23.0395, 72.5066],
  Satellite: [23.03, 72.517],
  Vastrapur: [23.037, 72.529],
  "Prahlad Nagar": [23.012, 72.5108],
  Maninagar: [22.996, 72.602],
  Paldi: [23.01, 72.564],
  Thaltej: [23.05, 72.5],
  Bopal: [23.033, 72.465],
  Chandkheda: [23.11, 72.585],
};
export const AREA_NAMES = Object.keys(AREAS);
export const CITY_CENTER: [number, number] = [23.0225, 72.5714];
export const DEFAULT_TZ = "Asia/Kolkata";
export const MAX_RENTAL_DAYS = 7;

/** area centre jittered up to ~600m so pins never reveal a home */
export function jitter(area: string): { approx_lat: number; approx_lng: number } {
  const [lat, lng] = AREAS[area] ?? Object.values(AREAS)[0];
  const r = 0.0054 * Math.sqrt(Math.random()); // 0.0054deg lat ≈ 600m
  const t = Math.random() * 2 * Math.PI;
  return { approx_lat: lat + r * Math.cos(t), approx_lng: lng + (r * Math.sin(t)) / Math.cos((lat * Math.PI) / 180) };
}

export const inr = (n: number) => "₹" + n.toLocaleString("en-IN");
