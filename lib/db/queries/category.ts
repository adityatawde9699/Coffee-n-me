import prisma from "@/lib/db/prisma";
import { cachedQuery } from "./cached";

export const getCategories = cachedQuery(
  async () => {
    return await prisma.category.findMany({ orderBy: { name: "asc" } });
  },
  ["categories"],
  { tags: ["categories"], revalidate: 600 },
  () => [],
);

export const getCategoriesWithPostCount = cachedQuery(
  async () => {
    return await prisma.category.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { posts: { where: { published: true } } } },
      },
    });
  },
  ["categories-with-count"],
  { tags: ["categories", "posts"], revalidate: 300 },
  () => [],
);

export const getCategoryBySlug = cachedQuery(
  async (slug: string) => {
    return await prisma.category.findUnique({ where: { slug } });
  },
  ["category-by-slug"],
  { tags: ["categories"], revalidate: 600 },
  () => null,
);
