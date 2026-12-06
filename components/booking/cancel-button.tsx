"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cancelBooking } from "./actions";

export function CancelButton({ bookingId }: { bookingId: string }) {
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await cancelBooking(bookingId);
          if (res.ok) toast("cancelled — dates are free again");
          else toast(res.message);
        })
      }
    >
      {pending ? "cancelling…" : "cancel"}
    </Button>
  );
}
