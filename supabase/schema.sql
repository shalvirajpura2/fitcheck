-- fit check schema. run once in supabase sql editor (safe to re-run).
create extension if not exists btree_gist;

-- profiles ------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null,
  avatar_url text,
  usual_size text check (usual_size in ('XS','S','M','L','XL','XXL','free_size')),
  area text,
  timezone text not null default 'Asia/Kolkata',
  is_demo boolean not null default false,
  demo_key text unique,
  created_at timestamptz not null default now()
);

-- outfits -------------------------------------------------------------------
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  title text not null check (char_length(title) between 3 and 60),
  category text not null check (category in ('lehenga','saree','kurta_set','sherwani','indo_western','dress','co_ord','suit','jacket','other')),
  occasions text[] not null default '{}',
  size text not null check (size in ('XS','S','M','L','XL','XXL','free_size')),
  price_per_day int not null check (price_per_day between 50 and 10000),
  deposit int not null check (deposit between 0 and 50000),
  style_tags text[] not null check (cardinality(style_tags) = 3),
  care_notes text not null default '' check (char_length(care_notes) <= 200),
  photo_url text not null,
  area text not null,
  approx_lat double precision not null,
  approx_lng double precision not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists outfits_owner_idx on public.outfits (owner_id);

-- bookings ------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits on delete cascade,
  renter_id uuid not null references public.profiles on delete cascade,
  start_date date not null,
  end_date date not null,
  event_name text check (char_length(event_name) <= 60),
  rent_total int not null default 0,
  deposit int not null default 0,
  status text not null default 'confirmed' check (status in ('confirmed','cancelled')),
  created_at timestamptz not null default now(),
  check (end_date >= start_date and end_date - start_date <= 6),
  -- no two confirmed bookings of one outfit may overlap, even under races
  exclude using gist (outfit_id with =, daterange(start_date, end_date, '[]') with &&) where (status = 'confirmed')
);
create index if not exists bookings_renter_idx on public.bookings (renter_id);

-- totals are always computed by the db, never trusted from a client
create or replace function public.bookings_set_totals() returns trigger language plpgsql as $$
declare o record;
begin
  select price_per_day, deposit into o from public.outfits where id = new.outfit_id;
  new.rent_total := o.price_per_day * (new.end_date - new.start_date + 1);
  new.deposit := o.deposit;
  return new;
end $$;
drop trigger if exists bookings_totals on public.bookings;
create trigger bookings_totals before insert on public.bookings
  for each row execute function public.bookings_set_totals();

-- friendships (stored both directions) ---------------------------------------
create table if not exists public.friendships (
  user_id uuid not null references public.profiles on delete cascade,
  friend_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_id),
  check (user_id <> friend_id)
);

-- hearts --------------------------------------------------------------------
create table if not exists public.hearts (
  user_id uuid not null references public.profiles on delete cascade,
  outfit_id uuid not null references public.outfits on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, outfit_id)
);

-- helpers -------------------------------------------------------------------
create or replace function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friendships where user_id = auth.uid() and friend_id = other)
$$;

create or replace function public.add_friend(other uuid) returns void
language sql security definer set search_path = public as $$
  insert into public.friendships (user_id, friend_id) values (auth.uid(), other), (other, auth.uid())
  on conflict do nothing
$$;

-- busy dates of every outfit, without revealing who booked
create or replace view public.outfit_busy_dates as
  select outfit_id, start_date, end_date from public.bookings where status = 'confirmed';

-- new auth user -> profile (+3 demo friends for real google users)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  insert into public.profiles (id, name, avatar_url, is_demo, demo_key)
  values (
    new.id,
    coalesce(meta->>'full_name', meta->>'name', split_part(new.email, '@', 1)),
    meta->>'avatar_url',
    coalesce((meta->>'is_demo')::boolean, false),
    meta->>'demo_key'
  ) on conflict (id) do nothing;
  if not coalesce((meta->>'is_demo')::boolean, false) then
    insert into public.friendships (user_id, friend_id)
      select new.id, p.id from public.profiles p where p.demo_key in ('riya','kabir','isha')
      union all
      select p.id, new.id from public.profiles p where p.demo_key in ('riya','kabir','isha')
    on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- row level security --------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.outfits enable row level security;
alter table public.bookings enable row level security;
alter table public.friendships enable row level security;
alter table public.hearts enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated using (id = auth.uid());

drop policy if exists "outfits read" on public.outfits;
create policy "outfits read" on public.outfits for select to authenticated using (true);
drop policy if exists "outfits insert own" on public.outfits;
create policy "outfits insert own" on public.outfits for insert to authenticated with check (owner_id = auth.uid());
drop policy if exists "outfits update own" on public.outfits;
create policy "outfits update own" on public.outfits for update to authenticated using (owner_id = auth.uid());

drop policy if exists "bookings read" on public.bookings;
create policy "bookings read" on public.bookings for select to authenticated using (
  renter_id = auth.uid()
  or public.is_friend(renter_id)
  or exists (select 1 from public.outfits o where o.id = outfit_id and o.owner_id = auth.uid())
);
drop policy if exists "bookings insert" on public.bookings;
create policy "bookings insert" on public.bookings for insert to authenticated with check (
  renter_id = auth.uid()
  and status = 'confirmed'
  and start_date >= (now() at time zone 'utc')::date - 1 -- server action enforces the exact user-tz "today"
  and exists (select 1 from public.outfits o where o.id = outfit_id and o.is_active and o.owner_id <> auth.uid())
);
drop policy if exists "bookings cancel own" on public.bookings;
create policy "bookings cancel own" on public.bookings for update to authenticated
  using (renter_id = auth.uid()) with check (status = 'cancelled');
revoke update on public.bookings from authenticated;
grant update (status) on public.bookings to authenticated;

drop policy if exists "friendships read" on public.friendships;
create policy "friendships read" on public.friendships for select to authenticated
  using (user_id = auth.uid() or friend_id = auth.uid());

drop policy if exists "hearts read" on public.hearts;
create policy "hearts read" on public.hearts for select to authenticated
  using (user_id = auth.uid() or public.is_friend(user_id));
drop policy if exists "hearts write own" on public.hearts;
create policy "hearts write own" on public.hearts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "hearts delete own" on public.hearts;
create policy "hearts delete own" on public.hearts for delete to authenticated using (user_id = auth.uid());

grant select on public.outfit_busy_dates to authenticated;
grant execute on function public.add_friend(uuid) to authenticated;

-- storage -------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('outfit-photos', 'outfit-photos', true)
  on conflict (id) do nothing;
drop policy if exists "outfit photos upload own folder" on storage.objects;
create policy "outfit photos upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'outfit-photos' and (storage.foldername(name))[1] = auth.uid()::text);
