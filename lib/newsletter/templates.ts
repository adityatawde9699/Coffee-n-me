import { absoluteUrl, siteConfig } from "@/lib/site";

/**
 * Newsletter emails. Plain functions with no I/O so they're easy to test.
 * Every value that comes from a story or a reader is HTML-escaped.
 */

export type Email = { subject: string; html: string; text: string };

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const confirmUrl = (token: string) =>
  absoluteUrl(`/newsletter/confirm?token=${encodeURIComponent(token)}`);

/** The page with an "Unsubscribe" button, linked from the email body. */
export const unsubscribeUrl = (token: string) =>
  absoluteUrl(`/newsletter/unsubscribe?token=${encodeURIComponent(token)}`);

/** RFC 8058 one-click endpoint, used by mail clients' built-in button. */
export const oneClickUnsubscribeUrl = (token: string) =>
  absoluteUrl(`/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`);

/** Headers that make Gmail, Apple Mail etc. show their own unsubscribe button. */
export const unsubscribeHeaders = (token: string) => ({
  "List-Unsubscribe": `<${oneClickUnsubscribeUrl(token)}>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

// Inline styles only: most mail clients ignore <style> blocks.
const layout = (body: string, footer: string) => `<!doctype html>
<html lang="en">
<body style="margin:0;padding:0;background:#f6f3ee;">
  <div style="max-width:560px;margin:0 auto;padding:40px 24px;font-family:Georgia,'Times New Roman',serif;color:#2a2622;">
    <p style="margin:0 0 32px;font-size:15px;color:#7a6f63;">${escapeHtml(siteConfig.name)}</p>
    ${body}
    <hr style="margin:40px 0 16px;border:none;border-top:1px solid #e4ddd3;">
    <p style="margin:0;font-family:Arial,sans-serif;font-size:12px;line-height:1.6;color:#8a8076;">${footer}</p>
  </div>
</body>
</html>`;

const button = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#c98a4b;color:#1a1714;font-family:Arial,sans-serif;font-size:15px;text-decoration:none;">${escapeHtml(label)}</a>`;

export function confirmationEmail(token: string): Email {
  const url = confirmUrl(token);
  return {
    subject: `Confirm your subscription to ${siteConfig.name}`,
    html: layout(
      `<h1 style="margin:0 0 16px;font-size:26px;font-weight:normal;line-height:1.25;">Confirm your subscription</h1>
    <p style="margin:0 0 24px;font-size:17px;line-height:1.6;">Click below to start getting new stories by email. If you didn't sign up, ignore this email and you won't hear from us again.</p>
    ${button(url, "Confirm subscription")}`,
      `This link expires in 7 days. Or paste it into your browser: ${escapeHtml(url)}`
    ),
    text: `Confirm your subscription to ${siteConfig.name}

Open this link to start getting new stories by email:
${url}

If you didn't sign up, ignore this email and you won't hear from us again.
The link expires in 7 days.`,
  };
}

export type StoryForEmail = {
  title: string;
  excerpt: string | null;
  slug: string;
  authorName: string | null;
};

export function storyEmail(post: StoryForEmail, token: string): Email {
  const url = absoluteUrl(`/article/${post.slug}`);
  const unsubscribe = unsubscribeUrl(token);
  const byline = post.authorName ? `By ${post.authorName}` : "";
  return {
    subject: post.title,
    html: layout(
      `<h1 style="margin:0 0 12px;font-size:30px;font-weight:normal;line-height:1.2;">${escapeHtml(post.title)}</h1>
    ${byline ? `<p style="margin:0 0 20px;font-family:Arial,sans-serif;font-size:14px;color:#7a6f63;">${escapeHtml(byline)}</p>` : ""}
    ${post.excerpt ? `<p style="margin:0 0 28px;font-size:18px;line-height:1.6;">${escapeHtml(post.excerpt)}</p>` : ""}
    ${button(url, "Read the story")}`,
      `You're getting this because you subscribed to new stories from ${escapeHtml(siteConfig.name)}. <a href="${escapeHtml(unsubscribe)}" style="color:#8a8076;">Unsubscribe</a>`
    ),
    text: [
      post.title,
      byline,
      "",
      post.excerpt ?? "",
      "",
      `Read the story: ${url}`,
      "",
      "—",
      `You're getting this because you subscribed to new stories from ${siteConfig.name}.`,
      `Unsubscribe: ${unsubscribe}`,
    ]
      .filter((line, i, all) => !(line === "" && all[i - 1] === ""))
      .join("\n"),
  };
}
