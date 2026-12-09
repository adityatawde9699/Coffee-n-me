// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Prisma } from "@prisma/client";
import { db, resetDb, session } from "./mocks";
import { revalidatePath } from "next/cache";

const auth = vi.fn();
vi.mock("@/lib/auth/auth", () => ({ auth: () => auth() }));
vi.mock("@/lib/db/prisma", () => ({ default: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));
const notifyIndexNow = vi.fn();
vi.mock("@/lib/seo/indexnow", () => ({ notifyIndexNow: (paths: string[]) => notifyIndexNow(paths) }));

const actions = await import("@/lib/actions/post");

const POST_ID = "post-1";
const owned = (authorId: string, extra: object = {}) => ({
  authorId,
  published: false,
  slug: "a-post",
  title: "A post",
  content: "<p>Body</p>",
  ...extra,
});

beforeEach(() => {
  resetDb();
  auth.mockReset();
  notifyIndexNow.mockReset();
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

describe("savePost — fields", () => {
  it("lets the author save their own post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, { title: "New title" });
    expect(db.post.update).toHaveBeenCalledWith({ where: { id: POST_ID }, data: { title: "New title" } });
  });

  it("never writes `featured` on a normal save", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, { title: "x", excerpt: "" });
    expect(db.post.update.mock.calls[0][0].data).not.toHaveProperty("featured");
  });

  it("rejects a writer trying to feature their own post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    // @ts-expect-error — not part of the accepted input
    await expect(actions.savePost(POST_ID, { featured: true })).rejects.toThrow();
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("blocks writers from editing someone else's post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("someone-else"));
    await expect(actions.savePost(POST_ID, { title: "x" })).rejects.toThrow("Unauthorized");
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("blocks a writer who has been demoted to reader", async () => {
    auth.mockResolvedValue(session("READER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await expect(actions.savePost(POST_ID, { title: "x" })).rejects.toThrow("Unauthorized");
  });

  it("lets admins edit any post", async () => {
    auth.mockResolvedValue(session("ADMIN", "a1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, { title: "Edited by admin" });
    expect(db.post.update).toHaveBeenCalled();
  });

  it("reports a missing post", async () => {
    auth.mockResolvedValue(session("ADMIN"));
    db.post.findUnique.mockResolvedValue(null);
    await expect(actions.savePost(POST_ID, { title: "x" })).rejects.toThrow("Post not found");
  });

  it("sanitizes content and recomputes reading time", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, { content: '<p>Hi</p><script>alert(1)</script><img src="x" onerror="alert(1)">' });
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
    await expect(actions.savePost(POST_ID, { slug: "taken" })).rejects.toThrow("slug is already taken");
  });
});

describe("publishing, unpublishing, deleting", () => {
  it("refuses to publish an empty post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { content: "" }));
    await expect(actions.savePost(POST_ID, {}, undefined, { publish: true })).rejects.toThrow("required to publish");
  });

  it("publishes the author's post with a timestamp", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, {}, undefined, { publish: true });
    const data = db.post.update.mock.calls[0][0].data;
    expect(data.published).toBe(true);
    expect(data.publishedAt).toBeInstanceOf(Date);
  });

  it("blocks non-owners from publishing, unpublishing and deleting", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("someone-else"));
    await expect(actions.savePost(POST_ID, {}, undefined, { publish: true })).rejects.toThrow("Unauthorized");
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

describe("savePost — tags", () => {
  it("rejects malformed tag ids before touching the database", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    await expect(actions.savePost(POST_ID, {}, ["nope"])).rejects.toThrow();
    expect(db.post.findUnique).not.toHaveBeenCalled();
  });

  it("blocks non-owners", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("someone-else"));
    await expect(
      actions.savePost(POST_ID, {}, ["3c127fd0-1e51-44e7-b0cf-396772aaa1e6"])
    ).rejects.toThrow("Unauthorized");
  });
});

describe("savePost — atomic save and publish", () => {
  const TAG = "3c127fd0-1e51-44e7-b0cf-396772aaa1e6";

  it("writes fields, tags and the publish flag in a single update", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, { title: "Final" }, [TAG], { publish: true });
    expect(db.post.update).toHaveBeenCalledTimes(1);
    const data = db.post.update.mock.calls[0][0].data;
    expect(data).toMatchObject({
      title: "Final",
      tags: { set: [{ id: TAG }] },
      published: true,
    });
    expect(data.publishedAt).toBeInstanceOf(Date);
  });

  it("checks the content being saved, not the old content, before publishing", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { content: "" }));
    // Old content is empty but this save supplies some: publishing is allowed.
    await actions.savePost(POST_ID, { content: "<p>Now it has words</p>" }, undefined, { publish: true });
    expect(db.post.update.mock.calls[0][0].data.published).toBe(true);
  });

  it("writes nothing when the post can't be published", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await expect(
      actions.savePost(POST_ID, { title: "New", content: "<script>only</script>" }, [TAG], { publish: true })
    ).rejects.toThrow("required to publish");
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("writes nothing when the tags are invalid", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await expect(actions.savePost(POST_ID, { title: "New" }, ["bad"])).rejects.toThrow();
    expect(db.post.update).not.toHaveBeenCalled();
  });

  it("leaves tags alone when none are passed", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, { title: "x" });
    expect(db.post.update.mock.calls[0][0].data).not.toHaveProperty("tags");
  });

  it("keeps the original publish date when re-saving a live post", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { published: true }));
    await actions.savePost(POST_ID, { title: "Typo fix" }, undefined, { publish: true });
    expect(db.post.update.mock.calls[0][0].data).not.toHaveProperty("publishedAt");
  });

  it("turns a missing tag into a readable error", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    db.post.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("missing", { code: "P2025", clientVersion: "test" })
    );
    await expect(actions.savePost(POST_ID, {}, [TAG])).rejects.toThrow("no longer exists");
  });

  it("refreshes the old URL when the slug changes", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { slug: "old-slug" }));
    db.post.update.mockResolvedValue({ id: POST_ID, slug: "new-slug" });
    await actions.savePost(POST_ID, { slug: "new-slug" });
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/article/old-slug");
    expect(vi.mocked(revalidatePath)).toHaveBeenCalledWith("/article/new-slug");
  });
});

describe("search engine notifications (IndexNow)", () => {
  it("announces a story when it is published", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.savePost(POST_ID, { title: "Hello" }, undefined, { publish: true });
    expect(notifyIndexNow).toHaveBeenCalledWith(["/", "/article/a-post"]);
  });

  it("says nothing about drafts", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    db.post.update.mockResolvedValue({ id: POST_ID, slug: "a-post", published: false });
    await actions.savePost(POST_ID, { title: "Draft" });
    expect(notifyIndexNow).not.toHaveBeenCalled();
  });

  it("announces edits to a live story, and its old URL when renamed", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { published: true, slug: "old-slug" }));
    db.post.update.mockResolvedValue({ id: POST_ID, slug: "new-slug", published: true });
    await actions.savePost(POST_ID, { slug: "new-slug" });
    expect(notifyIndexNow).toHaveBeenCalledWith(["/", "/article/new-slug", "/article/old-slug"]);
  });

  it("doesn't announce a renamed draft's old URL when it is first published", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { slug: "draft-slug" }));
    db.post.update.mockResolvedValue({ id: POST_ID, slug: "final-slug", published: true });
    await actions.savePost(POST_ID, { slug: "final-slug" }, undefined, { publish: true });
    expect(notifyIndexNow).toHaveBeenCalledWith(["/", "/article/final-slug"]);
  });

  it("announces a live story being unpublished or deleted, so it is dropped", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1", { published: true }));
    await actions.unpublishPost(POST_ID);
    expect(notifyIndexNow).toHaveBeenLastCalledWith(["/", "/article/a-post"]);
    await actions.deletePost(POST_ID);
    expect(notifyIndexNow).toHaveBeenCalledTimes(2);
  });

  it("stays quiet when a draft is unpublished or deleted", async () => {
    auth.mockResolvedValue(session("WRITER", "w1"));
    db.post.findUnique.mockResolvedValue(owned("w1"));
    await actions.unpublishPost(POST_ID);
    await actions.deletePost(POST_ID);
    expect(notifyIndexNow).not.toHaveBeenCalled();
  });
});
