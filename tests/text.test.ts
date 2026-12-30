import { expect, test } from 'vitest';
import { fireCard, grillCard, horstCard, info, workbenchCard, type Card } from '../src/sim/cards';
import { BUILDS, PLANT_IDS, UPGRADES, checks, newGame } from '../src/sim';
import { cardText } from '../src/text/cards';
import { BUILD_TEXT, PLANT_NAMES, UPGRADE_TEXT, dateName, meters } from '../src/text/names';

const report = { day: 4, month: 0, sold: 3, weather: 'frost', frozen: 1, dried: 0, weeds: 0, ripe: 2, praise: 1, area: 5, goalMet: true, checks: checks(newGame(1)), tomorrow: 'regen' } as const;
const CARDS: Card[] = [
  ...(['tag1', 'tag2', 'tag3', 'tag4', 'eisheilige', 'genehmigt', 'heckeGut', 'strauss', 'wurst', 'gemuese', 'mulch', 'bier', 'schonGeredet', 'yildizSchon'] as const).map(id => info({ id })),
  { id: 'heim', acts: ['ja', 'nein'] }, { id: 'antrag', acts: ['ja', 'nein'] }, horstCard(true, true), horstCard(false, false), horstCard(true, true, true), ...Array.from({ length: 32 }, (_, d) => info({ id: 'yildiz', day: d + 1 })), grillCard(0), grillCard(9), fireCard(true), fireCard(false), workbenchCard(50, []), workbenchCard(0, UPGRADES.map(u => u.id)),
  info({ id: 'antragLaeuft', days: 1 }), info({ id: 'zettel', cm: 137 }), ...(['laerm', 'feuer'] as const).map(type => info({ id: 'vermerk', why: { type }, count: 2 })), info({ id: 'abmahnung', why: { type: 'hecke', over: 12 } }),
  ...[0, 1, 2, 3, 31].map(day => info({ id: 'feuerGeschichte', day })), ...[0, 1, 2, 3, 4, 5].map(stage => info({ id: 'etappe', stage })), info({ id: 'wetter', weather: null }), info({ id: 'feierabend', report: { ...report, checks: [...report.checks] } }),
];
test.each(CARDS.map(c => [c.id, c] as const))('Karte %s: vollständiger Text, eine Beschriftung je Antwort', (_, c) => {
  const p = cardText(c);
  expect(p.choices).toHaveLength(c.acts.length); expect(new Set(p.choices).size).toBe(p.choices.length);
  for (const t of [p.from, p.title, p.text, ...p.choices]) { expect(t.trim()).not.toBe(''); expect(t).not.toMatch(/undefined|NaN|\[object/); }
});
test('Zahlen aus den Regeln stehen im Text', () => {
  expect(cardText(info({ id: 'zettel', cm: 137 })).text).toContain('1,37 m'); expect(cardText(info({ id: 'abmahnung', why: { type: 'hecke', over: 12 } })).text).toContain('12 cm');
  expect(cardText(info({ id: 'feierabend', report: { ...report, checks: null } })).text).toBe('Verkauf am Gartentor: 3 €.\nNachts hat es gefroren.\nErfrorene Pflanzen: 1. Der Baumarkt freut sich auf dich.\nNeu erntereif: 2.\nDeine Blumen werden vom Weg aus bewundert (+1 Frieden).\nGemüse: 5 Felder. Ziel im März: 4, geschafft.\n\nMorgen: Regen.');
  expect(meters(105)).toBe('1,05 m'); expect(dateName(10)).toBe('2. Woche im Mai');
});
test('alles in den Daten hat einen Namen', () => { for (const id of PLANT_IDS) expect(PLANT_NAMES[id]).toBeTruthy(); for (const { id } of BUILDS) expect(BUILD_TEXT[id].name).toBeTruthy(); for (const { id } of UPGRADES) expect(UPGRADE_TEXT[id].info).toBeTruthy(); });
