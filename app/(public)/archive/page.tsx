import { getPublishedPosts } from "@/lib/db/queries/post";
import { getCategories } from "@/lib/db/queries/category";
import { PostGrid } from "@/components/article/PostGrid";
import { PageHeader, EmptyState } from "@/components/layout/PageHeader";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Archive",
  description: "Every story published on Coffee'n me, newest first.",
};

// Reads `page` from searchParams → rendered dynamically, but the underlying
// post queries are data-cached (unstable_cache, "posts" tag), so this does not
// hit Postgres on every request.
const PER_PAGE = 12;

interface ArchivePageProps {
  searchParams: Promise<{ page?: string }>;
}

export default async function ArchivePage({ searchParams }: ArchivePageProps) {
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const [{ posts, totalPages }, categories] = await Promise.all([
    getPublishedPosts({ page, perPage: PER_PAGE }),
    getCategories(),
  ]);

  return (
    <div className="page-wrap">
      <PageHeader
        title="Archive"
        description="Every story published here, newest first."
      >
        {categories.length > 0 && (
          <nav aria-label="Filter by category" className="-ml-3 flex flex-wrap items-center gap-1">
            <Link href="/archive" aria-current="page" className="inline-flex h-9 items-center rounded-lg px-3 font-sans text-sm transition-colors duration-150 ease-out bg-raised text-foreground">
              All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.slug}`}
                className="inline-flex h-9 items-center rounded-lg px-3 font-sans text-sm transition-colors duration-150 ease-out text-secondary-text hover:bg-raised hover:text-foreground"
              >
                {cat.name}
              </Link>
            ))}
          </nav>
        )}
      </PageHeader>

      {posts.length > 0 ? (
        <>
          <PostGrid posts={posts} />

          {totalPages > 1 && (
            <nav className="mt-20 flex items-center justify-between border-t border-border pt-6" aria-label="Pagination">
              {page > 1 ? (
                <Link href={`/archive?page=${page - 1}`} rel="prev" className="btn btn-quiet btn-sm">
                  <ChevronLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Newer
                </Link>
              ) : (
                <span />
              )}

              <span className="meta">
                Page {page} of {totalPages}
              </span>

              {page < totalPages ? (
                <Link href={`/archive?page=${page + 1}`} rel="next" className="btn btn-quiet btn-sm">
                  Older
                  <ChevronRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      ) : (
        <EmptyState title="No stories published yet" body="Check back soon for the first one." />
      )}
    </div>
  );
}
