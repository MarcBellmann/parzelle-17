/** Der Spielstand: Aufbau, neue Partie, Laden. */
import { info, type Card } from './cards';
import type { BuildId, Ground, PlantId, Tool, UpgradeId, Weather } from './data';
import { monthOf } from './garden';
import { BUILD, GATE_X, HEDGE, cellIndex } from './world';

export const DAYS = 32, CAN = 12, CATCH = 3;
/** Felder je Monat, März bis September. Fünf von sieben Zielen sind Pflicht. */
export const GOALS = [4, 8, 14, 20, 28, 37, 37], GOALS_NEEDED = 5;
export const STAGES = [3, 8, 14, 20, 28, 37], GIFT = [5, 10, 0, 15, 20, 25];
export const BLOCKING: (Ground | null)[] = ['tonne', 'kompost', 'grill', 'feuer', 'werkbank'];
export const START = 8 * 60, END = 20 * 60, REST = [13 * 60, 15 * 60] as const, FIRE_FROM = 17 * 60, FIRE_COST = 3;
export const VIEW = { range: 8, half: (35 * Math.PI) / 180 };
export const PATH_Y = 13.6, HOME = { x: 3.5, y: 9.5 };
export interface Cell { ground: Ground; plan: Ground | null; plant: PlantId | null; age: number; dry: number; wet: boolean; weed: boolean; badTime: boolean; neglected: boolean; trampled: number; last: PlantId | null; harvested: number | null }
export interface Party { kind: 'grill' | 'feuer'; x: number; y: number; until: number; horst: boolean; warmth: number }
export interface Guest { who: 'yildiz' | 'jonas'; x: number; y: number; moving: boolean }
export interface House { x: number; y: number; size: number; built: boolean }
export interface State {
  v: 5; seed: number; day: number; minute: number; tempo: number;
  player: { x: number; y: number; fx: number; fy: number; duck: boolean; moving: boolean };
  tool: Tool; seedKind: PlantId; motor: boolean; akku: boolean; owned: UpgradeId[]; can: number; basket: number; money: number; peace: number;
  cells: Cell[]; houses: House[]; permit: 'keine' | 'da' | number; best: number[]; stage: number; free: BuildId[]; build: BuildId; bouquets: number; party: Party | null; guests: Guest[]; grilled: boolean; hedge: number[]; weather: Weather[];
  horst: { x: number; y: number; angle: number; moving: boolean };
  suspicion: number; distractedUntil: number; chatted: boolean; visited: boolean; noiseUntil: number; noiseX: number; noiseY: number;
  inspections: number; note: number | null; noiseCaught: boolean; file: number; warnings: number;
  work: { key: string; t: number }; noisy: boolean; locked: boolean; cards: Card[]; over: 'vorstand' | 'pacht' | 'kuendigung' | null;
}
type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
/** Der Zustand zum Anschauen. Oberfläche, Zeichnung und Texte bekommen nur das, Schreiben meldet der Compiler als Fehler. */
export type View = DeepReadonly<State>;

export function random(s: State) { // mulberry32: gleicher Startwert, gleiche Partie
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
export function newGame(seed: number, tempo = 8): State {
  const s: State = {
    v: 5, seed: seed | 0, day: 1, minute: START, tempo,
    player: { x: 12.5, y: 11.4, fx: 0, fy: -1, duck: false, moving: false },
    tool: 'hacke', seedKind: 'radieschen', motor: false, akku: false, owned: [], can: CAN, basket: 0, money: 30, peace: 50,
    cells: Array.from({ length: BUILD.w * BUILD.h }, (): Cell => ({ ground: 'wild', plan: null, plant: null, age: 0, dry: 0, wet: false, weed: false, badTime: false, neglected: false, trampled: 0, last: null, harvested: null })),
    houses: [], permit: 'keine', best: GOALS.map(() => 0), stage: 0, free: [], build: 'beet', bouquets: 0, party: null, guests: [], grilled: false,
    hedge: Array.from({ length: HEDGE.w }, () => 0), weather: [],
    horst: { ...HOME, angle: -Math.PI / 2, moving: false },
    suspicion: 0, distractedUntil: 0, chatted: false, visited: false, noiseUntil: 0, noiseX: 0, noiseY: 0,
    inspections: 0, note: null, noiseCaught: false, file: 0, warnings: 0,
    work: { key: '', t: 0 }, noisy: false, locked: false, cards: [info({ id: 'tag1' })], over: null,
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
/** Über 70 wächst der Frieden nur noch langsam. */
export const addPeace = (s: State, n: number) => { s.peace = clamp(s.peace + (n > 0 && s.peace >= 70 ? Math.ceil(n / 3) : n), 0, 100); };
export interface Check { id: 'ziele' | 'hecke' | 'abmahnung' | 'frieden'; ok: boolean; value: number }
/** Was am Abend über einen Spieltag zu berichten ist. */
export interface Report { day: number; month: number; sold: number; honey?: number; bench?: boolean; weather: Weather; frozen: number; dried: number; weeds: number; ripe: number; praise: number; area: number; goalMet: boolean; checks: Check[] | null; tomorrow: Weather }
export function load(text: string | null): State | null {
  try {
    const s = JSON.parse(text ?? '') as State;
    if ((s?.v as number) === 4) Object.assign(s, { v: 5, cards: [] }); // Version 4 speicherte Briefe als Text: Garten behalten, Briefe verwerfen
    if ((s?.tool as string) === 'hand') s.tool = 'korb'; // Die Hand gibt es nicht mehr, Ernten und Jäten sind eins
    if (s) s.visited ??= false; // Besuche bei Frau Yıldız kamen später dazu
    const ok = s?.v === 5 && Array.isArray(s.owned) && s.best?.length === 7 && s.cells?.length === BUILD.w * BUILD.h && Array.isArray(s.houses) && s.hedge?.length === HEDGE.w && s.weather?.length === DAYS
      && Array.isArray(s.cards) && !!s.player && !!s.horst && [s.day, s.minute, s.money, s.tempo, s.seed].every(Number.isFinite) && !s.over;
    return ok ? s : null;
  } catch { return null; }
}
