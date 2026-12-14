import Link from "next/link";
import { cn } from "@/shared/lib/utils";

// shadcn-style Tabs whose triggers are links (the page reads the choice from the URL, so it works without JS)
export function LinkTabs({ items, className }: { items: { href: string; label: React.ReactNode; active?: boolean }[]; className?: string }) {
  return (
    <div role="tablist" className={cn("inline-flex h-10 items-center rounded-lg border bg-card p-1 text-sm", className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          role="tab"
          aria-selected={!!item.active}
          className={cn(
            "flex h-full items-center rounded-md px-3.5 font-medium transition",
            item.active ? "bg-surface text-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] ring-1 ring-white/10" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
