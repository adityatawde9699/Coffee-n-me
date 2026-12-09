// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { db, resetDb, session } from "./mocks";

let ip = "203.0.113.1";
const auth = vi.fn();
const mailer = {
  isNewsletterConfigured: vi.fn(),
  sendConfirmationEmail: vi.fn(),
  sendStoryEmails: vi.fn(),
};
const reportServerError = vi.fn();

vi.mock("@/lib/db/prisma", () => ({ default: db }));
vi.mock("@/lib/auth/auth", () => ({ auth: () => auth() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": ip }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/newsletter/mailer", () => mailer);
vi.mock("@/lib/monitoring/server", () => ({ reportServerError }));

const newsletter = await import("@/lib/actions/newsletter");

const TOKEN = "a".repeat(43);
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000);
const daysAgo = (d: number) => minutesAgo(d * 24 * 60);

let n = 0;
beforeEach(() => {
  resetDb();
  auth.mockReset();
  reportServerError.mockReset();
  mailer.isNewsletterConfigured.mockReset().mockReturnValue(true);
  mailer.sendConfirmationEmail.mockReset().mockResolvedValue(undefined);
  mailer.sendStoryEmails.mockReset();
  ip = `203.0.113.${++n}`; // fresh rate-limit bucket per test
  vi.spyOn(console, "info").mockImplementation(() => {});
});

describe("subscribeToNewsletter", () => {
  it("stores a new address as unconfirmed and sends a confirmation email", async () => {
    db.subscriber.findUnique.mockResolvedValue(null);
    const r = await newsletter.subscribeToNewsletter("  Reader@Example.COM ");
    expect(r).toEqual({ success: true, message: expect.stringMatching(/confirm/i) });

    const { create } = db.subscriber.upsert.mock.calls[0][0];
    expect(create).toMatchObject({ email: "reader@example.com", confirmedAt: null, unsubscribedAt: null });
    expect(create.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(mailer.sendConfirmationEmail).toHaveBeenCalledWith("reader@example.com", create.token);
  });

  it("gives the same answer for an already-confirmed address, without emailing it", async () => {
    db.subscriber.findUnique.mockResolvedValue({ confirmedAt: daysAgo(30), unsubscribedAt: null });
    const fresh = await newsletter.subscribeToNewsletter("new@example.com");
    ip = "198.51.100.9";
    const existing = await newsletter.subscribeToNewsletter("old@example.com");
    expect(existing).toEqual(fresh);
    expect(mailer.sendConfirmationEmail).not.toHaveBeenCalled();
  });

  it("doesn't resend a confirmation within 10 minutes", async () => {
    db.subscriber.findUnique.mockResolvedValue({ confirmedAt: null, unsubscribedAt: null, confirmationSentAt: minutesAgo(2) });
    expect((await newsletter.subscribeToNewsletter("a@example.com")).success).toBe(true);
    expect(mailer.sendConfirmationEmail).not.toHaveBeenCalled();
    expect(db.subscriber.upsert).not.toHaveBeenCalled();
  });

  it("resends after the cooldown with a fresh token", async () => {
    db.subscriber.findUnique.mockResolvedValue({ confirmedAt: null, unsubscribedAt: null, confirmationSentAt: minutesAgo(30), token: "old" });
    await newsletter.subscribeToNewsletter("a@example.com");
    expect(db.subscriber.upsert.mock.calls[0][0].update.token).not.toBe("old");
    expect(mailer.sendConfirmationEmail).toHaveBeenCalledTimes(1);
  });

  it("re-subscribing after unsubscribing needs confirmation again", async () => {
    db.subscriber.findUnique.mockResolvedValue({ confirmedAt: daysAgo(90), unsubscribedAt: daysAgo(10), confirmationSentAt: daysAgo(90) });
    await newsletter.subscribeToNewsletter("a@example.com");
    expect(db.subscriber.upsert.mock.calls[0][0].update).toMatchObject({ confirmedAt: null, unsubscribedAt: null });
    expect(mailer.sendConfirmationEmail).toHaveBeenCalled();
  });

  it("reports a failed confirmation email and lets the reader retry", async () => {
    db.subscriber.findUnique.mockResolvedValue(null);
    mailer.sendConfirmationEmail.mockRejectedValue(new Error("Resend down"));
    const r = await newsletter.subscribeToNewsletter("a@example.com");
    expect(r.success).toBe(false);
    expect(reportServerError).toHaveBeenCalled();
    expect(db.subscriber.update).toHaveBeenCalledWith({
      where: { email: "a@example.com" },
      data: { confirmationSentAt: null },
    });
  });

  it("pauses signups in production when email isn't configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mailer.isNewsletterConfigured.mockReturnValue(false);
    const r = await newsletter.subscribeToNewsletter("a@example.com");
    vi.unstubAllEnvs();
    expect(r).toMatchObject({ success: false, message: expect.stringMatching(/paused/i) });
    expect(db.subscriber.upsert).not.toHaveBeenCalled();
  });

  it("prints the confirmation link in development when email isn't configured", async () => {
    mailer.isNewsletterConfigured.mockReturnValue(false);
    db.subscriber.findUnique.mockResolvedValue(null);
    expect((await newsletter.subscribeToNewsletter("a@example.com")).success).toBe(true);
    expect(console.info).toHaveBeenCalledWith(expect.stringContaining("/newsletter/confirm?token="));
    expect(mailer.sendConfirmationEmail).not.toHaveBeenCalled();
  });

  it("rejects invalid and oversized addresses", async () => {
    for (const bad of ["not-an-email", "a@b", `${"a".repeat(250)}@example.com`]) {
      expect((await newsletter.subscribeToNewsletter(bad)).success, bad).toBe(false);
    }
    expect(db.subscriber.upsert).not.toHaveBeenCalled();
  });

  it("rate-limits repeated attempts from one IP", async () => {
    db.subscriber.findUnique.mockResolvedValue({ confirmedAt: new Date(), unsubscribedAt: null });
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await newsletter.subscribeToNewsletter("a@example.com"));
    expect(results.slice(0, 5).every((r) => r.success)).toBe(true);
    expect(results[5].message).toMatch(/too many/i);
  });

  it("returns a friendly error when the database fails", async () => {
    db.subscriber.findUnique.mockRejectedValue(new Error("db down"));
    expect((await newsletter.subscribeToNewsletter("a@example.com")).success).toBe(false);
    expect(reportServerError).toHaveBeenCalled();
  });
});

describe("confirmSubscription", () => {
  it("confirms a pending subscriber", async () => {
    db.subscriber.findUnique.mockResolvedValue({ id: "s1", confirmedAt: null, unsubscribedAt: null, confirmationSentAt: minutesAgo(5) });
    expect(await newsletter.confirmSubscription(TOKEN)).toBe("confirmed");
    expect(db.subscriber.update.mock.calls[0][0].data.confirmedAt).toBeInstanceOf(Date);
  });

  it("is idempotent for an already-confirmed subscriber", async () => {
    db.subscriber.findUnique.mockResolvedValue({ id: "s1", confirmedAt: daysAgo(1), unsubscribedAt: null });
    expect(await newsletter.confirmSubscription(TOKEN)).toBe("confirmed");
    expect(db.subscriber.update).not.toHaveBeenCalled();
  });

  it("expires links after 7 days", async () => {
    db.subscriber.findUnique.mockResolvedValue({ id: "s1", confirmedAt: null, unsubscribedAt: null, confirmationSentAt: daysAgo(8) });
    expect(await newsletter.confirmSubscription(TOKEN)).toBe("expired");
    expect(db.subscriber.update).not.toHaveBeenCalled();
  });

  it("won't re-subscribe an unsubscribed address from an old link", async () => {
    db.subscriber.findUnique.mockResolvedValue({ id: "s1", confirmedAt: null, unsubscribedAt: daysAgo(1), confirmationSentAt: minutesAgo(5) });
    expect(await newsletter.confirmSubscription(TOKEN)).toBe("invalid");
  });

  it("rejects malformed and unknown tokens without a write", async () => {
    expect(await newsletter.confirmSubscription("short")).toBe("invalid");
    expect(await newsletter.confirmSubscription("<script>".repeat(8))).toBe("invalid");
    expect(db.subscriber.findUnique).not.toHaveBeenCalled();
    db.subscriber.findUnique.mockResolvedValue(null);
    expect(await newsletter.confirmSubscription(TOKEN)).toBe("invalid");
  });
});

describe("unsubscribe", () => {
  it("unsubscribes by token", async () => {
    db.subscriber.updateMany.mockResolvedValue({ count: 1 });
    expect(await newsletter.unsubscribe(TOKEN)).toBe("unsubscribed");
    expect(db.subscriber.updateMany.mock.calls[0][0].where).toEqual({ token: TOKEN, unsubscribedAt: null });
  });

  it("treats a repeat click as success", async () => {
    db.subscriber.updateMany.mockResolvedValue({ count: 0 });
    db.subscriber.count.mockResolvedValue(1);
    expect(await newsletter.unsubscribe(TOKEN)).toBe("unsubscribed");
  });

  it("reports unknown and malformed tokens", async () => {
    db.subscriber.updateMany.mockResolvedValue({ count: 0 });
    db.subscriber.count.mockResolvedValue(0);
    expect(await newsletter.unsubscribe(TOKEN)).toBe("invalid");
    expect(await newsletter.unsubscribe("../../etc")).toBe("invalid");
  });
});

describe("sendPostToSubscribers", () => {
  const post = { id: "p1", title: "T", excerpt: null, slug: "t", published: true, author: { name: "A" } };
  const recipients = [{ email: "a@example.com", token: TOKEN }, { email: "b@example.com", token: TOKEN }];

  beforeEach(() => {
    auth.mockResolvedValue(session("ADMIN"));
    db.post.findUnique.mockResolvedValue(post);
    db.post.updateMany.mockResolvedValue({ count: 1 });
    db.subscriber.findMany.mockResolvedValue(recipients);
    mailer.sendStoryEmails.mockResolvedValue({ sent: 2 });
  });

  it("is admin-only", async () => {
    for (const role of ["READER", "WRITER"] as const) {
      auth.mockResolvedValue(session(role));
      await expect(newsletter.sendPostToSubscribers("p1")).rejects.toThrow("Unauthorized");
    }
    expect(mailer.sendStoryEmails).not.toHaveBeenCalled();
  });

  it("sends only to confirmed, still-subscribed readers", async () => {
    const r = await newsletter.sendPostToSubscribers("p1");
    expect(r).toEqual({ success: true, message: "Sent to 2 subscribers." });
    expect(db.subscriber.findMany.mock.calls[0][0].where).toEqual({ confirmedAt: { not: null }, unsubscribedAt: null });
    expect(mailer.sendStoryEmails).toHaveBeenCalledWith(expect.objectContaining({ id: "p1", authorName: "A" }), recipients);
  });

  it("claims the story first so it can't be sent twice", async () => {
    await newsletter.sendPostToSubscribers("p1");
    expect(db.post.updateMany.mock.calls[0][0].where).toEqual({ id: "p1", newsletterSentAt: null });

    db.post.updateMany.mockResolvedValue({ count: 0 }); // already claimed
    mailer.sendStoryEmails.mockClear();
    const again = await newsletter.sendPostToSubscribers("p1");
    expect(again.message).toMatch(/already been emailed/);
    expect(mailer.sendStoryEmails).not.toHaveBeenCalled();
  });

  it("refuses drafts", async () => {
    db.post.findUnique.mockResolvedValue({ ...post, published: false });
    expect((await newsletter.sendPostToSubscribers("p1")).message).toMatch(/publish/i);
    expect(db.post.updateMany).not.toHaveBeenCalled();
  });

  it("releases the claim when there's nobody to send to", async () => {
    db.subscriber.findMany.mockResolvedValue([]);
    expect((await newsletter.sendPostToSubscribers("p1")).success).toBe(false);
    expect(db.post.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { newsletterSentAt: null } });
  });

  it("releases the claim if nothing was sent, so it can be retried", async () => {
    mailer.sendStoryEmails.mockResolvedValue({ sent: 0, error: new Error("Resend down") });
    const r = await newsletter.sendPostToSubscribers("p1");
    expect(r.message).toMatch(/nothing was sent/);
    expect(db.post.update).toHaveBeenCalledWith({ where: { id: "p1" }, data: { newsletterSentAt: null } });
    expect(reportServerError).toHaveBeenCalled();
  });

  it("keeps the claim after a partial send to avoid duplicates", async () => {
    mailer.sendStoryEmails.mockResolvedValue({ sent: 1, error: new Error("Resend down") });
    const r = await newsletter.sendPostToSubscribers("p1");
    expect(r.message).toMatch(/Sent to 1 of 2/);
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("explains when email isn't configured", async () => {
    mailer.isNewsletterConfigured.mockReturnValue(false);
    expect((await newsletter.sendPostToSubscribers("p1")).message).toMatch(/RESEND_API_KEY/);
    expect(db.post.updateMany).not.toHaveBeenCalled();
  });
});
