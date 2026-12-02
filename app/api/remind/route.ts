import { NextResponse } from "next/server";
import { getCurrentTurn, reminderCooldownRemainingMs, recordReminderSent, type ChoreLogTable } from "@/lib/chores-server";
import { sendTurnNudgeEmail } from "@/lib/email";

const COOLDOWN_MS = 6 * 60 * 60 * 1000;

const CHORES: Record<string, { table: ChoreLogTable; action: string }> = {
  trash: { table: "trash_logs", action: "take out the trash" },
  sweep: { table: "sweep_logs", action: "sweep the kitchen + living room" },
};

/**
 * Emails whoever's turn it currently is for a chore. The recipient is decided
 * here, never by the browser, and each person can be nudged about a chore at
 * most once per COOLDOWN_MS — there's no login, so this is what stops the
 * button being used to flood someone's inbox.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const choreKey = body?.chore;
  if (typeof choreKey !== "string" || !Object.hasOwn(CHORES, choreKey)) {
    return NextResponse.json({ error: "Unknown chore" }, { status: 400 });
  }
  const chore = CHORES[choreKey];

  const result = await getCurrentTurn(chore.table, { includeEmail: true });
  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }
  const { roommate } = result.turn;

  if (!roommate.email) {
    return NextResponse.json({ error: `${roommate.name} doesn't have an email set up` }, { status: 422 });
  }

  // Per person, so if the turn moves on, the next person can be reminded straight away.
  // Kept separate from the automatic sweep reminder's own "sweep" key.
  const cooldownKey = `nudge:${choreKey}:${roommate.id}`;
  const remainingMs = await reminderCooldownRemainingMs(cooldownKey, COOLDOWN_MS);
  if (remainingMs > 0) {
    const hours = Math.ceil(remainingMs / (60 * 60 * 1000));
    return NextResponse.json(
      {
        error: `${roommate.name} was reminded recently. You can send another in about ${hours} ${hours === 1 ? "hour" : "hours"}.`,
      },
      { status: 429 }
    );
  }

  try {
    await sendTurnNudgeEmail(roommate.email, roommate.name, chore.action);
  } catch (err) {
    console.error("Failed to send reminder email:", err);
    return NextResponse.json({ error: "Couldn't send the email. Try again later." }, { status: 502 });
  }
  await recordReminderSent(cooldownKey);

  return NextResponse.json({ sentTo: roommate.name });
}
