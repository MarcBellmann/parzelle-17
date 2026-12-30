/** Feierabend und die Nacht. */
import { info } from './cards';
import { rainedOn, blooming, monthOf, night } from './garden';
import { inspect } from './horst';
import { canMax, checks, cropArea, has } from './queries';
import { DAYS, GIFT, GOALS, HOME, STAGES, START, addPeace, random, type Report, type State } from './state';
import { cellPos } from './world';

/** Zentimeter je Woche, März bis Oktober. Im Mai und Juni treibt eine Hecke am stärksten, Regen legt noch einen drauf. */
const HEDGE_GROWTH = [1, 2, 3, 3, 2, 2, 1, 1];
export function endDay(s: State) {
  const w = s.weather[s.day - 1], sold = Math.round(s.basket * (has(s, 'kasse') ? 1.15 : 1)), honey = has(s, 'bienen') ? 4 : 0;
  s.cards = [];
  if (s.day >= 3 && s.inspections < 2) { s.inspections = 2; inspect(s); } // Horst misst auch, wenn du schon weg bist
  const letters = s.cards;
  const month = monthOf(s.day), area = cropArea(s);
  if (month < GOALS.length) s.best[month] = Math.max(s.best[month], area);
  const blooms = s.cells.filter(blooming).length, praise = Math.min(3, Math.ceil(blooms / 3));
  const { frozen, dried, weeds, ripe } = night(s, w, () => random(s));
  s.money += sold + honey; s.basket = 0;
  if (blooms) addPeace(s, praise);
  if (has(s, 'bank')) addPeace(s, 1);
  while (s.stage < STAGES.length && area >= STAGES[s.stage]) { // Etappen belohnen den kleinen Anfang
    s.money += GIFT[s.stage]; addPeace(s, 2);
    if (s.stage === 0) s.free.push('grill');
    if (s.stage === 2) s.free.push('feuer');
    letters.push(info({ id: 'etappe', stage: s.stage++ }));
  }
  const report: Report = { day: s.day, month, sold, honey, bench: has(s, 'bank'), weather: w, frozen, dried, weeds, ripe, praise: blooms ? praise : 0, area, goalMet: s.best[month] >= GOALS[month], checks: s.day % 4 === 0 && s.day < DAYS ? checks(s) : null, tomorrow: s.weather[s.day] };
  s.hedge = s.hedge.map(h => (h ? h + HEDGE_GROWTH[month] + (w === 'regen' && random(s) < 0.6 ? 1 : 0) : 0));
  if (s.day >= DAYS) {
    const ok = checks(s), missed = ok.filter(c => !c.ok).length;
    s.over = !ok[0].ok || missed > (s.peace >= 70 ? 2 : 1) ? 'kuendigung' : missed === 0 && s.file === 0 && s.peace >= 80 ? 'vorstand' : 'pacht';
    s.cards = letters;
    return;
  }
  s.cards = [info({ id: 'feierabend', report }), ...letters];
  s.day++;
  if (s.day === 2) s.cards.push(info({ id: 'tag2' }));
  if (s.day === 3) s.cards.push(info({ id: 'tag3' }));
  if (s.day === 4) s.cards.push(info({ id: 'tag4' }));
  if (s.day === 9) s.cards.push(info({ id: 'eisheilige' }));
  if (typeof s.permit === 'number' && s.day >= s.permit) { s.permit = 'da'; s.cards.push(info({ id: 'genehmigt' })); }
  Object.assign(s, { minute: START, can: canMax(s), suspicion: 0, distractedUntil: 0, noiseUntil: 0, chatted: false, visited: false, party: null, guests: [], grilled: false, noiseCaught: false, inspections: 0, noisy: false, locked: true });
  s.cells.forEach((c, i) => { const { x, y } = cellPos(i); if (c.plant && rainedOn(s, x, y)) c.wet = true; }); // Regen gießt schon morgens
  if (has(s, 'computer')) for (const c of s.cells) if (c.plant) c.wet = true;
  s.player = { x: 12.5, y: 11.4, fx: 0, fy: -1, duck: false, moving: false };
  s.horst = { ...HOME, angle: -Math.PI / 2, moving: false };
}
