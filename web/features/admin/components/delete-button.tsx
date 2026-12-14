"use client";

import { useEffect, useState } from "react";
import { TrashIcon } from "@/shared/ui/icons";

// Delete in two steps: the bin turns into "Delete? Yes", so one stray click can't remove a row
export function DeleteButton({ id, action, labels }: { id: number; action: (formData: FormData) => Promise<void>; labels: { ask: string; yes: string } }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => setAsking(false), 4000);
    return () => clearTimeout(timer);
  }, [asking]);

  if (!asking) {
    return (
      <button type="button" aria-label="Delete" onClick={() => setAsking(true)} className="rounded-md p-2 text-rose-400 hover:bg-primary/10">
        <TrashIcon className="size-4" />
      </button>
    );
  }
  return (
    <form action={action} className="flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 py-0.5 pl-2 pr-0.5 text-xs">
      <input type="hidden" name="id" value={id} />
      <span className="text-rose-300">{labels.ask}</span>
      <button className="rounded bg-primary px-2 py-1 font-semibold text-white hover:bg-primary-hover">{labels.yes}</button>
    </form>
  );
}
