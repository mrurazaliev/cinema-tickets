import { Poster } from "@/features/movies";
import { cn } from "@/shared/lib/utils";
import type { Movie } from "@/shared/api/types";
import type { Dict } from "@/shared/lib/i18n/dict";

// everything a ticket card shows, prepared on the server (texts already translated)
export type TicketData = {
  id: number;
  code: string;
  movie: Movie;
  title: string;
  meta: string; // "Sci-Fi • IMAX 2D"
  when: string;
  hallLabel: string;
  format: string;
  seatBadges: string[]; // "Row H • Seat 14"
  qr: string | null; // svg, only for paid / pay-at-cinema tickets
  paid: boolean;
  status: string; // shown under the meta line ("Not paid • reserved until ...")
  statusTone: "gold" | "muted" | "primary";
  notice?: string;
  total: number;
  lines: { label: string; price: number }[];
  contact: string;
  phone: string;
  paymentLabel: string;
  bookedOn: string;
  canPay: boolean;
  canCancel: boolean;
};

// Horizontal ticket: info (~70%) | perforation with notches | QR stub (~30%)
export function TicketFace({ ticket, t, dim }: { ticket: TicketData; t: Dict; dim?: boolean }) {
  return (
    <div className={cn("relative flex h-[230px] overflow-hidden rounded-2xl border border-white/10 bg-card transition sm:h-[250px]", dim && "brightness-75")}>
      {/* info */}
      <div className="flex min-w-0 flex-[7] gap-4 p-4 sm:p-5">
        <div className="hidden w-[110px] shrink-0 sm:block">
          <Poster movie={ticket.movie} title={ticket.title} className="aspect-[3/4] rounded-lg" />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="w-fit rounded border border-gold/50 bg-gold/12 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-gold">ADMIT ONE</span>
          <p className="truncate text-lg font-bold uppercase leading-tight sm:text-xl">{ticket.title}</p>
          <p className="truncate text-xs text-muted-foreground">{ticket.meta}</p>
          <p className="text-sm font-semibold">{ticket.when}</p>
          <p className="truncate text-xs uppercase text-muted-foreground">{ticket.hallLabel}</p>
          <div className="flex max-h-[20px] flex-wrap gap-1 overflow-hidden sm:max-h-[44px]">
            {ticket.seatBadges.map((s) => (
              <span key={s} className="rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase">{s}</span>
            ))}
          </div>
          <p className="mt-auto flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-muted-foreground">#{ticket.code}</span>
            <span
              className={cn(
                "truncate rounded px-1.5 py-0.5 text-[10px] font-semibold",
                ticket.statusTone === "gold" && "bg-gold/12 text-gold",
                ticket.statusTone === "primary" && "bg-primary/15 text-rose-300",
                ticket.statusTone === "muted" && "bg-zinc-800 text-zinc-400",
              )}
            >
              {ticket.status}
            </span>
          </p>
        </div>
      </div>

      {/* tear-off line with half-circle notches cut into the top and bottom */}
      <div className="relative w-0 border-l-2 border-dashed border-white/15">
        <span className="absolute -left-[13px] -top-[13px] size-6 rounded-full border border-white/10 bg-background" />
        <span className="absolute -bottom-[13px] -left-[13px] size-6 rounded-full border border-white/10 bg-background" />
      </div>

      {/* QR stub */}
      <div className="flex flex-[3] flex-col items-center justify-center gap-2 bg-surface p-3">
        {ticket.qr ? (
          <div className="aspect-square w-full max-w-[120px] rounded-lg bg-white p-1.5 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: ticket.qr }} />
        ) : (
          <p className="grid aspect-square w-full max-w-[120px] place-items-center rounded-lg border border-dashed p-2 text-center text-[10px] text-muted-foreground">{t.payToGetQr}</p>
        )}
        <p className="text-center text-[9px] uppercase tracking-wider text-muted-foreground">{ticket.qr ? t.scanAtEntrance : ""}</p>
      </div>
    </div>
  );
}
