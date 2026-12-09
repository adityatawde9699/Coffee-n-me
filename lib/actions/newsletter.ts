"use server";

import { randomBytes } from "crypto";
import prisma from "@/lib/db/prisma";
import { auth } from "@/lib/auth/auth";
import { rateLimit } from "@/lib/utils/rate-limit";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { reportServerError } from "@/lib/monitoring/server";
import { confirmUrl } from "@/lib/newsletter/templates";
import {
  isNewsletterConfigured,
  sendConfirmationEmail,
  sendStoryEmails,
} from "@/lib/newsletter/mailer";

/**
 * Newsletter with double opt-in:
 *   subscribe → confirmation email → confirm page → confirmed
 * Only confirmed, not-unsubscribed addresses are ever sent stories.
 */

export type SubscribeResult = {
  success: boolean;
  message: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Tokens are 43-char base64url (new) or 64-char hex (migrated rows). */
const TOKEN_RE = /^[A-Za-z0-9_-]{32,128}$/;

/** Don't send another confirmation to the same address within this window. */
const RESEND_COOLDOWN_MS = 10 * 60_000;

/** Confirmation links stop working after this long. */
const CONFIRM_TTL_MS = 7 * 24 * 60 * 60_000;

/**
 * Shown for every accepted signup, whether the address is new, pending or
 * already confirmed, so the form can't be used to find out who subscribes.
 */
const CHECK_INBOX = "Check your inbox and click the link to confirm.";

const newToken = () => randomBytes(32).toString("base64url");

export async function subscribeToNewsletter(email: string): Promise<SubscribeResult> {
  const headersList = await headers();
  const ip =
    headersList.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    headersList.get("x-real-ip") ??
    "unknown";

  // 5 attempts per minute per IP.
  const rl = rateLimit(`newsletter:${ip}`, { limit: 5, windowMs: 60_000 });
  if (!rl.success) {
    return { success: false, message: "Too many attempts. Please try again in a minute." };
  }

  const normalized = String(email ?? "").trim().toLowerCase();

  // RFC 5321 caps an email address at 254 chars; reject anything larger to
  // avoid storing abusive payloads.
  if (normalized.length > 254 || !EMAIL_RE.test(normalized)) {
    return { success: false, message: "Please enter a valid email address." };
  }

  const configured = isNewsletterConfigured();
  if (!configured && process.env.NODE_ENV === "production") {
    return { success: false, message: "Signups are paused right now. Please try again later." };
  }

  try {
    const existing = await prisma.subscriber.findUnique({ where: { email: normalized } });

    const alreadyConfirmed = existing?.confirmedAt && !existing.unsubscribedAt;
    const recentlySent =
      existing?.confirmationSentAt &&
      !existing.unsubscribedAt &&
      Date.now() - existing.confirmationSentAt.getTime() < RESEND_COOLDOWN_MS;
    if (alreadyConfirmed || recentlySent) {
      return { success: true, message: CHECK_INBOX };
    }

    // New address, pending one, or someone re-subscribing after leaving:
    // fresh token (old links stop working) and back to unconfirmed.
    const token = newToken();
    const pending = {
      token,
      confirmedAt: null,
      unsubscribedAt: null,
      confirmationSentAt: new Date(),
    };
    await prisma.subscriber.upsert({
      where: { email: normalized },
      create: { email: normalized, ...pending },
      update: pending,
    });

    if (!configured) {
      // Development without Resend: print the link so the flow can be tested.
      console.info(`[newsletter] Email not configured. Confirm ${normalized} at: ${confirmUrl(token)}`);
      return { success: true, message: CHECK_INBOX };
    }

    try {
      await sendConfirmationEmail(normalized, token);
    } catch (error) {
      reportServerError(error, { action: "subscribeToNewsletter", step: "sendConfirmation" });
      // Let them retry straight away instead of waiting out the cooldown.
      await prisma.subscriber.update({
        where: { email: normalized },
        data: { confirmationSentAt: null },
      });
      return {
        success: false,
        message: "We couldn't send the confirmation email. Please try again later.",
      };
    }

    return { success: true, message: CHECK_INBOX };
  } catch (error) {
    reportServerError(error, { action: "subscribeToNewsletter" });
    return { success: false, message: "Something went wrong. Please try again later." };
  }
}

export type ConfirmResult = "confirmed" | "expired" | "invalid";

export async function confirmSubscription(token: string): Promise<ConfirmResult> {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return "invalid";

  const subscriber = await prisma.subscriber.findUnique({ where: { token } });
  // An unsubscribed address must sign up again; an old confirmation link
  // shouldn't silently re-subscribe it.
  if (!subscriber || subscriber.unsubscribedAt) return "invalid";
  if (subscriber.confirmedAt) return "confirmed";

  const sentAt = subscriber.confirmationSentAt?.getTime() ?? 0;
  if (Date.now() - sentAt > CONFIRM_TTL_MS) return "expired";

  await prisma.subscriber.update({
    where: { id: subscriber.id },
    data: { confirmedAt: new Date() },
  });
  return "confirmed";
}

export type UnsubscribeResult = "unsubscribed" | "invalid";

export async function unsubscribe(token: string): Promise<UnsubscribeResult> {
  if (typeof token !== "string" || !TOKEN_RE.test(token)) return "invalid";

  // updateMany: no error when the token doesn't exist, and repeat clicks
  // keep the original unsubscribe time.
  const { count } = await prisma.subscriber.updateMany({
    where: { token, unsubscribedAt: null },
    data: { unsubscribedAt: new Date() },
  });
  if (count > 0) return "unsubscribed";

  const exists = await prisma.subscriber.count({ where: { token } });
  return exists ? "unsubscribed" : "invalid";
}

export type SendStoryResult = { success: boolean; message: string };

/**
 * Email a published story to every confirmed subscriber. Admin only, and at
 * most once per story: the post is claimed (newsletterSentAt set) before
 * sending, so double clicks or two admins can't send it twice.
 */
export async function sendPostToSubscribers(postId: string): Promise<SendStoryResult> {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  if (!isNewsletterConfigured()) {
    return { success: false, message: "Newsletter email isn't configured (RESEND_API_KEY, NEWSLETTER_FROM)." };
  }

  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: {
      id: true,
      title: true,
      excerpt: true,
      slug: true,
      published: true,
      author: { select: { name: true } },
    },
  });
  if (!post) return { success: false, message: "Story not found." };
  if (!post.published) return { success: false, message: "Publish the story before emailing it." };

  // Claim the send atomically.
  const claim = await prisma.post.updateMany({
    where: { id: postId, newsletterSentAt: null },
    data: { newsletterSentAt: new Date() },
  });
  if (claim.count === 0) {
    return { success: false, message: "This story has already been emailed." };
  }
  const release = () =>
    prisma.post.update({ where: { id: postId }, data: { newsletterSentAt: null } });

  const recipients = await prisma.subscriber.findMany({
    where: { confirmedAt: { not: null }, unsubscribedAt: null },
    select: { email: true, token: true },
    orderBy: { createdAt: "asc" },
  });
  if (recipients.length === 0) {
    await release();
    return { success: false, message: "There are no confirmed subscribers yet." };
  }

  const result = await sendStoryEmails(
    { id: post.id, title: post.title, excerpt: post.excerpt, slug: post.slug, authorName: post.author.name },
    recipients
  );
  revalidatePath("/dashboard/posts");

  if (result.error) {
    reportServerError(result.error, { action: "sendPostToSubscribers", sent: result.sent });
    if (result.sent === 0) {
      // Nothing went out, so it's safe to try again.
      await release();
      revalidatePath("/dashboard/posts");
      return { success: false, message: "Sending failed and nothing was sent. Please try again." };
    }
    // Some readers already have it; don't risk sending them a duplicate.
    return {
      success: false,
      message: `Sent to ${result.sent} of ${recipients.length} subscribers, then sending failed. The rest didn't get it; check the error logs.`,
    };
  }

  return {
    success: true,
    message: `Sent to ${result.sent} subscriber${result.sent === 1 ? "" : "s"}.`,
  };
}
