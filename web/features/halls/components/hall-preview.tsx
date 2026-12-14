import type { Hall } from "@/shared/api/types";
import { rowLetter } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { blocks } from "@/features/sessions/hall-layout";

// small drawing of a real hall: glowing curved screen, a floor tilted away, burgundy chairs
// split by aisles with red step lights, gold VIP rows at the back
export function HallPreview({ hall, label, note }: { hall: Hall; label: string; note?: string }) {
  const wip = hall.status === "wip";
  const vipRow = (row: number) => hall.rows >= 6 && row > hall.rows - 2;
  const wide = hall.seatsPerRow > 16;
  const seat = wide ? "h-[9px] w-[7px]" : "h-[11px] w-[9px]";
  return (
    <div className={cn("relative overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_0%,#24202a,#0c0b0e_70%)] px-3 pb-4 pt-3", wip && "grayscale-[0.6]")}>
      {/* the screen and its light on the floor */}
      <svg viewBox="0 0 300 30" preserveAspectRatio="none" className="mx-auto block h-5 w-[82%] overflow-visible">
        <defs>
          <linearGradient id={`scr-${hall.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f4f4f5" />
            <stop offset="1" stopColor="#a1a1aa" />
          </linearGradient>
        </defs>
        <path d="M4 10 Q150 -6 296 10 L294 22 Q150 8 6 22 Z" fill={`url(#scr-${hall.id})`} />
      </svg>
      <p className="mb-1 mt-0.5 text-center text-[8px] font-semibold uppercase tracking-[0.3em] text-zinc-500">{label}</p>
      <div className="pointer-events-none absolute inset-x-[12%] top-6 h-20 bg-[radial-gradient(ellipse_at_top,rgba(228,228,231,0.14),transparent_70%)]" />

      {/* floor, tilted away from the viewer; each row a little higher, like steps */}
      <div className="[perspective:520px]">
        <div className="mx-auto w-fit max-w-full origin-bottom space-y-[3px] rounded-lg bg-[linear-gradient(180deg,#1b1519,#141014)] px-2 py-2 [transform:rotateX(28deg)]">
          {Array.from({ length: hall.rows }, (_, r) => {
            const row = r + 1;
            const vip = vipRow(row);
            const parts = blocks(hall.seatsPerRow);
            return (
              <div key={r} className="flex items-center justify-center gap-[3px]">
                <span className="w-2.5 text-[7px] text-zinc-500">{rowLetter(row)}</span>
                {parts.map((count, b) => (
                  <div key={b} className="flex items-center gap-[2px]">
                    {b > 0 && <i className="mr-[3px] h-[2px] w-2 rounded-full bg-rose-600/70 shadow-[0_0_4px_rgba(225,29,72,0.8)]" />}
                    {Array.from({ length: count }, (_, s) => (
                      <span
                        key={s}
                        className={cn(
                          seat,
                          "rounded-t-[3px] rounded-b-[1px] border-b border-black/60",
                          vip ? "bg-gradient-to-b from-[#b8862e] to-[#7a5418]" : "bg-gradient-to-b from-[#8a2f3f] to-[#4e1620]",
                        )}
                      />
                    ))}
                  </div>
                ))}
                <span className="w-2.5 text-right text-[7px] text-zinc-500">{rowLetter(row)}</span>
              </div>
            );
          })}
        </div>
      </div>
      {note && <p className="absolute inset-x-6 bottom-2 rounded-md border bg-background/90 py-1 text-center text-[10px]">{note}</p>}
    </div>
  );
}
