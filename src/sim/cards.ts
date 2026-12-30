import { UPGRADES, type UpgradeId, type Weather } from './data';
import type { Report } from './state';

/** Eine Karte unterbricht das Spiel und verlangt eine Antwort. Sie enthält nur Daten, den Wortlaut kennt src/text. */
export type Offence = { type: 'hecke'; over: number } | { type: 'laerm' } | { type: 'feuer' };
export type Act = 'ok' | 'ja' | 'nein' | 'mulch' | 'wetter' | 'bier' | 'strauss' | 'wurst' | 'gemuese' | 'an' | UpgradeId;
/** Nur zum Lesen, die einzige Antwort ist 'ok'. */
type Info =
  | { id: 'tag1' | 'tag2' | 'tag3' | 'tag4' | 'eisheilige' | 'genehmigt' | 'heckeGut' | 'strauss' | 'wurst' | 'gemuese' | 'mulch' | 'bier' | 'schonGeredet' | 'yildizSchon' }
  | { id: 'antragLaeuft'; days: number } | { id: 'zettel'; cm: number } | { id: 'vermerk'; why: Offence; count: number } | { id: 'abmahnung'; why: Offence }
  | { id: 'feuerGeschichte' | 'yildiz'; day: number } | { id: 'etappe'; stage: number } | { id: 'wetter'; weather: Weather | null } | { id: 'feierabend'; report: Report };
type Question = { id: 'heim' | 'antrag' | 'grillen' } | { id: 'horst'; home?: boolean } | { id: 'feuer'; ban: boolean } | { id: 'werkbank'; money: number };
/** `off` markiert Antworten, die man sieht, aber gerade nicht wählen kann. */
export type Card = (Info | Question) & { acts: Act[]; off?: boolean[] };

export const info = (c: Info): Card => ({ ...c, acts: ['ok'] });
export const horstCard = (beer: boolean, flowers: boolean, home = false): Card => ({ id: 'horst', home, acts: ['mulch', 'wetter', ...(beer ? ['bier' as const] : []), ...(flowers ? ['strauss' as const] : [])] });
export const grillCard = (money: number): Card => ({ id: 'grillen', acts: [...(money >= 6 ? ['wurst' as const] : []), ...(money >= 2 ? ['gemuese' as const] : []), 'nein'] });
export const fireCard = (ban: boolean): Card => ({ id: 'feuer', ban, acts: ['an', 'nein'] });
export function workbenchCard(money: number, owned: readonly UpgradeId[]): Card {
  const left = UPGRADES.filter(u => !owned.includes(u.id));
  return { id: 'werkbank', money, acts: [...left.map(u => u.id), 'nein'], off: [...left.map(u => u.cost > money), false] };
}
