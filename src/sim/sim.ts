import { BUILDS, UPGRADES, CARDS, MONTHS, PLANTS, WEATHER, type BuildId, type Card, type Ground, type PlantId, type Tool, type UpgradeId, type Weather } from './data';
import { TRAMPLED, blooming, cellAt, clear, factors, harvestValue, houseAt, monthOf, night, shaded, timing } from './garden';
import { BUILD, GATE_X, HEDGE, HEDGE_MAX, cellIndex, inBuild, tileAt } from './world';

export const DAYS = 32, CAN = 12, CATCH = 3;
/** Felder je Monat, März bis September. Fünf von sieben Zielen sind Pflicht. */
export const GOALS = [4, 8, 14, 20, 28, 37, 37], GOALS_NEEDED = 5;
const STAGES = [3, 8, 14, 20, 28, 37], GIFT = [5, 10, 0, 15, 20, 25];
const BLOCKING: (Ground | null)[] = ['tonne', 'kompost', 'grill', 'feuer', 'werkbank'];
export const START = 8 * 60, END = 20 * 60, REST = [13 * 60, 15 * 60] as const;
export const VIEW = { range: 8, half: (35 * Math.PI) / 180 };
const PATH_Y = 13.6, HOME = { x: 3.5, y: 9.5 };

export interface Cell { ground: Ground; plan: Ground | null; plant: PlantId | null; age: number; dry: number; wet: boolean; weed: boolean; badTime: boolean; neglected: boolean; trampled: number; last: PlantId | null; harvested: number | null }
export interface Party { kind: 'grill' | 'feuer'; x: number; y: number; until: number; horst: boolean; warmth: number }
export interface Guest { who: 'yildiz' | 'jonas'; x: number; y: number; moving: boolean }
export interface House { x: number; y: number; size: number; built: boolean }
export interface State {
  v: 4; seed: number; day: number; minute: number; tempo: number;
  player: { x: number; y: number; fx: number; fy: number; duck: boolean; moving: boolean };
  tool: Tool; seedKind: PlantId; motor: boolean; akku: boolean; owned: UpgradeId[]; can: number; basket: number; money: number; peace: number;
  cells: Cell[]; houses: House[]; permit: 'keine' | 'da' | number; best: number[]; stage: number; free: BuildId[]; build: BuildId; bouquets: number; party: Party | null; guests: Guest[]; grilled: boolean; hedge: number[]; weather: Weather[];
  horst: { x: number; y: number; angle: number; moving: boolean };
  suspicion: number; distractedUntil: number; chatted: boolean; noiseUntil: number; noiseX: number; noiseY: number;
  inspections: number; note: number | null; noiseCaught: boolean; file: number; warnings: number;
  work: { key: string; t: number }; noisy: boolean; locked: boolean; cards: Card[]; over: 'vorstand' | 'pacht' | 'kuendigung' | null;
}
export interface Input { dx: number; dy: number; work: boolean; duck: boolean }
export const IDLE: Input = { dx: 0, dy: 0, work: false, duck: false };

function random(s: State) { // mulberry32: gleicher Startwert, gleiche Partie
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

export function newGame(seed: number, tempo = 8): State {
  const s: State = {
    v: 4, seed: seed | 0, day: 1, minute: START, tempo,
    player: { x: 12.5, y: 11.4, fx: 0, fy: -1, duck: false, moving: false },
    tool: 'hacke', seedKind: 'radieschen', motor: false, akku: false, owned: [], can: CAN, basket: 0, money: 30, peace: 50,
    cells: Array.from({ length: BUILD.w * BUILD.h }, (): Cell => ({ ground: 'wild', plan: null, plant: null, age: 0, dry: 0, wet: false, weed: false, badTime: false, neglected: false, trampled: 0, last: null, harvested: null })),
    houses: [], permit: 'keine', best: GOALS.map(() => 0), stage: 0, free: [], build: 'beet', bouquets: 0, party: null, guests: [], grilled: false,
    hedge: Array.from({ length: HEDGE.w }, () => 0), weather: [],
    horst: { ...HOME, angle: -Math.PI / 2, moving: false },
    suspicion: 0, distractedUntil: 0, chatted: false, noiseUntil: 0, noiseX: 0, noiseY: 0,
    inspections: 0, note: null, noiseCaught: false, file: 0, warnings: 0,
    work: { key: '', t: 0 }, noisy: false, locked: false, cards: [CARDS.tag1()], over: null,
  };
  s.hedge = s.hedge.map((_, i) => (i === GATE_X - HEDGE.x ? 0 : 130 + Math.floor(random(s) * 8)));
  for (let x = 9; x < 15; x++) s.cells[cellIndex(x, 6)].ground = 'beet';
  for (let y = 7; y < 12; y++) s.cells[cellIndex(GATE_X, y)].ground = 'weg';
  // Der Hof vor der Laube, mit allem, was man braucht
  for (let y = 4; y < 6; y++) for (let x = 6; x < 12; x++) s.cells[cellIndex(x, y)].ground = 'weg';
  s.cells[cellIndex(8, 4)].ground = 'werkbank'; s.cells[cellIndex(9, 4)].ground = 'tonne'; s.cells[cellIndex(10, 3)].ground = 'kompost';
  // Frost bis zu den Eisheiligen (Tag 10 sicher), dann wieder im Oktober
  for (let d = 1; d <= DAYS; d++) {
    const q = random(s), m = monthOf(d), frost = d === 10 ? 1 : d < 10 ? 0.2 : d >= 29 ? 0.3 : 0, hot = m >= 3 && m <= 5 ? 0.18 : 0;
    s.weather.push(q < frost ? 'frost' : q < frost + 0.3 ? 'regen' : q < frost + 0.3 + hot ? 'hitze' : q < 0.75 ? 'mild' : 'trocken');
  }
  return s;
}

export const maxHedge = (s: State) => Math.max(...s.hedge);
export const cropArea = (s: State) => s.cells.filter(c => (c.plant && !PLANTS[c.plant].flower) || (c.harvested !== null && s.day - c.harvested <= 2)).length;
export const resting = (s: State) => s.minute >= REST[0] && s.minute < REST[1];
export const has = (s: State, u: UpgradeId) => s.owned.includes(u);
export const canMax = (s: State) => (has(s, 'kanne') ? CAN * 2 : CAN);
/** Die Werkbank bleibt, und eine Wasserstelle braucht der Garten immer. */
const fixed = (s: State, c: Cell) => c.ground === 'werkbank' || (c.ground === 'tonne' && s.cells.filter(n => n.ground === 'tonne').length < 2);
export const seedCost = (s: State, p: PlantId) => (p === 'radieschen' && s.money < PLANTS[p].cost ? 0 : PLANTS[p].cost);
const REACH = 1.3;
const facing = (s: State) => ({ x: Math.floor(s.player.x + s.player.fx * 0.75), y: Math.floor(s.player.y + s.player.fy * 0.75) });
/** Welche Kachel ist gemeint? Zuerst die in Blickrichtung, sonst die nächste in Reichweite, an der das Werkzeug etwas tun kann. */
export function target(s: State) {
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
const distracted = (s: State) => s.minute < s.distractedUntil;
export const horstBusy = (s: State) => distracted(s) || !!s.party?.horst;
export const buildCost = (s: State, id: BuildId) => (s.free.includes(id) ? 0 : BUILDS.find(b => b.id === id)!.cost);
const pay = (s: State, id: BuildId) => { s.money -= buildCost(s, id); const i = s.free.indexOf(id); if (i >= 0) s.free.splice(i, 1); };
const closing = (s: State) => (s.party?.kind === 'feuer' ? 22 * 60 : END);
/** Über 70 wächst der Frieden nur noch langsam. */
const addPeace = (s: State, n: number) => { s.peace = clamp(s.peace + (n > 0 && s.peace >= 70 ? Math.ceil(n / 3) : n), 0, 100); };
const fireBan = (s: State) => ['trocken', 'hitze'].includes(s.weather[s.day - 1]);

// ---------- Sicht ----------
function blocksView(s: State, x: number, y: number) {
  const tx = Math.floor(x), ty = Math.floor(y), t = tileAt(tx, ty);
  if (cellAt(s, tx, ty)?.ground === 'kompost') return true;
  return t === 'zaun' || t === 'laube' || (t === 'hecke' && s.hedge[tx - HEDGE.x] > HEDGE_MAX);
}
/** Wie weit reicht der Blick von Horst in diese Richtung? */
export function castRay(s: State, angle: number, max = VIEW.range) {
  for (let d = 0.1; d < max; d += 0.1) if (blocksView(s, s.horst.x + Math.cos(angle) * d, s.horst.y + Math.sin(angle) * d)) return d;
  return max;
}
export function sees(s: State, x: number, y: number) {
  if (horstBusy(s)) return false;
  const dx = x - s.horst.x, dy = y - s.horst.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  const off = Math.abs(Math.atan2(Math.sin(a - s.horst.angle), Math.cos(a - s.horst.angle)));
  return d <= VIEW.range && off <= VIEW.half && castRay(s, a, d) >= d;
}
export function hidden(s: State) { return s.player.duck && s.player.y >= HEDGE.y - 1 && s.player.y < HEDGE.y && Math.floor(s.player.x) !== GATE_X; }
export const seesPlayer = (s: State) => !hidden(s) && sees(s, s.player.x, s.player.y);

// ---------- Handeln ----------
export interface Action { key: string; label: string; time: number; noisy?: boolean; once?: boolean; run: () => void }
/** Darf man hier laufen? Tonne und Kompost stehen im Weg. */
const walkable = (s: State, x: number, y: number) => {
  const tx = Math.floor(x), ty = Math.floor(y), c = cellAt(s, tx, ty);
  return c ? !BLOCKING.includes(c.ground) : ['tor', 'weg'].includes(tileAt(tx, ty));
};
/** Was kann das gewählte Werkzeug an dieser Kachel tun? Besseres Werkzeug ist schneller oder schafft drei Beete. */
function tileAction(s: State, x: number, y: number): Action | null {
  const a = oneTile(s, x, y);
  if (!a) return null;
  if (s.tool === 'hacke' && has(s, 'hacke')) a.time /= 2;
  const wide = (s.tool === 'kanne' && has(s, 'schlauch')) || (s.tool === 'saat' && has(s, 'sae')) || (s.tool === 'korb' && has(s, 'korb'));
  if (wide && cellAt(s, x, y)?.ground === 'beet') { const run = a.run; a.run = () => { run(); for (const nx of [x - 1, x + 1]) if (cellAt(s, nx, y)?.ground === 'beet') oneTile(s, nx, y)?.run(); }; }
  return a;
}
function oneTile(s: State, x: number, y: number): Action | null {
  const t = tileAt(x, y), at = `${s.tool}:${x}:${y}`;
  if (t === 'bau') {
    const c = cellAt(s, x, y)!;
    if (c.ground === 'grill' && s.tool !== 'bauen') return s.grilled || s.party || resting(s) ? null : { key: 'grill', label: 'Grillen', time: 0, once: true, run: () => { s.cards.push(CARDS.grillen(s.money)); } };
    if (c.ground === 'feuer' && s.tool !== 'bauen') return s.party || s.minute < 17 * 60 || s.money < 3 ? null : { key: 'feuer', label: 'Feuer machen', time: 0, once: true, run: () => { s.cards.push(CARDS.feuer(fireBan(s))); } };
    if (c.ground === 'werkbank' && s.tool !== 'bauen') return { key: 'werkbank', label: 'Werkzeug bestellen', time: 0, once: true, run: () => { s.cards.push(CARDS.werkbank(s.money, s.owned)); } };
    if (s.tool === 'hacke' || s.tool === 'bauen') {
      const h = houseAt(s, x, y, false);
      if (h && !h.built) { const b = BUILDS.find(b => b.id === `haus${h.size}`)!; if (s.money >= b.cost) return { key: at, label: `${b.name} bauen (${b.cost} €)`, time: b.time, run: () => { pay(s, b.id); h.built = true; } }; }
      else if (c.plan && !c.plant && !fixed(s, c)) {
        const b = BUILDS.find(b => b.id === c.plan), cost = b ? buildCost(s, b.id) : 0, onMe = BLOCKING.includes(c.plan) && tooClose(s, x, y);
        if (s.money >= cost && !onMe) return { key: at, label: `${b ? `${b.name} anlegen` : 'Rasen anlegen'}${cost ? ` (${cost} €)` : ''}`, time: b?.time ?? 1, run: () => { if (b) pay(s, b.id); Object.assign(c, { ground: c.plan, plan: null, weed: false, trampled: 0, harvested: null }); } };
      }
      else if (s.tool === 'bauen') { const f = facing(s); return f.x === x && f.y === y ? buildHere(s, x, y, at) : null; }
      else if (c.ground === 'wild') return { key: at, label: 'Beet roden', time: 2, run: () => { c.ground = 'beet'; } };
    }
    if ((s.tool === 'hacke' || s.tool === 'hand') && c.weed) return { key: at, label: 'Unkraut jäten', time: 0.8, run: () => { c.weed = false; } };
    if (s.tool === 'hacke' && c.ground === 'beet' && c.trampled >= TRAMPLED) return { key: at, label: 'Boden lockern', time: 0.8, run: () => { c.trampled = 0; } };
    if (s.tool === 'kanne' && c.plant && !c.wet && (s.can > 0 || has(s, 'schlauch'))) return { key: at, label: 'Gießen', time: 0.35, run: () => { c.wet = true; if (!has(s, 'schlauch')) s.can--; } };
    if (s.tool === 'saat' && c.ground === 'beet' && !c.plan && !c.plant && !c.weed) {
      const cost = seedCost(s, s.seedKind), id = s.seedKind;
      if (cost <= s.money) return { key: at, label: `${PLANTS[id].name} setzen (${cost ? `${cost} €` : 'gratis'})`, time: 0.6, run: () => { s.money -= cost; Object.assign(c, { plant: id, age: 0, dry: 0, wet: false, harvested: null, neglected: false, badTime: timing(id, s.day, !!houseAt(s, x, y)) !== 'gut' }); } };
    }
    if (s.tool === 'korb' && c.plant && c.age >= PLANTS[c.plant].ripe) return { key: at, label: PLANTS[c.plant].flower ? 'Strauß pflücken' : `${PLANTS[c.plant].name} ernten`, time: 0.4, run: () => {
      const p = PLANTS[c.plant!]; if (p.flower) s.bouquets++; else s.basket += harvestValue(s, x, y, c.plant!);
      if (p.again) c.age = p.ripe - p.again; else clear(c, s.day);
    } };
  }
  if (t === 'hecke' && s.tool === 'schere') {
    const i = x - HEDGE.x;
    if (s.hedge[i] > 120) return { key: at, label: s.motor ? 'Motorschere' : s.akku ? 'Akkuschere' : 'Hecke schneiden', time: s.motor ? 1 : s.akku ? 1.5 : 4, noisy: s.motor, run: () => { s.hedge[i] = 115; } };
  }
  if (cellAt(s, x, y)?.ground === 'tonne' && s.can < canMax(s) && !has(s, 'schlauch')) return { key: at, label: 'Kanne füllen', time: 1, run: () => { s.can = canMax(s); } };
  return null;
}
const tooClose = (s: State, x: number, y: number) => Math.abs(s.player.x - x - 0.5) < 0.8 && Math.abs(s.player.y - y - 0.5) < 0.8;
/** Wo stünde ein Gewächshaus, wenn man es von hier aus baut? Es wächst in Blickrichtung und bleibt in der Parzelle. */
export function houseSpot(s: State, size: number) {
  const f = facing(s), p = s.player, half = Math.floor(size / 2);
  return { x: clamp(p.fx < 0 ? f.x - size + 1 : p.fx > 0 ? f.x : f.x - half, BUILD.x, BUILD.x + BUILD.w - size), y: clamp(p.fy < 0 ? f.y - size + 1 : p.fy > 0 ? f.y : f.y - half, BUILD.y, BUILD.y + BUILD.h - size) };
}
/** Bauen direkt vor der Figur, ohne vorher zu planen. */
function buildHere(s: State, x: number, y: number, key: string): Action | null {
  const id = s.build, b = BUILDS.find(b => b.id === id)!, c = cellAt(s, x, y)!, cost = buildCost(s, id), price = cost ? ` (${cost} €)` : '';
  if (id === 'haus2' || id === 'haus3') {
    if (s.permit !== 'da') return { key: 'antrag', label: s.permit === 'keine' ? 'Formular 12b ausfüllen' : 'Nach dem Antrag fragen', time: 0, once: true, run: () => { planAt(s, x, y, id); } };
    const size = id === 'haus2' ? 2 : 3, at = houseSpot(s, size);
    return s.money < cost || houseProblem(s, at.x, at.y, size) ? null : { key, label: b.name + price, time: b.time, once: true, run: () => { pay(s, id); s.houses.push({ ...at, size, built: true }); s.permit = 'keine'; } };
  }
  if (fixed(s, c)) return null;
  if (id === 'entfernen') {
    if (houseAt(s, x, y)) return { key, label: 'Gewächshaus abbauen', time: 3, once: true, run: () => { planAt(s, x, y, id); } };
    if (c.plant) return { key, label: `${PLANTS[c.plant].name} herausnehmen`, time: 1, once: true, run: () => { clear(c, null); } };
    return c.ground === 'gras' ? null : { key, label: 'Rasen anlegen', time: b.time, run: () => { Object.assign(c, { ground: 'gras', weed: false, trampled: 0, harvested: null }); } };
  }
  if (c.ground === id || c.plant || s.money < cost || (BLOCKING.includes(id) && (tooClose(s, x, y) || houseAt(s, x, y, false)))) return null;
  return { key, label: `${b.name} anlegen${price}`, time: b.time, once: BLOCKING.includes(id), run: () => { pay(s, id); Object.assign(c, { ground: id, plan: null, weed: false, trampled: 0, harvested: null }); } };
}
/** Was würde die Handlungstaste gerade tun? */
export function action(s: State): Action | null {
  const { x, y } = target(s), t = tileAt(x, y), onTile = tileAction(s, x, y);
  if (onTile) return onTile;
  const near = Math.hypot(s.horst.x - s.player.x, s.horst.y - s.player.y) < 2.6;
  if (t === 'tor' && !(near && !s.chatted)) return { key: 'tor', label: 'Feierabend machen', time: 0, once: true, run: () => { s.cards.push(CARDS.heim()); } };
  if (near) return { key: 'horst', label: 'Mit Horst reden', time: 0, once: true, run: () => { s.cards.push(s.chatted ? CARDS.schonGeredet() : CARDS.horst(s.money >= 2, s.bouquets > 0)); } };
  return null;
}
/** Hinweis, wenn die Handlungstaste gerade nichts tut. */
export function hint(s: State): string {
  const { x, y } = target(s), t = tileAt(x, y);
  if (s.tool === 'bauen') {
    const b = BUILDS.find(b => b.id === s.build)!, c = cellAt(s, x, y);
    if (t !== 'bau') return `${b.info} Hier kann man nichts anlegen.`;
    return s.money < buildCost(s, b.id) ? `${b.name} kostet ${b.cost} €. So viel hast du noch nicht.` : c && fixed(s, c) ? 'Das wird hier gebraucht.' : c?.plant ? 'Hier wächst noch etwas.' : b.info;
  }
  if (t === 'hecke' && s.tool !== 'schere') return 'Für die Hecke brauchst du die Heckenschere (4).';
  if (t !== 'bau') return '';
  const c = cellAt(s, x, y)!, h = houseAt(s, x, y, false), shade = shaded(s, x, y) ? ' · Schatten' : '';
  if (c.ground === 'grill') return s.grilled ? 'Für heute ist die Kohle verbraucht.' : resting(s) ? 'In der Mittagsruhe raucht hier nichts.' : '';
  if (c.ground === 'feuer') return s.party?.kind === 'feuer' ? 'Bleib in der Nähe, das hebt den Frieden.' : s.minute < 17 * 60 ? 'Feuer gibt es ab 17 Uhr.' : s.money < 3 ? 'Holz kostet 3 €.' : '';
  if (h && !h.built) return s.tool === 'hacke' ? 'Für das Gewächshaus fehlt noch Geld.' : 'Geplantes Gewächshaus. Bauen mit der Hacke (1).';
  if (c.plan) return s.tool === 'hacke' ? 'Dafür reicht das Geld noch nicht, oder du stehst im Weg.' : 'Hier ist etwas geplant. Bauen mit der Hacke (1).';
  if (c.ground === 'wild') return 'Verwildert. Mit der Hacke (1) wird ein Beet daraus.' + shade;
  if (c.weed) return 'Unkraut bremst das Wachstum. Hacke (1) hilft.';
  if (s.tool === 'kanne' && s.can === 0 && !has(s, 'schlauch')) return 'Die Kanne ist leer. Die Tonne steht auf dem Hof vor der Laube.';
  if (s.tool === 'saat' && !c.plant && c.ground === 'beet' && s.money < seedCost(s, s.seedKind)) return 'Dafür reicht das Geld nicht.';
  if (c.plant) {
    const p = PLANTS[c.plant], f = factors(s, x, y, c.plant).map(f => `${f.grow * f.yield >= 1 ? '+' : '−'} ${f.text}`);
    return `${p.name}: ${c.age >= p.ripe ? (p.flower ? 'blüht (Strauß pflücken mit Korb, 5)' : 'reif (Korb, 5)') : `${Math.floor((c.age / p.ripe) * 100)} %`}${c.wet ? ', gegossen' : c.dry >= 2 ? ', kurz vorm Vertrocknen' : c.dry ? ', trocken' : ''}${f.length ? ` · ${f.join(', ')}` : ''}`;
  }
  return c.ground === 'beet' && s.tool !== 'saat' ? 'Leeres Beet. Saatgut (3) wählen.' + shade : '';
}
/** Vorschau vor dem Säen: Was spricht hier und heute für oder gegen diese Pflanze? */
export function sowingAdvice(s: State): string {
  const { x, y } = target(s), c = cellAt(s, x, y), p = PLANTS[s.seedKind], when = timing(s.seedKind, s.day, !!houseAt(s, x, y));
  if (s.tool !== 'saat' || !c || c.ground !== 'beet' || c.plant) return '';
  const notes = factors(s, x, y, s.seedKind).filter(f => f.text !== 'falsche Zeit').map(f => `${f.grow * f.yield >= 1 ? '+' : '−'} ${f.text}`);
  if (when !== 'gut') notes.unshift(`− zu ${when}${when === 'früh' && p.frost ? ', Frostgefahr' : ''}`);
  if (s.day + p.ripe > DAYS) notes.unshift(p.flower ? '− blüht nicht mehr' : '− wird nicht mehr reif');
  if (p.flower && !notes.length) return 'guter Platz, gute Zeit · blühende Blumen heben den Frieden';
  return notes.join(', ') || 'guter Platz, gute Zeit';
}

// ---------- Bauplan ----------
function houseProblem(s: State, x: number, y: number, size: number): string {
  for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) {
    const n = cellAt(s, xx, yy);
    if (!n) return 'Das Gewächshaus passt hier nicht hin.';
    if (houseAt(s, xx, yy, false) || BLOCKING.includes(n.ground) || BLOCKING.includes(n.plan)) return 'Hier steht schon etwas.';
  }
  return '';
}
/** Merkt eine Kachel vor (Mausklick). Gibt bei einem Hindernis den Grund zurück. */
export function planAt(s: State, x: number, y: number, id: BuildId): string {
  if (!inBuild(x, y)) return 'Hier kann man nichts anlegen.';
  const c = cellAt(s, x, y)!, h = houseAt(s, x, y, false);
  if (fixed(s, c)) return 'Das wird hier gebraucht.';
  if (id === 'haus2' || id === 'haus3') {
    if (s.permit === 'keine') { s.cards.push(CARDS.antrag()); return ''; }
    if (s.permit !== 'da') { s.cards.push(CARDS.antragLaeuft(Math.max(1, s.permit - s.day))); return ''; }
    const size = id === 'haus2' ? 2 : 3;
    const problem = houseProblem(s, x, y, size);
    if (problem) return problem;
    s.houses.push({ x, y, size, built: false }); s.permit = 'keine'; return '';
  }
  if (id === 'entfernen') {
    if (h) { s.houses.splice(s.houses.indexOf(h), 1); if (h.built) s.money += Math.floor(BUILDS.find(b => b.id === `haus${h.size}`)!.cost / 2); else s.permit = 'da'; return h.built ? 'Gewächshaus abgebaut und zum halben Preis verkauft.' : ''; }
    if (c.plan) { c.plan = null; return ''; }
    if (c.plant) return 'Hier wächst noch etwas.';
    if (c.ground !== 'gras') c.plan = 'gras';
    return '';
  }
  if (c.plant) return 'Hier wächst noch etwas.';
  if (h && BLOCKING.includes(id)) return 'Nicht im Gewächshaus.';
  c.plan = c.ground === id ? null : id;
  return '';
}
export type Shears = 'hand' | 'motor' | 'akku';
export const shears = (s: State): Shears => (s.motor ? 'motor' : s.akku ? 'akku' : 'hand');
/** Alles, was die Oberfläche am Spiel einstellen darf. Sie schreibt nie selbst in den Zustand. */
export type Command = { do: 'werkzeug'; tool: Tool } | { do: 'saatgut'; plant: PlantId } | { do: 'bauteil'; build: BuildId } | { do: 'schere'; shears: Shears } | { do: 'tempo'; minutes: number };
export function command(s: State, c: Command) {
  if (c.do === 'werkzeug') s.tool = c.tool;
  else if (c.do === 'saatgut') s.seedKind = c.plant;
  else if (c.do === 'bauteil') s.build = c.build;
  else if (c.do === 'schere') { s.motor = c.shears === 'motor'; s.akku = c.shears === 'akku'; }
  else s.tempo = c.minutes;
}

// ---------- Ablauf ----------
const PLAN: { from: number; x: number; home?: boolean; check?: number }[] = [
  { from: 0, x: 0, home: true }, { from: 570, x: 22 }, { from: 610, x: 0, home: true }, { from: 660, x: GATE_X + 0.5, check: 1 },
  { from: 700, x: 0, home: true }, { from: 810, x: 22 }, { from: 850, x: 0, home: true }, { from: 960, x: 22 },
  { from: 1000, x: 0, home: true }, { from: 1050, x: GATE_X + 0.5, check: 2 }, { from: 1090, x: 0, home: true },
];

/** Plätze rund um Grill oder Feuer. */
const seat = (p: Party, i: number) => ({ x: clamp(p.x + 0.5 + [-1.2, 1.2, 0.1][i], 6.4, 19.6), y: Math.max(p.x < 11 ? 4.4 : 1.4, p.y + [0.7, 0.8, -0.35][i]) });
function startParty(s: State, kind: Party['kind'], until: number, horst: boolean) {
  const i = s.cells.map((c, i) => ({ c, i, d: Math.hypot(BUILD.x + (i % BUILD.w) + 0.5 - s.player.x, BUILD.y + Math.floor(i / BUILD.w) + 0.5 - s.player.y) })).filter(o => o.c.ground === kind).sort((a, b) => a.d - b.d)[0].i;
  s.party = { kind, x: BUILD.x + (i % BUILD.w), y: BUILD.y + Math.floor(i / BUILD.w), until, horst, warmth: 0 };
  s.guests = (['yildiz', 'jonas'] as const).map((who, n) => ({ who, x: GATE_X + 0.5 + n * 0.6, y: PATH_Y, moving: true }));
}
function moveParty(s: State, dt: number) {
  const p = s.party; if (!p) return;
  if (s.minute >= p.until) { s.party = null; s.guests = []; return; }
  s.guests.forEach((g, i) => {
    const to = g.y > 11.6 ? { x: GATE_X + 0.5, y: 11.4 } : seat(p, i + 1), dx = to.x - g.x, dy = to.y - g.y, d = Math.hypot(dx, dy);
    g.moving = d > 0.05; if (g.moving) { const k = Math.min(1, (2.4 * dt) / d); g.x += dx * k; g.y += dy * k; }
  });
  // Am Feuer zählt das Dabeisein: alle 20 Spielminuten in der Nähe ein Punkt
  if (p.kind === 'feuer' && Math.hypot(s.player.x - p.x - 0.5, s.player.y - p.y - 0.5) < 3) { const was = Math.floor(p.warmth / 20); p.warmth += (dt * (END - START)) / (s.tempo * 60); if (Math.floor(p.warmth / 20) > was) addPeace(s, 1); }
}
function moveHorst(s: State, dt: number) {
  const h = s.horst;
  h.moving = false;
  if (distracted(s) && !s.party) return;
  const plan = PLAN.filter(p => p.from <= s.minute).at(-1)!, alarm = s.minute < s.noiseUntil;
  const goal = alarm ? { x: GATE_X + 0.5, y: PATH_Y } : plan.home ? HOME : { x: plan.x, y: PATH_Y };
  const mine = h.x > 5 && h.y < PATH_Y - 0.05, inGarden = !mine && h.y < PATH_Y - 0.05;
  let nx = goal.x, ny = goal.y;
  if (mine) { // zu Besuch oder auf dem Heimweg durch dein Tor
    if (s.party?.horst) ({ x: nx, y: ny } = h.y > 11.6 ? { x: GATE_X + 0.5, y: 11.4 } : seat(s.party, 0));
    else ({ x: nx, y: ny } = h.y < 11.3 || Math.abs(h.x - GATE_X - 0.5) > 0.1 ? { x: GATE_X + 0.5, y: 11.4 } : { x: GATE_X + 0.5, y: PATH_Y });
  }
  else if (inGarden) { nx = HOME.x; if (s.party?.horst) ny = PATH_Y; } // durch das eigene Tor
  else if (s.party?.horst) { nx = GATE_X + 0.5; ny = Math.abs(h.x - nx) > 0.05 ? PATH_Y : 11.4; }
  else if (goal.y < PATH_Y && Math.abs(h.x - HOME.x) > 0.05) { nx = HOME.x; ny = PATH_Y; }
  const dx = nx - h.x, dy = ny - h.y, d = Math.hypot(dx, dy), go = 2.2 * dt;
  if (d > 0.05) {
    const k = Math.min(1, go / d);
    h.x += dx * k; h.y += dy * k; h.moving = true; h.angle = Math.atan2(dy, dx);
    return;
  }
  if (s.party?.horst) { h.angle = Math.atan2(s.party.y + 0.5 - h.y, s.party.x + 0.5 - h.x); return; }
  h.angle = alarm ? Math.atan2(s.noiseY - h.y, s.noiseX - h.x) : -Math.PI / 2;
  if (!alarm && plan.check && s.day >= 3 && s.inspections < plan.check) { s.inspections = plan.check; inspect(s); }
}

function inspect(s: State) {
  const bad = maxHedge(s) > HEDGE_MAX;
  if (bad && s.note === null) { s.note = s.day; s.cards.push(CARDS.zettel(maxHedge(s))); }
  else if (bad && s.day - s.note! >= 3) { s.note = s.day; warn(s, `bei Ihrer Hecke wurde nach Ablauf der Frist erneut eine Überhöhe von ${maxHedge(s) - HEDGE_MAX} cm festgestellt. Es herrschte Windstille.`); }
  else if (!bad && s.note !== null) { s.note = null; addPeace(s, 5); s.cards.push(CARDS.heckeGut()); }
}
function warn(s: State, why: string) { s.file++; addPeace(s, -6);
  if (s.file % 3 === 0) { s.warnings++; s.cards.push(CARDS.abmahnung(why)); } else s.cards.push(CARDS.vermerk(why, s.file));
 }

export function step(s: State, rawDt: number, input: Input) {
  if (s.cards.length || s.over) { s.locked = true; s.noisy = false; s.player.moving = false; return; }
  const dt = clamp(rawDt, 0, 0.1), p = s.player; // Aussetzer dürfen nichts überspringen
  s.minute += (dt * (END - START)) / (s.tempo * 60);

  p.duck = input.duck;
  p.moving = !!(input.dx || input.dy);
  if (p.moving) {
    const len = Math.hypot(input.dx, input.dy), on = cellAt(s, Math.floor(p.x), Math.floor(p.y))?.ground;
    const v = ((p.duck ? 1.8 : on === 'weg' ? 5.2 : on === 'beet' || on === 'wild' ? 3.4 : 4) * dt) / len, r = 0.28;
    if (input.dx) { p.fx = Math.sign(input.dx); p.fy = 0; } else { p.fx = 0; p.fy = Math.sign(input.dy); }
    const free = (x: number, y: number) => walkable(s, x - r, y - r) && walkable(s, x + r, y - r) && walkable(s, x - r, y + r) && walkable(s, x + r, y + r);
    if (free(p.x + input.dx * v, p.y)) p.x += input.dx * v;
    if (free(p.x, p.y + input.dy * v)) p.y += input.dy * v;
  }

  const under = cellAt(s, Math.floor(p.x), Math.floor(p.y));
  if (under?.ground === 'beet' && !has(s, 'bretter')) under.trampled = Math.min(TRAMPLED, under.trampled + dt);

  s.noisy = false;
  if (!input.work) s.locked = false;
  const a = input.work && !s.locked ? action(s) : null;
  if (!a) s.work = { key: '', t: 0 };
  else {
    if (s.work.key !== a.key) s.work = { key: a.key, t: 0 };
    s.work.t += dt;
    s.noisy = !!a.noisy;
    if (s.work.t >= a.time) { a.run(); s.work = { key: '', t: 0 }; if (a.once) s.locked = true; }
  }

  const offence = s.noisy && resting(s) && !s.noiseCaught;
  if (offence) { s.noiseUntil = s.minute + 20; s.noiseX = p.x; s.noiseY = p.y; }
  moveParty(s, dt);
  moveHorst(s, dt);
  s.suspicion = offence && seesPlayer(s) ? s.suspicion + dt : Math.max(0, s.suspicion - dt);
  if (s.suspicion >= CATCH) {
    s.suspicion = 0; s.noiseCaught = true; s.noiseUntil = 0;
    warn(s, 'Sie haben während der Mittagsruhe eine motorbetriebene Heckenschere geführt. Der Zeuge H. gibt an, er habe „fast geschlafen“.');
  }
  if (s.minute >= closing(s)) endDay(s);
}

export function choose(s: State, i: number) {
  const c = s.cards[0];
  if (!c || !c.choices[i] || c.off?.[i]) return;
  s.cards.shift();
  if (c.id === 'heim' && i === 0) endDay(s);
  if (c.id === 'antrag' && i === 0) s.permit = s.day + 3;
  const act = c.acts?.[i];
  if (c.id === 'horst') {
    s.chatted = true;
    addPeace(s, act === 'strauss' ? 12 : act === 'bier' ? 8 : 4);
    if (act === 'mulch') { s.distractedUntil = s.minute + 60; s.cards.push(CARDS.mulch()); }
    if (act === 'wetter') s.cards.push(CARDS.wetter(s.weather[s.day] ?? null));
    if (act === 'bier') { s.money -= 2; s.distractedUntil = s.minute + 120; s.cards.push(CARDS.bier()); }
    if (act === 'strauss') { s.bouquets--; s.distractedUntil = s.minute + 30; s.cards.push(CARDS.strauss()); }
  }
  if (c.id === 'werkbank' && act !== 'nein') {
    const u = UPGRADES.find(u => u.id === act)!;
    s.money -= u.cost; s.owned.push(u.id);
    if (u.id === 'akku') { s.akku = true; s.motor = false; }
    if (u.id === 'kanne') s.can = canMax(s);
  }
  if (c.id === 'grillen' && act !== 'nein') {
    const wurst = act === 'wurst'; s.grilled = true; s.money -= wurst ? 6 : 2; s.distractedUntil = 0;
    addPeace(s, wurst ? 10 : 5); startParty(s, 'grill', s.minute + 120, wurst); s.cards.push(wurst ? CARDS.wurst() : CARDS.gemuese());
  }
  if (c.id === 'feuer' && act === 'an') {
    s.money -= 3; s.distractedUntil = 0;
    startParty(s, 'feuer', 22 * 60, true); addPeace(s, 4); s.cards.push(CARDS.feuerGeschichte(s.day));
    if (fireBan(s) && random(s) < 0.7) warn(s, 'Sie haben trotz Waldbrandgefahr ein Feuer entzündet. Der Zeuge H. saß zur Beweissicherung bis zum Schluss daneben.');
  }
}

export function endDay(s: State) {
  const w = s.weather[s.day - 1], lines: string[] = [];
  s.cards = [];
  if (s.day >= 3 && s.inspections < 2) { s.inspections = 2; inspect(s); } // Horst misst auch, wenn du schon weg bist
  const letters = s.cards;
  const month = monthOf(s.day), area = cropArea(s);
  if (month < GOALS.length) s.best[month] = Math.max(s.best[month], area);
  const blooms = s.cells.filter(blooming).length, praise = Math.min(3, Math.ceil(blooms / 3));
  const { frozen, dried, weeds, ripe } = night(s, w, () => random(s));
  if (s.basket) { lines.push(`Verkauf am Gartentor: ${s.basket} €.`); s.money += s.basket; s.basket = 0; }
  if (w === 'regen') lines.push('Es hat geregnet. Alle Beete im Freien sind versorgt.');
  if (w === 'frost') lines.push('Nachts hat es gefroren.');
  if (frozen) lines.push(`Erfrorene Pflanzen: ${frozen}. Der Baumarkt freut sich auf dich.`);
  if (dried) lines.push(`Vertrocknete Felder: ${dried}.`);
  if (weeds) lines.push(`Neues Unkraut: ${weeds}.`);
  if (ripe) lines.push(`Neu erntereif: ${ripe}.`);
  if (blooms) { addPeace(s, praise); lines.push(`Deine Blumen werden vom Weg aus bewundert (+${praise} Frieden).`); }
  if (month < GOALS.length) lines.push(`Gemüse: ${area} Felder. Ziel im ${MONTHS[month]}: ${GOALS[month]}${s.best[month] >= GOALS[month] ? ', geschafft.' : '.'}`);
  while (s.stage < STAGES.length && area >= STAGES[s.stage]) { // Etappen belohnen den kleinen Anfang
    s.money += GIFT[s.stage]; addPeace(s, 2);
    if (s.stage === 0) s.free.push('grill');
    if (s.stage === 2) s.free.push('feuer');
    letters.push(CARDS.etappe(s.stage++));
  }
  if (s.day % 4 === 0 && s.day < DAYS) lines.push('', `Zwischenstand ${MONTHS[monthOf(s.day)]}:`, ...checks(s).map(c => `${c.ok ? '✓' : '✗'} ${c.name}: ${c.value}`));
  s.hedge = s.hedge.map(h => (h ? h + 1 + (w === 'regen' && random(s) < 0.6 ? 1 : 0) : 0));
  if (s.day >= DAYS) {
    const ok = checks(s), missed = ok.filter(c => !c.ok).length;
    s.over = !ok[0].ok || missed > (s.peace >= 70 ? 2 : 1) ? 'kuendigung' : missed === 0 && s.file === 0 && s.peace >= 80 ? 'vorstand' : 'pacht';
    s.cards = letters;
    return;
  }
  s.cards = [{ id: 'info', kind: 'bericht', from: dateName(s.day), title: 'Feierabend', text: `${lines.join('\n')}\n\nMorgen: ${WEATHER[s.weather[s.day]]}.`, choices: ['Nächster Tag'] }, ...letters];
  s.day++;
  if (s.day === 2) s.cards.push(CARDS.tag2());
  if (s.day === 3) s.cards.push(CARDS.tag3());
  if (s.day === 4) s.cards.push(CARDS.tag4());
  if (s.day === 9) s.cards.push(CARDS.eisheilige());
  if (typeof s.permit === 'number' && s.day >= s.permit) { s.permit = 'da'; s.cards.push(CARDS.genehmigt()); }
  Object.assign(s, { minute: START, can: canMax(s), suspicion: 0, distractedUntil: 0, noiseUntil: 0, chatted: false, party: null, guests: [], grilled: false, noiseCaught: false, inspections: 0, noisy: false, locked: true });
  if (has(s, 'computer')) for (const c of s.cells) if (c.plant) c.wet = true;
  s.player = { x: 12.5, y: 11.4, fx: 0, fy: -1, duck: false, moving: false };
  s.horst = { ...HOME, angle: -Math.PI / 2, moving: false };
}

export const dateName = (day: number) => `${((day - 1) % 4) + 1}. Woche im ${MONTHS[monthOf(day)]}`;
export const goalsMet = (s: State) => s.best.filter((b, i) => b >= GOALS[i]).length;
export function checks(s: State) {
  return [
    { name: `Monatsziele beim Gemüse, ${GOALS_NEEDED} von ${GOALS.length} sind Pflicht`, ok: goalsMet(s) >= GOALS_NEEDED || (!s.over && s.day < 28 && goalsMet(s) >= monthOf(s.day) + 1 - (GOALS.length - GOALS_NEEDED)), value: String(goalsMet(s)) },
    { name: 'Hecke höchstens 1,25 m', ok: maxHedge(s) <= HEDGE_MAX, value: `${(maxHedge(s) / 100).toFixed(2).replace('.', ',')} m` },
    { name: 'Höchstens eine Abmahnung', ok: s.warnings <= 1, value: String(s.warnings) },
    { name: 'Vereinsfrieden mindestens 50', ok: s.peace >= 50, value: String(s.peace) },
  ];
}

export function load(text: string | null): State | null {
  try {
    const s = JSON.parse(text ?? '') as State;
    const ok = s?.v === 4 && Array.isArray(s.owned) && s.best?.length === 7 && s.cells?.length === BUILD.w * BUILD.h && Array.isArray(s.houses) && s.hedge?.length === HEDGE.w && s.weather?.length === DAYS
      && Array.isArray(s.cards) && !!s.player && !!s.horst && [s.day, s.minute, s.money, s.tempo, s.seed].every(Number.isFinite) && !s.over;
    return ok ? s : null;
  } catch { return null; }
}
