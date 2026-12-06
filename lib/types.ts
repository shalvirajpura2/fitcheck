// shared domain types. mirror supabase/schema.sql — change both together.

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "free_size"] as const;
export type Size = (typeof SIZES)[number];

export const CATEGORIES = [
  "lehenga", "saree", "kurta_set", "sherwani", "indo_western",
  "dress", "co_ord", "suit", "jacket", "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const OCCASIONS = [
  "wedding", "sangeet", "mehendi", "navratri", "party",
  "festive", "college_fest", "formal", "date", "casual",
] as const;
export type Occasion = (typeof OCCASIONS)[number];

/** calendar date "YYYY-MM-DD" — never a Date object, never has a timezone */
export type DateStr = string;

export type Profile = {
  id: string;
  name: string;
  avatar_url: string | null;
  usual_size: Size | null;
  area: string | null;
  timezone: string;
  is_demo: boolean;
  demo_key: string | null;
  created_at: string;
};

export type Outfit = {
  id: string;
  owner_id: string;
  title: string;
  category: Category;
  occasions: Occasion[];
  size: Size;
  price_per_day: number;
  deposit: number;
  style_tags: string[];
  care_notes: string;
  photo_url: string;
  area: string;
  approx_lat: number;
  approx_lng: number;
  is_active: boolean;
  created_at: string;
};

export type Booking = {
  id: string;
  outfit_id: string;
  renter_id: string;
  start_date: DateStr;
  end_date: DateStr;
  event_name: string | null;
  rent_total: number;
  deposit: number;
  status: "confirmed" | "cancelled";
  created_at: string;
};

export type BusyRange = { outfit_id: string; start_date: DateStr; end_date: DateStr };

export const label = (s: string) => s.replace(/_/g, " ");
