import Link from "next/link";
import { inr } from "@/lib/constants";
import { label, type Outfit } from "@/lib/types";
import { cn } from "@/lib/utils";

/** the one outfit tile used by browse, stylist, radar and circle. pass `footer` for feature buttons. */
export function OutfitCard({
  outfit,
  footer,
  badge,
  className,
  compact,
}: {
  outfit: Pick<Outfit, "id" | "title" | "photo_url" | "price_per_day" | "size" | "area" | "category">;
  footer?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <article className={cn("brutal overflow-hidden rounded-2xl", className)}>
      <Link href={`/outfit/${outfit.id}`} className="block">
        <div className="relative border-b-2 border-black bg-muted">
          {/* plain img: photos come from supabase storage or /seed, sizes vary */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outfit.photo_url} alt={outfit.title} loading="lazy" className={cn("w-full object-cover", compact ? "aspect-square" : "aspect-[4/5]")} />
          <span className="absolute top-2 left-2 rounded-full border-2 border-black bg-lime px-2 py-0.5 font-mono text-xs font-bold">
            {inr(outfit.price_per_day)}/day
          </span>
          {badge && <span className="absolute top-2 right-2">{badge}</span>}
        </div>
        <div className="space-y-1 p-3">
          <h3 className="line-clamp-1 font-bold leading-tight">{outfit.title}</h3>
          <p className="text-xs font-medium text-muted-foreground">
            {label(outfit.category)} · {outfit.size === "free_size" ? "free size" : outfit.size} · {outfit.area}
          </p>
        </div>
      </Link>
      {footer && <div className="px-3 pb-3">{footer}</div>}
    </article>
  );
}

/** big lowercase page title with a marker-highlighted word */
export function PageTitle({ children, sub }: { children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{children}</h1>
      {sub && <p className="mt-1 text-sm font-medium text-muted-foreground md:text-base">{sub}</p>}
    </div>
  );
}

/** friendly fallback / empty-state box */
export function Notice({ children, tone = "plain" }: { children: React.ReactNode; tone?: "plain" | "lime" }) {
  return <div className={cn("brutal-sm rounded-xl p-4 text-sm font-medium", tone === "lime" && "bg-lime")}>{children}</div>;
}
