"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { signInAsDemo, signInWithGoogle, type DemoUser } from "./actions";

export function LoginButtons({ demoUsers }: { demoUsers: DemoUser[] }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ error: string } | void>) =>
    start(async () => {
      const res = await fn();
      if (res?.error) toast(res.error);
    });

  return (
    <div className="space-y-6">
      <Button size="lg" className="w-full" disabled={pending} onClick={() => run(signInWithGoogle)}>
        continue with google
      </Button>
      {demoUsers.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold">or jump in as a demo user</h2>
          <ul className="grid grid-cols-3 gap-2">
            {demoUsers.map((u) => (
              <li key={u.demo_key}>
                <button
                  disabled={pending}
                  onClick={() => run(() => signInAsDemo(u.demo_key))}
                  className="brutal-sm press flex w-full flex-col items-center gap-1 rounded-xl p-2 text-sm font-bold disabled:opacity-50"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {u.avatar_url && <img src={u.avatar_url} alt="" className="size-10 rounded-full border-2 border-black" />}
                  {u.name}
                  {u.demo_key === "aarav" && <span className="hl text-[10px]">main demo</span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
