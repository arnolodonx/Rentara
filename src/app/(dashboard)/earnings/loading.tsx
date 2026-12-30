export default function EarningsLoading() {
  return (
    <div className="space-y-6">
      <div className="skeleton h-8 w-44" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-5 space-y-2">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-8 w-36" />
          </div>
        ))}
      </div>
      <div className="card p-6">
        <div className="skeleton h-64 w-full rounded-lg" />
      </div>
    </div>
  );
}
