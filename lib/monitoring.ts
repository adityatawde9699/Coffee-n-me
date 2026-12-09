/**
 * Browser error reporting, used by the error boundaries: logs to the console
 * and forwards to PostHog.
 *
 * Server code should use `reportServerError` from `@/lib/monitoring/server`,
 * which sends to PostHog from Node. Uncaught server errors are reported
 * automatically by `onRequestError` in instrumentation.ts.
 */
export function reportError(
  error: unknown,
  context?: Record<string, unknown>
): void {
  // Always log — captured by Vercel's function logs on the server.
  console.error("[reportError]", error, context ?? {});

  if (typeof window === "undefined") return;

  // Best-effort client telemetry; never let reporting throw.
  import("posthog-js")
    .then(({ default: posthog }) => {
      const err = error instanceof Error ? error : new Error(String(error));
      posthog.capture("$exception", {
        message: err.message,
        stack: err.stack,
        ...context,
      });
    })
    .catch(() => {});
}
