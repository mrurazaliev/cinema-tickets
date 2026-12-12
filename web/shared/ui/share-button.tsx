"use client";

import { useState } from "react";
import { Button } from "./button";
import { ShareIcon } from "./icons";

// shares the current page (or copies the link)
export function ShareButton({ label }: { label: string }) {
  const [done, setDone] = useState(false);

  async function share() {
    const url = window.location.href;
    if (navigator.share) await navigator.share({ url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    }
  }

  return (
    <Button variant="outline" onClick={share}>
      <ShareIcon className="size-4" /> {done ? "✓" : label}
    </Button>
  );
}
