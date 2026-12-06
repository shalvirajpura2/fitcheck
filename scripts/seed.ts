// npm run seed — resets and loads demo data. needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_USER_PASSWORD.
// safe to re-run: wipes outfits/bookings/hearts/friendships of demo users, keeps the auth users.
import { createClient } from "@supabase/supabase-js";
import { jitter } from "../lib/constants.ts";
import { todayIn, addDays } from "../lib/dates.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEMO_USER_PASSWORD;
if (!url || !key || !password) {
  console.error("missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or DEMO_USER_PASSWORD in .env.local");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

const PEOPLE = [
  ["aarav", "Aarav", "M", "Navrangpura"],
  ["riya", "Riya", "S", "Navrangpura"],
  ["kabir", "Kabir", "L", "Satellite"],
  ["isha", "Isha", "S", "Vastrapur"],
  ["dev", "Dev", "XL", "Chandkheda"],
  ["meera", "Meera", "M", "Paldi"],
  ["arjun", "Arjun", "M", "Prahlad Nagar"],
  ["zoya", "Zoya", "S", "Bodakdev"],
  ["neel", "Neel", "M", "Bopal"],
  ["nb_tara", "Tara", "M", "Bodakdev"],
  ["nb_vihaan", "Vihaan", "L", "Thaltej"],
  ["nb_ananya", "Ananya", "S", "Maninagar"],
] as const;

type Seed = [owner: string, title: string, category: string, size: string, price: number, deposit: number, occasions: string[], tags: string[], area: string, care: string];
const OUTFITS: Seed[] = [
  ["meera", "Mirror-work chaniya choli", "lehenga", "S", 450, 1500, ["navratri", "festive"], ["mirror-work", "colourful", "traditional"], "Paldi", "Dry clean. Store flat so mirrors don't crack."],
  ["riya", "Mint chikankari kurta set", "kurta_set", "M", 300, 1000, ["mehendi", "sangeet", "festive"], ["pastel", "chikankari", "minimal"], "Navrangpura", "Gentle hand wash cold. Steam, don't iron on embroidery."],
  ["nb_tara", "Blush sequin kurta-jacket set", "kurta_set", "M", 550, 2000, ["sangeet", "wedding", "party"], ["pastel", "sequin", "glam"], "Bodakdev", "Dry clean only. Turn inside out to store."],
  ["kabir", "Black bandhgala", "suit", "L", 800, 3000, ["wedding", "formal"], ["classic", "monochrome", "sharp"], "Satellite", "Dry clean. Hang on a wide shoulder hanger."],
  ["nb_vihaan", "Ivory sherwani with gold thread", "sherwani", "L", 1500, 5000, ["wedding"], ["ivory", "embroidered", "regal"], "Thaltej", "Dry clean only. Keep away from perfume."],
  ["isha", "Lilac organza saree", "saree", "free_size", 600, 2000, ["sangeet", "wedding", "festive"], ["pastel", "sheer", "elegant"], "Vastrapur", "Dry clean. Low-heat iron with a cloth on top."],
  ["zoya", "Emerald velvet bandhgala", "indo_western", "M", 1000, 3500, ["sangeet", "wedding", "party"], ["jewel-tone", "velvet", "glam"], "Prahlad Nagar", "Dry clean. Steam only, never press velvet."],
  ["nb_ananya", "Maroon velvet indo-western set", "indo_western", "S", 900, 3000, ["sangeet", "wedding", "festive"], ["jewel-tone", "velvet", "festive"], "Maninagar", "Dry clean. Steam only."],
  ["dev", "Sunshine yellow kurta set", "kurta_set", "M", 250, 800, ["mehendi", "sangeet", "festive"], ["bright", "cotton", "minimal"], "Chandkheda", "Machine wash cold, dry in shade."],
  ["meera", "Pastel printed co-ord", "co_ord", "M", 350, 1200, ["sangeet", "party", "college_fest"], ["pastel", "printed", "breezy"], "Bopal", "Hand wash cold."],
  ["zoya", "Black satin slip dress", "dress", "S", 500, 1800, ["party", "date"], ["monochrome", "satin", "minimal"], "Vastrapur", "Hand wash cold, hang dry."],
  ["arjun", "Denim oversized jacket", "jacket", "L", 150, 600, ["casual", "college_fest"], ["denim", "oversized", "street"], "Navrangpura", "Machine wash inside out."],
  ["nb_tara", "Red banarasi silk saree", "saree", "free_size", 900, 3500, ["wedding", "festive"], ["red", "silk", "traditional"], "Paldi", "Dry clean only. Fold in muslin."],
  ["neel", "Grey pinstripe suit", "suit", "M", 1000, 4000, ["formal", "wedding"], ["classic", "sharp", "monochrome"], "Satellite", "Dry clean. Hang immediately after wearing."],
  ["isha", "Neon co-ord set", "co_ord", "S", 400, 1200, ["party", "college_fest"], ["neon", "bold", "street"], "Bodakdev", "Machine wash cold, separately."],
  ["riya", "Peach anarkali", "kurta_set", "L", 550, 1800, ["mehendi", "festive", "sangeet"], ["pastel", "flowy", "traditional"], "Thaltej", "Dry clean recommended."],
  ["dev", "Navy nehru jacket set", "indo_western", "XL", 700, 2500, ["wedding", "festive", "sangeet"], ["classic", "embroidered", "sharp"], "Maninagar", "Dry clean only."],
  ["nb_ananya", "Bandhani lehenga", "lehenga", "M", 800, 2800, ["navratri", "festive"], ["colourful", "bandhani", "traditional"], "Chandkheda", "Dry clean. Colours may bleed, never soak."],
  ["arjun", "White kurta with mirror jacket", "indo_western", "M", 450, 1500, ["navratri", "sangeet", "festive"], ["mirror-work", "white", "festive"], "Prahlad Nagar", "Kurta machine wash; jacket dry clean."],
  ["neel", "Lime party blazer", "jacket", "M", 600, 2000, ["party", "date", "formal"], ["bold", "sharp", "statement"], "Bopal", "Dry clean. Steam out creases."],
];

const FRIENDS: [string, string][] = [
  ...["riya", "kabir", "isha", "dev", "meera", "arjun", "zoya", "neel"].map((f) => ["aarav", f] as [string, string]),
  ["riya", "kabir"], ["riya", "isha"], ["kabir", "dev"], ["meera", "zoya"], ["arjun", "neel"],
];

const T = todayIn("Asia/Kolkata");
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
// [renter, outfit #, start offset, end offset, event, created hours ago]
const BOOKINGS: [string, number, number, number, string, number][] = [
  ["riya", 3, -21, -20, "cousin's sangeet", 24 * 25], // radar: recently worn
  ["kabir", 7, 14, 15, "dev's brother's sangeet", 5], // radar: same outfit, same date / upcoming
  ["isha", 8, 14, 14, "sangeet night", 30], // radar: same vibe, same date
  ["dev", 4, -10, -9, "office party", 24 * 12],
  ["meera", 13, -5, -4, "family wedding", 24 * 6],
  ["arjun", 11, 3, 4, "birthday dinner", 2],
  ["zoya", 2, 7, 7, "mehendi", 20],
  ["neel", 5, -29, -28, "reception", 24 * 29],
  ["aarav", 12, -40, -39, "college fest", 24 * 41],
];
const HEARTS: [string, number, number][] = [
  ["isha", 6, 3], ["riya", 20, 8], ["kabir", 14, 26], ["meera", 18, 50], ["zoya", 16, 70], ["dev", 10, 90],
];

async function main() {
  // 1. users + profiles
  const { data: list, error: listErr } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (listErr) throw listErr;
  const ids: Record<string, string> = {};
  for (const [k, name, size, area] of PEOPLE) {
    const email = `${k}@demo.fitcheck.local`;
    let user = list.users.find((u) => u.email === email);
    if (!user) {
      const { data, error } = await db.auth.admin.createUser({
        email, password, email_confirm: true,
        user_metadata: { full_name: name, is_demo: true, demo_key: k },
      });
      if (error) throw error;
      user = data.user;
    } else {
      await db.auth.admin.updateUserById(user.id, { password });
    }
    ids[k] = user.id;
    const { error } = await db.from("profiles").upsert({
      id: user.id, name, usual_size: size, area, is_demo: true, demo_key: k, avatar_url: `/seed/avatars/${k}.svg`,
    });
    if (error) throw error;
  }
  const all = Object.values(ids);

  // 2. wipe previous demo data
  await db.from("outfits").delete().in("owner_id", all); // cascades bookings + hearts on them
  await db.from("bookings").delete().in("renter_id", all);
  await db.from("hearts").delete().in("user_id", all);
  await db.from("friendships").delete().in("user_id", all).in("friend_id", all); // keep real users' auto-friends

  // 3. friendships (both directions)
  const fr = FRIENDS.flatMap(([a, b]) => [{ user_id: ids[a], friend_id: ids[b] }, { user_id: ids[b], friend_id: ids[a] }]);
  check(await db.from("friendships").insert(fr), "friendships");

  // 4. outfits
  const rows = OUTFITS.map(([owner, title, category, size, price, deposit, occasions, tags, area, care], i) => ({
    owner_id: ids[owner], title, category, size, price_per_day: price, deposit, occasions, style_tags: tags,
    care_notes: care, area, ...jitter(area),
    photo_url: `/seed/outfit-${String(i + 1).padStart(2, "0")}.svg`,
    created_at: hoursAgo(24 * (OUTFITS.length - i)),
  }));
  const { data: outfits, error: oErr } = await db.from("outfits").insert(rows).select("id");
  if (oErr) throw oErr;
  const oid = (n: number) => outfits![n - 1].id;

  // 5. bookings + hearts
  check(await db.from("bookings").insert(BOOKINGS.map(([r, n, s, e, ev, h]) => ({
    renter_id: ids[r], outfit_id: oid(n), start_date: addDays(T, s), end_date: addDays(T, e), event_name: ev, created_at: hoursAgo(h),
  }))), "bookings");
  check(await db.from("hearts").insert(HEARTS.map(([u, n, h]) => ({ user_id: ids[u], outfit_id: oid(n), created_at: hoursAgo(h) }))), "hearts");

  console.log(`seeded ${PEOPLE.length} users, ${outfits!.length} outfits, ${BOOKINGS.length} bookings, ${fr.length / 2} friendships (today ${T} IST)`);
}

function check(res: { error: unknown }, what: string) {
  if (res.error) throw new Error(`${what}: ${JSON.stringify(res.error)}`);
}

main().catch((e) => {
  console.error("seed failed:", e.message ?? e);
  process.exit(1);
});
