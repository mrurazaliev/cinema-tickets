import Link from "next/link";
import type { Dict } from "@/shared/lib/i18n/dict";
import { Button, buttonVariants } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";

// Small building blocks shared by all admin pages

export const input =
  "h-10 w-full rounded-md border border-input bg-background/60 px-3 py-2 text-sm outline-none transition focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/30 [&>option]:bg-card";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5 text-sm">
      <span className="block font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function ErrorBox({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>;
}

export function FormBox({ t, editing, listHref, children }: { t: Dict; editing: boolean; listHref: string; children: React.ReactNode }) {
  return (
    <Card className={cn("h-fit p-5 lg:sticky lg:top-24", editing && "border-primary/50")}>
      <h2 className="mb-4 font-display text-lg uppercase tracking-wide">{editing ? `✎ ${t.editItem}` : `+ ${t.newItem}`}</h2>
      {children}
      {editing && (
        <Link href={listHref} className={buttonVariants({ variant: "ghost", size: "sm", className: "mt-2 w-full" })}>
          {t.cancelEdit}
        </Link>
      )}
    </Card>
  );
}

export function SaveButton({ t, editing }: { t: Dict; editing: boolean }) {
  return <Button className="mt-2 w-full">{editing ? t.save : t.create}</Button>;
}

export function RowActions({ t, editHref, id, onDelete }: { t: Dict; editHref?: string; id: number; onDelete: (formData: FormData) => Promise<void> }) {
  return (
    <div className="flex justify-end gap-2">
      {editHref && (
        <Link href={editHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
          {t.edit}
        </Link>
      )}
      <form action={onDelete}>
        <input type="hidden" name="id" value={id} />
        <Button variant="destructive" size="sm">{t.delete}</Button>
      </form>
    </div>
  );
}
