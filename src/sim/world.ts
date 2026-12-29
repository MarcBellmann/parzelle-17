export const COLS = 26, ROWS = 16;
/** Frei gestaltbar ist die ganze Parzelle außer der Laube. Norden ist oben. */
export const BUILD = { x: 6, y: 1, w: 14, h: 11 };
export const HEDGE = { x: 6, y: 12, w: 14 };
export const GATE_X = 12;
export const HEDGE_MAX = 125;
export type Tile = 'bau' | 'hecke' | 'tor' | 'weg' | 'laube' | 'zaun' | 'nachbar';

export function tileAt(x: number, y: number): Tile {
  if (x < 0 || y <= 0 || x >= COLS || y >= ROWS - 1) return 'zaun';
  if (y >= 13) return 'weg';
  if (x < 5 || x > 20) return y === 12 ? 'zaun' : 'nachbar';
  if (x === 5 || x === 20) return 'zaun';
  if (y === HEDGE.y) return x === GATE_X ? 'tor' : 'hecke';
  return x <= 9 && y <= 3 ? 'laube' : 'bau';
}
export const inBuild = (x: number, y: number) => tileAt(x, y) === 'bau';
export const cellIndex = (x: number, y: number) => (y - BUILD.y) * BUILD.w + (x - BUILD.x);
export const cellPos = (i: number) => ({ x: BUILD.x + (i % BUILD.w), y: BUILD.y + Math.floor(i / BUILD.w) });
