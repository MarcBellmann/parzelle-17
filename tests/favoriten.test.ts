import { expect, test } from 'vitest';
import { newGame } from '../src/sim';
import { START_FAVORITES, available, readFavorites } from '../src/ui/choice';

test.each([null, '', '{', '{}', 'null'])('ohne brauchbare Favoriten %s gilt die Vorbelegung', t => { expect(readFavorites(t)).toEqual(START_FAVORITES); });
test('unbekannte Einträge werden leere Plätze, es bleiben immer fünf', () => {
  expect(readFavorites(JSON.stringify([{ tool: 'saat', plant: 'ananas' }, { tool: 'hand' }, { tool: 'saat', plant: 'tomate' }]))).toEqual([null, null, { tool: 'saat', plant: 'tomate' }, null, null]);
});
test('Motorschere ab Tag 3, Akkuschere nach dem Kauf', () => {
  const s = newGame(1), motor = { tool: 'schere', shears: 'motor' } as const, akku = { tool: 'schere', shears: 'akku' } as const;
  expect([available(s, motor), available(s, akku)]).toEqual([false, false]); s.day = 3; s.owned.push('akku'); expect([available(s, motor), available(s, akku)]).toEqual([true, true]);
});
