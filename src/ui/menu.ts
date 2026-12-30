import { BUILDS, PLANTS, PLANT_IDS, buildCost, has, shears, timing, type BuildId, type PlantId, type View } from '../sim';
import { BUILD_TEXT, PLANT_NAMES, dateName } from '../text/names';
import { available, look, type Choice, type Slot } from './choice';

export type Tab = 'gemuese' | 'blumen';
export interface Menu { slot: Slot; tab: Tab }
export interface Entry { key: string; name: string; note: string; icon: string; info: string; group: string; active: boolean; off?: boolean; choice: Choice }
export const hasMenu = (slot: Slot) => slot !== 'korb';
const BUILD_GROUPS: { name: string; ids: BuildId[] }[] = [
  { name: 'Boden', ids: ['beet', 'weg', 'mulch', 'blumen'] }, { name: 'Gemütlich', ids: ['grill', 'feuer'] }, { name: 'Nützlich', ids: ['tonne', 'kompost'] },
  { name: 'Gewächshaus', ids: ['haus2', 'haus3'] }, { name: 'Abreißen', ids: ['entfernen'] },
];
/** Inhalt eines Untermenüs. Tastatur und Maus nutzen dieselbe Liste. */
export const entries = (s: View, m: Menu): Entry[] => (m.slot === 'werkzeug' ? toolEntries(s) : m.slot === 'bauen' ? buildEntries(s) : seedEntries(s, m.tab));

function toolEntries(s: View): Entry[] {
  const list: { key: string; choice: Choice; note: string; info: string; group: string }[] = [
    { key: '1', choice: { tool: 'hacke' }, note: '', info: 'Beete roden, Boden lockern, Unkraut jäten und Geplantes bauen.', group: 'Beet' },
    { key: '2', choice: { tool: 'kanne' }, note: '', info: has(s, 'schlauch') ? 'Gießt drei Beete auf einmal.' : 'Gießt ein Beet. Nachfüllen an der Tonne.', group: 'Beet' },
    { key: '3', choice: { tool: 'schere', shears: 'hand' }, note: 'leise', info: 'Vier Sekunden je Heckenstück. Stört niemanden.', group: 'Hecke' },
    { key: '4', choice: { tool: 'schere', shears: 'motor' }, note: 'laut', info: 'Eine Sekunde je Heckenstück. Nicht in der Mittagsruhe von 13 bis 15 Uhr.', group: 'Hecke' },
    { key: '5', choice: { tool: 'schere', shears: 'akku' }, note: 'leise', info: 'Eineinhalb Sekunden je Heckenstück, und niemand hört dich.', group: 'Hecke' },
  ];
  return list.filter(e => available(s, e.choice)).map(e => ({ ...e, ...look(s, e.choice), active: s.tool === e.choice.tool && (!e.choice.shears || e.choice.shears === shears(s)) }));
}
function buildEntries(s: View): Entry[] {
  return BUILD_GROUPS.flatMap(g => g.ids.map(id => ({ g: g.name, b: BUILDS.find(b => b.id === id)! }))).map(({ g, b }, i) => {
    const cost = buildCost(s, b.id);
    return { key: b.id === 'entfernen' ? '0' : i < 9 ? String(i + 1) : '', name: BUILD_TEXT[b.id].name.replace('Gewächshaus ', ''), note: cost ? `${cost} €` : b.cost ? 'geschenkt' : '', icon: look(s, { tool: 'bauen', build: b.id }).icon, info: BUILD_TEXT[b.id].info, group: g, active: s.build === b.id, off: cost > s.money, choice: { tool: 'bauen', build: b.id } };
  });
}
/** Was jetzt passt, steht vorn und hat eine Zifferntaste. */
function seedEntries(s: View, tab: Tab): Entry[] {
  const rank = (id: PlantId) => (timing(id, s.day, false) === 'gut' ? 0 : timing(id, s.day, true) === 'gut' ? 1 : 2);
  let n = 0;
  return PLANT_IDS.filter(id => !!PLANTS[id].flower === (tab === 'blumen')).sort((a, b) => rank(a) - rank(b)).map(id => {
    const p = PLANTS[id], r = rank(id), early = timing(id, s.day, false) === 'früh', next = p.sow.find(([a]) => a > s.day)?.[0];
    return { key: r < 2 && n < 9 ? String(++n) : '', name: PLANT_NAMES[id], note: `${p.cost} €`, icon: `${id}-4`, group: ['Passt jetzt', 'Nur im Gewächshaus', 'Falsche Zeit'][r], active: s.seedKind === id, off: r === 2,
      info: `${r === 2 ? (early && next ? `Erst ab ${dateName(next)}. ` : 'Für dieses Jahr zu spät. ') : ''}${p.flower ? 'Blüht' : 'Reif'} nach ${p.ripe} ${p.ripe === 1 ? 'Woche' : 'Wochen'}.${p.again && !p.flower ? ' Trägt mehrmals.' : ''}${p.shade ? ' Verträgt Schatten.' : ''}${p.frost ? ' Verträgt keinen Frost.' : ''}`, choice: { tool: 'saat', plant: id } };
  });
}
