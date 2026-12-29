import { GOALS, GOALS_NEEDED, type Check } from '../sim/sim';
import { meters } from './names';
const NAMES: Record<Check['id'], string> = { ziele: `Monatsziele beim Gemüse, ${GOALS_NEEDED} von ${GOALS.length} sind Pflicht`, hecke: 'Hecke höchstens 1,25 m', abmahnung: 'Höchstens eine Abmahnung', frieden: 'Vereinsfrieden mindestens 50' };
export const checkName = (c: Check) => NAMES[c.id];
export const checkValue = (c: Check) => (c.id === 'hecke' ? meters(c.value) : String(c.value));
