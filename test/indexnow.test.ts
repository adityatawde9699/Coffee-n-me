// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const reportServerError = vi.fn();
vi.mock("@/lib/monitoring/server", () => ({ reportServerError: (...a: unknown[]) => reportServerError(...a) }));
const after = vi.fn((fn: () => unknown) => fn());
vi.mock("next/server", () => ({ after: (fn: () => unknown) => after(fn) }));

// Pin the live site's address: the module deliberately never pings from localhost.
vi.mock("@/lib/site", () => ({
  siteConfig: { url: "https://coffeenme.example" },
  absoluteUrl: (path = "") => `https://coffeenme.example${path}`,
}));

const { submitToIndexNow, notifyIndexNow, indexNowKey } = await import("@/lib/seo/indexnow");
const { GET } = await import("@/app/indexnow-key.txt/route");

const KEY = "a1b2c3d4e5f6a7b8c9d0";
const fetchMock = vi.fn();

beforeEach(() => {
  vi.stubEnv("INDEXNOW_KEY", KEY);
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("VERCEL_ENV", "production");
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  reportServerError.mockReset();
  after.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("submitToIndexNow", () => {
  it("posts absolute, de-duplicated URLs with the key and its location", async () => {
    await submitToIndexNow(["/", "/article/a", "/article/a"]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.indexnow.org/indexnow");
    expect(JSON.parse(init.body)).toEqual({
      host: "coffeenme.example",
      key: KEY,
      keyLocation: "https://coffeenme.example/indexnow-key.txt",
      urlList: ["https://coffeenme.example/", "https://coffeenme.example/article/a"],
    });
  });

  it("treats 202 (key still being checked) as success", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 202 }));
    await submitToIndexNow(["/"]);
    expect(reportServerError).not.toHaveBeenCalled();
  });

  it("reports a rejected ping instead of throwing", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));
    await expect(submitToIndexNow(["/"])).resolves.toBeUndefined();
    expect(reportServerError).toHaveBeenCalledWith(
      expect.objectContaining({ message: "IndexNow responded 403" }),
      expect.objectContaining({ feature: "indexnow" }),
    );
  });

  it("reports a network failure instead of throwing", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));
    await expect(submitToIndexNow(["/"])).resolves.toBeUndefined();
    expect(reportServerError).toHaveBeenCalledTimes(1);
  });

  it("does nothing without a key, with a malformed key, or with nothing to send", async () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    await submitToIndexNow(["/"]);
    vi.stubEnv("INDEXNOW_KEY", "bad key!");
    await submitToIndexNow(["/"]);
    vi.stubEnv("INDEXNOW_KEY", KEY);
    await submitToIndexNow([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never pings from development or preview deployments", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await submitToIndexNow(["/"]);
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("VERCEL_ENV", "preview");
    await submitToIndexNow(["/"]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("notifyIndexNow", () => {
  it("sends after the response", async () => {
    notifyIndexNow(["/article/a"]);
    expect(after).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });

  it("sends straight away outside a request", async () => {
    after.mockImplementationOnce(() => {
      throw new Error("outside a request scope");
    });
    notifyIndexNow(["/article/a"]);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  });
});

describe("GET /indexnow-key.txt", () => {
  it("serves the key as plain text", async () => {
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toContain("text/plain");
    expect(await res.text()).toBe(KEY);
  });

  it("is a 404 when IndexNow is off", () => {
    vi.stubEnv("INDEXNOW_KEY", "");
    expect(indexNowKey()).toBeNull();
    expect(GET().status).toBe(404);
  });
});
