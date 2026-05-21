export function LoadingState() {
  return (
    <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-[2rem] bg-white/70 p-4 shadow-glass"
        >
          <div className="h-64 animate-pulse rounded-[1.5rem] bg-surface-container-high" />
          <div className="mt-4 h-6 animate-pulse rounded-full bg-surface-container-high" />
          <div className="mt-3 h-4 animate-pulse rounded-full bg-surface-container-low" />
          <div className="mt-2 h-4 animate-pulse rounded-full bg-surface-container-low" />
        </div>
      ))}
    </div>
  );
}
