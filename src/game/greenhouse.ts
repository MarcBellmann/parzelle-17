/** Das Gewächshaus: Satteldach mit First von hinten nach vorn, Giebel mit Tür zum Betrachter. */
import { Pix, hash, ramp, rgb } from './pix';

const T = 16, WALL = 15, RISE = 9;
/** So weit ragt das Dach über die eigene Fläche nach oben hinaus. */
export const OVER = 15;
const FRAME = ramp('#8fa598', '#cfdccd', '#f6f8ee'), BRICK = ramp('#7d3f2c', '#a4573c', '#bf7353'), PUTTY = rgb('#5d4035');

/** `solid` für das Menü: undurchsichtiges Glas, damit das Symbol auf hellem Grund zu sehen ist. */
export function greenhouse(size: number, solid = false): Pix {
  const w = size * T + 2, h = size * T + OVER, p = new Pix(w, h), c = (w - 1) / 2, back = RISE + 1, front = h - 1 - WALL;
  /** Dachneigung: um so viel liegt diese Spalte unter dem First. */
  const drop = (x: number) => (Math.abs(x - c) / c) * RISE;
  const eave = (x: number) => Math.round(front - RISE + drop(x)), top = (x: number) => Math.round(back - RISE + drop(x));
  for (let x = 0; x < w; x++) for (let y = top(x); y < h; y++) {
    const roof = y < eave(x), left = x < c, s = roof ? (y - drop(x) * (left ? 1 : -1) + x * 0.5 + 200) % 22 : (x + y) % 15, shine = s < 3 || (s > 4.5 && s < 6);
    if (roof) p.set(x, y, left ? [226, 246, 244] : [142, 188, 196], shine ? (left ? 150 : 105) : left ? 74 : 88);
    else p.set(x, y, [196, 228, 230], shine ? 165 : 112);
  }
  const bar = (x: number, y: number, k: number, a = 255) => p.set(x, y, FRAME[k], a);
  // Sprossen laufen vom First zur Traufe
  for (let y0 = back - RISE; y0 <= front - RISE; y0 += (front - back) / size) for (let x = 0; x < w; x++) bar(x, y0 + drop(x), x < c ? 2 : 1, 175);
  for (const x of [Math.round(c / 2), Math.round(w - 1 - c / 2)]) for (let y = top(x); y < eave(x); y++) bar(x, y, x < c ? 1 : 0, 120);
  for (let y = back; y < h; y++) { bar(0, y, 2); bar(w - 1, y, 0); }
  for (let y = back - RISE; y < front - RISE; y++) { bar(Math.floor(c), y, 2); bar(Math.ceil(c), y, 0); }
  // Lüftungsklappe, einen Spalt offen
  const vx = 5, vy = back + 6; for (let x = 0; x < 8; x++) for (let y = 0; y < 7; y++) { const Y = vy + y + Math.round(drop(vx + x) - RISE); p.set(vx + x, Y, y === 6 ? [52, 74, 72] : y === 0 || y === 5 || x === 0 || x === 7 ? FRAME[2] : [214, 240, 242], y > 0 && y < 5 && x > 0 && x < 7 ? 170 : 255); }
  // Giebel: Ortgang doppelt, Stiele, Ziegelsockel
  for (let x = 0; x < w; x++) { bar(x, eave(x) - 1, 2); bar(x, eave(x), 2); bar(x, eave(x) + 1, 0); p.set(x, eave(x) + 2, [40, 66, 62], 120); }
  for (let x = 0; x < w; x += (w - 1) / (size * 2)) for (let y = eave(Math.round(x)) + 2; y < h; y++) bar(x, y, 1);
  for (let y = h - 5; y < h; y++) for (let x = 0; x < w; x++) p.set(x, y, y === h - 5 ? FRAME[2] : y === h - 3 || (x + (y === h - 1 ? 2 : 0)) % 5 === 0 ? PUTTY : BRICK[Math.floor(hash(Math.floor((x + (y === h - 1 ? 2 : 0)) / 5), y, 70) * 3)]);
  // Tür
  const dx = Math.floor(c) - 5, dy = h - 18, wood = ramp('#2f5d45', '#437a5b', '#6aa582');
  for (let y = dy; y < h; y++) for (let x = dx; x < dx + 12; x++) {
    const u = x - dx, v = y - dy, frame = u < 2 || u > 9 || v < 2 || v === 9 || v > 13 || u === 5 || u === 6;
    if (frame) p.set(x, y, wood[u === 0 || v === 0 ? 2 : u === 11 || v === 17 ? 0 : 1]); else p.set(x, y, [214, 240, 238], (u + v) % 6 < 2 ? 210 : 150);
  }
  p.rect(dx + 8, dy + 10, 1, 2, rgb('#f0c04a'));
  // Firstspitze
  p.rect(Math.floor(c), 0, 2, 1, FRAME[2]); p.rect(Math.floor(c), front - RISE - 2, 2, 3, FRAME[2]);
  if (solid) for (let i = 0; i < w * h; i++) { const a = p.d[i * 4 + 3] / 255; if (a) { [96, 158, 160].forEach((b, k) => { p.d[i * 4 + k] = p.d[i * 4 + k] * a + b * (1 - a); }); p.d[i * 4 + 3] = 255; } }
  return p.pad().outline([38, 58, 52], 235);
}
/** Ziegelkante rund um die Fläche. Liegt unter den Pflanzen und bleibt sichtbar, wenn das Dach ausgeblendet ist. */
export function plinth(size: number): Pix {
  const n = size * T, p = new Pix(n, n);
  for (let i = 0; i < n; i++) for (let d = 0; d < 2; d++) { const k = BRICK[i % 5 === 0 ? 0 : d ? 1 : 2]; p.set(i, d, k); p.set(d, i, k); p.set(n - 1 - d, i, k); }
  return p;
}
