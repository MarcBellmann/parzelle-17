/** Kacheln und Gewächshäuser vormerken. */
import { info } from './cards';
import { BUILDS, type BuildId } from './data';
import { cellAt, houseAt } from './garden';
import { fixed } from './queries';
import { BLOCKING, type State, type View } from './state';
import { inBuild } from './world';

/** Rückmeldung beim Vormerken. Leer heißt: hat geklappt. */
export type PlanNote = '' | 'ausserhalb' | 'gebraucht' | 'passtNicht' | 'besetzt' | 'bewachsen' | 'imHaus' | 'abgebaut';
export function houseProblem(s: View, x: number, y: number, size: number): PlanNote {
  for (let yy = y; yy < y + size; yy++) for (let xx = x; xx < x + size; xx++) {
    const n = cellAt(s, xx, yy);
    if (!n) return 'passtNicht';
    if (houseAt(s, xx, yy, false) || BLOCKING.includes(n.ground) || BLOCKING.includes(n.plan)) return 'besetzt';
  }
  return '';
}
/** Merkt eine Kachel vor (Mausklick). Gibt bei einem Hindernis den Grund zurück. */
export function planAt(s: State, x: number, y: number, id: BuildId): PlanNote {
  if (!inBuild(x, y)) return 'ausserhalb';
  const c = cellAt(s, x, y)!, h = houseAt(s, x, y, false);
  if (fixed(s, c)) return 'gebraucht';
  if (id === 'haus2' || id === 'haus3') {
    if (s.permit === 'keine') { s.cards.push({ id: 'antrag', acts: ['ja', 'nein'] }); return ''; }
    if (s.permit !== 'da') { s.cards.push(info({ id: 'antragLaeuft', days: Math.max(1, s.permit - s.day) })); return ''; }
    const size = id === 'haus2' ? 2 : 3;
    const problem = houseProblem(s, x, y, size);
    if (problem) return problem;
    s.houses.push({ x, y, size, built: false }); s.permit = 'keine'; return '';
  }
  if (id === 'entfernen') {
    if (h) { s.houses.splice(s.houses.indexOf(h), 1); if (h.built) s.money += Math.floor(BUILDS.find(b => b.id === `haus${h.size}`)!.cost / 2); else s.permit = 'da'; return h.built ? 'abgebaut' : ''; }
    if (c.plan) { c.plan = null; return ''; }
    if (c.plant) return 'bewachsen';
    if (c.ground !== 'gras') c.plan = 'gras';
    return '';
  }
  if (c.plant) return 'bewachsen';
  if (h && BLOCKING.includes(id)) return 'imHaus';
  c.plan = c.ground === id ? null : id;
  return '';
}
