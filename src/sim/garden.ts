import { PLANTS, type PlantId } from './data';
import { BUILD, HEDGE, HEDGE_MAX, cellIndex, cellPos, inBuild } from './world';
import type { Cell, House, State, View } from './state';
type CellView = View['cells'][number];

export const TRAMPLED = 4; // Sekunden auf dem Beet, ab denen der Boden fest ist
export function cellAt(s: State, x: number, y: number): Cell | null;
export function cellAt(s: View, x: number, y: number): CellView | null;
export function cellAt(s: View, x: number, y: number) { return inBuild(x, y) ? s.cells[cellIndex(x, y)] : null; }
export function houseAt(s: State, x: number, y: number, built?: boolean): House | undefined;
export function houseAt(s: View, x: number, y: number, built?: boolean): View['houses'][number] | undefined;
export function houseAt(s: View, x: number, y: number, built = true) { return s.houses.find(h => (!built || h.built) && x >= h.x && x < h.x + h.size && y >= h.y && y < h.y + h.size); }
export const monthOf = (day: number) => Math.min(7, Math.floor((day - 1) / 4));

/** Schatten: Vorderhecke (Süden) je nach Höhe eine oder zwei Reihen, Seitenhecken und die Ostwand der Laube je eine Spalte. */
export function shaded(s: View, x: number, y: number) {
  if (x === BUILD.x || x === BUILD.x + BUILD.w - 1 || y === HEDGE.y - 1) return true;
  if (x === 10 && y <= 3) return true;
  return y === HEDGE.y - 2 && s.hedge[x - HEDGE.x] > HEDGE_MAX;
}
/** Passt der Zeitpunkt? 'früh' und 'spät' gelten außerhalb der Aussaatfenster. */
export function timing(p: PlantId, day: number, house: boolean): 'gut' | 'früh' | 'spät' {
  const w = [...PLANTS[p].sow, ...(house && PLANTS[p].house ? [PLANTS[p].house!] : [])];
  if (w.some(([a, b]) => day >= a && day <= b)) return 'gut';
  return w.some(([a]) => day < a) ? 'früh' : 'spät';
}
function near(s: View, x: number, y: number, r: number, f: (c: CellView) => boolean) {
  for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) { const c = (xx !== x || yy !== y) && cellAt(s, xx, yy); if (c && f(c)) return true; }
  return false;
}
export const blooming = (c: CellView) => !!c.plant && !!PLANTS[c.plant].flower && c.age >= PLANTS[c.plant].ripe;
export interface Factor { id: 'zeit' | 'schatten' | 'fest' | 'schlechterNachbar' | 'guterNachbar' | 'familie' | 'kompost' | 'bienen' | 'gepflegt' | 'gewaechshaus' | 'terra'; grow: number; yield: number }
/** Alle Einflüsse auf eine (gedachte) Pflanze an diesem Ort. Die Anzeige nutzt dieselbe Liste wie die Regeln. */
export function factors(s: View, x: number, y: number, id: PlantId): Factor[] {
  const c = cellAt(s, x, y)!, p = PLANTS[id], house = !!houseAt(s, x, y), out: Factor[] = [];
  const add = (on: boolean, id: Factor['id'], grow: number, yld: number) => { if (on) out.push({ id, grow, yield: yld }); };
  const when = c.plant ? (c.badTime ? 'spät' : 'gut') : timing(id, s.day, house);
  add(when !== 'gut', 'zeit', 0.5, 0.6);
  add(shaded(s, x, y) && !p.shade, 'schatten', 0.6, 0.8);
  add(c.trampled >= TRAMPLED, 'fest', 0.6, 1);
  add(near(s, x, y, 1, n => !!n.plant && p.bad.includes(n.plant)), 'schlechterNachbar', 0.8, 0.75);
  add(near(s, x, y, 1, n => !!n.plant && (p.good.includes(n.plant) || (!p.flower && n.plant === 'ringelblume'))), 'guterNachbar', 1, 1.25);
  add(c.last !== null && PLANTS[c.last].family === p.family, 'familie', 1, 0.6);
  add(near(s, x, y, 2, n => n.ground === 'kompost'), 'kompost', 1, 1.25);
  add(!!p.fruit && (s.owned.includes('bienen') || near(s, x, y, 3, n => n.ground === 'blumen' || blooming(n))), 'bienen', 1, 1.25);
  add(!!c.plant && c.age >= 1 && !c.neglected, 'gepflegt', 1, 1.3);
  add(!!p.house && house, 'gewaechshaus', 1.25, 1.2);
  add(s.owned.includes('terra'), 'terra', 1, 1.2);
  return out;
}
/** So viele trockene Nächte hintereinander sind eine zu viel. */
export const dryLimit = (s: View) => (s.owned.includes('tonkugeln') ? 4 : 3);
export const growth = (f: Factor[]) => f.reduce((a, b) => a * b.grow, 1);
export const harvestValue = (s: View, x: number, y: number, id: PlantId) => Math.max(1, Math.round(factors(s, x, y, id).reduce((a, b) => a * b.yield, PLANTS[id].price)));

/** Regnet es heute auf diese Kachel? Im Gewächshaus bleibt es trocken. */
export const rainedOn = (s: View, x: number, y: number) => s.weather[s.day - 1] === 'regen' && !houseAt(s, x, y);

/** Ist dieses Feld heute versorgt, von Hand oder vom Regen? Einzige Stelle, die das entscheidet. */
export const isWet = (s: View, x: number, y: number) => !!cellAt(s, x, y)?.wet || rainedOn(s, x, y);

/** Eine Nacht im Garten. */
export function night(s: State, weather: string, random: () => number) {
  const n = { frozen: 0, dried: 0, weeds: 0, ripe: 0 };
  const rates = s.cells.map((c, i) => { if (!c.plant) return 0; const { x, y } = cellPos(i); return growth(factors(s, x, y, c.plant)); });
  s.cells.forEach((c, i) => {
    const { x, y } = cellPos(i), house = !!houseAt(s, x, y);
    if (c.plant) {
      const p = PLANTS[c.plant];
      c.dry = isWet(s, x, y) || (weather === 'regen' && !house) ? 0 : c.dry + (weather === 'hitze' ? 2 : 1);
      if (c.dry >= 2 || c.weed) c.neglected = true;
      if (weather === 'frost' && p.frost && !house) { clear(c, null); n.frozen++; }
      else if (c.dry >= dryLimit(s)) { clear(c, null); n.dried++; }
      else if (!c.weed) { const was = c.age; c.age += rates[i]; if (was < p.ripe && c.age >= p.ripe && !p.flower) n.ripe++; }
    }
    c.wet = false;
    if (c.ground === 'beet' && !c.weed && random() < (s.owned.includes('mulchen') ? 0.02 : 0.05)) { c.weed = true; n.weeds++; }
  });
  return n;
}
/** Beet leeren. `day` gesetzt heißt: geerntet, die Fläche zählt noch zwei Tage. */
export function clear(c: Cell, day: number | null) { if (c.plant && day !== null) c.last = c.plant; Object.assign(c, { plant: null, age: 0, dry: 0, badTime: false, neglected: false, harvested: day }); }
