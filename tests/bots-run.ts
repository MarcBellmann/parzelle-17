import { expect, test } from 'vitest';
import { BOTS, play } from '../src/sim/bots';
import { goalsMet } from '../src/sim/sim';
const N = 20;
const LIMITS: Record<string, [number, number]> = { 'sorgfältig': [0.85, 1], 'gemütlich': [0.7, 1], 'Faulpelz': [0, 0.05], 'nur Tomaten': [0, 0.05] };
export const seasons = (names: string[]) => test.each(names)('Saison: %s', name => {
  const t = performance.now(), games = Array.from({ length: N }, (_, i) => play(BOTS[name], i * 7919 + 1));
  const avg = (f: (g: (typeof games)[number]) => number) => (games.reduce((a, g) => a + f(g), 0) / N).toFixed(1);
  const rate = games.filter(g => g.over !== 'kuendigung').length / N, board = games.filter(g => g.over === 'vorstand').length / N;
  console.log(`${name.padEnd(16)} Pacht ${(rate * 100).toFixed(0).padStart(3)} % (Vorstand ${(board * 100).toFixed(0)} %) | Monatsziele ${avg(goalsMet)} | Vermerke ${avg(g => g.file)} | Frieden ${avg(g => g.peace)} | Geld ${avg(g => g.money)} € | Werkzeuge ${avg(g => g.owned.length)} | ${((performance.now() - t) / N).toFixed(0)} ms je Saison`);
  const [min, max] = LIMITS[name] ?? [0, 1];
  expect(rate).toBeGreaterThanOrEqual(min); expect(rate).toBeLessThanOrEqual(max);
}, 60000);
