import Link from "next/link";
import { OutfitCard } from "@/components/outfit-card";
import { Button } from "@/components/ui/button";
import { formatDate, timeAgo } from "@/lib/dates";
import { Avatar } from "./avatar";
import type { FeedItem as Item } from "./feed";

export function FeedItem({ item, now }: { item: Item; now: Date }) {
  const { friend, outfit } = item;
  const action =
    item.kind === "renting" ? <>is renting <b>{outfit.title}</b> for {formatDate(item.start_date!)}</>
    : item.kind === "rented" ? <>rented <b>{outfit.title}</b></>
    : <>❤️ hearted <b>{outfit.title}</b></>;
  return (
    <li className="space-y-3">
      <div className="flex items-start gap-3">
        <Avatar name={friend.name} src={friend.avatar_url} />
        <div className="min-w-0 flex-1">
          <p className="text-sm leading-snug">
            <b className="font-bold">{friend.name}</b> {action}
          </p>
          <p className="text-xs font-medium text-muted-foreground">{timeAgo(item.created_at, now)}</p>
        </div>
      </div>
      <OutfitCard
        outfit={outfit}
        compact
        className="sm:max-w-sm"
        footer={
          outfit.is_active ? (
            <Button asChild variant="secondary" className="w-full">
              <Link href={`/?vibe=${outfit.id}`}>rent the same vibe</Link>
            </Button>
          ) : (
            <p className="chip w-full justify-center">this fit&apos;s no longer listed</p>
          )
        }
      />
    </li>
  );
}
