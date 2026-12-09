"use server";

import { auth } from "@/lib/auth/auth";
import prisma from "@/lib/db/prisma";
import { PostUpdateInput, postUpdateSchema, tagIdsSchema } from "@/lib/validation/post";
import { estimateReadingTime } from "@/lib/utils/reading-time";
import { sanitizeArticleHtml } from "@/lib/sanitize";
import { revalidatePath, revalidateTag } from "next/cache";
import { Prisma } from "@prisma/client";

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
    select: { authorId: true, slug: true, title: true, content: true },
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

export async function updatePost(id: string, data: PostUpdateInput) {
  await requirePostAccess(id);

  // Validate + whitelist incoming fields (never trust the client payload).
  const parsed = postUpdateSchema.safeParse(data);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Invalid post data";
    console.error("[updatePost] Validation failed:", JSON.stringify(parsed.error.issues));
    throw new Error(msg);
  }

  // Unchecked variant lets us set scalar foreign keys (categoryId) directly.
  const updateData: Prisma.PostUncheckedUpdateInput = { ...parsed.data };

  // Sanitize + recompute reading time whenever content changes.
  if (typeof parsed.data.content === "string") {
    const clean = sanitizeArticleHtml(parsed.data.content);
    updateData.content = clean;
    updateData.readingTime = estimateReadingTime(clean);
  }

  let post;
  try {
    post = await prisma.post.update({ where: { id }, data: updateData });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new Error("That slug is already taken. Please choose another.");
    }
    console.error("[updatePost] Database error:", err);
    throw err;
  }

  revalidatePost(post.slug);
  return post;
}

export async function publishPost(id: string) {
  const { post: existing } = await requirePostAccess(id);

  if (!existing.title || !existing.content) {
    throw new Error("Title and content are required to publish");
  }

  const post = await prisma.post.update({
    where: { id },
    data: {
      published: true,
      publishedAt: new Date(),
      readingTime: estimateReadingTime(existing.content),
    },
  });

  revalidatePost(post.slug);
  return post;
}

export async function unpublishPost(id: string) {
  await requirePostAccess(id);

  const post = await prisma.post.update({
    where: { id },
    data: { published: false, publishedAt: null },
  });

  revalidatePost(post.slug);
  return post;
}

export async function deletePost(id: string) {
  const { post } = await requirePostAccess(id);

  await prisma.post.delete({ where: { id } });

  revalidatePost(post.slug);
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

export async function updatePostTags(postId: string, tagIds: string[]) {
  const parsedTags = tagIdsSchema.safeParse(tagIds);
  if (!parsedTags.success) {
    throw new Error(parsedTags.error.issues[0]?.message ?? "Invalid tags");
  }

  await requirePostAccess(postId);

  const post = await prisma.post.update({
    where: { id: postId },
    data: {
      tags: {
        set: parsedTags.data.map((tagId) => ({ id: tagId })),
      },
    },
  });

  revalidatePost(post.slug);
  return post;
}
