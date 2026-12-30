import { COLS, PLOTS, ROWS, rainedOn, tileAt, type View } from '../sim';
import { Pix, clamp, hash, noise, ramp } from './pix';
import { GRASS, seasonOf } from './seasons';

const T = 16, W = COLS * T, H = ROWS * T;
const SOIL = ramp('#543722', '#6b4730', '#80583c', '#966b4b'), WET = ramp('#38241a', '#472e20', '#573a29', '#674733'), SAND = ramp('#ab966b', '#bfab7f', '#cfbd92', '#dfd0a8'), STONE = ramp('#8f8674', '#aba18c', '#c1b8a2', '#d5cdb9'), BARK = ramp('#7d4a2a', '#a4683d', '#bf8453', '#dba878');
type Mat = 'gras' | 'wild' | 'blumen' | 'beet' | 'nass' | 'sand' | 'stein' | 'rinde';
/** Vom Tor am Beet vorbei zur Laube. */
const neighbourPath = (x: number, y: number) => (x < 5 ? (x === PLOTS.horst.gate && y >= 8) || (x === 4 && y >= 4 && y <= 8) || (y === 4 && x >= 1) : (x === PLOTS.yildiz.gate && y >= 4) || (y === 4 && x <= 23));
function material(s: View, x: number, y: number): Mat {
  const t = tileAt(x, y); if (t === 'weg' || t === 'tor' || t === 'nachbartor') return 'sand';
  if (t === 'nachbarbeet') return 'beet';
  if (t === 'nachbar') return neighbourPath(x, y) ? 'stein' : 'gras';
  if (t !== 'bau') return 'gras';
  const g = s.cells[(y - 1) * 14 + x - 6].ground;
  return g === 'beet' ? (s.cells[(y - 1) * 14 + x - 6].wet || rainedOn(s, x, y) ? 'nass' : 'beet') : g === 'mulch' ? 'rinde' : g === 'weg' || g === 'tonne' || g === 'grill' || g === 'feuer' || g === 'werkbank' ? 'stein' : g === 'wild' ? 'wild' : g === 'blumen' ? 'blumen' : 'gras';
}
const green = (m: Mat) => m === 'gras' || m === 'wild' || m === 'blumen';

/** Der ganze Boden aus einem Guss, mit unregelmäßigen Rändern. Neu gemalt wird nur, was sich geändert hat. */
export class Ground {
  readonly pix = new Pix(W, H);
  private tiles: Mat[] = []; private season = -1; private map: Mat[] = new Array(W * H);
  /** Meldet, ob sich etwas geändert hat. */
  update(s: View): boolean {
    const season = seasonOf(s), all = season !== this.season; let [x0, y0, x1, y1] = [COLS, ROWS, -1, -1];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { const i = y * COLS + x, m = material(s, x, y); if (this.tiles[i] !== m || all) { this.tiles[i] = m; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } }
    if (x1 < 0) return false;
    this.season = season; this.paint(Math.max(0, x0 * T - 8), Math.max(0, y0 * T - 8), Math.min(W, (x1 + 1) * T + 8), Math.min(H, (y1 + 1) * T + 8)); return true;
  }
  private paint(x0: number, y0: number, x1: number, y1: number) {
    const p = this.pix, map = this.map, season = this.season, g = GRASS[season]; p.clip = [x0, y0, x1, y1];
    const tile = (px: number, py: number) => this.tiles[clamp(Math.floor(py / T), 0, ROWS - 1) * COLS + clamp(Math.floor(px / T), 0, COLS - 1)];
    for (let y = Math.max(0, y0 - 4); y < Math.min(H, y1 + 9); y++) for (let x = Math.max(0, x0 - 4); x < Math.min(W, x1 + 4); x++) map[y * W + x] = tile(x + (noise(x / 3.1, y / 3.1, 1) - 0.5) * 6.5, y + (noise(x / 3.1, y / 3.1, 2) - 0.5) * 6.5);
    const m = (x: number, y: number) => map[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const k = m(x, y), n = noise(x / 9, y / 9, 3) * 0.6 + noise(x / 3, y / 3, 4) * 0.25 + hash(x, y, 5) * 0.15;
      if (green(k)) {
        { const q = g[1], w = g[2], a = clamp(n * 1.5 - 0.25, 0, 1), l = Math.round(a * 4) / 4, h = (hash(x, y, 13) > 0.93 ? 0.93 : 1) * (k === 'wild' ? 0.8 + noise(x / 4, y / 4, 14) * 0.14 : 1); p.set(x, y, [(q[0] + (w[0] - q[0]) * l) * h, (q[1] + (w[1] - q[1]) * l) * h, (q[2] + (w[2] - q[2]) * l) * h]); }
        if (!green(m(x, y + 1)) || !green(m(x, y + 2))) p.set(x, y, hash(x, y, 6) < 0.5 ? g[3] : g[0]); else if (!green(m(x, y - 1))) p.set(x, y, g[0]);
        continue;
      }
      const near = green(m(x, y - 1)) || green(m(x, y - 2)) || green(m(x - 1, y)), px = x % T, py = y % T;
      if (k === 'beet' || k === 'nass') { const f = (Math.sin(((y + noise(x / 5, y / 5, 7) * 1.6) / 4) * Math.PI * 2) + 1) / 2, r = k === 'beet' ? SOIL : WET; p.set(x, y, r[near ? 0 : clamp(Math.floor(f * 2.5 + hash(x, y, 8) * 1.3), 0, 3)]); if (!near && hash(x, y, 9) > 0.985) p.set(x, y, r[3]); }
      else if (k === 'sand') p.set(x, y, SAND[near ? 0 : clamp(Math.floor(n * 3.6 + (hash(x, y, 8) > 0.94 ? -1 : 0.5)), 0, 3)]);
      else if (k === 'rinde') p.set(x, y, BARK[near ? 0 : Math.floor(hash(Math.floor((x + (y % 3) * 2) / 3), y, 8) * 4)]);
      else { // Platten mit runden Ecken, Fugen mit Gras
        const u = px % 8, v = py % 8, corner = (u < 1 || u > 6) && (v < 1 || v > 6), gap = u === 7 || v === 7 || corner, q = hash(Math.floor(x / 8), Math.floor(y / 8), 10);
        if (gap) p.set(x, y, hash(x, y, 11) < 0.35 ? g[1] : [118, 108, 88]); else p.set(x, y, STONE[clamp(1 + Math.floor(q * 2) + (u === 0 || v === 0 ? 1 : 0) - (u === 6 || v === 6 ? 1 : 0) - (hash(x, y, 12) > 0.93 ? 1 : 0), 0, 3)]);
      }
    }
    // Halme und Blüten
    const petals = ramp('#f7f3e4', '#f4d24b', '#e58ab5', '#a48ee0', '#ee7a5a');
    for (let i = 0; i < 5200; i++) {
      const x = Math.floor(hash(i, 1, 20) * W), y = Math.floor(hash(i, 2, 20) * H); if (x < x0 - 3 || x > x1 + 3 || y < y0 - 3 || y > y1 + 8) continue; const k = m(x, y); if (!green(k)) continue; const r = hash(i, 3, 20), wild = k === 'wild';
      if (wild ? r < 0.75 : k === 'blumen' ? r < 0.4 : r < 0.16) { const h = wild ? 3 + Math.floor(hash(i, 4, 20) * 4) : 2; if (wild) for (const [a, d] of [[-1, 1], [1, 2], [2, 0]]) for (let j = 0; j < h - d; j++) p.set(x + a + (j > 2 ? Math.sign(a) : 0), y - j, g[j > h - d - 2 ? 3 : j ? 2 : 0]); for (let j = 0; j < h; j++) p.set(x + (j === h - 1 && r < 0.3 ? 1 : 0), y - j, g[j === h - 1 ? 3 : j ? 1 : 0]); if (wild && r > 0.62) p.set(x, y - h, season > 4 ? [190, 158, 88] : [214, 206, 126]); }
      else if (k === 'blumen' && r < 0.72) { const c = petals[Math.floor(hash(i, 5, 20) * 5)]; p.set(x, y, g[0]); p.set(x, y - 1, c); p.set(x - 1, y - 2, c); p.set(x + 1, y - 2, c); p.set(x, y - 3, c); p.set(x, y - 2, [255, 244, 190]); }
      else if (r > (season < 3 && season > 0 ? 0.95 : 0.985)) { const c = petals[season < 3 ? (r > 0.985 ? 2 : 0) : r > 0.993 ? 1 : 0]; p.set(x, y - 1, c); p.set(x + 1, y - 1, c); p.set(x, y, c); }
      else if (season >= 6 && r > (season === 7 ? 0.8 : 0.93)) { const c = ramp('#c8622a', '#dd9a35', '#a8402a', '#e2b64b')[Math.floor(hash(i, 6, 20) * 4)]; p.set(x, y, c); p.set(x + 1, y, c); if (r > 0.9) p.set(x, y + 1, c); }
    }
  }
}
