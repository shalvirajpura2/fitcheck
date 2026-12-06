"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Avatar } from "./avatar";
import { addFriend } from "./actions";

export type Person = { id: string; name: string; avatar_url: string | null; area: string | null };

/** tap-to-add list of people who aren't friends yet */
export function PeopleList({ people }: { people: Person[] }) {
  if (!people.length) return <p className="text-sm font-medium text-muted-foreground">you&apos;re friends with everyone already 🫶</p>;
  return (
    <ul className="space-y-2">
      {people.map((p) => <PersonRow key={p.id} person={p} />)}
    </ul>
  );
}

function PersonRow({ person }: { person: Person }) {
  const [pending, start] = useTransition();
  const add = () =>
    start(async () => {
      const res = await addFriend(person.id);
      if (res.ok) toast.success(`${person.name} is in your circle`);
      else toast.error("couldn't add them, try again");
    });
  return (
    <li className="brutal-sm flex items-center gap-3 rounded-xl p-2">
      <Avatar name={person.name} src={person.avatar_url} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{person.name}</p>
        {person.area && <p className="truncate text-xs text-muted-foreground">{person.area}</p>}
      </div>
      <Button size="sm" variant="secondary" onClick={add} disabled={pending}>
        {pending ? "adding…" : "+ add"}
      </Button>
    </li>
  );
}

export function AddFriendSheet({ people }: { people: Person[] }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm">+ add a friend</Button>
      </SheetTrigger>
      <SheetContent side="right" className="border-l-2 border-black">
        <SheetHeader>
          <SheetTitle className="text-xl font-bold">add a friend</SheetTitle>
          <SheetDescription>demo mode: pick anyone from the app</SheetDescription>
        </SheetHeader>
        <div className="overflow-y-auto px-4 pb-4">
          <PeopleList people={people} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
