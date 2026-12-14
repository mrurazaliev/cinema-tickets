"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "./icons";
import { cn } from "@/shared/lib/utils";

// dropdown of links: closes when an option is picked, on a click outside, or with Esc
export function LinkMenu({ label, options }: { label: React.ReactNode; options: { href: string; label: string; active?: boolean }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex h-10 items-center gap-2 rounded-lg border bg-card px-3 text-sm hover:border-white/20 aria-expanded:border-primary/50"
      >
        {label}
        <ChevronDown className={cn("size-3.5 text-muted-foreground transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 max-h-80 min-w-44 overflow-y-auto rounded-lg border bg-popover p-1 shadow-2xl">
          {options.map((o) => (
            <Link key={o.href} href={o.href} onClick={() => setOpen(false)} className={cn("block rounded-md px-3 py-2 text-sm hover:bg-accent", o.active && "bg-primary/10 text-foreground")}>
              {o.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
