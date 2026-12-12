"use client";

import { useEffect, useRef, useState } from "react";

// button + popup that closes on a click outside, on Esc, or after clicking a link inside
export function Dropdown({ trigger, triggerClassName, children }: { trigger: React.ReactNode; triggerClassName?: string; children: React.ReactNode }) {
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
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={triggerClassName}>
        {trigger}
      </button>
      {open && (
        <div onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)} className="absolute right-0 z-50 mt-2">
          {children}
        </div>
      )}
    </div>
  );
}
