import { cn } from "@/shared/lib/utils";

// "View from seat": a tiny drawing of the screen as seen from this seat.
// x = 0 (left wall) .. 1 (right wall), depth = 0 (front row) .. 1 (back row).
// Front rows see a big screen from below, side seats see it turned, back rows see it small with heads in front.
export function SeatView({ x, depth, rowsInFront, imax }: { x: number; depth: number; rowsInFront: number; imax?: boolean }) {
  const side = x - 0.5;
  const width = 92 - depth * 42; // % of the preview
  const top = 10 + depth * 14;
  const heads = Math.min(rowsInFront, 4);

  return (
    <div className="relative h-28 overflow-hidden rounded-lg border border-white/10 bg-[radial-gradient(ellipse_at_50%_10%,#1d1d24,#060608_75%)]" style={{ perspective: 260 }}>
      {/* side walls */}
      <div className="absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-black/70 to-transparent" />
      <div className="absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-black/70 to-transparent" />
      {/* screen */}
      <div
        className={cn("absolute left-1/2 rounded-[3px] bg-gradient-to-b from-white via-zinc-100 to-zinc-300 shadow-[0_0_40px_rgb(255_255_255/0.45)]", imax ? "aspect-[1.9]" : "aspect-[2.4]")}
        style={{
          top: `${top}%`,
          width: `${width}%`,
          transform: `translateX(${-50 - side * 55}%) rotateY(${side * 38}deg) rotateX(${(1 - depth) * 14}deg)`,
          borderRadius: imax ? "50% / 8%" : undefined,
        }}
      />
      {/* light on the floor */}
      <div className="absolute inset-x-6 bottom-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_0%,rgb(255_255_255/0.08),transparent_70%)]" />
      {/* rows of heads in front */}
      {Array.from({ length: heads }, (_, i) => {
        const fromBack = heads - i; // nearest row is drawn last and biggest
        return (
          <div key={i} className="absolute inset-x-0 flex justify-center gap-[3px]" style={{ bottom: `${(fromBack - 1) * 9 - 4}%`, transform: `translateX(${-side * 30}%)` }}>
            {Array.from({ length: 9 }, (_, j) => (
              <span key={j} className="rounded-t-full bg-black" style={{ width: 18 - fromBack * 2.5, height: 14 - fromBack * 2 }} />
            ))}
          </div>
        );
      })}
    </div>
  );
}
