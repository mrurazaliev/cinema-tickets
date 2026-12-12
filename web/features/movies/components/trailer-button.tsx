"use client";

import { useEffect, useState } from "react";
import { Button } from "@/shared/ui/button";
import { PlayIcon, XIcon } from "@/shared/ui/icons";
import type { Dict } from "@/shared/lib/i18n/dict";

// "Watch trailer" button: opens the YouTube trailer in a popup (nothing plays on the page itself)
export function TrailerButton({ videoId, title, t }: { videoId: string; title: string; t: Dict }) {
  const [open, setOpen] = useState(false);

  // close with Esc, and stop the page from scrolling behind the popup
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
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <PlayIcon className="size-4" /> {t.watchTrailer}
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="w-full max-w-4xl space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-4">
              <h3 className="truncate font-semibold">{title} — {t.watchTrailer}</h3>
              <button onClick={() => setOpen(false)} aria-label={t.close} className="rounded-md p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground">
                <XIcon className="size-5" />
              </button>
            </div>
            <div className="aspect-video overflow-hidden rounded-xl border bg-black shadow-2xl">
              {/* YouTube refuses to play embeds that don't say which site they're on (error 153),
                  so send the page origin both as a param and as the referrer */}
              <iframe
                src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1&origin=${encodeURIComponent(window.location.origin)}`}
                title={title}
                referrerPolicy="strict-origin-when-cross-origin"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                allowFullScreen
                className="size-full"
              />
            </div>
            <a href={`https://www.youtube.com/watch?v=${videoId}`} target="_blank" rel="noreferrer" className="inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              {t.openOnYoutube} ↗
            </a>
          </div>
        </div>
      )}
    </>
  );
}
