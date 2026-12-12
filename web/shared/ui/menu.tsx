import Link from "next/link";
import { ChevronDown } from "./icons";
import { cn } from "@/shared/lib/utils";

// dropdown made of links (no JS): label + list of options
export function LinkMenu({ label, options }: { label: React.ReactNode; options: { href: string; label: string; active?: boolean }[] }) {
  return (
    <details className="relative">
      <summary className="flex h-8 cursor-pointer list-none items-center gap-2 rounded-lg border bg-card px-3 text-xs hover:border-foreground/30">
        {label}
        <ChevronDown className="size-3.5 text-muted-foreground" />
      </summary>
      <div className="absolute right-0 z-20 mt-1 min-w-40 rounded-lg border bg-popover p-1 shadow-2xl">
        {options.map((o) => (
          <Link key={o.href} href={o.href} className={cn("block rounded-md px-3 py-1.5 text-xs hover:bg-accent", o.active && "text-primary")}>
            {o.label}
          </Link>
        ))}
      </div>
    </details>
  );
}
