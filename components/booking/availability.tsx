"use client";
import { Calendar } from "@/components/ui/calendar";
import { strToLocalDate } from "@/lib/dates";
import type { BusyRange } from "@/lib/types";

/** busy = confirmed bookings as day-picker matchers */
export const busyMatchers = (busy: BusyRange[]) => busy.map((b) => ({ from: strToLocalDate(b.start_date), to: strToLocalDate(b.end_date) }));

export const busyClass = "[&_button]:line-through [&_button]:decoration-2 [&_button]:opacity-40";

/** read-only availability calendar: busy days struck through, past days disabled */
export function Availability({ busy, today }: { busy: BusyRange[]; today: string }) {
  const t = strToLocalDate(today);
  return (
    <Calendar
      className="brutal-sm rounded-xl [--cell-size:--spacing(9)]"
      defaultMonth={t}
      startMonth={t}
      disabled={{ before: t }}
      modifiers={{ busy: busyMatchers(busy) }}
      modifiersClassNames={{ busy: busyClass }}
    />
  );
}
