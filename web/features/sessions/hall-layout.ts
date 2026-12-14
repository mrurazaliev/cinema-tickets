// split a row into left block, centre block, right block with two aisles (16 seats -> 4 / 8 / 4)
export function blocks(n: number) {
  const side = n >= 16 ? Math.round(n / 4) : n >= 10 ? 3 : 0;
  if (!side) return [n];
  return [side, n - side * 2, side];
}

// Real-world sizes for the 3D hall, in metres
export const HALL = {
  pitch: 0.62, // seat to seat
  aisle: 1.3,
  rowDepth: 1.05,
  rise: 0.2, // each row higher than the one in front
  firstRow: 7, // distance from the screen wall to row 1
  sideGap: 1.6, // from the last seat to the side wall
  backGap: 2.2,
  eye: 1.25, // eye height of a sitting person
};

export type SeatSpot = { seat: string; row: number; num: number; x: number; y: number; z: number };

// where every seat stands: x across the hall (0 = centre), y = floor of its row, z = distance from the screen
export function seatSpots(rows: number, seatsPerRow: number) {
  const parts = blocks(seatsPerRow);
  const rowWidth = seatsPerRow * HALL.pitch + (parts.length - 1) * HALL.aisle;
  const spots: SeatSpot[] = [];
  const aisles: number[] = [];
  let x = -rowWidth / 2 + HALL.pitch / 2;
  let num: number;
  const xs: number[] = [];
  parts.forEach((count, b) => {
    for (let i = 0; i < count; i++) {
      xs.push(x);
      x += HALL.pitch;
    }
    if (b < parts.length - 1) {
      // x is one pitch past the last seat; the aisle adds its width on top
      aisles.push(x - HALL.pitch + (HALL.pitch + HALL.aisle) / 2);
      x += HALL.aisle;
    }
  });
  for (let r = 1; r <= rows; r++) {
    num = 0;
    for (const sx of xs) {
      num += 1;
      spots.push({ seat: `${r}-${num}`, row: r, num, x: sx, y: (r - 1) * HALL.rise, z: HALL.firstRow + (r - 1) * HALL.rowDepth });
    }
  }
  const width = rowWidth + HALL.sideGap * 2;
  const depth = HALL.firstRow + rows * HALL.rowDepth + HALL.backGap;
  return { spots, aisles, width, depth, rowWidth };
}
