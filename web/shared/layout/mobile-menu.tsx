"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MenuIcon, XIcon } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";

type Props = {
  links: { href: string; label: string }[];
  user: { name: string; email: string } | null;
  labels: { menu: string; signIn: string; logout: string };
  langSwitcher: React.ReactNode;
  logoutAction: () => Promise<void>;
};

// phones: burger button -> drawer from the right, every row at least 44px tall
export function MobileMenu({ links, user, labels, langSwitcher, logoutAction }: Props) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // close after navigating
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden">
      <button type="button" aria-label={labels.menu} aria-expanded={open} onClick={() => setOpen(true)} className="grid size-11 place-items-center rounded-lg border bg-card">
        <MenuIcon className="size-5" />
      </button>

      {/* portal: the header's backdrop blur would otherwise trap the fixed drawer inside the header */}
      {mounted && createPortal(
      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.aside
              role="dialog"
              aria-label={labels.menu}
              className="fixed inset-y-0 right-0 z-50 flex w-[82%] max-w-xs flex-col gap-2 border-l bg-card p-4 shadow-2xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="text-lg font-extrabold">KINO<span className="text-primary">.</span></span>
                <button type="button" aria-label="Close" onClick={() => setOpen(false)} className="grid size-11 place-items-center rounded-lg hover:bg-accent">
                  <XIcon className="size-5" />
                </button>
              </div>
              {user && (
                <div className="mb-2 rounded-xl border bg-surface p-3">
                  <p className="truncate font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
              )}
              <nav className="flex flex-col">
                {links.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className={cn("flex min-h-11 items-center rounded-lg px-3 text-base", path.startsWith(l.href) ? "bg-primary/10 font-semibold text-foreground" : "text-muted-foreground hover:bg-accent")}
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-2">{langSwitcher}</div>
              <div className="mt-auto">
                {user ? (
                  <form action={logoutAction}>
                    <button className="flex min-h-11 w-full items-center justify-center rounded-lg border text-rose-400">{labels.logout}</button>
                  </form>
                ) : (
                  <Link href="/login" className="btn-tactile flex min-h-11 items-center justify-center rounded-lg bg-primary font-semibold text-white">
                    {labels.signIn}
                  </Link>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>,
      document.body,
      )}
    </div>
  );
}
