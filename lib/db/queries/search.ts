import prisma from "@/lib/db/prisma";
import { cachedQuery } from "./cached";
import { revivePosts } from "./post";

const _searchPosts = cachedQuery(
  async (query: string) => {
    if (!query) return [];

    return await prisma.post.findMany({
      where: {
        published: true,
        OR: [
          { title: { contains: query, mode: "insensitive" } },
          { excerpt: { contains: query, mode: "insensitive" } },
          { content: { contains: query, mode: "insensitive" } },
        ],
      },
      include: {
        author: { select: { name: true } },
        category: true,
      },
      orderBy: { publishedAt: "desc" },
      take: 20,
    });
  },
  ["search-posts"],
  { tags: ["posts"], revalidate: 120 },
  () => [],
);
export const searchPosts = async (query: string) =>
  revivePosts(await _searchPosts(query));
