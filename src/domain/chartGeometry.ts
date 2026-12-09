/**
 * Geometry of the three kundli drawings on a 400×400 canvas.
 * North: 12 fixed houses, signs rotate with the lagna.
 * South & East: 12 fixed signs, lagna marked.
 */

/** North Indian house i: label anchor (last point) for planets. */
export const NORTH_PLANET_ANCHOR: [number, number][] = [
  [200, 95], [100, 38], [36, 104], [100, 195], [36, 302], [100, 365],
  [200, 300], [300, 365], [364, 302], [300, 195], [364, 104], [300, 38],
];

/** North Indian house i: where the sign number is written. */
export const NORTH_SIGN_ANCHOR: [number, number][] = [
  [200, 180], [100, 82], [82, 104], [180, 200], [82, 300], [100, 322],
  [200, 224], [300, 322], [318, 300], [220, 200], [318, 104], [300, 82],
];

export const NORTH_LINES = "M0 0L400 400M400 0L0 400M200 0L400 200L200 400L0 200Z";

/** South Indian: sign index → [column, row] on a 4×4 grid (centre 2×2 empty). */
export const SOUTH_CELL: Record<number, [number, number]> = {
  11: [0, 0], 0: [1, 0], 1: [2, 0], 2: [3, 0], 3: [3, 1], 4: [3, 2],
  5: [3, 3], 6: [2, 3], 7: [1, 3], 8: [0, 3], 9: [0, 2], 10: [0, 1],
};

export type EastCellSpec = {
  path: string;
  signAnchor: [number, number];
  signAlign: "start" | "end";
  ascAnchor: [number, number];
  ascAlign: "start" | "end";
  planetAnchor: [number, number];
  triangle: boolean;
};

/** East Indian (Bengali / Maithili / Oriya): fixed signs counter-clockwise from Aries at top center. */
export const EAST_CELLS: Record<number, EastCellSpec> = {
  0: { path: "M133 0H267V133H133Z", signAnchor: [140, 14], signAlign: "start", ascAnchor: [260, 14], ascAlign: "end", planetAnchor: [200, 74], triangle: false },
  1: { path: "M0 0H133V133Z", signAnchor: [64, 14], signAlign: "start", ascAnchor: [127, 14], ascAlign: "end", planetAnchor: [95, 52], triangle: true },
  2: { path: "M0 0L133 133H0Z", signAnchor: [6, 42], signAlign: "start", ascAnchor: [6, 125], ascAlign: "start", planetAnchor: [42, 88], triangle: true },
  3: { path: "M0 133H133V267H0Z", signAnchor: [6, 147], signAlign: "start", ascAnchor: [127, 147], ascAlign: "end", planetAnchor: [66, 206], triangle: false },
  4: { path: "M0 267H133L0 400Z", signAnchor: [6, 281], signAlign: "start", ascAnchor: [110, 281], ascAlign: "end", planetAnchor: [42, 314], triangle: true },
  5: { path: "M133 267V400H0Z", signAnchor: [32, 392], signAlign: "start", ascAnchor: [127, 392], ascAlign: "end", planetAnchor: [92, 350], triangle: true },
  6: { path: "M133 267H267V400H133Z", signAnchor: [140, 281], signAlign: "start", ascAnchor: [260, 281], ascAlign: "end", planetAnchor: [200, 340], triangle: false },
  7: { path: "M267 267L400 400H267Z", signAnchor: [273, 392], signAlign: "start", ascAnchor: [374, 392], ascAlign: "end", planetAnchor: [308, 350], triangle: true },
  8: { path: "M267 267H400V400Z", signAnchor: [394, 281], signAlign: "end", ascAnchor: [394, 372], ascAlign: "end", planetAnchor: [356, 314], triangle: true },
  9: { path: "M267 133H400V267H267Z", signAnchor: [273, 147], signAlign: "start", ascAnchor: [394, 147], ascAlign: "end", planetAnchor: [334, 206], triangle: false },
  10: { path: "M400 0V133H267Z", signAnchor: [394, 125], signAlign: "end", ascAnchor: [394, 42], ascAlign: "end", planetAnchor: [356, 88], triangle: true },
  11: { path: "M267 0H400L267 133Z", signAnchor: [273, 14], signAlign: "start", ascAnchor: [372, 14], ascAlign: "end", planetAnchor: [308, 52], triangle: true },
};

/** Positions for n planet labels around an anchor, in one or two columns. */
export function labelPositions(anchor: [number, number], n: number, lineHeight = 15, colHalfGap = 18): [number, number][] {
  const cols = n > 3 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  return Array.from({ length: n }, (_, k) => {
    const col = k % cols, row = Math.floor(k / cols);
    const x = anchor[0] + (cols === 2 ? (col ? colHalfGap : -colHalfGap) : 0);
    const y = anchor[1] + row * lineHeight - (rows - 1) * (lineHeight / 2);
    return [x, y];
  });
}
