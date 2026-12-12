import Link from "next/link";
import type { Dict } from "@/shared/lib/i18n/dict";

// Small building blocks shared by all admin pages

export const input = "w-full rounded border p-2 text-sm";

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-gray-600">{label}</span>
      {children}
    </label>
  );
}

export function ErrorBox({ error }: { error?: string }) {
  if (!error) return null;
  return <p className="mb-4 rounded bg-red-100 p-3 text-sm text-red-700">{error}</p>;
}

export function FormBox({ t, editing, listHref, children }: { t: Dict; editing: boolean; listHref: string; children: React.ReactNode }) {
  return (
    <div className="h-fit rounded-lg bg-white p-4 shadow-sm">
      <h2 className="mb-3 font-bold">{editing ? t.editItem : t.newItem}</h2>
      {children}
      {editing && (
        <Link href={listHref} className="mt-2 block text-center text-sm underline">
          {t.cancelEdit}
        </Link>
      )}
    </div>
  );
}

export function SaveButton({ t, editing }: { t: Dict; editing: boolean }) {
  return <button className="w-full rounded bg-amber-400 py-2 font-semibold">{editing ? t.save : t.create}</button>;
}

export function RowActions({ t, editHref, id, onDelete }: { t: Dict; editHref?: string; id: number; onDelete: (formData: FormData) => Promise<void> }) {
  return (
    <div className="flex justify-end gap-2">
      {editHref && (
        <Link href={editHref} className="rounded border px-2 py-1 text-xs hover:bg-gray-50">
          {t.edit}
        </Link>
      )}
      <form action={onDelete}>
        <input type="hidden" name="id" value={id} />
        <button className="rounded border px-2 py-1 text-xs text-red-600 hover:bg-red-50">{t.delete}</button>
      </form>
    </div>
  );
}
