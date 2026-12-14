import { notFound } from "next/navigation";
import { api } from "@/shared/api/server";
import { guestBookings } from "@/shared/api/guest";
import { getUser } from "@/features/auth";
import { getLang } from "@/shared/lib/i18n/server";
import { dict } from "@/shared/lib/i18n/dict";
import { toTicket } from "@/features/bookings/tickets";
import { PrintButton } from "./print-button";
import type { Booking, Genre } from "@/shared/api/types";

// Printable receipt of one booking. Opens the print dialog, where "Save as PDF" gives the PDF file.
export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lang = await getLang();
  const t = dict[lang];
  const user = await getUser();
  const [all, genres] = await Promise.all([user ? api<Booking[]>("/bookings/my") : guestBookings(), api<Genre[]>("/genres")]);
  const booking = all.find((b) => b.id === Number(id));
  if (!booking) notFound();
  const ticket = await toTicket(booking, t, lang, genres);

  return (
    <div className="min-h-screen bg-white py-10 text-zinc-900 print:py-0">
      <div className="mx-auto max-w-xl rounded-xl border border-zinc-200 p-8 print:border-0">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-4">
          <div>
            <p className="text-2xl font-extrabold">KINO<span className="text-[#e11d48]">.</span></p>
            <p className="text-xs text-zinc-500">{t.receipt} • #{ticket.code}</p>
          </div>
          {ticket.qr && <div className="size-24 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: ticket.qr }} />}
        </div>

        <div className="space-y-1 py-4">
          <p className="text-xl font-bold">{ticket.title}</p>
          <p className="text-sm text-zinc-600">{ticket.meta}</p>
          <p className="text-sm">{ticket.when} • {ticket.hallLabel}</p>
        </div>

        <table className="w-full border-y border-zinc-200 text-sm">
          <tbody>
            {ticket.lines.map((l) => (
              <tr key={l.label}>
                <td className="py-1.5">{t.row} / {t.seat} {l.label}</td>
                <td className="py-1.5 text-right">{l.price} TJS</td>
              </tr>
            ))}
            <tr className="border-t border-zinc-200 font-bold">
              <td className="py-2">{t.totalPrice}</td>
              <td className="py-2 text-right">{ticket.total} TJS</td>
            </tr>
          </tbody>
        </table>

        <div className="grid grid-cols-2 gap-2 pt-4 text-sm">
          <p className="text-zinc-500">{t.fullName}</p><p>{ticket.contact}</p>
          <p className="text-zinc-500">{t.phone}</p><p>{ticket.phone}</p>
          <p className="text-zinc-500">{t.payStatus}</p><p>{ticket.paid && ticket.statusTone !== "muted" ? ticket.paymentLabel : ticket.status}</p>
          <p className="text-zinc-500">{t.bookedOn}</p><p>{ticket.bookedOn}</p>
        </div>

        <p className="mt-6 text-center text-[11px] text-zinc-400">KINO • Dushanbe • {t.demoNote}</p>
        <div className="mt-6 text-center print:hidden">
          <PrintButton label={t.printSave} />
        </div>
      </div>
    </div>
  );
}
