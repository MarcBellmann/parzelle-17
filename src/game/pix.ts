/** Kleiner Malkasten für Pixelbilder. Kennt weder Phaser noch das Spiel. */
export type RGB = [number, number, number];
export const rgb = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const ramp = (...h: string[]) => h.map(rgb);
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export const hash = (x: number, y: number, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Weiches Rauschen von 0 bis 1. */
export const noise = (x: number, y: number, k = 0) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(X, Y, k) * (1 - a) + hash(X + 1, Y, k) * a) * (1 - b) + (hash(X, Y + 1, k) * (1 - a) + hash(X + 1, Y + 1, k) * a) * b; };
export class Pix {
  /** Nur in diesem Ausschnitt wird gemalt: links, oben, rechts, unten. */
  clip: [number, number, number, number];
  d: Uint8ClampedArray;
  constructor(public w: number, public h: number) { this.d = new Uint8ClampedArray(w * h * 4); this.clip = [0, 0, w, h]; }
  set(x: number, y: number, c: RGB, a = 255) { x = Math.round(x); y = Math.round(y); const c4 = this.clip; if (x < c4[0] || y < c4[1] || x >= c4[2] || y >= c4[3]) return; const i = (y * this.w + x) * 4; this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = a; }
  alpha(x: number, y: number) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  rect(x: number, y: number, w: number, h: number, c: RGB) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  mul(x: number, y: number, f: number) { const i = (y * this.w + x) * 4; for (let k = 0; k < 3; k++) this.d[i + k] *= f; }
  /** Laub oder Büschel: Licht von links oben, unruhiger Rand. */
  blob(cx: number, cy: number, rx: number, ry: number, r: RGB[], k = 0) {
    for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
      const u = (x - cx) / Math.max(rx, 0.6), v = (y - cy) / Math.max(ry, 0.6), n = hash(x, y, k); if (u * u + v * v > 0.8 + n * 0.45) continue;
      this.set(x, y, r[clamp(Math.floor((0.5 - u * 0.3 - v * 0.42 + (n - 0.5) * 0.55) * r.length), 0, r.length - 1)]);
    }
  }
  /** Frucht mit Glanzpunkt. */
  orb(cx: number, cy: number, s: number, r: RGB[]) { for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { if (s > 2 && (x === 0 || x === s - 1) && (y === 0 || y === s - 1)) continue; this.set(cx + x, cy + y, r[x + y < s * 0.7 ? 2 : x + y > s * 1.25 ? 0 : 1]); } if (s > 3) this.set(cx + 1, cy + 1, [255, 255, 255]); }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c); }
  outline(c: RGB, a = 215) { const o: [number, number][] = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.alpha(x, y) && (this.alpha(x - 1, y) || this.alpha(x + 1, y) || this.alpha(x, y - 1) || this.alpha(x, y + 1))) o.push([x, y]); for (const [x, y] of o) this.set(x, y, c, a); return this; }
  /** Helle linke und dunkle rechte Kante geben flachen Formen Volumen. */
  volume() { for (let y = 0; y < this.h; y++) { let a = -1, b = -1; for (let x = 0; x < this.w; x++) if (this.alpha(x, y)) { if (a < 0) a = x; b = x; } if (a < 0 || b - a < 4) continue; this.mul(a, y, 1.12); this.mul(b, y, 0.72); this.mul(b - 1, y, 0.86); } return this; }
  /** Kopie mit Rand links, rechts und oben, Platz für eine Umrandung. */
  pad(n = 1) { const p = new Pix(this.w + n * 2, this.h + n); for (let y = 0; y < this.h; y++) p.d.set(this.d.subarray(y * this.w * 4, (y + 1) * this.w * 4), ((y + n) * p.w + n) * 4); return p; }
  image() { return new ImageData(this.d as Uint8ClampedArray<ArrayBuffer>, this.w, this.h); }
}
