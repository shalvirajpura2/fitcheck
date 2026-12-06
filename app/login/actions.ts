"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export type DemoUser = { demo_key: string; name: string; area: string | null; avatar_url: string | null };

/** seeded people shown in the demo switcher (only when demo mode is on) */
export async function listDemoUsers(): Promise<DemoUser[]> {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true" || !process.env.SUPABASE_SERVICE_ROLE_KEY) return [];
  const { data } = await createAdminClient()
    .from("profiles")
    .select("demo_key, name, area, avatar_url")
    .eq("is_demo", true)
    .not("demo_key", "like", "nb_%") // neighbours aren't in the switcher
    .order("created_at");
  return (data ?? []) as DemoUser[];
}

export async function signInAsDemo(demoKey: string) {
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== "true") throw new Error("demo mode is off");
  if (!/^[a-z_]{2,20}$/.test(demoKey)) throw new Error("bad demo user");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: `${demoKey}@demo.fitcheck.local`,
    password: process.env.DEMO_USER_PASSWORD!,
  });
  if (error) return { error: "couldn't sign in as that demo user — did you run npm run seed?" };
  redirect("/");
}

export async function signInWithGoogle() {
  const supabase = await createClient();
  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  if (error || !data.url) return { error: "google sign-in isn't set up yet — use a demo user" };
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
