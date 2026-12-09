/** Placeholder card shown while a post grid loads. Mirrors ArticleCard's shape. */
export function ArticleCardSkeleton() {
  return (
    <div className="flex flex-col" aria-hidden="true">
      <div className="mb-5 aspect-[3/2] rounded-xl bg-card" />
      <div className="mb-3 h-3 w-32 rounded bg-raised" />
      <div className="mb-2 h-6 w-5/6 rounded bg-raised" />
      <div className="mb-4 space-y-2">
        <div className="h-3.5 w-full rounded bg-card" />
        <div className="h-3.5 w-2/3 rounded bg-card" />
      </div>
      <div className="h-3 w-36 rounded bg-card" />
    </div>
  );
}

export function ArticleGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 items-start gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading stories"
    >
      {Array.from({ length: count }).map((_, i) => (
        <ArticleCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Page header + grid placeholder shared by the listing routes' loading.tsx */
export function ListingSkeleton({ count = 6, back = false }: { count?: number; back?: boolean }) {
  return (
    <div className="page-wrap">
      <div className="mb-12 border-b border-border pb-10 pt-14 sm:pb-12 sm:pt-20" aria-hidden="true">
        {back && <div className="mb-8 h-4 w-24 rounded bg-card" />}
        <div className="mb-4 h-11 w-72 max-w-full rounded-lg bg-raised" />
        <div className="h-4 w-96 max-w-full rounded bg-card" />
      </div>
      <ArticleGridSkeleton count={count} />
    </div>
  );
}
