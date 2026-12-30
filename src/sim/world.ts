export const COLS = 26, ROWS = 16;
/** Frei gestaltbar ist die ganze Parzelle außer der Laube. Norden ist oben. */
export const BUILD = { x: 6, y: 1, w: 14, h: 11 };
export const HEDGE = { x: 6, y: 12, w: 14 };
export const GATE_X = 12;
export const HEDGE_MAX = 125;
export type Tile = 'bau' | 'hecke' | 'tor' | 'weg' | 'laube' | 'zaun' | 'nachbar' | 'nachbarbeet' | 'nachbarlaube' | 'nachbartor';
/** Die beiden Nachbarparzellen: links Horst, rechts Frau Yıldız. `x`, `w` und `h` der Beete ab Reihe 5. */
export const PLOTS = { horst: { gate: 3, shed: 1, beds: { x: 1, w: 3, h: 3 } }, yildiz: { gate: 21, shed: 22, beds: { x: 22, w: 4, h: 4 } } } as const;
function neighbourTile(x: number, y: number): Tile {
  const p = x < 5 ? PLOTS.horst : PLOTS.yildiz, b = p.beds;
  if (y === 12) return x === p.gate ? 'nachbartor' : 'zaun';
  if (y <= 3 && x >= p.shed && x < p.shed + 3) return 'nachbarlaube';
  return x >= b.x && x < b.x + b.w && y >= 5 && y < 5 + b.h ? 'nachbarbeet' : 'nachbar';
}

export function tileAt(x: number, y: number): Tile {
  if (x < 0 || y <= 0 || x >= COLS || y >= ROWS - 1) return 'zaun';
  if (y >= 13) return 'weg';
  if (x < 5 || x > 20) return neighbourTile(x, y);
  if (x === 5 || x === 20) return 'zaun';
  if (y === HEDGE.y) return x === GATE_X ? 'tor' : 'hecke';
  return x <= 9 && y <= 3 ? 'laube' : 'bau';
}
export const inBuild = (x: number, y: number) => tileAt(x, y) === 'bau';
export const cellIndex = (x: number, y: number) => (y - BUILD.y) * BUILD.w + (x - BUILD.x);
export const cellPos = (i: number) => ({ x: BUILD.x + (i % BUILD.w), y: BUILD.y + Math.floor(i / BUILD.w) });
