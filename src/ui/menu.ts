import { BUILDS, PLANTS, PLANT_IDS, type BuildId, type PlantId, type Tool } from '../sim/data';
import { timing } from '../sim/garden';
import { buildCost, has, shears, type Command, type State } from '../sim/sim';
import { BUILD_TEXT, PLANT_NAMES, dateName } from '../text/names';

export type Tab = 'gemuese' | 'blumen';
export interface Menu { tool: Tool; tab: Tab }
export interface Entry { key: string; name: string; note: string; icon: string; info: string; group: string; active: boolean; off?: boolean; command: Command }
export const hasMenu = (s: State, t: Tool) => t === 'saat' || t === 'bauen' || (t === 'schere' && s.day >= 3);
/** Reihenfolge in der Leiste, zugleich die Zifferntasten. */
export const TOOLS: Tool[] = ['hacke', 'kanne', 'saat', 'schere', 'korb', 'hand', 'bauen'];
const BUILD_GROUPS: { name: string; ids: BuildId[] }[] = [
  { name: 'Boden', ids: ['beet', 'weg', 'blumen'] }, { name: 'Gemütlich', ids: ['grill', 'feuer'] }, { name: 'Nützlich', ids: ['tonne', 'kompost'] },
  { name: 'Gewächshaus', ids: ['haus2', 'haus3'] }, { name: 'Abreißen', ids: ['entfernen'] },
];
const BUILD_ICONS: Record<BuildId, string> = { beet: 'beet', weg: 'platte', blumen: 'blumen', tonne: 'tonne', kompost: 'kiste', grill: 'grill', feuer: 'feuer', haus2: 'haus2', haus3: 'haus3', entfernen: 'entfernen' };

/** Inhalt eines Untermenüs. Tastatur und Maus nutzen dieselbe Liste. */
export const entries = (s: State, m: Menu): Entry[] => (m.tool === 'schere' ? shearEntries(s) : m.tool === 'bauen' ? buildEntries(s) : seedEntries(s, m.tab));

function shearEntries(s: State): Entry[] {
  const now = shears(s);
  return [
    { key: '1', name: 'Handschere', note: 'leise', icon: 'i-schere', info: 'Vier Sekunden je Heckenstück. Stört niemanden.', group: '', active: now === 'hand', command: { do: 'schere', shears: 'hand' } },
    { key: '2', name: 'Motorschere', note: 'laut', icon: 'i-motor', info: 'Eine Sekunde je Heckenstück. Nicht in der Mittagsruhe von 13 bis 15 Uhr.', group: '', active: now === 'motor', command: { do: 'schere', shears: 'motor' } },
    ...(has(s, 'akku') ? [{ key: '3', name: 'Akkuschere', note: 'leise', icon: 'i-akku', info: 'Eineinhalb Sekunden je Heckenstück, und niemand hört dich.', group: '', active: now === 'akku', command: { do: 'schere', shears: 'akku' } } satisfies Entry] : []),
  ];
}
function buildEntries(s: State): Entry[] {
  return BUILD_GROUPS.flatMap(g => g.ids.map(id => ({ g: g.name, b: BUILDS.find(b => b.id === id)! }))).map(({ g, b }, i) => {
    const cost = buildCost(s, b.id);
    return { key: String((i + 1) % 10), name: BUILD_TEXT[b.id].name.replace('Gewächshaus ', ''), note: cost ? `${cost} €` : b.cost ? 'geschenkt' : '', icon: BUILD_ICONS[b.id], info: BUILD_TEXT[b.id].info, group: g, active: s.build === b.id, off: cost > s.money, command: { do: 'bauteil', build: b.id } };
  });
}
/** Was jetzt passt, steht vorn und hat eine Zifferntaste. */
function seedEntries(s: State, tab: Tab): Entry[] {
  const rank = (id: PlantId) => (timing(id, s.day, false) === 'gut' ? 0 : timing(id, s.day, true) === 'gut' ? 1 : 2);
  let n = 0;
  return PLANT_IDS.filter(id => !!PLANTS[id].flower === (tab === 'blumen')).sort((a, b) => rank(a) - rank(b)).map(id => {
    const p = PLANTS[id], r = rank(id), early = timing(id, s.day, false) === 'früh', next = p.sow.find(([a]) => a > s.day)?.[0];
    return { key: r < 2 && n < 9 ? String(++n) : '', name: PLANT_NAMES[id], note: `${p.cost} €`, icon: `${id}2`, group: ['Passt jetzt', 'Nur im Gewächshaus', 'Falsche Zeit'][r], active: s.seedKind === id, off: r === 2,
      info: `${r === 2 ? (early && next ? `Erst ab ${dateName(next)}. ` : 'Für dieses Jahr zu spät. ') : ''}${p.flower ? 'Blüht' : 'Reif'} nach ${p.ripe} ${p.ripe === 1 ? 'Woche' : 'Wochen'}.${p.again && !p.flower ? ' Trägt mehrmals.' : ''}${p.shade ? ' Verträgt Schatten.' : ''}${p.frost ? ' Verträgt keinen Frost.' : ''}`, command: { do: 'saatgut', plant: id } };
  });
}
