import { COLS, HEDGE, ROWS, tileAt } from '../sim';
import { Pix, clamp, hash, noise, type RGB } from './pix';
import { LEAF } from './seasons';

const T = 16;
/** Laub als Büschel statt als Klötze. Weltkoordinaten sorgen für nahtlose Übergänge. */
function foliage(p: Pix, wx: number, wy: number, r: RGB[], inside: (x: number, y: number) => number) {
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const X = wx + x, Y = wy + y, e = inside(x, y); if (e <= 0 || (e < 2.5 && noise(X / 2, Y / 2, 30) * 2.6 > e)) continue;
    let d = 9, dx = 0, dy = 0, id = 0; const gx = Math.floor(X / 5), gy = Math.floor(Y / 5);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const cx = (gx + i + 0.15 + hash(gx + i, gy + j, 31) * 0.7) * 5, cy = (gy + j + 0.15 + hash(gx + i, gy + j, 32) * 0.7) * 5, q = Math.hypot(X - cx, Y - cy); if (q < d) { d = q; dx = X - cx; dy = Y - cy; id = hash(gx + i, gy + j, 33); } }
    p.set(x, y, r[clamp(Math.floor(1.75 + id * 0.9 - dx * 0.22 - dy * 0.38 - (d > 2.9 ? 1 : 0) + (hash(X, Y, 34) - 0.5) * 0.7), 0, 3)]);
  }
}
/** Alle Heckenstücke einer Jahreszeit: `zaun-x-y` ringsum, `front-hoch-i` und `front-kurz-i` für die eigene Hecke. */
export function hedges(season: number): Map<string, Pix> {
  const out = new Map<string, Pix>(), r = LEAF[season], wall = (x: number, y: number) => x < 0 || y < 0 || x >= COLS || y >= ROWS || tileAt(x, y) === 'zaun' || tileAt(x, y) === 'hecke';
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (tileAt(x, y) === 'zaun') {
    const p = new Pix(16, 21), L = wall(x - 1, y), R = wall(x + 1, y), U = wall(x, y - 1), D = wall(x, y + 1);
    foliage(p, x * T, y * T - 5, r, (a, b) => Math.min(L ? 9 : a + 0.6, R ? 9 : 15.6 - a, U ? 9 : b + 0.6));
    if (!D) for (let a = 0; a < 16; a++) for (let b = 17; b < 21; b++) if (p.alpha(a, b)) p.mul(a, b, 0.78 - (b - 17) * 0.1); out.set(`zaun-${x}-${y}`, p);
  }
  for (let i = 0; i < HEDGE.w; i++) for (const [n, h] of [['hoch', 27], ['kurz', 15]] as const) {
    const p = new Pix(16, h), X = HEDGE.x + i; foliage(p, X * T, 208 - h, r, (_, b) => (n === 'hoch' ? b + 0.8 - noise((X * T + _) / 4, 3, 40) * 3 : 9));
    if (n === 'kurz') for (let a = 0; a < 16; a++) { p.set(a, 0, r[3]); p.set(a, 1, r[hash(X * 16 + a, 1, 41) > 0.3 ? 3 : 2]); p.set(a, 2, r[2]); } for (let a = 0; a < 16; a++) for (let b = h - 4; b < h; b++) if (p.alpha(a, b)) p.mul(a, b, 0.8 - (b - h + 4) * 0.1); out.set(`front-${n}-${i}`, p);
  }
  return out;
}
