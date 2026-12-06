import { listDemoUsers } from "./actions";
import { LoginButtons } from "./login-buttons";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ error }, demoUsers] = await Promise.all([searchParams, listDemoUsers()]);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-8 px-5 py-10">
      <div>
        <p className="mb-3 inline-block rounded-full border-2 border-black px-3 py-1 text-xs font-bold">ahmedabad · beta</p>
        <h1 className="text-5xl leading-[1.05] font-bold tracking-tight">
          fit check.
          <br />
          never <span className="hl">repeat</span> a fit.
        </h1>
        <p className="mt-4 text-base font-medium text-muted-foreground">
          rent outfits from people near you, get ai styling, and dodge showing up in the same look as your friends.
        </p>
      </div>
      {error && <p className="brutal-sm rounded-xl bg-lime p-3 text-sm font-semibold">sign-in didn&apos;t work, try again or use a demo user</p>}
      <LoginButtons demoUsers={demoUsers} />
    </main>
  );
}
