import "server-only";
import { PostHog } from "posthog-node";
import { after } from "next/server";

/**
 * Server-side error reporting. Sends exceptions to PostHog error tracking
 * (the same project the browser analytics use) and always logs to the
 * console, which Vercel keeps in its function logs.
 *
 * Reports carry where the error happened (route, method, digest) but never
 * user data: no emails, names, IP addresses or query strings.
 *
 * Browser code uses `reportError` from `@/lib/monitoring` instead; this
 * module pulls in the Node SDK and must not reach the client bundle.
 */

export type ErrorContext = Record<string, string | number | boolean | undefined>;

let client: PostHog | null | undefined;

function getClient(): PostHog | null {
  if (client !== undefined) return client;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  client =
    key && !key.startsWith("your-")
      ? new PostHog(key, {
          host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://app.posthog.com",
          // Serverless functions can freeze right after responding, so send
          // each event at once instead of batching.
          flushAt: 1,
          flushInterval: 0,
          disableGeoip: true,
        })
      : null;
  return client;
}

/** Log and send an error now. Never throws. */
export async function captureServerError(error: unknown, context: ErrorContext = {}): Promise<void> {
  console.error("[server error]", error, context);

  const posthog = getClient();
  if (!posthog) return;

  try {
    await posthog.captureExceptionImmediate(error, {
      distinctId: "server",
      properties: {
        ...context,
        $process_person_profile: false, // don't create a fake "server" person
        runtime: "server",
      },
    });
  } catch (sendError) {
    console.error("[server error] failed to report to PostHog", sendError);
  }
}

/**
 * Report an error that was caught and handled (the user saw a fallback), so
 * it isn't lost. Sends after the response when possible, so the user isn't
 * kept waiting; outside a request (for example during a build) sends now.
 */
export function reportServerError(error: unknown, context: ErrorContext = {}): void {
  try {
    after(() => captureServerError(error, context));
  } catch {
    void captureServerError(error, context);
  }
}

/** For tests: forget the cached client so env changes take effect. */
export function resetServerErrorClientForTests() {
  client = undefined;
}
