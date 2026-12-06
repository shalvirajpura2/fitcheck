"use client";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { setHeart } from "./actions";

/** optimistic heart toggle. safe inside a card link: it stops the click from navigating. */
export function HeartButton({ outfitId, initial = false }: { outfitId: string; initial?: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label={on ? "unheart" : "heart"}
      aria-pressed={on}
      disabled={pending}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = !on;
        setOn(next);
        start(async () => {
          if (!(await setHeart(outfitId, next))) {
            setOn(!next);
            toast("couldn't save that heart, try again");
          }
        });
      }}
      className={cn("grid size-9 place-items-center rounded-full border-2 border-black shadow-[2px_2px_0_0_#000]", on ? "bg-lime" : "bg-white")}
    >
      <Heart className="size-4" strokeWidth={2.5} fill={on ? "#000" : "none"} />
    </button>
  );
}
