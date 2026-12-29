/** Fragen an den Spielstand. Ändert nichts. */
import { BUILDS, PLANTS, type BuildId, type PlantId, type UpgradeId } from './data';
import { monthOf } from './garden';
import { CAN, END, GOALS, GOALS_NEEDED, REST, type Check, type View } from './state';
import { HEDGE_MAX } from './world';

export const maxHedge = (s: View) => Math.max(...s.hedge);
export const cropArea = (s: View) => s.cells.filter(c => (c.plant && !PLANTS[c.plant].flower) || (c.harvested !== null && s.day - c.harvested <= 2)).length;
export const resting = (s: View) => s.minute >= REST[0] && s.minute < REST[1];
export const has = (s: View, u: UpgradeId) => s.owned.includes(u);
export const canMax = (s: View) => (has(s, 'kanne') ? CAN * 2 : CAN);
/** Die Werkbank bleibt, und eine Wasserstelle braucht der Garten immer. */
export const fixed = (s: View, c: View['cells'][number]) => c.ground === 'werkbank' || (c.ground === 'tonne' && s.cells.filter(n => n.ground === 'tonne').length < 2);
export const seedCost = (s: View, p: PlantId) => (p === 'radieschen' && s.money < PLANTS[p].cost ? 0 : PLANTS[p].cost);
export const distracted = (s: View) => s.minute < s.distractedUntil;
export const horstBusy = (s: View) => distracted(s) || !!s.party?.horst;
export const buildCost = (s: View, id: BuildId) => (s.free.includes(id) ? 0 : BUILDS.find(b => b.id === id)!.cost);
export const closing = (s: View) => (s.party?.kind === 'feuer' ? 22 * 60 : END);
export const fireBan = (s: View) => ['trocken', 'hitze'].includes(s.weather[s.day - 1]);
export type Shears = 'hand' | 'motor' | 'akku';
export const shears = (s: View): Shears => (s.motor ? 'motor' : s.akku ? 'akku' : 'hand');
export const goalsMet = (s: View) => s.best.filter((b, i) => b >= GOALS[i]).length;
export function checks(s: View): Check[] {
  return [
    { id: 'ziele', ok: goalsMet(s) >= GOALS_NEEDED || (!s.over && s.day < 28 && goalsMet(s) >= monthOf(s.day) + 1 - (GOALS.length - GOALS_NEEDED)), value: goalsMet(s) },
    { id: 'hecke', ok: maxHedge(s) <= HEDGE_MAX, value: maxHedge(s) },
    { id: 'abmahnung', ok: s.warnings <= 1, value: s.warnings },
    { id: 'frieden', ok: s.peace >= 50, value: s.peace },
  ];
}
