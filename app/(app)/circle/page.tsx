import Link from "next/link";
import { Notice, PageTitle } from "@/components/outfit-card";
import { Button } from "@/components/ui/button";
import { AddFriendSheet, PeopleList, type Person } from "@/components/circle/add-friend";
import { buildFeed } from "@/components/circle/feed";
import { FeedItem } from "@/components/circle/feed-item";
import { friendIds, requireProfile } from "@/lib/auth";
import { todayIn } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Outfit } from "@/lib/types";

export default async function CirclePage({ searchParams }: PageProps<"/circle">) {
  const me = await requireProfile();
  const friends = await friendIds(me.id);
  const supabase = await createClient();
  const { page: rawPage } = await searchParams;
  const page = Math.max(1, Number(rawPage) || 1);

  // demo: everyone else in the app is a suggestion
  const { data: everyone } = await supabase.from("profiles").select("id, name, avatar_url, area").neq("id", me.id).order("name");
  const others = (everyone ?? []) as Person[];
  const strangers = others.filter((p) => !friends.includes(p.id));

  const title = (
    <PageTitle sub="what your friends are renting & hearting">
      your <span className="hl">circle</span>
    </PageTitle>
  );

  if (!friends.length) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        {title}
        <Notice tone="lime">your circle is empty — add friends to see what they&apos;re renting</Notice>
        <h2 className="font-bold">people you might know</h2>
        <PeopleList people={strangers} />
      </div>
    );
  }

  const now = new Date();
  const since = new Date(now.getTime() - 30 * 86_400_000).toISOString();
  // shortcut: loads all friends' activity from the last 30 days and pages in memory; move paging into sql if circles get big
  const [{ data: bookings }, { data: hearts }] = await Promise.all([
    supabase.from("bookings").select("id, outfit_id, renter_id, start_date, status, created_at")
      .in("renter_id", friends).eq("status", "confirmed").gte("created_at", since),
    supabase.from("hearts").select("user_id, outfit_id, created_at").in("user_id", friends).gte("created_at", since),
  ]);
  const outfitIds = [...new Set([...(bookings ?? []), ...(hearts ?? [])].map((r) => r.outfit_id as string))];
  const { data: outfits } = outfitIds.length
    ? await supabase.from("outfits").select("*").in("id", outfitIds)
    : { data: [] };

  const { items, hasMore } = buildFeed({
    bookings: bookings ?? [],
    hearts: hearts ?? [],
    outfits: (outfits ?? []) as Outfit[],
    profiles: others.filter((p) => friends.includes(p.id)),
    today: todayIn(me.timezone),
    now,
    page,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-4">
        {title}
        <div className="mb-4 flex items-center gap-2">
          <span className="chip">{friends.length} friends</span>
          <AddFriendSheet people={strangers} />
        </div>
      </div>
      {items.length ? (
        <ul className="grid grid-cols-1 gap-x-6 gap-y-8 xl:grid-cols-2">
          {items.map((item) => <FeedItem key={item.key} item={item} now={now} />)}
        </ul>
      ) : (
        <Notice>quiet month in the circle 😴 nothing rented or hearted lately</Notice>
      )}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button asChild variant="outline">
            <Link href={`/circle?page=${page + 1}`} scroll={false}>load more</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
