import nodemailer from "nodemailer";

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  }
  return transporter;
}

/**
 * The site's address, added to emails as a link. Deliberately not hard-coded:
 * the repo is public and the site has no login, so the URL shouldn't be in the
 * code. Vercel sets VERCEL_PROJECT_PRODUCTION_URL automatically (as a bare
 * domain); SITE_URL can override it. With neither, emails just omit the link.
 */
function siteLinkLine(): string {
  const url =
    process.env.SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null);
  return url ? `\n\nOpen Trash/Expense Tracker: ${url}` : "";
}

/** `choreAction` reads naturally as "it's your turn to {choreAction}", e.g. "take out the trash". */
export async function sendTurnReminderEmail(
  to: string,
  roommateName: string,
  choreAction: string
): Promise<void> {
  await getTransporter().sendMail({
    from: process.env.GMAIL_USER,
    to,
    subject: `It's your turn to ${choreAction}`,
    text: `Hey ${roommateName}, it's your turn to ${choreAction}! Check Trash/Expense Tracker when you get a chance.${siteLinkLine()}`,
  });
}

/** A manual "still your turn" nudge, sent from the turn card's Remind button. */
export async function sendTurnNudgeEmail(
  to: string,
  roommateName: string,
  choreAction: string
): Promise<void> {
  await getTransporter().sendMail({
    from: process.env.GMAIL_USER,
    to,
    subject: `Friendly reminder: it's still your turn to ${choreAction}`,
    text:
      `Hey ${roommateName}, just a friendly reminder that it's still your turn to ${choreAction}. ` +
      `Once it's done, log it in Trash/Expense Tracker so the next person knows they're up. Thanks!` +
      siteLinkLine(),
  });
}
