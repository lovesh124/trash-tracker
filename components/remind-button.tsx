"use client";

import { useState } from "react";
import { BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Emails whoever's up for this chore. The server picks the recipient and enforces a cooldown. */
export function RemindButton({ chore, roommateName }: { chore: "trash" | "sweep"; roommateName: string }) {
  const [sending, setSending] = useState(false);

  async function handleRemind() {
    setSending(true);
    try {
      const res = await fetch("/api/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chore }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? "Couldn't send the reminder");
      toast.success(`Reminder sent to ${body.sentTo ?? roommateName}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSending(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="h-9 shrink-0 gap-1.5 px-3"
      aria-label={`Send ${roommateName} a reminder email`}
      disabled={sending}
      onClick={handleRemind}
    >
      {sending ? <Loader2 className="size-3.5 animate-spin" /> : <BellRing className="size-3.5" />}
      Remind
    </Button>
  );
}
