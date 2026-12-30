import { workbenchCard } from './cards';
import { PLANTS, UPGRADES, nextUpgrades, type PlantId, type Tool, type UpgradeId } from './data';
import { cellAt, timing } from './garden';
import { target } from './actions';
import { choose } from './choose';
import { endDay } from './day';
import { cropArea, seedCost } from './queries';
import { CAN, DAYS, newGame, type Cell, type State } from './state';
import { IDLE, step, type Input } from './step';
import { HEDGE, cellPos } from './world';

export interface Bot { until: number; garden: boolean; plants: PlantId[]; hedge: 'hand' | 'motor-mittags' | null; anytime?: boolean; buys?: UpgradeId[] }
const MIX: PlantId[] = ['moehre', 'zwiebel', 'kartoffel', 'tomate', 'gurke', 'bohne', 'salat', 'spinat', 'radieschen'];
export const BOTS: Record<string, Bot> = {
  'sorgfältig': { until: 1200, garden: true, plants: MIX, hedge: 'hand', buys: ['hacke', 'kanne', 'sae', 'korb', 'kasse', 'bretter', 'tonkugeln', 'schlauch', 'schnur', 'akku', 'terra', 'mulchen', 'bienen', 'computer', 'bank', 'nadel'] },
  'gemütlich': { until: 840, garden: true, plants: ['moehre', 'kartoffel', 'bohne', 'salat', 'radieschen'], hedge: 'hand' },
  'Faulpelz': { until: 540, garden: false, plants: [], hedge: null },
  'Rebell': { until: 1200, garden: true, plants: MIX, hedge: 'motor-mittags' },
  'ignoriert Horst': { until: 1200, garden: true, plants: MIX, hedge: null },
  'nur Tomaten': { until: 1200, garden: true, plants: ['tomate'], hedge: 'hand', anytime: true },
};
interface Job { tool: Tool; x: number; y: number }
/** Beetreihen mit Gassen dazwischen. Wert: von wo aus die Reihe bearbeitet wird. */
const LANES: Record<number, number> = { 5: 6.5, 7: 6.5, 8: 9.5, 10: 9.5, 4: 3.5 };
const usable = (x: number, y: number) => y in LANES && x >= (y < 6 ? 12 : 7) && x <= 18;

function nextJob(s: State, b: Bot): Job | null {
  const find = (tool: Tool, f: (c: Cell) => boolean): Job | null => {
    let best: Job | null = null, d = Infinity;
    s.cells.forEach((c, i) => { const p = cellPos(i); if (!usable(p.x, p.y) || !f(c)) return; const e = Math.abs(p.x + 0.5 - s.player.x) + 2 * Math.abs(LANES[p.y] - s.player.y); if (e < d) { d = e; best = { tool, ...p }; } });
    return best;
  };
  const cut = s.hedge.findIndex(h => h > 121), high = Math.max(...s.hedge) > 123;
  const trim = b.hedge && cut >= 0 && (high || s.tool === 'schere') ? { tool: 'schere' as const, x: HEDGE.x + cut, y: HEDGE.y } : null;
  if (b.hedge === 'motor-mittags') { s.motor = s.day >= 3; if (trim && s.day >= 3 && s.minute >= 780 && s.minute < 900) return trim; }
  if (b.garden) {
    const dry = (c: Cell) => !!c.plant && !c.wet && c.dry >= 1;
    if (s.can === 0 && !s.owned.includes('schlauch') && s.cells.some(dry)) return { tool: 'kanne', x: 9, y: 4 };
    const j = find('kanne', dry) ?? find('korb', c => !!c.plant && c.age >= PLANTS[c.plant].ripe) ?? find('hacke', c => c.weed);
    if (j) return j;
    if (cropArea(s) < 44) {
      const id = b.plants.find(p => (b.anytime || timing(p, s.day, false) === 'gut') && s.day + PLANTS[p].ripe <= DAYS && seedCost(s, p) <= s.money && s.cells.filter(c => c.plant === p).length < (b.plants.length > 1 ? 10 : 99));
      if (id) { s.seedKind = id; const k = find('saat', c => c.ground === 'beet' && !c.plant); if (k) return k; }
      const dig = find('hacke', c => c.ground === 'wild'); if (dig) return dig;
    }
  }
  return b.hedge === 'hand' ? trim : null;
}
function inputFor(s: State, j: Job): Input {
  const p = s.player, t = target(s);
  s.tool = j.tool;
  if (t.x === j.x && t.y === j.y) return { ...IDLE, work: true };
  const gx = j.x + 0.5, gy = j.tool === 'schere' ? 11.6 : j.x === 9 && j.y === 4 ? 5.35 : LANES[j.y];
  if (Math.abs(p.y - gy) > 0.2 && p.y < 4 && j.tool === 'kanne' && j.x === 9) return { ...IDLE, dy: Math.sign(gy - p.y) }; // erst weg von Laube und Tonne
  if (Math.abs(p.x - gx) > 0.2) return { ...IDLE, dx: Math.sign(gx - p.x) };
  if (Math.abs(p.y - gy) > 0.2) return { ...IDLE, dy: Math.sign(gy - p.y) };
  return { ...IDLE, dy: Math.sign(j.y + 0.5 - p.y) };
}
export function play(b: Bot, seed: number): State {
  const s = newGame(seed);
  let steps = 0, day = 0;
  while (!s.over) {
    if (s.day !== day) {
      day = s.day; steps = 0;
      const u = UPGRADES.find(u => u.id === b.buys?.find(id => nextUpgrades(s.owned).some(n => n.id === id)));
      if (u && s.money >= u.cost + 40) { const c = workbenchCard(s.money, s.owned); s.cards.unshift(c); choose(s, c.acts.indexOf(u.id)); choose(s, s.cards[0].acts.length - 1); }
    }
    if (++steps > 12000) throw new Error(`Tag ${s.day} endet nicht`);
    while (s.cards.length) choose(s, s.cards[0].id === 'heim' ? 1 : 0);
    const j = s.minute < b.until ? nextJob(s, b) : null;
    if (!j && !(b.hedge === 'motor-mittags' && s.day >= 3 && s.minute < 780 && Math.max(...s.hedge) > 123)) { endDay(s); continue; }
    step(s, 0.05, j ? inputFor(s, j) : IDLE);
    if (![s.minute, s.money, s.peace, s.player.x].every(Number.isFinite) || s.money < 0 || s.can < 0 || s.can > CAN * 2 || !cellAt(s, 6, 6)) throw new Error('Ungültiger Zustand');
  }
  return s;
}
