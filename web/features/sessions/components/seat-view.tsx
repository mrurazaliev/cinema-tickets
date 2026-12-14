// "View from seat": a small, soft drawing of the screen as seen from this seat.
// x = 0 (left wall) .. 1 (right wall), depth = 0 (front row) .. 1 (back row).
// Front rows see a big screen from below, side seats see it a little turned, back rows see it smaller over the rows in front.
export function SeatView({ x, depth, rowsInFront, imax }: { x: number; depth: number; rowsInFront: number; imax?: boolean }) {
  const side = x - 0.5; // -0.5 .. 0.5
  const width = 84 - depth * 34; // % of the preview
  const top = 12 + depth * 10;
  const rowsShown = Math.min(rowsInFront, 3);

  return (
    <div className="relative h-28 overflow-hidden rounded-lg border border-white/10 bg-[linear-gradient(180deg,#26262d_0%,#1a1a20_55%,#111115_100%)]" style={{ perspective: 300 }}>
      {/* side walls, closing in toward the screen */}
      <div className="absolute inset-y-0 left-0 w-[16%] bg-gradient-to-r from-[#141418] to-transparent" style={{ clipPath: "polygon(0 0, 100% 18%, 100% 82%, 0 100%)" }} />
      <div className="absolute inset-y-0 right-0 w-[16%] bg-gradient-to-l from-[#141418] to-transparent" style={{ clipPath: "polygon(0 18%, 100% 0, 100% 100%, 0 82%)" }} />
      {/* soft light the screen throws into the hall */}
      <div className="absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_at_50%_25%,rgba(228,228,231,0.16),transparent_65%)]" />
      {/* screen: muted, centred, slightly turned for side seats */}
      <div
        className="absolute left-1/2 rounded-[4px] bg-gradient-to-b from-[#E4E4E7] to-[#C9C9CF] shadow-[0_0_24px_rgba(228,228,231,0.28)]"
        style={{
          top: `${top}%`,
          width: `${width}%`,
          aspectRatio: imax ? "1.9" : "2.39",
          transform: `translateX(${-50 - side * 14}%) rotateY(${side * 22}deg) rotateX(${(1 - depth) * 10}deg)`,
          borderRadius: "50% / 7%",
          opacity: 0.92,
        }}
      />
      {/* backs of the rows in front: soft dark shapes, not hard black circles */}
      {Array.from({ length: rowsShown }, (_, i) => {
        const near = i === rowsShown - 1; // nearest row is drawn last and largest
        const size = 12 + i * 3;
        return (
          <div key={i} className="absolute inset-x-[-6%] flex justify-center" style={{ bottom: `${(rowsShown - 1 - i) * 9 - 3}%`, gap: 4 + i, transform: `translateX(${-side * 18}%)` }}>
            {Array.from({ length: 11 }, (_, j) => (
              <span
                key={j}
                className="rounded-t-[45%] bg-gradient-to-b from-[#3a3a42] to-[#1b1b20]"
                style={{ width: size * 1.6, height: size, opacity: near ? 0.9 : 0.65 }}
              />
            ))}
          </div>
        );
      })}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#111115] to-transparent" />
    </div>
  );
}
