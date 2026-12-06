import { Nav } from "@/components/nav";

// every signed-in screen: nav + room for the phone tab bar
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-28 md:px-6 md:pb-12">{children}</main>
    </>
  );
}
