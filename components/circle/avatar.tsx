import { cn } from "@/lib/utils";

/** round avatar with an initial fallback */
export function Avatar({ name, src, className }: { name: string; src: string | null; className?: string }) {
  return (
    <span className={cn("grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-black bg-lime font-bold", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        name.slice(0, 1)
      )}
    </span>
  );
}
