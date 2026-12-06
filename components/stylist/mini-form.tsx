"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/dates";
import { SIZES, type Size } from "@/lib/types";
import { EMPTY_INTENT, type Intent } from "./logic";

const field = "h-11 rounded-xl border-2 border-black bg-white px-3 text-base";

/** shown when the ai can't read the chat: the four things we need, submitted as a structured intent */
export function MiniForm({ today, initial, onSubmit }: { today: string; initial: Intent | null; onSubmit: (i: Intent, summary: string) => void }) {
  const [event, setEvent] = useState(initial?.event ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [size, setSize] = useState<Size | "">(initial?.size ?? "");
  const [budget, setBudget] = useState(String(initial?.budget_per_day ?? 600));

  return (
    <form
      className="brutal mt-2 grid gap-3 rounded-2xl p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const b = Math.round(Number(budget));
        if (!event.trim() || !date || !size || !(b > 0)) return;
        onSubmit(
          { ...EMPTY_INTENT, ...initial, event: event.trim().slice(0, 120), date, end_date: null, size, budget_per_day: b, missing: [], follow_up: null },
          `${event.trim()}, ${formatDate(date).toLowerCase()}, size ${size}, under ₹${b}`,
        );
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="sf-event">event</Label>
        <Input id="sf-event" className={field} required maxLength={120} placeholder="cousin's sangeet" value={event} onChange={(e) => setEvent(e.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="sf-date">date</Label>
        <Input id="sf-date" className={field} type="date" required min={today} value={date} onChange={(e) => setDate(e.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="sf-size">size</Label>
        <select id="sf-size" className={field} required value={size} onChange={(e) => setSize(e.target.value as Size)}>
          <option value="" disabled>pick one</option>
          {SIZES.map((s) => (
            <option key={s} value={s}>{s === "free_size" ? "free size" : s}</option>
          ))}
        </select>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="sf-budget">budget per day (₹)</Label>
        <Input id="sf-budget" className={`${field} font-mono`} type="number" inputMode="numeric" min={1} required value={budget} onChange={(e) => setBudget(e.target.value)} />
      </div>
      <Button type="submit" variant="secondary" className="sm:col-span-2">find my fits</Button>
    </form>
  );
}
