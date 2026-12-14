import Link from "next/link";
import type { Dict } from "@/shared/lib/i18n/dict";
import { Button, buttonVariants } from "@/shared/ui/button";
import { PencilIcon, PlusIcon, SearchIcon, TrashIcon, XIcon, ChevronLeft, ChevronRight } from "@/shared/ui/icons";
import { cn } from "@/shared/lib/utils";
import { getT } from "@/shared/lib/i18n/server";
import { DeleteButton } from "./delete-button";
import { ModalEscape } from "./modal-escape";

// Building blocks shared by all admin pages

export const input =
  "h-10 w-full rounded-lg border bg-background/60 px-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary/60 [&>option]:bg-card";

export function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5 text-sm", className)}>
      <span className="block font-medium">{label}</span>
      {children}
    </label>
  );
}

export function ErrorBox({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="mb-4 rounded-lg border border-primary/30 bg-primary/10 p-3 text-sm text-primary">{error}</p>;
}

// title + subtitle + search + "Create new"
export function PageHeader({ t, title, subtitle, section, base, q, createLabel }: { t: Dict; title: string; subtitle: string; section: string; base: string; q?: string; createLabel?: string }) {
  return (
    <>
      <nav className="mb-6 text-sm text-muted-foreground">
        {t.dashboard} / <span className="text-foreground">{section}</span>
      </nav>
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{title}</h1>
      <p className="mb-6 mt-1 text-muted-foreground">{subtitle}</p>
      <div className="mb-5 flex items-center justify-between gap-3">
        <form action={base} className="relative w-full max-w-xs">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder={t.search} className="h-10 w-full rounded-lg border bg-card pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-primary/60" />
        </form>
        {createLabel && (
          <Link href={`${base}?modal=new`} className={buttonVariants()}>
            <PlusIcon className="size-4" /> {createLabel}
          </Link>
        )}
      </div>
    </>
  );
}

// server-rendered modal: shown when the URL has ?modal=new or ?edit=id
export function Modal({ title, subtitle, closeHref, children }: { title: string; subtitle?: string; closeHref: string; children: React.ReactNode }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-50 grid animate-[fade-in_150ms_ease-out] place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
      <ModalEscape href={closeHref} />
      {/* click outside closes */}
      <Link href={closeHref} aria-hidden tabIndex={-1} className="absolute inset-0 cursor-default" />
      <div className="relative w-full max-w-xl animate-[dialog-in_180ms_ease-out] rounded-2xl border bg-popover shadow-[0_30px_80px_-20px_black,0_0_0_1px_rgb(255_255_255/0.04)]">
        <div className="border-b p-5 pr-12">
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          <Link href={closeHref} aria-label="Close" className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
            <XIcon className="size-4" />
          </Link>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ModalFooter({ cancelHref, cancel, submit }: { cancelHref: string; cancel: string; submit: string }) {
  return (
    <div className="flex justify-end gap-2 border-t p-4">
      <Link href={cancelHref} className={buttonVariants({ variant: "outline" })}>{cancel}</Link>
      <Button>{submit}</Button>
    </div>
  );
}

export async function RowActions({ editHref, id, onDelete }: { editHref?: string; id: number; onDelete: (formData: FormData) => Promise<void> }) {
  const t = await getT();
  return (
    <div className="flex items-center justify-end gap-1">
      {editHref && (
        <Link href={editHref} aria-label="Edit" className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
          <PencilIcon className="size-4" />
        </Link>
      )}
      <DeleteButton id={id} action={onDelete} labels={{ ask: t.deleteConfirm, yes: t.yes }} />
    </div>
  );
}

export function StatusPill({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <span className={cn("rounded-full border px-2 py-0.5 text-xs", ok ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" : "text-muted-foreground")}>
      {children}
    </span>
  );
}

// "Showing 1-10 of 42"  ‹ 1 2 3 Next ›
export function Pagination({ t, page, pageSize, total, href }: { t: Dict; page: number; pageSize: number; total: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-muted-foreground">
      <span>
        {t.showing} {from}-{to} {t.of} {total}
      </span>
      <div className="flex items-center gap-1">
        <Link href={href(Math.max(1, page - 1))} aria-label={t.prev} className="rounded-md p-1.5 hover:bg-accent"><ChevronLeft className="size-4" /></Link>
        {Array.from({ length: pages }, (_, i) => (
          <Link key={i} href={href(i + 1)} className={cn("min-w-8 rounded-md px-2 py-1 text-center", page === i + 1 ? "bg-accent text-foreground" : "hover:bg-accent")}>
            {i + 1}
          </Link>
        ))}
        <Link href={href(Math.min(pages, page + 1))} className="flex items-center gap-1 rounded-md px-2 py-1 hover:bg-accent">
          {t.next} <ChevronRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
