import { MetadataRoute } from "next";
import prisma from "@/lib/db/prisma";
import { siteConfig, absoluteUrl, MIN_TAG_POSTS_TO_INDEX } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteConfig.url;

  const staticRoutes = (latest?: Date): MetadataRoute.Sitemap => [
    { url: baseUrl, lastModified: latest, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/archive"), lastModified: latest, changeFrequency: "daily", priority: 0.8 },
    { url: absoluteUrl("/brews"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/terms"), changeFrequency: "yearly", priority: 0.2 },
  ];

  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("localhost:51213")) {
    return staticRoutes();
  }

  try {
    const [posts, categories, tags] = await Promise.all([
      prisma.post.findMany({
        where: { published: true },
        select: { slug: true, updatedAt: true },
      }),
      // Only categories and tags with published stories; empty ones are thin pages.
      prisma.category.findMany({
        where: { posts: { some: { published: true } } },
        select: { slug: true },
      }),
      prisma.tag.findMany({
        select: { slug: true, _count: { select: { posts: { where: { published: true } } } } },
      }),
    ]);
    const latest = posts.reduce<Date | undefined>(
      (max, p) => (!max || p.updatedAt > max ? p.updatedAt : max),
      undefined,
    );

    return [
      ...staticRoutes(latest),
      ...posts.map((post) => ({
        url: absoluteUrl(`/article/${post.slug}`),
        lastModified: post.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...categories.map((c) => ({
        url: absoluteUrl(`/category/${c.slug}`),
        changeFrequency: "weekly" as const,
        priority: 0.5,
      })),
      ...tags
        .filter((t) => t._count.posts >= MIN_TAG_POSTS_TO_INDEX)
        .map((t) => ({
          url: absoluteUrl(`/tag/${t.slug}`),
          changeFrequency: "weekly" as const,
          priority: 0.4,
        })),
    ];
  } catch {
    return staticRoutes();
  }
}
