// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { db, resetDb } from "./mocks";

let ip = "203.0.113.1";
vi.mock("@/lib/db/prisma", () => ({ default: db }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": ip }),
}));

const { subscribeToNewsletter } = await import("@/lib/actions/newsletter");

let n = 0;
beforeEach(() => {
  resetDb();
  ip = `203.0.113.${++n}`; // fresh rate-limit bucket per test
});

describe("subscribeToNewsletter", () => {
  it("stores a new, normalized address", async () => {
    db.subscriber.findUnique.mockResolvedValue(null);
    const r = await subscribeToNewsletter("  Reader@Example.COM ");
    expect(r.success).toBe(true);
    expect(db.subscriber.create).toHaveBeenCalledWith({ data: { email: "reader@example.com" } });
  });

  it("treats an existing subscriber as success without a second insert", async () => {
    db.subscriber.findUnique.mockResolvedValue({ id: "s1" });
    const r = await subscribeToNewsletter("reader@example.com");
    expect(r.success).toBe(true);
    expect(db.subscriber.create).not.toHaveBeenCalled();
  });

  it("rejects invalid and oversized addresses", async () => {
    for (const bad of ["not-an-email", "a@b", `${"a".repeat(250)}@example.com`]) {
      expect((await subscribeToNewsletter(bad)).success, bad).toBe(false);
    }
    expect(db.subscriber.create).not.toHaveBeenCalled();
  });

  it("rate-limits repeated attempts from one address", async () => {
    db.subscriber.findUnique.mockResolvedValue({ id: "s1" });
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await subscribeToNewsletter("reader@example.com"));
    expect(results.slice(0, 5).every((r) => r.success)).toBe(true);
    expect(results[5]).toMatchObject({ success: false, message: expect.stringMatching(/too many/i) });
  });

  it("returns a friendly error when the database fails", async () => {
    db.subscriber.findUnique.mockRejectedValue(new Error("db down"));
    const r = await subscribeToNewsletter("reader@example.com");
    expect(r).toMatchObject({ success: false });
  });
});
