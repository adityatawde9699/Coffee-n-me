"use server";

import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/db/prisma";
import { PostUpdateInput, postUpdateSchema, tagIdsSchema } from "@/lib/validation/post";
import { estimateReadingTime } from "@/lib/utils/reading-time";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { revalidatePath, revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";
import { notifyIndexNow } from "@/lib/seo/indexnow";

/** Signed in as a WRITER or ADMIN. Readers can't create or change posts. */
async function requireWriter() {
  const session = await auth();
  if (!session || (session.user.role !== "WRITER" && session.user.role !== "ADMIN")) {
    throw new Error("Unauthorized");
  }
  return session;
}

/**
 * The post exists and the caller may change it: its author (still a writer),
 * or any admin. A writer demoted to reader loses access to their old posts.
 */
async function requirePostAccess(id: string) {
  const session = await requireWriter();
  const post = await prisma.post.findUnique({
    where: { id },
    select: { authorId: true, slug: true, title: true, content: true, published: true },
  });
  if (!post) throw new Error("Post not found");
  if (post.authorId !== session.user.id && session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }
  return { session, post };
}

/** Invalidate every cached view of a post after it changes. */
function revalidatePost(slug?: string) {
  revalidateTag("posts");
  revalidatePath("/");
  revalidatePath("/dashboard/posts");
  if (slug) revalidatePath(`/article/${slug}`);
}

export async function createDraft() {
  const session = await requireWriter();

  const post = await prisma.post.create({
    data: {
      title: "Untitled Post",
      slug: `untitled-${Date.now()}`,
      content: "",
      authorId: session.user.id,
    },
  });

  revalidatePath("/dashboard/posts");
  return post;
}

export type SavePostOptions = {
  /** Also publish the post. Fails without changing anything if it can't be published. */
  publish?: boolean;
};

/**
 * Save a post's fields and tags, optionally publishing it, as ONE database
 * write. Prisma runs a single update with nested writes in a transaction, so
 * a failure (bad slug, missing tag, empty content) leaves the post exactly
 * as it was — never saved-but-unpublished or published-with-stale-tags.
 *
 * `tagIds` replaces the post's tags; pass undefined to leave them unchanged.
 */
export async function savePost(
  id: string,
  data: PostUpdateInput,
  tagIds?: string[],
  options: SavePostOptions = {}
) {
  // Validate + whitelist incoming fields (never trust the client payload).
  const parsed = postUpdateSchema.safeParse(data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid post data";
    console.error("[savePost] Validation failed:", JSON.stringify(parsed.error.issues));
    throw new Error(msg);
  }

  let tags: string[] | undefined;
  if (tagIds !== undefined) {
    const parsedTags = tagIdsSchema.safeParse(tagIds);
    if (!parsedTags.success) {
      throw new Error(parsedTags.error.issues[0]?.message ?? "Invalid tags");
    }
    tags = parsedTags.data;
  }

  const { post: existing } = await requirePostAccess(id);

  // Unchecked variant lets us set scalar foreign keys (categoryId) directly.
  const updateData: Prisma.PostUncheckedUpdateInput = { ...parsed.data };

  // Sanitize + recompute reading time whenever content changes.
  const content =
    typeof parsed.data.content === "string"
      ? sanitizeArticleHtml(parsed.data.content)
      : existing.content;
  if (typeof parsed.data.content === "string") {
    updateData.content = content;
    updateData.readingTime = estimateReadingTime(content);
  }

  if (tags) {
    updateData.tags = { set: tags.map((tagId) => ({ id: tagId })) };
  }

  if (options.publish) {
    const title = parsed.data.title ?? existing.title;
    if (!title.trim() || !content.trim()) {
      throw new Error("Title and content are required to publish");
    }
    updateData.published = true;
    // Re-saving a live post keeps its original publish date.
    if (!existing.published) updateData.publishedAt = new Date();
  }

  let post;
  try {
    post = await prisma.post.update({ where: { id }, data: updateData });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002") {
        throw new Error("That slug is already taken. Please choose another.");
      }
      // Record missing: the post was deleted, or a selected tag was, mid-save.
      if (err.code === "P2025" || err.code === "P2018") {
        throw new Error("This story or one of its tags no longer exists. Reload and try again.");
      }
    }
    console.error("[savePost] Database error:", err);
    throw err;
  }

  // A slug change leaves the old URL cached too.
  if (existing.slug !== post.slug) revalidatePath(`/article/${existing.slug}`);
  revalidatePost(post.slug);

  // Tell search engines about live changes; drafts stay private. A renamed
  // live story also reports its old URL, which now 404s.
  if (post.published) {
    const paths = ["/", `/article/${post.slug}`];
    if (existing.published && existing.slug !== post.slug) paths.push(`/article/${existing.slug}`);
    notifyIndexNow(paths);
  }
  return post;
}

export async function unpublishPost(id: string) {
  const { post: existing } = await requirePostAccess(id);

  const post = await prisma.post.update({
    where: { id },
    data: { published: false, publishedAt: null },
  });

  revalidatePost(post.slug);
  // The article URL now 404s; let search engines drop it.
  if (existing.published) notifyIndexNow(["/", `/article/${post.slug}`]);
  return post;
}

export async function deletePost(id: string) {
  const { post } = await requirePostAccess(id);

  await prisma.post.delete({ where: { id } });

  revalidatePost(post.slug);
  if (post.published) notifyIndexNow(["/", `/article/${post.slug}`]);
}

export async function setPostFeatured(id: string, featured: boolean) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized — only admins can feature posts");
  }

  const post = await prisma.post.update({
    where: { id },
    data: { featured: featured === true },
  });

  revalidatePost(post.slug);
  return post;
}
