"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowUp, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { dateToStr, formatDate, strToLocalDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { askStylist, stylistFromIntent, type StylistReply } from "./actions";
import type { ChatTurn, Field, Intent } from "./logic";
import { MiniForm } from "./mini-form";
import { PicksRow } from "./picks-row";

type Msg = { role: "user"; text: string } | { role: "assistant"; reply: StylistReply };

const QUICK = ["sangeet", "navratri night", "college fest", "wedding guest"];
const CHIP_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const BUDGETS = [300, 600, 1000];

const toHistory = (msgs: Msg[]): ChatTurn[] =>
  msgs.map((m) => (m.role === "user" ? { role: "user", text: m.text } : { role: "assistant", text: m.reply.text }));

export function StylistChat({ today, initialQ }: { today: string; initialQ: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  // last known search params, so refinements ("less heavy") keep date/size/budget
  const [intent, setIntent] = useState<Intent | null>(null);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  function run(next: Msg[], call: () => Promise<StylistReply>) {
    setMsgs(next);
    start(async () => {
      let reply: StylistReply;
      try {
        reply = await call();
      } catch {
        reply = { kind: "form", text: "network hiccup 😵‍💫 try again, or fill this in", intent };
      }
      if (reply.intent) setIntent(reply.intent);
      setMsgs((m) => [...m, { role: "assistant", reply }]);
    });
  }

  function send(raw: string) {
    const t = raw.trim().slice(0, 500);
    if (!t || pending) return;
    const next: Msg[] = [...msgs, { role: "user", text: t }];
    setText("");
    run(next, () => askStylist(toHistory(next), intent));
  }

  function submitForm(i: Intent, summary: string) {
    if (pending) return;
    run([...msgs, { role: "user", text: summary }], () => stylistFromIntent(i));
  }

  // ?q= starts the chat with that message (ref guard: strict mode runs effects twice)
  useEffect(() => {
    if (initialQ && !started.current) {
      started.current = true;
      send(initialQ);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [msgs.length, pending]);

  const lastIdx = msgs.length - 1;

  return (
    <div className="pb-20 md:pb-0">
      <div className="space-y-4" aria-live="polite">
        <AssistantBubble>what&apos;s the occasion?</AssistantBubble>
        {msgs.length === 0 && <Chips items={QUICK} onPick={send} />}

        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-black px-4 py-2.5 font-medium whitespace-pre-line text-white">
              {m.text}
            </div>
          ) : (
            <div key={i} className="space-y-2">
              <AssistantBubble>{m.reply.text}</AssistantBubble>
              {m.reply.kind === "results" && <PicksRow picks={m.reply.picks} from={m.reply.from} to={m.reply.to} />}
              {i === lastIdx && !pending && m.reply.kind === "ask" && <FollowUpChips fields={m.reply.chips} today={today} onPick={send} />}
              {i === lastIdx && !pending && m.reply.kind === "form" && <MiniForm today={today} initial={m.reply.intent} onSubmit={submitForm} />}
            </div>
          ),
        )}

        {pending && <AssistantBubble className="animate-pulse">thinking about fits…</AssistantBubble>}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(text);
        }}
        className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-[999] flex gap-2 border-t-2 border-black bg-white py-3 pr-20 pl-4 md:sticky md:bottom-4 md:mt-6 md:rounded-full md:border-2 md:p-2 md:pl-4 md:shadow-[4px_4px_0_0_#000]"
      >
        <Input
          aria-label="message the stylist"
          className="h-11 flex-1 rounded-full border-2 border-black bg-white px-4 md:border-0"
          placeholder={msgs.length ? "something less heavy…" : "cousin's sangeet on 20 dec, i'm M, under 600"}
          maxLength={500}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" size="icon" aria-label="send" disabled={pending || !text.trim()}>
          <ArrowUp strokeWidth={3} />
        </Button>
      </form>
    </div>
  );
}

function AssistantBubble({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("brutal w-fit max-w-[85%] rounded-2xl rounded-bl-sm px-4 py-2.5 font-medium whitespace-pre-line", className)}>{children}</div>;
}

function Chips({ items, onPick }: { items: string[]; onPick: (t: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((t) => (
        <button key={t} type="button" className="chip press" onClick={() => onPick(t)}>
          {t}
        </button>
      ))}
    </div>
  );
}

function FollowUpChips({ fields, today, onPick }: { fields: Field[]; today: string; onPick: (t: string) => void }) {
  const [cal, setCal] = useState(false);
  return (
    <div className="space-y-2">
      {fields.includes("event") && <Chips items={QUICK} onPick={onPick} />}
      {fields.includes("size") && (
        <div className="flex flex-wrap gap-2">
          {CHIP_SIZES.map((s) => (
            <button key={s} type="button" className="chip press" onClick={() => onPick(`i'm size ${s}`)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {fields.includes("budget") && (
        <div className="flex flex-wrap gap-2">
          {BUDGETS.map((b) => (
            <button key={b} type="button" className="chip press font-mono" onClick={() => onPick(`under ₹${b} a day`)}>
              ₹{b}
            </button>
          ))}
        </div>
      )}
      {fields.includes("date") && (
        <div className="space-y-2">
          <button type="button" className="chip press" data-on={cal} aria-expanded={cal} onClick={() => setCal((c) => !c)}>
            <CalendarDays className="size-4" /> pick a date
          </button>
          {cal && (
            <Calendar
              mode="single"
              className="brutal w-fit rounded-2xl"
              disabled={{ before: strToLocalDate(today) }}
              defaultMonth={strToLocalDate(today)}
              onSelect={(d) => d && onPick(`on ${formatDate(dateToStr(d), { day: "numeric", month: "short", year: "numeric" }).toLowerCase()}`)}
            />
          )}
        </div>
      )}
    </div>
  );
}
