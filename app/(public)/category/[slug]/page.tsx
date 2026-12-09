import { getPostsByCategory } from "@/lib/db/queries/post";
import { getCategoryBySlug } from "@/lib/db/queries/category";
import { PostGrid } from "@/components/article/PostGrid";
import { PageHeader, EmptyState } from "@/components/layout/PageHeader";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { absoluteUrl } from "@/lib/site";

interface CategoryPageProps {
  params: Promise<{
    slug: string;
  }>;
}

// Friendly display names for known categories
const KNOWN_CATEGORIES: Record<string, string> = {
  essays: "Essays",
  tech: "Technology",
  culture: "Culture",
};

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const displayName = KNOWN_CATEGORIES[slug] ?? slug;
  return {
    title: displayName,
    description: `${displayName} stories on Coffee'n me.`,
    alternates: { canonical: absoluteUrl(`/category/${slug}`) },
  };
}

export const revalidate = 300;

export async function generateStaticParams() {
  try {
    const prisma = (await import("@/lib/db/prisma")).default;
    const categories = await prisma.category.findMany({ select: { slug: true } });
    return categories.map((c) => ({ slug: c.slug }));
  } catch {
    return [];
  }
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;

  // Try to get category from DB; fall back to known-category list so the
  // page still renders while the database is offline in development.
  const category = await getCategoryBySlug(slug);
  const displayName = category?.name ?? KNOWN_CATEGORIES[slug];

  // If neither DB nor known-category list has it → genuine 404
  if (!displayName) {
    notFound();
  }

  const posts = await getPostsByCategory(slug);

  return (
    <div className="page-wrap">
      <PageHeader
        back={{ href: "/category", label: "Categories" }}
        title={displayName}
        description={`${posts.length} ${posts.length === 1 ? "story" : "stories"} filed under ${displayName}.`}
      />

      {posts.length > 0 ? (
        <PostGrid posts={posts} />
      ) : (
        <EmptyState
          title={`Nothing in ${displayName} yet`}
          body="Check back soon."
          action={{ href: "/archive", label: "Browse all stories" }}
        />
      )}
    </div>
  );
}
