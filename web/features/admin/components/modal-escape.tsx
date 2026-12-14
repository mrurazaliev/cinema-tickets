"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Esc closes the dialog (goes to the page without ?modal / ?edit)
export function ModalEscape({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && router.push(href);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [href, router]);
  return null;
}
