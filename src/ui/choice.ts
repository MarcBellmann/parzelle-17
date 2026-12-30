import { BUILDS, PLANT_IDS, canMax, has, shears, type BuildId, type Command, type PlantId, type Shears, type Tool, type View } from '../sim';
import { BUILD_TEXT, PLANT_NAMES } from '../text/names';

/** Was man in der Hand hat: ein Werkzeug, eine Saatgutsorte oder ein Bauteil. Menüs und Favoriten nutzen dasselbe. */
export interface Choice { tool: Tool; plant?: PlantId; build?: BuildId; shears?: Shears }
/** Feste Plätze der Leiste, zugleich die Tasten 1 bis 4. */
export type Slot = 'werkzeug' | 'korb' | 'saat' | 'bauen';
export const SLOTS: Slot[] = ['werkzeug', 'korb', 'saat', 'bauen'];
export const slotOf = (t: Tool): Slot => (t === 'korb' || t === 'saat' || t === 'bauen' ? t : 'werkzeug');
/** Favoriten liegen auf den Tasten 5 bis 9. */
export const FAVORITES = 5;
export type Favorites = (Choice | null)[];
export const START_FAVORITES: Favorites = [{ tool: 'hacke' }, { tool: 'kanne' }, null, null, null];

export const currentChoice = (s: View): Choice => (s.tool === 'saat' ? { tool: 'saat', plant: s.seedKind } : s.tool === 'bauen' ? { tool: 'bauen', build: s.build } : s.tool === 'schere' ? { tool: 'schere', shears: shears(s) } : { tool: s.tool });
export const same = (a: Choice | null, b: Choice | null) => !!a && !!b && a.tool === b.tool && a.plant === b.plant && a.build === b.build && a.shears === b.shears;
/** Motorschere erst ab Tag 3, Akkuschere erst nach dem Kauf. */
export const available = (s: View, c: Choice) => (c.shears === 'motor' ? s.day >= 3 : c.shears === 'akku' ? has(s, 'akku') : true);
export const commands = (c: Choice): Command[] => [
  { do: 'werkzeug', tool: c.tool }, ...(c.plant ? [{ do: 'saatgut', plant: c.plant } as const] : []), ...(c.build ? [{ do: 'bauteil', build: c.build } as const] : []), ...(c.shears ? [{ do: 'schere', shears: c.shears } as const] : []),
];
const BUILD_ICONS: Record<BuildId, string> = { beet: 'beet', weg: 'platte', mulch: 'mulch', blumen: 'blumen', tonne: 'tonne', kompost: 'kiste', grill: 'grill', feuer: 'feuer', haus2: 'i-haus2', haus3: 'i-haus3', entfernen: 'entfernen' };
export function look(s: View, c: Choice): { name: string; icon: string } {
  if (c.plant) return { name: PLANT_NAMES[c.plant], icon: `${c.plant}-4` };
  if (c.build) return { name: BUILD_TEXT[c.build].name.replace('Gewächshaus', 'Glashaus'), icon: BUILD_ICONS[c.build] };
  if (c.shears) return { hand: { name: 'Heckenschere', icon: 'i-schere' }, motor: { name: 'Motorschere', icon: 'i-motor' }, akku: { name: 'Akkuschere', icon: 'i-akku' } }[c.shears];
  if (c.tool === 'kanne') return has(s, 'schlauch') ? { name: 'Schlauch', icon: 'i-schlauch' } : { name: `Gießen ${s.can}/${canMax(s)}`, icon: 'i-kanne' };
  return c.tool === 'korb' ? { name: s.basket ? `Korb, ${s.basket} €` : 'Ernten', icon: 'i-korb' } : { name: 'Hacke', icon: 'i-hacke' };
}
/** Prüft gespeicherte Favoriten. Unbekanntes wird ein leerer Platz. */
export function readFavorites(text: string | null): Favorites {
  const ok = (c: Choice | null) => !!c && (c.tool === 'saat' ? PLANT_IDS.includes(c.plant!) : c.tool === 'bauen' ? BUILDS.some(b => b.id === c.build) : c.tool === 'schere' ? ['hand', 'motor', 'akku'].includes(c.shears!) : ['hacke', 'kanne', 'korb'].includes(c.tool));
  try { const l = JSON.parse(text ?? '') as Favorites; if (Array.isArray(l)) return Array.from({ length: FAVORITES }, (_, i) => (ok(l[i] ?? null) ? l[i] : null)); } catch { /* noch keine oder beschädigt */ }
  return [...START_FAVORITES];
}
