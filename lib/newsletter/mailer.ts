import "server-only";
import { Resend } from "resend";
import {
  confirmationEmail,
  storyEmail,
  unsubscribeHeaders,
  type StoryForEmail,
} from "./templates";

/**
 * The only module that talks to Resend.
 *
 * Needs RESEND_API_KEY and NEWSLETTER_FROM (a sender on a domain verified in
 * Resend, e.g. `Coffee'n me <stories@example.com>`). Without them the
 * newsletter is "not configured": signups are paused in production and the
 * confirmation link is printed to the console in development.
 */

/** Resend accepts at most 100 emails per batch request. */
export const BATCH_SIZE = 100;

/** Pause between batch requests to stay under Resend's default 2 requests/second. */
const BATCH_PAUSE_MS = 600;

let client: Resend | null | undefined;

function getClient(): Resend | null {
  if (client !== undefined) return client;
  const key = process.env.RESEND_API_KEY;
  client = key && !key.startsWith("your-") ? new Resend(key) : null;
  return client;
}

function sender(): string | null {
  const from = process.env.NEWSLETTER_FROM?.trim();
  return from && !from.includes("your-") ? from : null;
}

export function isNewsletterConfigured(): boolean {
  return getClient() !== null && sender() !== null;
}

export class MailError extends Error {}

export async function sendConfirmationEmail(to: string, token: string): Promise<void> {
  const resend = getClient();
  const from = sender();
  if (!resend || !from) throw new MailError("Newsletter email is not configured");

  const email = confirmationEmail(token);
  const { error } = await resend.emails.send({ from, to, ...email });
  if (error) throw new MailError(`Resend: ${error.message}`);
}

export type Recipient = { email: string; token: string };

export type StorySendResult = {
  /** How many emails Resend accepted. */
  sent: number;
  /** Set when a batch failed; later batches were not attempted. */
  error?: Error;
};

/**
 * Email a story to recipients, 100 per request. Each email carries the
 * reader's own unsubscribe link and one-click unsubscribe headers. Stops at
 * the first failed batch and reports how many went out before it.
 */
export async function sendStoryEmails(
  post: StoryForEmail & { id: string },
  recipients: Recipient[]
): Promise<StorySendResult> {
  const resend = getClient();
  const from = sender();
  if (!resend || !from) {
    return { sent: 0, error: new MailError("Newsletter email is not configured") };
  }

  let sent = 0;
  for (let start = 0; start < recipients.length; start += BATCH_SIZE) {
    if (start > 0) await new Promise((r) => setTimeout(r, BATCH_PAUSE_MS));
    const batch = recipients.slice(start, start + BATCH_SIZE);
    try {
      const { error } = await resend.batch.send(
        batch.map((r) => ({
          from,
          to: r.email,
          ...storyEmail(post, r.token),
          headers: unsubscribeHeaders(r.token),
        })),
        // A retried request within 24h won't send this batch twice.
        { idempotencyKey: `story-${post.id}-${start}` }
      );
      if (error) return { sent, error: new MailError(`Resend: ${error.message}`) };
    } catch (err) {
      return { sent, error: err instanceof Error ? err : new MailError(String(err)) };
    }
    sent += batch.length;
  }
  return { sent };
}

/** For tests: forget the cached client so env changes take effect. */
export function resetMailerForTests() {
  client = undefined;
}
