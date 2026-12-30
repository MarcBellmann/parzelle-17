import type Phaser from 'phaser';
import { PLANT_IDS } from '../sim';
import { LOOKS, house, person, plant } from './figures';
import { Pix, ramp, rgb } from './pix';
/** Einfache Dinge und Symbole entstehen aus Rechtecken: [Farbe, x, y, Breite, Höhe]. */
type R = [string, number, number, number, number];
export const T = 16;
type Tex = (key: string, w: number, h: number, rects: R[]) => void;
/** Diese Dinge stehen in der Welt und bekommen Volumen und Umrandung. */
const SOLID = ['tonne', 'kiste', 'feuer', 'zwerg', 'zettel'];
let art: Map<string, Pix> | null = null;
function all() {
  if (art) return art; const m = art = new Map<string, Pix>();
  sprites((key, w, h, rects) => { const p = new Pix(w, h); for (const [c, x, y, a, b] of rects) p.rect(x, y, a, b, rgb(c)); m.set(key, SOLID.includes(key) ? p.pad().volume().outline([40, 28, 22], 200) : p); });
  for (const id of PLANT_IDS) for (let g = 0; g < 5; g++) m.set(`${id}-${g}`, plant(id, g));
  for (const [k, look] of Object.entries(LOOKS)) for (const d of ['v', 'h', 's'] as const) for (let f = 0; f < 4; f++) m.set(`${k}-${d}${f}`, person(look, d, f));
  m.set('laube', house(66, 60, ramp('#6a3f22', '#8f5c35', '#a97145', '#c08a5a'), ramp('#6e2219', '#963427', '#b34838', '#cc6450'), true));
  m.set('laube2', house(50, 46, ramp('#4c5b66', '#697c88', '#8196a2', '#a3b5be'), ramp('#2c353b', '#3f4a52', '#53616a', '#6d7c85'), false));
  return m;
}
export function put(scene: Phaser.Scene, key: string, p: Pix) {
  const t = scene.textures.exists(key) ? scene.textures.get(key) as Phaser.Textures.CanvasTexture : scene.textures.createCanvas(key, p.w, p.h)!;
  t.getContext().putImageData(p.image(), 0, 0); t.refresh();
}
export function makeArt(scene: Phaser.Scene) { for (const [k, p] of all()) put(scene, k, p); }
const icons = new Map<string, string>();
/** Dieselben Bilder für die Menüs, als Bildadresse und ohne leeren Rand. */
export function icon(key: string) {
  const known = icons.get(key), p = all().get(key); if (known !== undefined || !p) return known ?? '';
  let [x0, y0, x1, y1] = [p.w, p.h, 0, 0]; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.alpha(x, y)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); }
  const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0; c.getContext('2d')!.putImageData(p.image(), -x0, -y0);
  const url = c.toDataURL(); icons.set(key, url); return url;
}
function sprites(tex: Tex) {
  const speck = (base: string, a: string, b: string, n: number, k: number): R[] => [[base, 0, 0, 16, 16],
    ...Array.from({ length: n }, (_, i): R => [i % 2 ? a : b, (i * 7 + k * 5) % 15, (i * 11 + k * 3) % 14, 1, 2])];
  const soil = (a: string, b: string, c: string): R[] => [[a, 0, 0, 16, 16], ...[1, 5, 9, 13].flatMap((y): R[] => [[b, 0, y, 16, 1], [c, 0, y + 2, 16, 1]])];
  tex('gras', 16, 16, speck('#86a957', '#9abb68', '#759a4a', 7, 1)); tex('beet', 16, 16, soil('#7d563a', '#966a4a', '#66442c')); 
  tex('tor', 16, 14, [['#e8dcc0', 0, 3, 16, 2], ['#e8dcc0', 0, 9, 16, 2], ...[1, 5, 9, 13].map((x): R => ['#f7efda', x, 0, 2, 13])]);
  tex('zettel', 6, 7, [['#fffdf0', 0, 0, 6, 7], ['#888888', 1, 2, 4, 1], ['#888888', 1, 4, 3, 1], ['#c3342b', 2, 0, 2, 1]]);
  tex('tonne', 16, 20, [['#33566b', 2, 3, 12, 16], ['#4a7690', 3, 4, 3, 14], ['#8cc4dd', 3, 2, 10, 4], ['#233d4c', 2, 9, 12, 1], ['#233d4c', 2, 15, 12, 1]]);
  // Gartenzwerg: Zipfelmütze, Knollennase, Rauschebart, Spaten
  tex('mulch', 16, 16, [['#b9794a', 0, 0, 16, 16], ...Array.from({ length: 26 }, (_, i): R => [['#d9a673', '#935833', '#e6bd8c'][i % 3], (i * 7) % 15, (i * 5 + (i >> 2)) % 16, i % 2 ? 3 : 2, 1])]);
  tex('zwerg', 16, 23, [
    ['#3b2a1c', 2, 21, 12, 2],
    ['#6e1f18', 8, 0, 3, 2], ['#6e1f18', 6, 2, 4, 2], ['#6e1f18', 5, 4, 6, 2], ['#6e1f18', 3, 6, 10, 3], // Rand der Mütze
    ['#d8392c', 8, 1, 2, 1], ['#d8392c', 7, 2, 2, 2], ['#d8392c', 6, 4, 4, 2], ['#d8392c', 4, 6, 8, 2], ['#f0685a', 7, 3, 1, 2], ['#f0685a', 5, 6, 2, 1],
    ['#2f5a9b', 2, 12, 12, 7], ['#4478c0', 2, 12, 2, 5], ['#f2c39d', 2, 17, 2, 2], ['#f2c39d', 12, 16, 2, 2],
    ['#f2c39d', 4, 8, 8, 4], ['#2a1a14', 5, 9, 1, 2], ['#2a1a14', 10, 9, 1, 2],
    ['#cfd3cf', 3, 10, 1, 4], ['#cfd3cf', 12, 10, 1, 4], ['#ffffff', 4, 11, 8, 4], ['#ffffff', 5, 15, 6, 1], ['#ffffff', 6, 16, 4, 1], ['#cfd3cf', 7, 17, 2, 1], ['#cfd3cf', 5, 13, 1, 2], ['#cfd3cf', 10, 13, 1, 2],
    ['#e8806a', 7, 10, 2, 2],
    ['#33251a', 3, 18, 10, 1], ['#f0c440', 7, 18, 2, 1], ['#5b3a1c', 3, 19, 4, 3], ['#5b3a1c', 9, 19, 4, 3],
    ['#a8743c', 14, 8, 1, 10], ['#a8743c', 13, 8, 3, 1], ['#aeb9c0', 13, 18, 3, 3], ['#e3eaee', 14, 18, 1, 3],
  ]);
  tex('blumen', 16, 16, [...speck('#7a9a48', '#9abb68', '#5f8038', 6, 2), ...([['#e58ab5', 2, 3], ['#fff4d6', 9, 2], ['#8e7fd1', 12, 8], ['#f3b93a', 5, 9], ['#e2574c', 10, 12]] as [string, number, number][]).flatMap(([f, x, y]): R[] => [['#4f7030', x + 1, y + 2, 1, 3], [f, x, y, 3, 3], ['#ffffff', x + 1, y + 1, 1, 1]])]);
  tex('platte', 16, 16, [['#a99c86', 0, 0, 16, 16], ['#c9bda5', 1, 1, 6, 6], ['#bfb299', 9, 1, 6, 6], ['#bfb299', 1, 9, 6, 6], ['#c9bda5', 9, 9, 6, 6]]);
  tex('kiste', 16, 18, [['#6b4c2e', 0, 3, 16, 15], ['#4d3a22', 1, 1, 14, 8], ['#7c9f55', 3, 2, 3, 2], ['#c9713a', 9, 4, 2, 2], ['#8a6540', 0, 9, 16, 2], ['#8a6540', 0, 14, 16, 2]]);
  tex('werkbank', 16, 20, [['#8a5c2c', 0, 7, 16, 4], ['#b07a42', 0, 7, 16, 2], ['#6b4622', 1, 11, 2, 9], ['#6b4622', 13, 11, 2, 9], ['#6b4622', 3, 15, 10, 1], ['#8d99a3', 2, 4, 5, 2], ['#a5321f', 7, 4, 2, 2], ['#fbfaf3', 10, 4, 5, 4], ['#4f8f45', 11, 5, 2, 2], ['#c3ccd2', 5, 12, 5, 2]]);
  tex('i-schlauch', 16, 16, [['#3f8a4a', 3, 3, 10, 2], ['#3f8a4a', 3, 11, 10, 2], ['#3f8a4a', 2, 4, 2, 8], ['#3f8a4a', 12, 4, 2, 8], ['#62ad6b', 5, 6, 6, 1], ['#62ad6b', 5, 9, 6, 1], ['#62ad6b', 5, 6, 1, 4], ['#62ad6b', 10, 6, 1, 4], ['#d9a441', 13, 12, 3, 2]]);
  tex('i-akku', 16, 16, [['#3f8a4a', 1, 7, 6, 5], ['#22301f', 1, 12, 5, 2], ['#33373b', 3, 4, 3, 3], ['#8d99a3', 7, 9, 9, 2], ...[7, 9, 11, 13].flatMap((x): R[] => [['#c3ccd2', x, 8, 1, 1], ['#c3ccd2', x, 11, 1, 1]])]);
  tex('grill', 16, 20, [['#2c2f33', 2, 5, 12, 6], ['#43484e', 3, 6, 10, 2], ['#ff8a3c', 3, 4, 10, 1], ['#9a5a34', 4, 3, 3, 1], ['#9a5a34', 9, 3, 3, 1], ['#2c2f33', 3, 11, 1, 8], ['#2c2f33', 12, 11, 1, 8], ['#2c2f33', 7, 11, 1, 6]]);
  tex('feuer', 16, 14, [['#3a3f45', 1, 6, 14, 5], ['#555c64', 2, 6, 12, 1], ['#2a2d31', 4, 11, 2, 3], ['#2a2d31', 10, 11, 2, 3], ['#7b5638', 3, 4, 8, 2], ['#66442c', 6, 3, 7, 2]]);
  for (const f of [0, 1]) tex(`flamme${f}`, 12, 16, f ? [['#e2521e', 2, 6, 8, 10], ['#e2521e', 4, 2, 3, 5], ['#f79a2b', 3, 8, 6, 8], ['#ffe37a', 4, 11, 4, 5]] : [['#e2521e', 2, 7, 8, 9], ['#e2521e', 6, 1, 3, 7], ['#f79a2b', 3, 9, 6, 7], ['#ffe37a', 5, 11, 3, 5]]);
  tex('spuren', 16, 16, [['#4a3020', 3, 3, 2, 4], ['#4a3020', 7, 6, 2, 4], ['#4a3020', 11, 10, 2, 4]]);
  // Symbole für die Werkzeugleiste
  const W = '#9a6a3c', S = '#8d99a3', H = '#c3ccd2';
  tex('i-hacke', 16, 16, [...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i): R => [W, 3 + i, 13 - i, 2, 2]), [S, 8, 2, 7, 3], [H, 8, 2, 7, 1], [S, 13, 5, 2, 3]]);
  tex('i-kanne', 16, 16, [['#3f7a94', 4, 6, 8, 8], ['#62a3bf', 5, 7, 2, 6], ['#3f7a94', 12, 8, 2, 2], ['#3f7a94', 13, 6, 2, 2], ['#2c5a70', 5, 3, 6, 1], ['#2c5a70', 4, 4, 1, 2], ['#2c5a70', 11, 4, 1, 2], ['#8cc4dd', 14, 10, 1, 2]]);
  tex('i-schere', 16, 16, [[H, 2, 1, 2, 3], [H, 4, 4, 2, 3], [S, 12, 1, 2, 3], [S, 10, 4, 2, 3], ['#444444', 7, 7, 2, 2], [W, 5, 9, 2, 3], [W, 3, 12, 2, 3], [W, 9, 9, 2, 3], [W, 11, 12, 2, 3]]);
  tex('i-motor', 16, 16, [['#d9622b', 1, 7, 7, 6], ['#f08a4b', 2, 8, 3, 2], ['#33373b', 3, 4, 4, 3], [S, 8, 9, 8, 2], ...[8, 10, 12, 14].flatMap((x): R[] => [[H, x, 8, 1, 1], [H, x, 11, 1, 1]])]);
  tex('i-korb', 16, 16, [['#a9743c', 2, 7, 12, 7], ['#c98f50', 2, 7, 12, 1], ['#8a5c2c', 2, 10, 12, 1], ['#8a5c2c', 2, 12, 12, 1], ['#a9743c', 3, 3, 1, 4], ['#a9743c', 12, 3, 1, 4], ['#a9743c', 4, 2, 8, 1], ['#ef8a2b', 5, 5, 2, 2], ['#62a64c', 8, 4, 3, 3]]);
  tex('i-bauen', 16, 16, [...[0, 1, 2, 3, 4, 5, 6, 7].map((i): R => [W, 2 + i, 13 - i, 2, 2]), ['#6b747b', 7, 1, 5, 4], [S, 9, 4, 5, 4], [H, 8, 2, 2, 1]]);
  tex('i-kalender', 16, 16, [['#fbfaf3', 2, 3, 12, 11], ['#a5321f', 2, 3, 12, 3], ['#22301f', 4, 1, 1, 3], ['#22301f', 11, 1, 1, 3], ...[0, 1, 2, 3, 4, 5].map((i): R => [i % 4 ? '#aab89c' : '#4f8f45', 4 + (i % 3) * 3, 8 + Math.floor(i / 3) * 3, 2, 2])]);
  for (const n of [2, 3]) tex(`haus${n}`, 16, 16, [['#cfe9ef', 1, 4, 14, 11], ['#f7fbf9', 1, 3, 14, 1], ['#7fa9b5', 1, 14, 14, 1], ...Array.from({ length: n + 1 }, (_, i): R => ['#7fa9b5', 1 + Math.round((i * 13) / n), 4, 1, 10]), ['#7fa9b5', 1, 8, 14, 1], ['#62a64c', 4, 11, 3, 3], ['#62a64c', 9, 10, 3, 4]]);
  tex('entfernen', 16, 16, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((i): R[] => [['#a5321f', 3 + i, 3 + i, 2, 2], ['#a5321f', 12 - i, 3 + i, 2, 2]]));
  tex('unkraut', 16, 16, [['#c5d44e', 1, 8, 2, 6], ['#9fb23a', 3, 10, 2, 4], ['#c5d44e', 12, 9, 2, 5], ['#f0c929', 1, 6, 3, 2], ['#f0c929', 12, 7, 3, 2]]);
}
