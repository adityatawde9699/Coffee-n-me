// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { db, resetDb, session } from "./mocks";

const auth = vi.fn();
vi.mock("@/lib/auth/auth", () => ({ auth: () => auth() }));
vi.mock("@/lib/db/prisma", () => ({ default: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const admin = await import("@/lib/actions/admin");

const form = (fields: Record<string, string>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  return fd;
};

beforeEach(() => {
  resetDb();
  auth.mockReset();
});

describe("admin actions require an admin", () => {
  for (const role of [null, "READER", "WRITER"] as const) {
    it(`rejects ${role ?? "signed-out"} callers`, async () => {
      auth.mockResolvedValue(role ? session(role) : null);
      await expect(admin.createCategory(form({ name: "Essays" }))).rejects.toThrow("Unauthorized");
      await expect(admin.deleteCategory("c1")).rejects.toThrow("Unauthorized");
      await expect(admin.createTag(form({ name: "tea" }))).rejects.toThrow("Unauthorized");
      await expect(admin.deleteTag("t1")).rejects.toThrow("Unauthorized");
      await expect(admin.updateUserRole("u2", "ADMIN")).rejects.toThrow("Unauthorized");
      expect(db.category.create).not.toHaveBeenCalled();
      expect(db.user.update).not.toHaveBeenCalled();
    });
  }
});

describe("categories and tags", () => {
  beforeEach(() => auth.mockResolvedValue(session("ADMIN")));

  it("creates a category with a slug", async () => {
    db.category.findFirst.mockResolvedValue(null);
    await admin.createCategory(form({ name: "  Café notes " }));
    expect(db.category.create).toHaveBeenCalledWith({ data: { name: "Café notes", slug: "cafe-notes" } });
  });

  it("rejects duplicates and empty names", async () => {
    db.category.findFirst.mockResolvedValue({ id: "c1" });
    await expect(admin.createCategory(form({ name: "Essays" }))).rejects.toThrow("already exists");
    await expect(admin.createCategory(form({ name: "   " }))).rejects.toThrow("required");
    await expect(admin.createTag(form({ name: "!!!" }))).rejects.toThrow("letters or numbers");
  });
});

describe("updateUserRole", () => {
  beforeEach(() => auth.mockResolvedValue(session("ADMIN", "admin-1")));

  it("changes another user's role", async () => {
    await admin.updateUserRole("u2", "WRITER");
    expect(db.user.update).toHaveBeenCalledWith({ where: { id: "u2" }, data: { role: "WRITER" } });
  });

  it("stops an admin demoting themselves", async () => {
    await expect(admin.updateUserRole("admin-1", "READER")).rejects.toThrow("own admin role");
  });

  it("rejects unknown roles", async () => {
    // @ts-expect-error — simulating a tampered form value
    await expect(admin.updateUserRole("u2", "SUPERUSER")).rejects.toThrow("Unknown role");
    expect(db.user.update).not.toHaveBeenCalled();
  });
});
