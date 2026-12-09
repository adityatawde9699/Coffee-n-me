import type { Instrumentation } from "next";

/**
 * Next.js instrumentation hook — runs once when the server process starts.
 * Used here to validate environment configuration early and loudly.
 */
export async function register() {
  // Only run on the Node.js server runtime (not edge / browser).
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { validateEnv } = await import("@/lib/env");
    validateEnv();
  }
}

/**
 * Called by Next.js for every uncaught server error: page and layout
 * renders, server actions, route handlers. One place catches them all, so
 * individual pages don't need their own reporting.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  // The PostHog Node SDK can't run on the edge (middleware); those errors
  // still reach the console.
  if (process.env.NEXT_RUNTIME !== "nodejs") {
    console.error("[edge error]", error);
    return;
  }

  const { captureServerError } = await import("@/lib/monitoring/server");
  await captureServerError(error, {
    // Drop the query string: it can hold search terms or tokens.
    path: request.path.split("?")[0],
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    routerKind: context.routerKind,
    renderSource: context.renderSource,
    // Matches the digest the browser error boundary reports.
    digest: (error as { digest?: string }).digest,
  });
};
