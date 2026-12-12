import Link from "next/link";
import { FilmIcon, SearchIcon, TicketIcon, UserIcon } from "@/shared/ui/icons";

// bottom tab bar on phones (like the mobile mockup)
export function MobileNav() {
  const items = [
    { href: "/", icon: FilmIcon, label: "Home" },
    { href: "/halls", icon: SearchIcon, label: "Halls" },
    { href: "/my-tickets", icon: TicketIcon, label: "Tickets" },
    { href: "/login", icon: UserIcon, label: "Profile" },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t bg-background/95 py-3 backdrop-blur md:hidden">
      {items.map(({ href, icon: Icon, label }) => (
        <Link key={href} href={href} aria-label={label} className="p-1 text-muted-foreground hover:text-foreground">
          <Icon className="size-5" />
        </Link>
      ))}
    </nav>
  );
}
