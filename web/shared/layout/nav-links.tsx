"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/lib/utils";

// top nav with the active page highlighted
export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/showtimes" ? ["/showtimes", "/movies", "/sessions", "/checkout"].some((p) => path.startsWith(p)) : path.startsWith(href));

  return (
    <nav className="hidden items-center gap-1 text-sm md:flex">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={cn("rounded-lg px-3 py-1.5 transition", isActive(l.href) ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
