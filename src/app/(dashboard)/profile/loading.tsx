export default function ProfileLoading() {
  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-4 w-72" />
      </div>
      <div className="card p-6 flex items-center gap-4">
        <div className="skeleton h-20 w-20 rounded-full shrink-0" />
        <div className="space-y-2 flex-1">
          <div className="skeleton h-5 w-48" />
          <div className="skeleton h-4 w-64" />
        </div>
      </div>
      <div className="card p-6 space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton h-10 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}
