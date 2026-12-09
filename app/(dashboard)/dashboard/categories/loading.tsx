export default function TablePageLoading() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="h-8 w-40 bg-raised rounded-lg" />
        <div className="h-4 w-56 bg-card rounded" />
      </div>
      <div className="flex gap-3 max-w-md">
        <div className="flex-1 h-10 bg-raised rounded-md" />
        <div className="h-10 w-20 bg-raised rounded-md" />
      </div>
      <div className="border border-border rounded-xl overflow-hidden bg-card">
        <div className="bg-card px-6 py-4">
          <div className="h-3 w-32 bg-raised rounded" />
        </div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="px-6 py-4 border-t flex gap-6 items-center">
            <div className="h-4 w-32 bg-raised rounded" />
            <div className="h-3 w-24 bg-card rounded" />
            <div className="h-4 w-6 bg-card rounded ml-auto" />
          </div>
        ))}
      </div>
    </div>
  );
}
