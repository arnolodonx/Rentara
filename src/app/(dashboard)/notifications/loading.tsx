export default function NotificationsLoading() {
  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-center justify-between">
        <div className="skeleton h-8 w-40" />
        <div className="skeleton h-9 w-36 rounded-lg" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="card p-4 flex items-start gap-3">
            <div className="skeleton h-9 w-9 rounded-lg shrink-0" />
            <div className="space-y-2 flex-1">
              <div className="skeleton h-4 w-1/3" />
              <div className="skeleton h-3 w-5/6" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
