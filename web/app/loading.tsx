import { Skeleton } from "@/shared/ui/skeleton";

// shown instantly while a page loads its data
export default function Loading() {
  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-6">
      <Skeleton className="h-72 w-full rounded-2xl" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="aspect-[2/3] w-36 shrink-0 rounded-lg" />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
    </main>
  );
}
