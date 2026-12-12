"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BuildingIcon, ClockIcon, FilmIcon, TicketIcon, ChevronLeft, StarIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";

type Labels = { movies: string; genres: string; halls: string; sessions: string; bookings: string; site: string };

export function SidebarLinks({ labels }: { labels: Labels }) {
  const path = usePathname();
  const items = [
    { href: "/admin/movies", label: labels.movies, icon: FilmIcon },
    { href: "/admin/genres", label: labels.genres, icon: StarIcon },
    { href: "/admin/halls", label: labels.halls, icon: BuildingIcon },
    { href: "/admin/sessions", label: labels.sessions, icon: ClockIcon },
    { href: "/admin/bookings", label: labels.bookings, icon: TicketIcon },
  ];
  return (
    <nav className="flex-1 space-y-1 p-3 text-sm">
      {items.map(({ href, label, icon: Icon }) => {
        const active = path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn("relative flex items-center gap-3 rounded-lg px-3 py-2 transition", active ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {active && <span className="absolute -left-3 top-1 h-7 w-1 rounded-r bg-primary" />}
            <Icon className="size-4" /> {label}
          </Link>
        );
      })}
      <div className="my-3 border-t" />
      <Link href="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" /> {labels.site}
      </Link>
    </nav>
  );
}
