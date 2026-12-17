// Shown at once when a screen, range or filter is clicked, while the server
// fetches the numbers. Same shape as a screen, so nothing jumps when it lands.
export default function Loading() {
  const block = "rounded-2xl border border-line bg-surface motion-safe:animate-pulse";
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="mb-6 space-y-2">
        <div className="h-7 w-40 rounded-md bg-raised motion-safe:animate-pulse" />
        <div className="h-4 w-72 max-w-full rounded-md bg-raised/70 motion-safe:animate-pulse" />
      </div>
      <div className="mb-8 flex gap-2">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="h-8 w-16 rounded-full bg-raised/70 motion-safe:animate-pulse" />
        ))}
      </div>
      <div className={`mb-6 h-28 ${block}`} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <div className={`h-72 ${block}`} />
        <div className={`h-72 ${block}`} />
      </div>
    </div>
  );
}
