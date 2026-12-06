import { PageTitle } from "@/components/outfit-card";
import { StylistChat } from "@/components/stylist/stylist-chat";
import { requireProfile } from "@/lib/auth";
import { todayIn } from "@/lib/dates";

export default async function Page({ searchParams }: PageProps<"/stylist">) {
  const [profile, sp] = await Promise.all([requireProfile(), searchParams]);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 500) : "";
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle sub="tell me the vibe, i'll find 3 fits that are free that day">
        ai <span className="hl">stylist</span>
      </PageTitle>
      {/* key: a new ?q= starts a fresh chat */}
      <StylistChat key={q} today={todayIn(profile.timezone)} initialQ={q} />
    </div>
  );
}
