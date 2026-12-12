import { isVipSeat, rowLetter } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { SeatIcon } from "@/shared/ui/icons";
import type { Hall } from "@/shared/api/types";

// small drawing of the hall: screen, rows, VIP rows as armchairs
export function HallPreview({ hall, label, note }: { hall: Hall; label: string; note?: string }) {
  const wip = hall.status === "wip";
  const curved = hall.status === "luxury";
  const dot = hall.seatsPerRow > 16 ? "size-[7px]" : "size-2.5";
  return (
    <div className={cn("relative overflow-hidden rounded-lg border bg-background/60 p-3", wip && "bg-[repeating-linear-gradient(135deg,transparent_0_8px,rgb(255_255_255/0.03)_8px_16px)]")}>
      <div className={cn("mx-auto h-1 w-3/4 bg-zinc-500", curved ? "rounded-[50%/100%_100%_0_0] border-t-2 border-zinc-400 bg-transparent" : "rounded-full")} />
      <p className="mb-2 mt-1 text-center text-[9px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mx-auto w-fit max-w-full space-y-[3px]">
        {Array.from({ length: hall.rows }, (_, r) => (
          <div key={r} className="flex items-center gap-[3px]">
            <span className="w-3 text-[7px] text-muted-foreground">{rowLetter(r + 1)}</span>
            {Array.from({ length: hall.seatsPerRow }, (_, s) =>
              isVipSeat(hall, r + 1) ? (
                <SeatIcon key={s} className={cn(dot, "text-zinc-400")} />
              ) : (
                <span key={s} className={cn(dot, "rounded-[2px] bg-zinc-600")} />
              ),
            )}
            <span className="w-3 text-right text-[7px] text-muted-foreground">{rowLetter(r + 1)}</span>
          </div>
        ))}
      </div>
      {note && <p className="absolute inset-x-6 bottom-2 rounded-md border bg-background/90 py-1 text-center text-[10px]">{note}</p>}
    </div>
  );
}
