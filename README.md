# fit check

**never repeat a fit.**

a peer-to-peer outfit rental web app for gen z in ahmedabad. list the outfits sitting in your wardrobe, rent your friends' and neighbours' outfits for an event, and get a heads-up before you turn up in the same fit as someone in your circle.

prices are in INR (whole rupees). there are no payments in the app and no real addresses: you pay and hand over in person, at a public spot.

![fit check on a phone: ai stylist picks, outfit page with radar, browse grid](docs/screenshots/360-08-stylist.png)

---

## what it does

| # | feature | where | how |
|---|---------|-------|-----|
| 1 | **photo to listing** | `/list` | snap or upload a photo. Gemini vision reads it and pre-fills the listing (title, category, size guess, occasions, ₹/day, deposit, 3 style tags, care notes). you edit and publish. if the AI is down, you get the same form empty, so listing never depends on the AI. |
| 2 | **map and browse** | `/`, `/map` | a photo grid and a Leaflet map of Ahmedabad with price-pill pins. filter by size, budget (max ₹/day and max deposit), dates (only outfits free on every day of the range), category and occasion. filters live in the URL, so links are shareable. |
| 3 | **AI stylist** | `/stylist` | chat like *"cousin's sangeet on 20 dec, i'm M, under 600"*. it asks for whatever is missing (event, date, size, budget), then returns **3 picks with a one-line reason each**, all free on your date. |
| 4 | **repeat radar** | outfit page, stylist picks, booking sheet | checks your friends' bookings: same outfit on the same date, same outfit worn in the last 180 days, same outfit booked for later, or the same vibe on the same date. warns you by name and suggests 2 alternatives. |
| 5 | **circle feed** | `/circle` | what your friends are renting, have rented and have hearted. **rent the same vibe** opens browse with outfits that share at least 2 style tags and the same category, never the exact outfit. |
| 6 | **booking** | `/outfit/[id]`, `/me` | a range calendar with busy dates struck through (max 7 days). shows the rent total, refundable deposit and return date (the day after your last day). appears in *me → my rentals*, cancellable until the start date. |

---

## screenshots

all at 360px (phone), taken from the running app with the seed data. more in [`docs/screenshots/`](docs/screenshots/).

| browse | ai stylist | outfit page |
|---|---|---|
| ![browse](docs/screenshots/360-02-browse.png) | ![stylist](docs/screenshots/360-08-stylist.png) | ![outfit](docs/screenshots/360-05-outfit-radar.png) |
| **map** | **circle feed** | **list a fit** |
| ![map](docs/screenshots/360-04-map.png) | ![circle](docs/screenshots/360-09-circle.png) | ![list](docs/screenshots/360-11-list.png) |

---

## how it fits together

drawn with Excalidraw. the `.excalidraw` files next to each image open in [excalidraw.com](https://excalidraw.com) (menu → open) if you want to edit them.

### architecture

![architecture: browser pages call server actions, which call lib/ai.ts (Gemini) and Supabase; the map loads OpenStreetMap tiles directly](docs/diagrams/architecture.svg)

- every page is a Next.js 16 app router page. all reads and writes go through **server actions**, which talk to Supabase **as the signed-in user**, so row level security (RLS) decides what they can see.
- `proxy.ts` runs on every request: it refreshes the Supabase session cookie and sends signed-out users to `/login`.
- every Gemini call goes through **one helper, `lib/ai.ts` → `askJson()`**. it is the only file that reads `GEMINI_API_KEY`.
- the map tiles come straight from OpenStreetMap through Leaflet. no maps API key.

source: [`docs/diagrams/architecture.excalidraw`](docs/diagrams/architecture.excalidraw)

### the demo flow

![demo flow: list a fit, see it on the map, ask the stylist, repeat radar, book, circle feed](docs/diagrams/demo-flow.svg)

source: [`docs/diagrams/demo-flow.excalidraw`](docs/diagrams/demo-flow.excalidraw)

### data model

![data model: profiles, outfits, bookings, friendships, hearts and the outfit_busy_dates view](docs/diagrams/data-model.svg)

- **bookings** can't overlap: a Postgres exclusion constraint on `(outfit_id, daterange(start_date, end_date, '[]'))` for confirmed rows rejects a second overlapping booking, even if two people book at the same moment. the app turns that error (`23P01`) into *"someone just grabbed those dates 😭"*.
- **totals are computed by the database.** a trigger sets `rent_total = price_per_day × days` and copies the deposit from the outfit, so nothing the browser sends can change the price.
- **friendships** are stored in both directions. **hearts** feed the circle.
- **`outfit_busy_dates`** is a view of confirmed date ranges with no renter id. anyone can see that an outfit is busy, but only friends (through RLS) can see who booked it.
- a new Google user automatically gets a profile and three demo friends (Riya, Kabir, Isha), so the circle and radar have data from the first login.

source: [`docs/diagrams/data-model.excalidraw`](docs/diagrams/data-model.excalidraw)

---

## tech stack

everything runs on free tiers. no card needed.

| part | what |
|------|------|
| app | Next.js 16 (app router, server actions), React 19, TypeScript |
| ui | Tailwind CSS 4, shadcn/ui (radix), lucide icons, sonner toasts, react-day-picker |
| AI | Google Gemini through `@google/genai` (free AI Studio key). responses checked with zod 4 |
| database, auth, files | Supabase: Postgres with RLS, Auth (Google OAuth + email/password demo users), Storage bucket `outfit-photos` |
| map | Leaflet + react-leaflet with OpenStreetMap tiles |
| dates | our own string-based helpers in `lib/dates.ts` (no date library) |
| tests | Node's built-in test runner (`node --test`), running `.ts` files directly |

---

## project structure

the app was built in parallel feature branches, so each feature owns its own folder. shared code is owned by the lead and only changed there.

```
app/
  layout.tsx, globals.css        root layout, fonts, design utilities        (shared)
  login/                         sign-in page, Google + demo switcher         (shared)
  auth/callback/                 OAuth callback                               (shared)
  (app)/layout.tsx               signed-in shell, nav                         (shared)
  (app)/page.tsx                 browse grid  /                               feat/browse
  (app)/map/                     map  /map                                    feat/browse
  (app)/list/                    photo to listing  /list                      feat/listing
  (app)/stylist/                 AI stylist  /stylist                         feat/stylist
  (app)/circle/                  circle feed  /circle                         feat/circle
  (app)/outfit/[id]/             outfit page + booking  /outfit/[id]          feat/booking
  (app)/me/                      my listings + my rentals  /me                feat/booking
components/
  listing/  browse/  stylist/  radar/  circle/  booking/                      one folder per feature branch
  ui/                            shadcn components (button is already "brutal")
  outfit-card.tsx, nav.tsx       shared OutfitCard, PageTitle, Notice, nav    (shared)
lib/
  ai.ts                          askJson(): the only Gemini entry point (server-only)
  auth.ts                        requireProfile(), friendIds()
  dates.ts                       all rental-date maths on "YYYY-MM-DD" strings
  outfits.ts                     findOutfits() filters, busyRanges(), tagOverlap()
  constants.ts                   Ahmedabad areas, jitter(), inr()
  types.ts                       Outfit, Booking, Profile, enums
  supabase/server.ts, client.ts  Supabase clients (user and admin)
supabase/schema.sql              tables, constraints, triggers, RLS, storage bucket
scripts/seed.ts                  demo users, 20 outfits, friendships, bookings, hearts
proxy.ts                         session refresh + sign-in gate on every request
public/seed/avatars/             demo user avatars (outfit photos are unsplash urls in the seed)
docs/diagrams/                   the diagrams above (.excalidraw + .svg)
```

the radar has no page of its own. it exposes `checkRadar()` (server action) and `<RadarPanel>`, which the outfit page, the stylist and the booking sheet all use.

---

## getting started

### 1. prerequisites

- **Node 24** (the scripts use `node --env-file` and run TypeScript files directly with `node --test`)
- free accounts:
  - **Google AI Studio**, for a Gemini API key: https://aistudio.google.com/apikey
  - **Supabase**, for Postgres, Auth and Storage: https://supabase.com/dashboard/sign-up
  - **Google Cloud OAuth client**, for "sign in with Google": https://console.cloud.google.com/apis/credentials (leave the consent screen in *testing* and add your Gmail as a test user). optional if you only use demo users.

### 2. install

```bash
git clone https://github.com/shalvirajpura2/fitcheck.git
cd fitcheck
npm install
```

### 3. `.env.local`

create `.env.local` in the repo root. it is gitignored, never commit it. these are the variable names; fill in your own values:

```bash
# Gemini: server only, never prefix with NEXT_PUBLIC_
GEMINI_API_KEY=
# optional, defaults to gemini-flash-latest
GEMINI_MODEL=

# Supabase: Project Settings -> API
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
# (or NEXT_PUBLIC_SUPABASE_ANON_KEY= on older projects; either one works)
# server + seed script only, never shipped to the browser
SUPABASE_SERVICE_ROLE_KEY=

# demo user switcher
DEMO_USER_PASSWORD=
NEXT_PUBLIC_DEMO_MODE=true
```

`NEXT_PUBLIC_SUPABASE_URL` and the publishable/anon key are fine in the browser because RLS protects the data. `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are only read on the server.

### 4. set up Supabase

1. create a project (the Mumbai region is closest).
2. open **SQL editor** and run all of `supabase/schema.sql`. it is safe to re-run. it creates the tables, the exclusion constraint, triggers, RLS policies and the public `outfit-photos` bucket.
3. for Google sign-in: **Authentication → Providers → Google**, paste the OAuth client id and secret. in Google Cloud, set the redirect URI to `https://<project-ref>.supabase.co/auth/v1/callback`.
4. **Authentication → URL configuration**: set the site URL to your deployed URL (or `http://localhost:3000` locally) and add every callback to the redirect list: `http://localhost:3000/auth/callback` and `https://<your-app>.vercel.app/auth/callback`. if a callback is missing, Supabase sends users to the site URL instead.

### 5. seed and run

```bash
npm run seed   # 12 demo users, 20 outfits, friendships, bookings, hearts
npm run dev    # http://localhost:3000
```

the seed is safe to re-run. it wipes and reloads the demo data, and dates are relative to *today in Asia/Kolkata*, so the demo always has an upcoming booking about 2 weeks out.

---

## demo walkthrough

with `NEXT_PUBLIC_DEMO_MODE=true`, the login page shows a demo switcher. each demo user signs in with a real Supabase session, so RLS behaves exactly as it would for a Google user.

what the seed gives you:

- **you are Aarav**: size M, Navrangpura. friends with Riya, Kabir, Isha, Dev, Meera, Arjun, Zoya and Neel. three "neighbours" (Tara, Vihaan, Ananya) own outfits but aren't friends and aren't in the switcher.
- **Riya wore outfit #3** ("Pink festive kurta set") about 3 weeks ago → radar *recently worn*.
- **Kabir booked outfit #7** ("Cream embroidered silk sherwani", size M) for today+14 to today+15 → radar *same outfit, same date* if you pick those days, *booked upcoming* otherwise.
- **Isha booked outfit #8** ("White sherwani with red dupatta") for today+14 → *same vibe, same date* for embroidered sherwani picks.
- a handful of hearts and past bookings, so the circle feed isn't empty.

try this:

1. sign in as **Aarav** from the switcher.
2. **list** something: `+ list`, upload a full-length outfit photo, check the pre-filled form, publish. it shows up on `/map`.
3. **ask the stylist**: *"sangeet on <a date ~20 days from today>, size M, under 600"*. you should get 3 picks from the free candidates (#2, #3, #9), each with a reason.
4. open **#7 Cream embroidered silk sherwani** and pick Kabir's dates: the **radar** names Kabir and offers 2 alternatives.
5. **book** an alternative for 2 days. check the rent total, deposit and return date, then find it in *me → my rentals*.
6. switch to **Riya** and open `/circle`: Aarav's booking is in her feed. tap **rent the same vibe**.

---

## design system

neubrutalism: black and white plus exactly one colour, lime `#d4ff00`.

- `.brutal` / `.brutal-sm`: 2px black border with a hard 4px / 2px offset shadow
- `.hl`: a lime marker-pen highlight behind a key word (one per page title)
- `.chip`: pill chips; `data-on="true"` turns them lime
- `Button` from `components/ui/button` is already brutal: `default` is black, `secondary` is lime, `outline` is white
- fonts: **Space Grotesk** for everything, JetBrains Mono for prices
- copy is lowercase, short and friendly, with emoji used sparingly
- mobile-first from 360px: bottom tab bar (browse · map · stylist · circle · me) and a floating `+ list` button on phones, a top nav from 768px

---

## dates and timezones

- **rental days are calendar dates.** `start_date` and `end_date` are Postgres `date` columns (no time, no zone), both inclusive. in code they stay `"YYYY-MM-DD"` strings and all maths goes through `lib/dates.ts` (`daysInclusive`, `returnDate`, `overlaps`, ...). a date you pick is never passed through a timezone, so a booking can't move by a day.
- **moments** (`created_at` etc.) are `timestamptz` in UTC and are shown in the user's timezone, `profiles.timezone`, which defaults to `Asia/Kolkata`.
- **"today"** is today in the user's timezone, from `todayIn(tz)`. at 23:30 IST it is still that IST date even though UTC is 18:00. there's a unit test for that boundary.

---

## AI safety

- **the key stays on the server.** `lib/ai.ts` starts with `import "server-only"` and is the only file that reads `GEMINI_API_KEY`.
- **structured output only.** every call asks for `application/json` with a JSON schema generated from a zod schema, then validates the reply with that zod schema. if it doesn't validate, it retries once with the validation error in the prompt.
- **ids are whitelisted.** when Gemini picks outfits (stylist, radar alternatives), every id must be in the candidate list the server gave it. invented ids are dropped and the gaps are filled from the server's own ranking. a prompt-injection message can't make it recommend something that isn't really free, in your size and in budget.
- **the AI never decides the facts.** availability, prices, totals and radar hits are plain code or SQL. Gemini writes the listing draft, the stylist's intent and wording, and the radar message.
- **friendly fallbacks, never a crash.** `askJson()` returns `{ ok: false, reason }` instead of throwing. a rate limit (429) shows *"the ai is on a chai break ☕ try again in a minute"*. if a model is unavailable (503, 404 or a 15s timeout) it tries the next one: `gemini-flash-latest` (or `GEMINI_MODEL`) → `gemini-flash-lite-latest` → `gemini-2.5-flash`. each feature still works without AI: an empty listing form, a mini form plus filter-ranked picks for the stylist, templated radar messages.
- user text is placed in prompts as labelled data, and free-tier AI Studio prompts may be used by Google, so don't upload anything private.

---

## scripts

| command | what it does |
|---------|--------------|
| `npm run dev` | start the dev server on http://localhost:3000 |
| `npm run build` | production build |
| `npm run start` | serve the production build |
| `npm run lint` | ESLint |
| `npm test` | unit tests with `node --test` (dates, filters, listing schema, stylist logic, radar rules, booking logic, feed) |
| `npm run seed` | reset and load the demo data (reads `.env.local`) |

---

## git workflow

- `main` is stable. `dev` is the integration branch.
- work happens on `feat/<name>` or `fix/<name>`, branched from `dev` and merged back into `dev`.
- commit messages are lowercase `prefix: short message`, with prefix one of `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `test`. one change per commit.
- never commit `.env*` or `node_modules`.

---

## built with claude code

this was built in one day at the GIFT City Claude Code Build Day. claude code wrote the spec first, then the shared foundation, then split the six features across six parallel subagents, each on its own `feat/` branch and git worktree with a written ownership contract, and merged and fixed them on `dev`. the full session is in [`claude-sessions/`](claude-sessions/) (secrets and emails redacted).

`public/fitcheck-ui/` is a separate static rent/buy page (razorpay test mode and upi), linked from the app's nav. the next.js app itself takes no payments.

---

## limitations / not done yet

- **verified live** against a real Supabase project and Gemini: demo sign-in, browse with filters, the map, the outfit page, the circle feed, and the ai stylist returning 3 real picks.
- **not clicked through end to end yet:** publishing a listing from a real photo, confirming a booking, and seeing a radar warning in the booking sheet. they build, lint and pass unit tests, so treat steps 2, 4 and 5 of the walkthrough as the test plan, not a guarantee.
- **seed photos are free Unsplash images** (Unsplash license), hotlinked from images.unsplash.com and titled to match what each photo shows. avatars are simple SVG initials in `public/seed/avatars/`.
- **no marker clustering** on the map yet. fine for 20 outfits, crowded for hundreds.
- **no payments and no chat, by design.** you pay and arrange the handover in person, at a public spot.
- one demo city (Ahmedabad), with pins at an area's centre plus up to ~600 m of random offset rather than real addresses.
- an uploaded photo that never gets published stays in Storage as an orphan file.
- the Gemini free tier has per-minute and per-day limits. a long demo session can hit them; the fallbacks above kick in when it does.
