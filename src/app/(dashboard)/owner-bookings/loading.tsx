export default function OwnerBookingsLoading() {
  return (
    <div className="space-y-5">
      <div className="skeleton h-8 w-48" />
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card p-5 flex items-center gap-4">
            <div className="skeleton h-16 w-16 rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-5 w-2/5" />
              <div className="skeleton h-4 w-1/3" />
            </div>
            <div className="skeleton h-9 w-28 rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
