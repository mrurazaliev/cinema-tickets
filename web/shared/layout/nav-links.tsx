"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib/utils";

// top nav with the active page underlined in crimson
export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" || ["/movies", "/booking", "/checkout"].some((p) => path.startsWith(p)) : path.startsWith(href));

  return (
    <nav className="hidden h-16 items-stretch gap-1 text-sm md:flex">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={cn(
            "relative flex items-center px-3 transition",
            isActive(l.href) ? "font-medium text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
