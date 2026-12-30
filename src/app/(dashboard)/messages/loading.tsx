export default function MessagesLoading() {
  return (
    <div className="space-y-4">
      <div className="skeleton h-8 w-36" />
      <div className="card grid grid-cols-1 md:grid-cols-12 min-h-[480px] overflow-hidden">
        <div className="md:col-span-4 border-r border-border p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="skeleton h-10 w-10 rounded-full shrink-0" />
              <div className="space-y-1.5 flex-1">
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
        <div className="md:col-span-8 p-6 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="skeleton h-10 w-1/2 rounded-xl" />
            <div className="skeleton h-10 w-2/5 rounded-xl ml-auto" />
            <div className="skeleton h-10 w-3/5 rounded-xl" />
          </div>
          <div className="skeleton h-11 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
