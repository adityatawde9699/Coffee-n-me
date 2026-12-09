import { searchPosts } from "@/lib/db/queries/search";
import { PostGrid } from "@/components/article/PostGrid";
import { PageHeader, EmptyState } from "@/components/layout/PageHeader";
import { SearchBar } from "@/components/layout/SearchBar";
import { Metadata } from "next";

interface SearchPageProps {
  searchParams: Promise<{ q?: string }>;
}

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: q ? `Search: ${q}` : "Search",
    description: "Search stories on Coffee'n me.",
    robots: { index: false, follow: true },
  };
}

export const dynamic = "force-dynamic";

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const posts = query ? await searchPosts(query) : [];

  return (
    <div className="page-wrap">
      <PageHeader title={query ? "Search results" : "Search"}>
        <SearchBar defaultValue={query} size="lg" className="max-w-md" />
        {query && (
          <p className="meta mt-4" role="status">
            {posts.length} {posts.length === 1 ? "result" : "results"} for{" "}
            <span className="text-foreground">&ldquo;{query}&rdquo;</span>
          </p>
        )}
      </PageHeader>

      {query && posts.length > 0 && <PostGrid posts={posts} />}

      {query && posts.length === 0 && (
        <EmptyState
          title={`No stories match “${query}”`}
          body="Try a different word, or browse the archive."
          action={{ href: "/archive", label: "Browse the archive" }}
        />
      )}

      {!query && (
        <p className="text-secondary-text">Searches titles, excerpts and the full text of every story.</p>
      )}
    </div>
  );
}
