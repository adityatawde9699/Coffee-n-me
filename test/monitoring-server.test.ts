// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const capture = vi.fn();
const PostHog = vi.fn(function (this: object) {
  Object.assign(this, { captureExceptionImmediate: capture });
});
vi.mock("posthog-node", () => ({ PostHog }));

const after = vi.fn();
vi.mock("next/server", () => ({ after: (fn: () => unknown) => after(fn) }));

const monitoring = await import("@/lib/monitoring/server");
const { onRequestError } = await import("@/instrumentation");

const KEY = "phc_test";

beforeEach(() => {
  capture.mockReset().mockResolvedValue(undefined);
  PostHog.mockClear();
  after.mockReset();
  monitoring.resetServerErrorClientForTests();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", KEY);
});

afterEach(() => vi.unstubAllEnvs());

describe("captureServerError", () => {
  it("sends the error to PostHog with its context and no person profile", async () => {
    const error = new Error("boom");
    await monitoring.captureServerError(error, { route: "/x" });
    expect(PostHog).toHaveBeenCalledWith(KEY, expect.objectContaining({ flushAt: 1, disableGeoip: true }));
    expect(capture).toHaveBeenCalledWith(error, {
      distinctId: "server",
      properties: { route: "/x", runtime: "server", $process_person_profile: false },
    });
  });

  it("only logs when no PostHog key is configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    await monitoring.captureServerError(new Error("boom"));
    expect(PostHog).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });

  it("treats the placeholder key as not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "your-posthog-key");
    await monitoring.captureServerError(new Error("boom"));
    expect(PostHog).not.toHaveBeenCalled();
  });

  it("never throws, even when sending fails", async () => {
    capture.mockRejectedValue(new Error("network down"));
    await expect(monitoring.captureServerError(new Error("boom"))).resolves.toBeUndefined();
  });

  it("reuses one client across reports", async () => {
    await monitoring.captureServerError(new Error("a"));
    await monitoring.captureServerError(new Error("b"));
    expect(PostHog).toHaveBeenCalledTimes(1);
  });
});

describe("reportServerError", () => {
  it("sends after the response inside a request", async () => {
    monitoring.reportServerError(new Error("boom"), { query: "latest-posts" });
    expect(after).toHaveBeenCalledTimes(1);
    expect(capture).not.toHaveBeenCalled(); // not yet
    await after.mock.calls[0][0]();
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it("sends immediately outside a request", async () => {
    after.mockImplementation(() => {
      throw new Error("`after` was called outside a request scope");
    });
    monitoring.reportServerError(new Error("boom"));
    await vi.waitFor(() => expect(capture).toHaveBeenCalledTimes(1));
  });
});

describe("onRequestError", () => {
  const context = {
    routerKind: "App Router",
    routePath: "/search",
    routeType: "render",
    renderSource: "react-server-components",
    revalidateReason: undefined,
  } as const;

  it("reports uncaught server errors without the query string", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    const error = Object.assign(new Error("render failed"), { digest: "123" });
    await onRequestError(error, { path: "/search?q=private+thing", method: "GET", headers: {} }, context);
    const props = capture.mock.calls[0][1].properties;
    expect(props).toMatchObject({ path: "/search", method: "GET", routePath: "/search", digest: "123" });
    expect(JSON.stringify(props)).not.toContain("private");
  });

  it("only logs on the edge runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await onRequestError(new Error("edge"), { path: "/dashboard", method: "GET", headers: {} }, context);
    expect(capture).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled();
  });
});
