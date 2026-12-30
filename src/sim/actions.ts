/** Welche Kachel ist gemeint, und was tut das Werkzeug dort? */
import { houseProblem, planAt } from './building';
import { fireCard, grillCard, horstCard, info, workbenchCard } from './cards';
import { BUILDS, PLANTS, type BuildId, type PlantId } from './data';
import { rainedOn, TRAMPLED, cellAt, clear, harvestValue, houseAt, isWet, timing } from './garden';
import { buildCost, canMax, fireBan, fixed, has, resting, seedCost, shears, type Shears } from './queries';
import { BLOCKING, FIRE_COST, FIRE_FROM, addPeace, clamp, type State, type View } from './state';
import { BUILD, HEDGE, tileAt } from './world';
import { yildizAt } from './yildiz';

const REACH = 1.3;
const facing = (s: View) => ({ x: Math.floor(s.player.x + s.player.fx * 0.75), y: Math.floor(s.player.y + s.player.fy * 0.75) });
/** Welche Kachel ist gemeint? Zuerst die in Blickrichtung, sonst die nächste in Reichweite, an der das Werkzeug etwas tun kann. */
export function target(s: View) {
  const p = s.player, f = facing(s), dist = (x: number, y: number) => Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y);
  // Die Heckenschere hat einen langen Stiel: Man schneidet über ein Beet hinweg.
  const reach = s.tool === 'schere' ? 2.3 : REACH, span = Math.ceil(reach);
  if (s.work.t > 0) { // Angefangene Arbeit nicht verlieren, solange sie erreichbar bleibt
    const [, x, y] = s.work.key.split(':').map(Number);
    if (Number.isFinite(x) && dist(x, y) <= reach && tileAction(s, x, y)) return { x, y };
  }
  if (tileAction(s, f.x, f.y) || tileAt(f.x, f.y) === 'tor') return f;
  const near: { x: number; y: number; d: number }[] = [];
  for (let y = Math.floor(p.y) - span; y <= Math.floor(p.y) + span; y++) for (let x = Math.floor(p.x) - span; x <= Math.floor(p.x) + span; x++)
    if (dist(x, y) <= reach) near.push({ x, y, d: dist(x, y) });
  near.sort((a, b) => a.d - b.d);
  const best = near.find(n => tileAction(s, n.x, n.y)) ?? (tileAt(f.x, f.y) === 'bau' ? f : near.find(n => tileAt(n.x, n.y) === 'bau')) ?? f;
  return { x: best.x, y: best.y };
}
const pay = (s: State, id: BuildId) => { s.money -= buildCost(s, id); const i = s.free.indexOf(id); if (i >= 0) s.free.splice(i, 1); };
/** Was getan wird, als Daten. Die Beschriftung entsteht in src/text. */
export type What =
  | { do: 'grillen' | 'feuer' | 'werkbank' | 'roden' | 'rasen' | 'jaeten' | 'lockern' | 'giessen' | 'fuellen' | 'antrag' | 'antragFragen' | 'hausAbbauen' | 'feierabend' }
  | { do: 'reden'; who: 'horst' | 'yildiz' }
  | { do: 'anlegen' | 'haus' | 'geplantesHaus'; build: BuildId; cost: number }
  | { do: 'saeen'; plant: PlantId; cost: number } | { do: 'ernten' | 'herausnehmen'; plant: PlantId } | { do: 'schneiden'; shears: Shears };
export interface Action { key: string; what: What; time: number; noisy?: boolean; once?: boolean; run: (s: State) => void }
/** Darf man hier laufen? Tonne und Kompost stehen im Weg. */
export const walkable = (s: View, x: number, y: number) => {
  const tx = Math.floor(x), ty = Math.floor(y), c = cellAt(s, tx, ty);
  return c ? !BLOCKING.includes(c.ground) : ['tor', 'weg', 'nachbar', 'nachbartor'].includes(tileAt(tx, ty));
};
/** Was kann das gewählte Werkzeug an dieser Kachel tun? Besseres Werkzeug ist schneller oder schafft drei Beete. */
function tileAction(s: View, x: number, y: number): Action | null {
  const a = oneTile(s, x, y);
  if (!a) return null;
  if (s.tool === 'hacke' && has(s, 'hacke')) a.time /= 2;
  const wide = (s.tool === 'kanne' && has(s, 'schlauch')) || (s.tool === 'saat' && has(s, 'sae')) || (s.tool === 'korb' && has(s, 'korb'));
  if (wide && cellAt(s, x, y)?.ground === 'beet') { const run = a.run; a.run = s => { run(s); for (const nx of [x - 1, x + 1]) if (cellAt(s, nx, y)?.ground === 'beet') oneTile(s, nx, y)?.run(s); }; }
  return a;
}
function oneTile(s: View, x: number, y: number): Action | null {
  const t = tileAt(x, y), at = `${s.tool}:${x}:${y}`;
  if (t === 'bau') {
    const c = cellAt(s, x, y)!;
    if (s.tool === 'hacke' || s.tool === 'bauen') {
      const h = houseAt(s, x, y, false);
      if (h && !h.built) { const b = BUILDS.find(b => b.id === `haus${h.size}`)!; if (s.money >= b.cost) return { key: at, what: { do: 'geplantesHaus', build: b.id, cost: b.cost }, time: b.time, run: s => { pay(s, b.id); houseAt(s, x, y, false)!.built = true; } }; }
      else if (c.plan && !c.plant && !fixed(s, c)) {
        const b = BUILDS.find(b => b.id === c.plan), cost = b ? buildCost(s, b.id) : 0, onMe = BLOCKING.includes(c.plan) && tooClose(s, x, y);
        if (s.money >= cost && !onMe) return { key: at, what: b ? { do: 'anlegen', build: b.id, cost } : { do: 'rasen' }, time: b?.time ?? 1, run: s => { if (b) pay(s, b.id); Object.assign(cellAt(s, x, y)!, { ground: c.plan, plan: null, weed: false, trampled: 0, harvested: null }); } };
      }
      else if (s.tool === 'bauen') { const f = facing(s); return f.x === x && f.y === y ? buildHere(s, x, y, at) : null; }
      else if (c.ground === 'wild') return { key: at, what: { do: 'roden' }, time: 2, run: s => { cellAt(s, x, y)!.ground = 'beet'; } };
    }
    if ((s.tool === 'hacke' || s.tool === 'korb') && c.weed) return { key: at, what: { do: 'jaeten' }, time: 0.8, run: s => { cellAt(s, x, y)!.weed = false; } };
    if (s.tool === 'hacke' && c.ground === 'beet' && c.trampled >= TRAMPLED) return { key: at, what: { do: 'lockern' }, time: 0.8, run: s => { cellAt(s, x, y)!.trampled = 0; } };
    if (s.tool === 'kanne' && c.plant && !isWet(s, x, y) && (s.can > 0 || has(s, 'schlauch'))) return { key: at, what: { do: 'giessen' }, time: 0.35, run: s => { cellAt(s, x, y)!.wet = true; if (!has(s, 'schlauch')) s.can--; } };
    if (s.tool === 'saat' && c.ground === 'beet' && !c.plan && !c.plant && !c.weed) {
      const cost = seedCost(s, s.seedKind), id = s.seedKind;
      if (cost <= s.money) return { key: at, what: { do: 'saeen', plant: id, cost }, time: 0.6, run: s => { s.money -= cost; Object.assign(cellAt(s, x, y)!, { plant: id, age: 0, dry: 0, wet: rainedOn(s, x, y), harvested: null, neglected: false, badTime: timing(id, s.day, !!houseAt(s, x, y)) !== 'gut' }); } };
    }
    if (s.tool === 'korb' && c.plant && c.age >= PLANTS[c.plant].ripe) return { key: at, what: { do: 'ernten', plant: c.plant }, time: 0.4, run: s => {
      const c = cellAt(s, x, y)!, p = PLANTS[c.plant!]; if (p.flower) s.bouquets++; else s.basket += harvestValue(s, x, y, c.plant!);
      if (p.again) c.age = p.ripe - p.again; else clear(c, s.day);
    } };
  }
  if (t === 'hecke' && s.tool === 'schere') {
    const i = x - HEDGE.x;
    if (s.hedge[i] > 120) return { key: at, what: { do: 'schneiden', shears: shears(s) }, time: { motor: 1, akku: 1.5, hand: 4 }[shears(s)], noisy: s.motor, run: s => { s.hedge[i] = has(s, 'schnur') ? 105 : 115; } };
  }
  // Mit leerer Kanne ist an der Tonne eindeutig, was gemeint ist. Sonst füllt man mit der Taste für Gegenstände.
  if (s.tool === 'kanne' && s.can === 0) return refill(s, x, y);
  return null;
}
const tooClose = (s: View, x: number, y: number) => Math.abs(s.player.x - x - 0.5) < 0.8 && Math.abs(s.player.y - y - 0.5) < 0.8;
/** Wo stünde ein Gewächshaus, wenn man es von hier aus baut? Es wächst in Blickrichtung und bleibt in der Parzelle. */
export function houseSpot(s: View, size: number) {
  const f = facing(s), p = s.player, half = Math.floor(size / 2);
  return { x: clamp(p.fx < 0 ? f.x - size + 1 : p.fx > 0 ? f.x : f.x - half, BUILD.x, BUILD.x + BUILD.w - size), y: clamp(p.fy < 0 ? f.y - size + 1 : p.fy > 0 ? f.y : f.y - half, BUILD.y, BUILD.y + BUILD.h - size) };
}
/** Bauen direkt vor der Figur, ohne vorher zu planen. */
function buildHere(s: View, x: number, y: number, key: string): Action | null {
  const id = s.build, b = BUILDS.find(b => b.id === id)!, c = cellAt(s, x, y)!, cost = buildCost(s, id);
  if (id === 'haus2' || id === 'haus3') {
    if (s.permit !== 'da') return { key: 'antrag', what: { do: s.permit === 'keine' ? 'antrag' : 'antragFragen' }, time: 0, once: true, run: s => { planAt(s, x, y, id); } };
    const size = id === 'haus2' ? 2 : 3, at = houseSpot(s, size);
    return s.money < cost || houseProblem(s, at.x, at.y, size) ? null : { key, what: { do: 'haus', build: id, cost }, time: b.time, once: true, run: s => { pay(s, id); s.houses.push({ ...at, size, built: true }); s.permit = 'keine'; } };
  }
  if (fixed(s, c)) return null;
  if (id === 'entfernen') {
    if (houseAt(s, x, y)) return { key, what: { do: 'hausAbbauen' }, time: 3, once: true, run: s => { planAt(s, x, y, id); } };
    if (c.plant) return { key, what: { do: 'herausnehmen', plant: c.plant }, time: 1, once: true, run: s => { clear(cellAt(s, x, y)!, null); } };
    return c.ground === 'gras' ? null : { key, what: { do: 'rasen' }, time: b.time, run: s => { Object.assign(cellAt(s, x, y)!, { ground: 'gras', weed: false, trampled: 0, harvested: null }); } };
  }
  if (c.ground === id || c.plant || s.money < cost || (BLOCKING.includes(id) && (tooClose(s, x, y) || houseAt(s, x, y, false)))) return null;
  return { key, what: { do: 'anlegen', build: id, cost }, time: b.time, once: BLOCKING.includes(id), run: s => { pay(s, id); Object.assign(cellAt(s, x, y)!, { ground: id, plan: null, weed: false, trampled: 0, harvested: null }); } };
}
const refill = (s: View, x: number, y: number): Action | null => (cellAt(s, x, y)?.ground === 'tonne' && s.can < canMax(s) && !has(s, 'schlauch') ? { key: `fuellen:${x}:${y}`, what: { do: 'fuellen' }, time: 1, run: s => { s.can = canMax(s); } } : null);
/** Was tut das Werkzeug gerade? (Taste E) */
export function action(s: View): Action | null {
  const { x, y } = target(s);
  return tileAction(s, x, y);
}
/** Was lässt sich an dieser Kachel ohne Werkzeug benutzen? */
function thing(s: View, x: number, y: number): Action | null {
  const g = cellAt(s, x, y)?.ground;
  if (g === 'grill') return s.grilled || s.party || resting(s) ? null : { key: 'grill', what: { do: 'grillen' }, time: 0, once: true, run: s => { s.cards.push(grillCard(s.money)); } };
  if (g === 'feuer') return s.party || s.minute < FIRE_FROM || s.money < FIRE_COST ? null : { key: 'feuer', what: { do: 'feuer' }, time: 0, once: true, run: s => { s.cards.push(fireCard(fireBan(s))); } };
  if (g === 'werkbank') return { key: 'werkbank', what: { do: 'werkbank' }, time: 0, once: true, run: s => { s.cards.push(workbenchCard(s.money, s.owned)); } };
  return refill(s, x, y);
}
export interface Interaction extends Action { at?: { x: number; y: number } }
/** Was steht hier zum Benutzen? (Taste F) Zuerst, was man ansieht, dann Horst und das Tor, dann das Nächste in Reichweite. */
export function interaction(s: View): Interaction | null {
  const f = facing(s), p = s.player, seen = thing(s, f.x, f.y);
  if (seen) return { ...seen, at: f };
  const near = Math.hypot(s.horst.x - p.x, s.horst.y - p.y) < 2.6;
  const talk: Interaction = { key: 'horst', what: { do: 'reden', who: 'horst' }, time: 0, once: true, run: s => { s.cards.push(s.chatted ? info({ id: 'schonGeredet' }) : horstCard(s.money >= 2, s.bouquets > 0, s.horst.x < 5 && s.horst.y < 12)); } };
  if (near && !s.chatted) return talk;
  const y = yildizAt(s);
  if (y && p.x > 20 && Math.hypot(y.x - p.x, y.y - p.y) < 3) return { key: 'yildiz', what: { do: 'reden', who: 'yildiz' }, time: 0, once: true, run: s => {
    s.cards.push(s.visited ? info({ id: 'yildizSchon' }) : info({ id: 'yildiz', day: s.day })); if (!s.visited) { s.visited = true; addPeace(s, 2); }
  } };
  if (tileAt(f.x, f.y) === 'tor') return { key: 'tor', what: { do: 'feierabend' }, time: 0, once: true, at: f, run: s => { s.cards.push({ id: 'heim', acts: ['ja', 'nein'] }); } };
  let best: Interaction | null = null, d = REACH;
  for (let y = Math.floor(p.y) - 2; y <= Math.floor(p.y) + 2; y++) for (let x = Math.floor(p.x) - 2; x <= Math.floor(p.x) + 2; x++) {
    const e = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y), a = e <= d ? thing(s, x, y) : null;
    if (a) { best = { ...a, at: { x, y } }; d = e; }
  }
  return best ?? (near ? talk : null);
}
