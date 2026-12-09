import "server-only";
import { after } from "next/server";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { reportServerError } from "@/lib/monitoring/server";

/**
 * IndexNow: tell Bing (and the other engines that share it: Yandex, Seznam,
 * Naver; DuckDuckGo uses Bing) that a URL changed, instead of waiting for a
 * recrawl. Google does not take part; Search Console covers it.
 *
 * Ownership is proved by a key the site also serves at KEY_PATH.
 */
const ENDPOINT = "https://api.indexnow.org/indexnow";
export const KEY_PATH = "/indexnow-key.txt";
const KEY_RE = /^[A-Za-z0-9-]{8,128}$/;

/** The configured key, or null when IndexNow is off or the key is malformed. */
export function indexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim();
  return key && KEY_RE.test(key) ? key : null;
}

/**
 * Only the live site pings. Local and preview deployments share the
 * production URL in NEXT_PUBLIC_APP_URL, and pinging from them would
 * announce changes that never went live.
 */
function isLiveSite(): boolean {
  if (process.env.NODE_ENV !== "production") return false;
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return false;
  const host = new URL(siteConfig.url).hostname;
  return host !== "localhost" && host !== "127.0.0.1";
}

/** Send the URLs now. Never throws: a failed ping only delays indexing. */
export async function submitToIndexNow(paths: string[]): Promise<void> {
  const key = indexNowKey();
  if (!key || !isLiveSite() || paths.length === 0) return;

  const urlList = [...new Set(paths.map((p) => absoluteUrl(p)))];
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(siteConfig.url).host,
        key,
        keyLocation: absoluteUrl(KEY_PATH),
        urlList,
      }),
      signal: AbortSignal.timeout(5000),
    });
    // 200 = accepted, 202 = accepted while the key is being verified.
    if (res.status !== 200 && res.status !== 202) {
      throw new Error(`IndexNow responded ${res.status}`);
    }
  } catch (error) {
    reportServerError(error, { feature: "indexnow", urls: urlList.join(" ") });
  }
}

/**
 * Announce changed pages after the response is sent, so saving a story
 * isn't slowed down by a third-party request.
 */
export function notifyIndexNow(paths: string[]): void {
  try {
    after(() => submitToIndexNow(paths));
  } catch {
    void submitToIndexNow(paths);
  }
}
