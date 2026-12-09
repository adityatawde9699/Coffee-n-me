export default function DashboardLoading() {
  return (
    <div className="space-y-8" role="status" aria-label="Loading overview">
      {/* Header */}
      <div className="space-y-2">
        <div className="h-8 w-64 bg-raised rounded-lg" />
        <div className="h-4 w-48 bg-card rounded" />
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-6 space-y-3">
            <div className="h-3 w-20 bg-raised rounded" />
            <div className="h-8 w-12 bg-raised rounded" />
          </div>
        ))}
      </div>

      {/* Recent posts grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[...Array(2)].map((_, i) => (
          <div key={i} className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div className="h-5 w-32 bg-raised rounded" />
            <div className="space-y-3">
              {[...Array(3)].map((_, j) => (
                <div key={j} className="flex justify-between">
                  <div className="h-4 w-48 bg-raised rounded" />
                  <div className="h-4 w-12 bg-card rounded" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
