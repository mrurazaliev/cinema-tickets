"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BuildingIcon, ClockIcon, FilmIcon, TicketIcon, ChevronLeft, StarIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";

type Labels = { movies: string; genres: string; halls: string; sessions: string; bookings: string; site: string };

// admin sections: a sidebar on desktop, a scrollable row on phones
export function SidebarLinks({ labels, horizontal }: { labels: Labels; horizontal?: boolean }) {
  const path = usePathname();
  const items = [
    { href: "/admin/movies", label: labels.movies, icon: FilmIcon },
    { href: "/admin/halls", label: labels.halls, icon: BuildingIcon },
    { href: "/admin/sessions", label: labels.sessions, icon: ClockIcon },
    { href: "/admin/bookings", label: labels.bookings, icon: TicketIcon },
    { href: "/admin/genres", label: labels.genres, icon: StarIcon },
  ];

  if (horizontal) {
    return (
      <nav className="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2 text-sm">
        {items.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-lg px-3", path.startsWith(href) ? "bg-primary/10 font-medium text-foreground" : "text-muted-foreground")}>
            <Icon className="size-4" /> {label}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav className="flex-1 space-y-1 p-3 text-sm">
      {items.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn("relative flex h-10 items-center gap-3 rounded-lg px-3 transition", active ? "bg-primary/10 font-medium text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
          >
            {active && <span className="absolute -left-3 top-2 h-6 w-1 rounded-r bg-primary shadow-[0_0_10px_var(--primary)]" />}
            <Icon className={cn("size-4", active && "text-primary")} /> {label}
          </Link>
        );
      })}
      <div className="my-3 border-t" />
      <Link href="/movies" className="flex h-10 items-center gap-3 rounded-lg px-3 text-muted-foreground hover:bg-accent hover:text-foreground">
        <ChevronLeft className="size-4" /> {labels.site}
      </Link>
    </nav>
  );
}
