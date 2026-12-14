import Link from "next/link";
import { cn } from "@/shared/lib/utils";

export function TicketMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-7 text-primary", className)} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden>
      <path d="M3 7a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4Z" />
      <path d="M8 10h8v4H8z" fill="currentColor" stroke="none" opacity=".9" />
    </svg>
  );
}

// ticket mark + KINO (+ optional "CINEMA TICKETS" line)
export function Logo({ className, tagline }: { className?: string; tagline?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2", className)}>
      <TicketMark />
      <span className="leading-none">
        <span className="block text-xl font-extrabold tracking-tight">KINO<span className="text-primary">.</span></span>
        {tagline && <span className="mt-1 block text-[10px] tracking-[0.15em] text-muted-foreground">CINEMA TICKETS</span>}
      </span>
    </Link>
  );
}
