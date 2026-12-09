import { ArticleGridSkeleton } from "@/components/article/ArticleCardSkeleton";

export default function AuthorLoading() {
  return (
    <div className="page-wrap">
      <div className="mb-12 flex items-center gap-6 border-b border-border pb-10 pt-14 sm:pb-12 sm:pt-20" aria-hidden="true">
        <div className="h-20 w-20 shrink-0 rounded-full bg-raised" />
        <div className="space-y-3">
          <div className="h-10 w-56 rounded-lg bg-raised" />
          <div className="h-4 w-40 rounded bg-card" />
        </div>
      </div>
      <ArticleGridSkeleton count={6} />
    </div>
  );
}
