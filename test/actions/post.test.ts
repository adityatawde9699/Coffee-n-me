// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prisma } from "@prisma/client";
import { db, resetDb, session } from "./mocks";

const auth = vi.fn();
vi.mock("@/lib/auth/auth", () => ({ auth: () => auth() }));
vi.mock("@/lib/db/prisma", () => ({ default: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

const actions = await import("@/lib/actions/post");

const POST_ID = "post-1";
const owned = (authorId: string, extra: object = {}) => ({
  authorId,
  slug: "a-post",
  title: "A post",
  content: "<p>Body</p>",
  ...extra,
});

beforeEach(() => {
  resetDb();
  auth.mockReset();
  db.post.update.mockImplementation(async ({ data }) => ({ id: POST_ID, slug: "a-post", ...data }));
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createDraft", () => {
  it("rejects signed-out users and readers", async () => {
    auth.mockResolvedValue(null);
    await expect(actions.createDraft()).rejects.toThrow("Unauthorized");
    auth.mockResolvedValue(session("READER"));
    await expect(actions.createDraft()).rejects.toThrow("Unauthorized");
    expect(db.post.create).not.toHaveBeenCalled();
  });

  it("creates the draft for the signed-in writer", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.create.mockResolvedValue({ id: POST_ID });
    await actions.createDraft();
    expect(db.post.create.mock.calls[0][0].data.authorId).toBe("w1");
  });
});

describe("updatePost", () => {
  it("lets the author save their own post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.updatePost(POST_ID, { title: "New title" });
    expect(db.post.update).toHaveBeenCalledWith({ where: { id: POST_ID }, data: { title: "New title" } });
  });

  it("never writes `featured` on a normal save", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.updatePost(POST_ID, { title: "x", excerpt: "" });
    expect(db.post.update.mock.calls[0][0].data).not.toHaveProperty("featured");
  });

  it("rejects a writer trying to feature their own post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    // @ts-expect-error — not part of the accepted input
    await expect(actions.updatePost(POST_ID, { featured: true })).rejects.toThrow();
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("blocks writers from editing someone else's post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("someone-else"));
    await expect(actions.updatePost(POST_ID, { title: "x" })).rejects.toThrow("Unauthorized");
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("blocks a writer who has been demoted to reader", async () => {
    auth.mockResolvedValue(session("READER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await expect(actions.updatePost(POST_ID, { title: "x" })).rejects.toThrow("Unauthorized");
  });

  it("lets admins edit any post", async () => {
    auth.mockResolvedValue(session("ADMIN", "a1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.updatePost(POST_ID, { title: "Edited by admin" });
    expect(db.post.update).toHaveBeenCalled();
  });

  it("reports a missing post", async () => {
    auth.mockResolvedValue(session("ADMIN"));
    db.post.findUnique.mockResolvedValue(null);
    await expect(actions.updatePost(POST_ID, { title: "x" })).rejects.toThrow("Post not found");
  });

  it("sanitizes content and recomputes reading time", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.updatePost(POST_ID, { content: '<p>Hi</p><script>alert(1)</script><img src="x" onerror="alert(1)">' });
    const data = db.post.update.mock.calls[0][0].data;
    expect(data.content).not.toMatch(/script|onerror/);
    expect(data.readingTime).toBeGreaterThanOrEqual(1);
  });

  it("turns a duplicate slug into a readable error", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    db.post.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "test" })
    );
    await expect(actions.updatePost(POST_ID, { slug: "taken" })).rejects.toThrow("slug is already taken");
  });
});

describe("publishPost / unpublishPost / deletePost", () => {
  it("refuses to publish an empty post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { content: "" }));
    await expect(actions.publishPost(POST_ID)).rejects.toThrow("required to publish");
  });

  it("publishes the author's post with a timestamp", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.publishPost(POST_ID);
    const data = db.post.update.mock.calls[0][0].data;
    expect(data.published).toBe(true);
    expect(data.publishedAt).toBeInstanceOf(Date);
  });

  it("blocks non-owners from publishing, unpublishing and deleting", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("someone-else"));
    await expect(actions.publishPost(POST_ID)).rejects.toThrow("Unauthorized");
    await expect(actions.unpublishPost(POST_ID)).rejects.toThrow("Unauthorized");
    await expect(actions.deletePost(POST_ID)).rejects.toThrow("Unauthorized");
    expect(db.post.update).not.toHaveBeenCalled();
    expect(db.post.delete).not.toHaveBeenCalled();
  });

  it("deletes the author's own post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.deletePost(POST_ID);
    expect(db.post.delete).toHaveBeenCalledWith({ where: { id: POST_ID } });
  });
});

describe("setPostFeatured", () => {
  it("is admin-only", async () => {
    auth.mockResolvedValue(session("WRITER"));
    await expect(actions.setPostFeatured(POST_ID, true)).rejects.toThrow("only admins");
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("lets admins feature a post", async () => {
    auth.mockResolvedValue(session("ADMIN"));
    await actions.setPostFeatured(POST_ID, true);
    expect(db.post.update.mock.calls[0][0].data).toEqual({ featured: true });
  });
});

describe("updatePostTags", () => {
  it("rejects malformed tag ids before touching the database", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    await expect(actions.updatePostTags(POST_ID, ["nope"])).rejects.toThrow();
    expect(db.post.findUnique).not.toHaveBeenCalled();
  });

  it("blocks non-owners", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("someone-else"));
    await expect(
      actions.updatePostTags(POST_ID, ["3c127fd0-1e51-44e7-b0cf-396772aaa1e6"])
    ).rejects.toThrow("Unauthorized");
  });
});
