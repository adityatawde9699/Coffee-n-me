// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  confirmationEmail,
  storyEmail,
  unsubscribeHeaders,
} from "@/lib/newsletter/templates";

const send = vi.fn();
const batchSend = vi.fn();
vi.mock("resend", () => ({
  Resend: vi.fn(function (this: object) {
    Object.assign(this, { emails: { send }, batch: { send: batchSend } });
  }),
}));

const mailer = await import("@/lib/newsletter/mailer");

const TOKEN = "tok_" + "x".repeat(40);
const post = { id: "p1", title: "Tea & <Toast>", excerpt: 'A "quiet" morning', slug: "tea-toast", authorName: "Ada" };

describe("templates", () => {
  it("escapes story values in HTML but keeps them readable in text", () => {
    const email = storyEmail(post, TOKEN);
    expect(email.html).toContain("Tea &amp; &lt;Toast&gt;");
    expect(email.html).not.toContain("<Toast>");
    expect(email.html).toContain("A &quot;quiet&quot; morning");
    expect(email.text).toContain("Tea & <Toast>");
    expect(email.subject).toBe("Tea & <Toast>");
  });

  it("links to the story and to the reader's own unsubscribe page", () => {
    const email = storyEmail(post, TOKEN);
    expect(email.html).toContain("/article/tea-toast");
    expect(email.html).toContain(`/newsletter/unsubscribe?token=${TOKEN}`);
    expect(email.text).toContain(`/newsletter/unsubscribe?token=${TOKEN}`);
  });

  it("omits the excerpt and byline when missing", () => {
    const email = storyEmail({ ...post, excerpt: null, authorName: null }, TOKEN);
    expect(email.text).not.toContain("By ");
    expect(email.text).not.toMatch(/\n\n\n/);
  });

  it("sends the confirmation link in both parts", () => {
    const email = confirmationEmail(TOKEN);
    expect(email.html).toContain(`/newsletter/confirm?token=${TOKEN}`);
    expect(email.text).toContain(`/newsletter/confirm?token=${TOKEN}`);
  });

  it("sets RFC 8058 one-click unsubscribe headers", () => {
    expect(unsubscribeHeaders(TOKEN)).toEqual({
      "List-Unsubscribe": expect.stringMatching(new RegExp(`^<https?://.+/api/newsletter/unsubscribe\\?token=${TOKEN}>$`)),
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });
});

describe("mailer", () => {
  beforeEach(() => {
    send.mockReset().mockResolvedValue({ data: { id: "e1" }, error: null });
    batchSend.mockReset().mockResolvedValue({ data: { data: [] }, error: null });
    mailer.resetMailerForTests();
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("NEWSLETTER_FROM", "Coffee'n me <stories@example.com>");
    vi.useFakeTimers({ shouldAdvanceTime: true, advanceTimeDelta: 50 });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it("is unconfigured without a key or sender", () => {
    expect(mailer.isNewsletterConfigured()).toBe(true);
    vi.stubEnv("NEWSLETTER_FROM", "");
    expect(mailer.isNewsletterConfigured()).toBe(false);
    vi.stubEnv("NEWSLETTER_FROM", "x@example.com");
    vi.stubEnv("RESEND_API_KEY", "");
    mailer.resetMailerForTests();
    expect(mailer.isNewsletterConfigured()).toBe(false);
  });

  it("sends a confirmation from the configured sender", async () => {
    await mailer.sendConfirmationEmail("a@example.com", TOKEN);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({
      from: "Coffee'n me <stories@example.com>",
      to: "a@example.com",
      subject: expect.stringMatching(/confirm/i),
    }));
  });

  it("throws when Resend returns an error", async () => {
    send.mockResolvedValue({ data: null, error: { message: "domain not verified" } });
    await expect(mailer.sendConfirmationEmail("a@example.com", TOKEN)).rejects.toThrow("domain not verified");
  });

  it("sends stories in batches of 100 with per-reader unsubscribe headers", async () => {
    const recipients = Array.from({ length: 250 }, (_, i) => ({ email: `r${i}@example.com`, token: `${TOKEN}${i}` }));
    const result = await mailer.sendStoryEmails(post, recipients);
    expect(result).toEqual({ sent: 250 });
    expect(batchSend.mock.calls.map((c) => c[0].length)).toEqual([100, 100, 50]);
    const first = batchSend.mock.calls[0][0][0];
    expect(first.to).toBe("r0@example.com");
    expect(first.headers["List-Unsubscribe"]).toContain(`${TOKEN}0`);
    expect(batchSend.mock.calls.map((c) => c[1].idempotencyKey)).toEqual(["story-p1-0", "story-p1-100", "story-p1-200"]);
  });

  it("stops at the first failed batch and reports how many went out", async () => {
    batchSend
      .mockResolvedValueOnce({ data: {}, error: null })
      .mockResolvedValueOnce({ data: null, error: { message: "rate limited" } });
    const recipients = Array.from({ length: 250 }, (_, i) => ({ email: `r${i}@example.com`, token: TOKEN }));
    const result = await mailer.sendStoryEmails(post, recipients);
    expect(result.sent).toBe(100);
    expect(result.error?.message).toContain("rate limited");
    expect(batchSend).toHaveBeenCalledTimes(2);
  });

  it("treats a thrown network error as a failed batch", async () => {
    batchSend.mockRejectedValue(new Error("ECONNRESET"));
    const result = await mailer.sendStoryEmails(post, [{ email: "a@example.com", token: TOKEN }]);
    expect(result).toMatchObject({ sent: 0, error: expect.any(Error) });
  });
});
