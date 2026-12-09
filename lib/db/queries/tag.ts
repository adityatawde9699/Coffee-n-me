import prisma from "@/lib/db/prisma";
import { cachedQuery } from "./cached";
import { revivePosts } from "./post";

export const getTagBySlug = cachedQuery(
  async (slug: string) => {
    return await prisma.tag.findUnique({ where: { slug } });
  },
  ["tag-by-slug"],
  { tags: ["tags"], revalidate: 600 },
  () => null,
);

const _getPostsByTag = cachedQuery(
  async (tagSlug: string) => {
    return await prisma.post.findMany({
      where: { published: true, tags: { some: { slug: tagSlug } } },
      include: { author: { select: { name: true } }, category: true },
      orderBy: { publishedAt: "desc" },
    });
  },
  ["posts-by-tag"],
  { tags: ["posts", "tags"], revalidate: 300 },
  () => [],
);
export const getPostsByTag = async (tagSlug: string) =>
  revivePosts(await _getPostsByTag(tagSlug));
