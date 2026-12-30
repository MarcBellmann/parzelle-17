import type { PlantId } from '../sim';
import { Pix, clamp, hash, ramp, rgb, type RGB } from './pix';

const G = ramp('#23461f', '#33672b', '#4c8c39', '#79b74f'), LIME = ramp('#4c8a32', '#6fae43', '#98cf5c', '#c5ea8c'), DARK = ramp('#1d3f22', '#2a5a2c', '#3c7838', '#5b9a4c'), POLE = rgb('#a47b4a');
const RED = ramp('#9c1f17', '#d8331f', '#f4664a'), ORANGE = ramp('#b4530f', '#ea7f1e', '#f9a94a'), PINK = ramp('#9c1740', '#d6284b', '#f2668a'), GOLD = ramp('#a8743c', '#d9a860', '#f0cd92'), PEA = ramp('#5f9a34', '#94cc58', '#c4ec8c'), GRN = ramp('#1f5a2a', '#2f7d3a', '#5caa56');

/** Eine Pflanze in fünf Stufen, 0 Keimling bis 4 reif. */
export function plant(id: PlantId, g: number): Pix {
  const p = new Pix(18, 27), s = [0.28, 0.46, 0.66, 0.86, 1][g], B = 24, ripe = g === 4, b = (x: number, y: number, rx: number, ry: number, r = G) => p.blob(9 + x * s, B - y * s, rx * s, ry * s, r, g + x);
  const tuft = (n: number, h: number, spread: number, r: RGB[], feather: boolean) => { for (let i = 0; i < n; i++) { const a = n < 2 ? 0 : (i / (n - 1)) * 2 - 1, x = 9 + a * spread * s, y = B - 3 - (h - Math.abs(a) * h * 0.35) * s; p.line(9 + a * 1.2, B - 3, x, y, r[1 + (i % 3)]); if (feather) for (let t = 0.35; t < 1; t += 0.2) { const X = 9 + a * 1.2 + (x - 9 - a * 1.2) * t, Y = B - 3 + (y - B + 3) * t; p.set(X - 1, Y, r[2]); p.set(X + 1, Y - 1, r[3]); } } };
  if (g === 0) { p.line(9, B - 1, 9, B - 4, G[2]); p.set(7, B - 5, G[3]); p.set(8, B - 4, G[2]); p.set(11, B - 5, G[3]); p.set(10, B - 4, G[2]); return p.outline([34, 48, 24], 150); }
  switch (id) {
    case 'salat': b(0, 5, 7.6, 5.6, LIME.slice(0, 3)); b(-1, 6.5, 4.6, 3.6, LIME); if (g > 2) { p.line(9, B - 3, 9, B - 8, LIME[3]); p.line(6, B - 5, 5, B - 7, LIME[3]); p.line(12, B - 5, 13, B - 7, LIME[3]); } break;
    case 'spinat': for (const [x, y] of [[-4, 4], [4, 4], [-2, 7], [3, 8], [0, 4]]) b(x, y, 3.6, 3.8, DARK); break;
    case 'radieschen': tuft(5, 10, 6, G, false); for (const [x, y] of [[-5, 9], [0, 12], [5, 9]]) b(x, y, 2.4, 2.8, G); if (g > 2) p.orb(6, B - 5, ripe ? 6 : 4, PINK); break;
    case 'moehre': tuft(7, 14, 7, LIME, true); if (g > 2) p.orb(6, B - 4, ripe ? 5 : 4, ORANGE); break;
    case 'zwiebel': tuft(5, 15, 5, ramp('#3f7a4a', '#5a9a58', '#7ab86c', '#a5d58c'), false); if (g > 2) p.orb(6, B - 5, ripe ? 6 : 4, GOLD); break;
    case 'erbse': case 'tomate': case 'gurke': { const r = id === 'gurke' ? DARK : G; p.line(9, B, 9, B - 21 * Math.max(0.6, s), POLE); p.line(10, B, 10, B - 20 * Math.max(0.6, s), rgb('#7d5a33')); b(0, 5, 6.2, 4.6, r); b(-1, 11, 5.4, 4.6, r); if (g > 1) b(1, 16.5, 4.4, 3.6, r);
      const f: [number, number][] = [[3, 8], [11, 6], [5, 14], [11, 13], [8, 18]], col = id === 'tomate' ? (ripe ? RED : PEA) : id === 'gurke' ? GRN : PEA; if (g > 2) for (const [x, y] of f.slice(0, ripe ? 5 : 2)) { if (id === 'tomate') p.orb(x, B - y, 4, col); else { p.rect(x + 1, B - y - 1, 2, 5, col[1]); p.set(x + 1, B - y - 1, col[2]); p.set(x + 2, B - y + 3, col[0]); } } break; }
    case 'kartoffel': b(-3, 5, 5, 4.6); b(3, 5, 5, 4.6); b(0, 9, 5.4, 4.4); if (g > 2) for (const [x, y] of [[5, 11], [11, 10], [8, 6]]) { p.set(x, B - y, [250, 244, 255]); p.set(x + 1, B - y, [250, 244, 255]); p.set(x, B - y - 1, [214, 196, 240]); p.set(x + 1, B - y - 1, [246, 210, 74]); } break;
    case 'bohne': b(-3, 5, 4.8, 4.8); b(3, 6, 4.8, 5); b(0, 11, 5, 4.6); if (g > 2) for (const [x, y] of [[4, 8], [8, 6], [12, 9], [6, 12]]) { p.line(x, B - y, x + 1, B - y + 4, PEA[1]); p.set(x, B - y, PEA[2]); } break;
    case 'zucchini': for (const [x, y] of [[-5, 5], [5, 5], [-2, 9], [4, 10]]) b(x, y, 4.2, 3.6, G); if (g > 2) { p.rect(5, B - 4, 8, 3, GRN[1]); p.rect(5, B - 4, 7, 1, GRN[2]); p.rect(4, B - 9, 3, 3, rgb('#f7c52b')); p.set(5, B - 8, rgb('#d98a1a')); } break;
    case 'kuerbis': for (const [x, y] of [[-6, 4], [6, 4], [-4, 8], [3, 9]]) b(x, y, 3.8, 3.2, G); if (g > 2) { const n = ripe ? 10 : 6; for (let y = 0; y < n - 2; y++) for (let x = 0; x < n; x++) { if (Math.min(x, n - 1 - x) + Math.min(y, n - 3 - y) < 2) continue; p.set(9 - n / 2 + x, B - n + 2 + y, ORANGE[x % 3 === 0 ? 0 : y < 2 ? 2 : 1]); } p.rect(8, B - n, 2, 2, G[1]); } break;
    case 'sonnenblume': p.line(9, B, 9, B - 17 * s, G[1]); b(-4, 6, 3.4, 2.2); b(4, 9, 3.4, 2.2); if (g > 2) { const y = B - 18, n = ripe ? 6.4 : 4.4; p.blob(9, y, n - 1.6, n - 1.8, ramp('#d99518', '#efb220', '#f9cf45'), 3); for (let a = 0; a < 12; a++) p.line(9, y, 9 + Math.cos(a * 0.5236) * n, y + Math.sin(a * 0.5236) * (n - 0.6), rgb(a % 2 ? '#f7c52b' : '#e8a51c')); p.blob(9, y, 2.4, 2.2, ramp('#3f2612', '#5b3a1c', '#7a5228')); } break;
    case 'lavendel': tuft(7, 14, 7, ramp('#5b7a5c', '#6f8f6c', '#8aa884', '#a5bf9c'), false); if (g > 2) for (let i = 0; i < 7; i++) { const a = i / 3 - 1, x = 9 + a * 7, y = B - 3 - (14 - Math.abs(a) * 4.9); for (let j = 0; j < 5; j++) p.set(x + (j % 2 && ripe ? 1 : 0), y + j, ramp('#6a51b8', '#8d74d6', '#b7a4ee')[(i + j) % 3]); } break;
    default: { const f = ({ stiefmuetterchen: ramp('#54308e', '#7a4fb5', '#a887dc'), ringelblume: ramp('#c86a10', '#f39a1f', '#ffc65a'), kresse: ramp('#a8301a', '#e4502e', '#ff8a5c') } as Record<string, RGB[]>)[id] ?? RED; b(-3, 4, 4.6, 4); b(3, 4, 4.6, 4); b(0, 7, 4.6, 3.6); if (g > 2) for (const [x, y] of ([[3, 9], [9, 12], [13, 8], [7, 6], [5, 13]] as [number, number][]).slice(0, ripe ? 5 : 2)) { p.set(x, B - y - 1, f[2]); p.set(x - 1, B - y, f[1]); p.set(x + 1, B - y, f[1]); p.set(x, B - y + 1, f[0]); p.set(x - 1, B - y - 1, f[1]); p.set(x + 1, B - y + 1, f[0]); p.set(x, B - y, [255, 236, 150]); } }
  }
  return p.outline([28, 44, 22], 205);
}
export function house(w: number, h: number, wall: RGB[], roof: RGB[], mine: boolean): Pix {
  const p = new Pix(w, h), top = 8, eave = Math.round(h * 0.48);
  for (let y = eave; y < h - 1; y++) for (let x = 4; x < w - 4; x++) p.set(x, y, wall[y % 5 === 4 ? 0 : clamp(1 + (y % 5 === 0 ? 1 : 0) + (hash(Math.floor(x / 6), y, 50) > 0.8 ? 1 : 0) - (y < eave + 4 ? 1 : 0), 0, 3)]);
  p.rect(4, h - 2, w - 8, 2, [104, 98, 88]); p.rect(3, eave, 2, h - eave, wall[0]); p.rect(w - 5, eave, 2, h - eave, wall[0]);
  for (let y = top; y < eave + 2; y++) for (let x = 0; x < w; x++) { const row = Math.floor((y - top) / 4), in0 = y < top + 3 ? 2 - (y - top) : 0; if (x < in0 || x >= w - in0) continue; const u = (x + row * 3) % 6, v = (y - top) % 4; p.set(x, y, roof[v === 3 ? 0 : u === 0 ? 1 : clamp(2 + (hash(Math.floor((x + row * 3) / 6), row, 51) > 0.6 ? 1 : 0) - (v === 2 ? 1 : 0), 0, 3)]); }
  p.rect(2, top - 1, w - 4, 2, roof[3]); p.rect(0, eave + 1, w, 1, roof[0]);
  if (mine) { p.rect(w - 16, 1, 7, 11, rgb('#8c4a3a')); p.rect(w - 16, 1, 2, 11, rgb('#a9604c')); p.rect(w - 17, 0, 9, 2, rgb('#6b6660')); }
  const dw = mine ? 12 : 10, dx = mine ? 12 : 9, dh = mine ? 21 : 16; p.rect(dx - 1, h - dh - 2, dw + 2, dh + 1, wall[3]); p.rect(dx, h - dh - 1, dw, dh, rgb(mine ? '#4b6b3a' : '#2c3438')); for (let x = dx + 3; x < dx + dw; x += 4) p.rect(x, h - dh - 1, 1, dh, rgb(mine ? '#3a552d' : '#20272a')); p.rect(dx + dw - 3, h - dh / 2 - 1, 1, 2, rgb('#e9c765')); p.rect(dx - 1, h - 2, dw + 2, 2, rgb('#a49a88'));
  const x = mine ? 38 : 28, y = mine ? h - 23 : h - 18, ww = mine ? 13 : 10, hh = mine ? 10 : 8; p.rect(x - 1, y - 1, ww + 2, hh + 2, [246, 240, 226]); p.rect(x, y, ww, hh, rgb(mine ? '#f1d98c' : '#a9c6d2')); for (let i = 0; i < 4; i++) p.line(x + 1 + i, y + 4, x + 4 + i, y + 1, rgb(mine ? '#fbeebc' : '#d4e6ec')); p.rect(x + Math.floor(ww / 2), y, 1, hh, [246, 240, 226]); p.rect(x, y + Math.floor(hh / 2), ww, 1, [246, 240, 226]);
  if (mine) { p.rect(x - 2, y + hh + 2, ww + 4, 3, rgb('#7a4e2a')); for (let i = 0; i < ww + 4; i++) { p.set(x - 2 + i, y + hh + 1, G[2 + (i % 2)]); if (i % 3 === 0) { p.set(x - 2 + i, y + hh, RED[1]); p.set(x - 1 + i, y + hh, RED[2]); } } p.rect(27, h - 14, 6, 6, rgb('#f7efda')); p.rect(28, h - 13, 1, 3, [60, 60, 60]); p.rect(30, h - 13, 2, 1, [60, 60, 60]); p.line(31, h - 12, 30, h - 10, [60, 60, 60]); }
  return p.outline([40, 28, 22], 190);
}
interface Look { hat: string; top: string; legs: string; hair: string; extra: 'latz' | 'tuch' | 'bart' | 'horst' }
export const LOOKS: Record<string, Look> = { ich: { hat: '#e8c66a', top: '#c24b3c', legs: '#41618c', hair: '#7a4a26', extra: 'latz' }, yildiz: { hat: '#9a3566', top: '#dca746', legs: '#6b3a55', hair: '#9a3566', extra: 'tuch' }, jonas: { hat: '#3f8a90', top: '#e9e3d2', legs: '#7a6a4f', hair: '#8a5630', extra: 'bart' }, horst: { hat: '#566440', top: '#84965a', legs: '#5a5148', hair: '#d8d8d2', extra: 'horst' } };
export function person(l: Look, dir: 'v' | 'h' | 's', f: number): Pix {
  const p = new Pix(18, 27), skin = rgb('#ecbd94'), hat = rgb(l.hat), top = rgb(l.top), legs = rgb(l.legs), hair = rgb(l.hair), boot = rgb('#3a271a'), sw = [0, 1, 0, -1][f], bob = f % 2 ? 0 : 1, y = 1 + bob;
  // Beine
  if (dir === 's') { p.rect(7 + sw * 2, 19, 4, 4, legs); p.rect(7 - sw * 2, 19, 4, 4, legs); p.rect(7 + sw * 2, 23, 5, 2, boot); p.rect(7 - sw * 2, 23, 5, 2, boot); }
  else { p.rect(5, 18, 4, 5 - (sw > 0 ? 1 : 0), legs); p.rect(10, 18, 4, 5 - (sw < 0 ? 1 : 0), legs); p.rect(5, 23 - (sw > 0 ? 1 : 0), 4, 2, boot); p.rect(10, 23 - (sw < 0 ? 1 : 0), 4, 2, boot); p.rect(9, 19, 1, 3, [30, 26, 24]); }
  // Rumpf und Arme
  p.rect(4, y + 10, 11, 8, top); p.rect(5, y + 9, 9, 1, top);
  if (dir === 's') { p.rect(8 + sw, y + 11, 3, 5, [top[0] * 0.82, top[1] * 0.82, top[2] * 0.82]); p.rect(8 + sw * 2, y + 16, 3, 2, skin); } else { p.rect(3, y + 11, 2, 5 + (sw > 0 ? 1 : 0), top); p.rect(14, y + 11, 2, 5 + (sw < 0 ? 1 : 0), top); p.rect(3, y + 16 + (sw > 0 ? 1 : 0), 2, 2, skin); p.rect(14, y + 16 + (sw < 0 ? 1 : 0), 2, 2, skin); }
  if (l.extra === 'latz') { p.rect(5, y + 13, 9, 5, legs); if (dir !== 'h') { p.rect(6, y + 11, 1, 3, legs); p.rect(12, y + 11, 1, 3, legs); p.set(6, y + 13, [240, 208, 96]); p.set(12, y + 13, [240, 208, 96]); } else { p.line(6, y + 10, 12, y + 13, legs); p.line(12, y + 10, 6, y + 13, legs); } }
  if (l.extra === 'horst') { if (dir !== 'h') { p.rect(9, y + 10, 1, 8, rgb('#5c6b3d')); p.rect(8, y + 10, 3, 2, [245, 245, 238]); p.set(9, y + 11, rgb('#a5321f')); } p.rect(4, y + 17, 11, 1, rgb('#4a3422')); if (dir !== 'h') { p.rect(11, y + 12, 5, 6, rgb('#8a5c2c')); p.rect(12, y + 13, 3, 4, [255, 253, 240]); p.set(13, y + 14, [90, 90, 90]); p.set(14, y + 15, [90, 90, 90]); } }
  if (l.extra === 'tuch') { p.rect(4, y + 15, 11, 3, rgb('#c98a30')); if (dir !== 'h') for (const x of [5, 8, 11, 13]) p.set(x, y + 16, rgb('#9a3566')); }
  // Kopf
  p.rect(5, y + 3, 9, 7, dir === 'h' ? hair : skin); if (dir !== 'h') { p.rect(5, y + 3, 9, 2, hair); if (dir === 'v') { p.rect(5, y + 4, 1, 3, hair); p.rect(13, y + 4, 1, 3, hair); p.set(7, y + 6, [36, 28, 26]); p.set(11, y + 6, [36, 28, 26]); p.set(9, y + 7, [216, 150, 116]); p.set(6, y + 8, [240, 160, 136]); p.set(12, y + 8, [240, 160, 136]); } else { p.rect(5, y + 4, 3, 4, hair); p.set(11, y + 6, [36, 28, 26]); p.set(14, y + 7, skin); p.set(12, y + 8, [240, 160, 136]); } }
  if (l.extra === 'bart' && dir !== 'h') p.rect(dir === 's' ? 8 : 6, y + 8, dir === 's' ? 6 : 7, 2, hair); if (l.extra === 'horst' && dir !== 'h') p.rect(dir === 's' ? 10 : 7, y + 8, dir === 's' ? 5 : 5, 1, [246, 246, 242]);
  if (l.extra === 'tuch') { p.rect(4, y + 1, 11, 4, hat); p.rect(4, y + 4, 2, 6, hat); p.rect(13, y + 4, 2, 6, hat); if (dir === 'h') p.rect(4, y + 2, 11, 8, hat); p.set(7, y + 2, [230, 170, 200]); p.set(11, y + 3, [230, 170, 200]); }
  else if (l.extra === 'bart') { p.rect(5, y, 9, 4, hat); p.rect(5, y + 3, 9, 1, [hat[0] * 0.75, hat[1] * 0.75, hat[2] * 0.75]); p.rect(9, y - 1, 1, 1, [240, 240, 230]); }
  else { p.rect(6, y - 1, 7, 4, hat); p.rect(6, y + 2, 7, 1, l.extra === 'horst' ? rgb('#3a452b') : rgb('#a5321f')); p.rect(2, y + 3, 15, 1, hat); p.rect(3, y + 4, 13, 1, [hat[0] * 0.72, hat[1] * 0.72, hat[2] * 0.72]); if (l.extra === 'horst' && dir !== 'h') p.line(12, y + 1, 14, y - 1, [240, 235, 220]); }
  return p.volume().outline([36, 24, 22], 220);
}
/** Unkraut: gezackte Rosetten, ein Löwenzahn und eine kleine Distel. Bleibt niedrig, damit man die Pflanze dahinter noch erkennt. */
export function weeds(): Pix {
  const p = new Pix(20, 13), B = 11, leaf = ramp('#5d7a16', '#93b01f', '#c3d62f', '#e6f06a');
  for (const [x, w] of [[5, 5], [14, 5]]) for (const d of [-1, 1]) for (let i = 0; i <= w; i++) { const y = B - Math.round(Math.sin((i / w) * 2.5) * 4); p.set(x + d * i, y, leaf[2]); p.set(x + d * i, y + 1, leaf[i % 2 ? 0 : 1]); if (i % 2) p.set(x + d * i, y - 1, leaf[3]); }
  p.line(5, B, 5, 5, leaf[0]); p.rect(4, 3, 3, 2, rgb('#ffd21f')); p.set(5, 2, rgb('#fff3a0'));
  p.line(14, B, 14, 4, leaf[0]); for (const y of [9, 6]) { p.set(13, y, leaf[2]); p.set(12, y - 1, leaf[3]); p.set(15, y - 1, leaf[2]); p.set(16, y - 2, leaf[3]); }
  p.rect(13, 2, 3, 2, rgb('#a63fb0')); p.set(13, 1, rgb('#d77ae0')); p.set(15, 1, rgb('#d77ae0'));
  return p.outline([36, 40, 14], 235);
}
