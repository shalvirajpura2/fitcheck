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

// photos: free unsplash images (unsplash license), titled to match what each photo shows.
// some are shared with the static rent page in public/fitcheck-ui.
const U = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&h=1000&q=75`;
type Seed = [owner: string, title: string, category: string, size: string, price: number, deposit: number, occasions: string[], tags: string[], area: string, care: string, photo: string];
const OUTFITS: Seed[] = [
  ["meera", "Mirror-work navratri chaniya choli", "lehenga", "S", 450, 1500, ["navratri", "festive"], ["mirror-work", "colourful", "traditional"], "Paldi", "Dry clean. Store flat so mirrors don't crack.", U("1605029271330-95970e826af3")],
  ["riya", "Green silk saree with pink blouse", "saree", "free_size", 300, 1000, ["mehendi", "sangeet", "festive"], ["green", "silk", "minimal"], "Navrangpura", "Dry clean. Low-heat iron with a cloth on top.", U("1771654805161-442c6aab7b55")],
  ["nb_tara", "Pink festive kurta set", "kurta_set", "M", 550, 2000, ["sangeet", "wedding", "festive"], ["pastel", "festive", "classic"], "Bodakdev", "Gentle hand wash cold. Dry in shade.", U("1774438025056-daad282cd7ac")],
  ["kabir", "Grey check blazer suit", "suit", "L", 800, 3000, ["wedding", "formal"], ["classic", "monochrome", "sharp"], "Satellite", "Dry clean. Hang on a wide shoulder hanger.", U("1593030089683-a9841767a610")],
  ["nb_vihaan", "Black faux-leather biker jacket", "jacket", "L", 350, 1500, ["party", "date", "casual"], ["monochrome", "leather", "street"], "Thaltej", "Wipe clean. Never machine wash.", U("1551028719-00167b16eac5")],
  ["isha", "Pink net bridal lehenga", "lehenga", "S", 1200, 4000, ["wedding", "sangeet"], ["pink", "net", "bridal"], "Vastrapur", "Dry clean only. Store in a muslin bag.", U("1732508529169-8f825220e13a")],
  ["zoya", "Cream embroidered silk sherwani", "sherwani", "M", 1000, 3500, ["wedding", "sangeet"], ["cream", "embroidered", "regal"], "Prahlad Nagar", "Dry clean only. Keep away from perfume.", U("1756376748107-12c98ec6b969")],
  ["nb_ananya", "White sherwani with red dupatta", "sherwani", "L", 1500, 5000, ["wedding", "sangeet", "festive"], ["ivory", "embroidered", "regal"], "Maninagar", "Dry clean only. Dupatta separately.", U("1760080838961-4208536db385")],
  ["dev", "Light blue cotton kurta", "kurta_set", "M", 250, 800, ["mehendi", "sangeet", "festive"], ["pastel", "cotton", "minimal"], "Chandkheda", "Machine wash cold, dry in shade.", U("1744208525808-66c60e0ea68c")],
  ["meera", "Mustard hoodie and jogger co-ord", "co_ord", "M", 320, 1000, ["college_fest", "party", "casual"], ["mustard", "comfy", "street"], "Bopal", "Machine wash cold, inside out.", U("1515886657613-9f3515b0c78f")],
  ["zoya", "Black satin slip dress", "dress", "S", 500, 1800, ["party", "date"], ["monochrome", "satin", "minimal"], "Vastrapur", "Hand wash cold, hang dry.", U("1750064161409-5cc34e5f7367")],
  ["arjun", "Light denim jacket and jeans fit", "jacket", "L", 150, 600, ["casual", "college_fest"], ["denim", "oversized", "street"], "Navrangpura", "Machine wash inside out.", U("1675442141177-b99b70652416")],
  ["nb_tara", "Red bridal lehenga with gold work", "lehenga", "M", 900, 3500, ["wedding", "festive"], ["red", "embroidered", "traditional"], "Paldi", "Dry clean only. Fold in muslin.", U("1722952908681-944d47e45853")],
  ["neel", "Navy satin midi dress", "dress", "M", 600, 2000, ["party", "date", "formal"], ["navy", "satin", "elegant"], "Satellite", "Hand wash cold. Steam, don't iron.", U("1704775991534-563c1d548f88")],
  ["isha", "Rust satin bomber jacket", "jacket", "S", 390, 1400, ["party", "college_fest", "casual"], ["rust", "satin", "street"], "Bodakdev", "Hand wash cold.", U("1591047139829-d91aecb6caea")],
  ["riya", "Maroon velvet lehenga", "lehenga", "L", 1100, 4000, ["wedding", "sangeet"], ["maroon", "velvet", "embroidered"], "Thaltej", "Dry clean. Steam only, never press velvet.", U("1697347815876-924f6a358ee2")],
  ["dev", "Powder-blue longline coat", "jacket", "M", 380, 1300, ["date", "formal", "casual"], ["pastel", "longline", "classic"], "Maninagar", "Dry clean recommended.", U("1539109136881-3be0616acf4b")],
  ["nb_ananya", "Red and gold bridal lehenga", "lehenga", "M", 1300, 4500, ["wedding"], ["red", "gold", "bridal"], "Chandkheda", "Dry clean only. Colours may bleed, never soak.", U("1762201698238-bf412e297016")],
  ["arjun", "Denim jacket and jeans set", "co_ord", "L", 250, 900, ["casual", "college_fest"], ["denim", "classic", "street"], "Prahlad Nagar", "Machine wash cold, separately.", U("1708523842501-1619478cea1f")],
  ["neel", "Volt training sneakers", "other", "free_size", 260, 1200, ["college_fest", "casual", "party"], ["neon", "sporty", "street"], "Bopal", "Wipe clean. Air dry, no machine.", U("1606107557195-0e29a4b5b4aa")],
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
  const rows = OUTFITS.map(([owner, title, category, size, price, deposit, occasions, tags, area, care, photo], i) => ({
    owner_id: ids[owner], title, category, size, price_per_day: price, deposit, occasions, style_tags: tags,
    care_notes: care, area, ...jitter(area),
    photo_url: photo,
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
