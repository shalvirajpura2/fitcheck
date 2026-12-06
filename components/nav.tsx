"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, Map, Users, User, LayoutGrid, Plus, ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/", label: "browse", icon: LayoutGrid },
  { href: "/map", label: "map", icon: Map },
  { href: "/stylist", label: "stylist", icon: Sparkles },
  { href: "/circle", label: "circle", icon: Users },
  { href: "/me", label: "me", icon: User },
  // static rent/buy page in public/fitcheck-ui (plain <a>, not <Link>)
  { href: "/fitcheck-ui/index.html", label: "rent", icon: ShoppingBag, external: true },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

export function Nav() {
  const path = usePathname();
  return (
    <>
      {/* desktop / tablet top bar */}
      <header className="sticky top-0 z-[1000] hidden border-b-2 border-black bg-white md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
          <Link href="/" className="text-xl font-bold tracking-tight">
            fit<span className="hl">check</span>
          </Link>
          <nav className="flex gap-1">
            {TABS.map((t) =>
              t.external ? (
                <a key={t.href} href={t.href} className="chip border-transparent">
                  {t.label}
                </a>
              ) : (
                <Link key={t.href} href={t.href} className="chip border-transparent" data-on={isActive(path, t.href)}>
                  {t.label}
                </Link>
              ),
            )}
          </nav>
          <Link href="/list" className="chip ml-auto bg-black text-white shadow-[3px_3px_0_0_#d4ff00]">
            <Plus className="size-4" /> list a fit
          </Link>
        </div>
      </header>

      {/* phone bottom tab bar + floating list button */}
      <Link
        href="/list"
        aria-label="list an outfit"
        className="fixed right-4 bottom-[84px] z-[1000] grid size-14 place-items-center rounded-full border-2 border-black bg-lime shadow-[3px_3px_0_0_#000] md:hidden"
      >
        <Plus className="size-7" strokeWidth={3} />
      </Link>
      <nav className="fixed inset-x-0 bottom-0 z-[1000] border-t-2 border-black bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-6">
          {TABS.map((t) => {
            const on = !t.external && isActive(path, t.href);
            const inner = (
              <>
                <span className={cn("grid h-7 w-12 place-items-center rounded-full", on && "border-2 border-black bg-lime")}>
                  <t.icon className="size-5" strokeWidth={on ? 2.75 : 2} />
                </span>
                {t.label}
              </>
            );
            const cls = "flex flex-col items-center gap-0.5 py-2 text-[11px] font-bold";
            return (
              <li key={t.href}>
                {t.external ? (
                  <a href={t.href} className={cls}>{inner}</a>
                ) : (
                  <Link href={t.href} className={cls}>{inner}</Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
