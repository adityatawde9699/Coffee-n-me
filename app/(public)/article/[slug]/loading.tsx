export default function ArticleLoading() {
  return (
    <div role="status" aria-label="Loading article">
      <div className="prose-container pb-12 pt-14 sm:pt-20" aria-hidden="true">
        <div className="mb-6 h-4 w-48 rounded bg-card" />
        <div className="mb-3 h-12 w-full rounded-lg bg-raised" />
        <div className="mb-8 h-12 w-3/4 rounded-lg bg-raised" />
        <div className="mb-10 h-6 w-2/3 rounded bg-card" />
        <div className="flex items-center gap-3 border-t border-border pt-6">
          <div className="h-10 w-10 rounded-full bg-raised" />
          <div className="h-4 w-32 rounded bg-card" />
        </div>
      </div>
      <div className="prose-container space-y-4" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-4 rounded bg-card" style={{ width: `${90 - (i % 3) * 12}%` }} />
        ))}
      </div>
    </div>
  );
}
