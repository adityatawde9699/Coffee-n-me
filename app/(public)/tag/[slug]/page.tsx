import { getPostsByTag, getTagBySlug } from "@/lib/db/queries/tag";
import { PostGrid } from "@/components/article/PostGrid";
import { PageHeader, EmptyState } from "@/components/layout/PageHeader";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { absoluteUrl, MIN_TAG_POSTS_TO_INDEX } from "@/lib/site";

interface TagPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: TagPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [tag, posts] = await Promise.all([getTagBySlug(slug), getPostsByTag(slug)]);
  const name = tag?.name ?? slug;
  return {
    title: name,
    description: `Stories tagged ${name} on Coffee'n me.`,
    alternates: { canonical: absoluteUrl(`/tag/${slug}`) },
    ...(posts.length < MIN_TAG_POSTS_TO_INDEX && { robots: { index: false, follow: true } }),
  };
}

export const revalidate = 300;

export async function generateStaticParams() {
  try {
    const prisma = (await import("@/lib/db/prisma")).default;
    const tags = await prisma.tag.findMany({ select: { slug: true } });
    return tags.map((t) => ({ slug: t.slug }));
  } catch {
    return [];
  }
}

export default async function TagPage({ params }: TagPageProps) {
  const { slug } = await params;

  const tag = await getTagBySlug(slug);
  if (!tag) {
    notFound();
  }

  const posts = await getPostsByTag(slug);

  return (
    <div className="page-wrap">
      <PageHeader
        back={{ href: "/archive", label: "Archive" }}
        title={tag.name}
        description={`${posts.length} ${posts.length === 1 ? "story" : "stories"} tagged ${tag.name}.`}
      />

      {posts.length > 0 ? (
        <PostGrid posts={posts} />
      ) : (
        <EmptyState title={`Nothing tagged ${tag.name} yet`} action={{ href: "/archive", label: "Browse all stories" }} />
      )}
    </div>
  );
}
