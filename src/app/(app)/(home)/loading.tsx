export default function Loading() {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-busy="true" aria-label="Đang tải">
      <div className="h-36 rounded-lg bg-surface/70" />
      <div className="rounded-lg bg-surface/70 p-5">
        <div className="mb-4 h-6 w-40 rounded-md bg-border" />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
          {Array.from({ length: 40 }, (_, i) => (
            <div key={i} className="aspect-square rounded-md bg-border" />
          ))}
        </div>
      </div>
    </div>
  );
}
