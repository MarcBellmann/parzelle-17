/** Was Horst sehen kann. */
import { cellAt } from './garden';
import { horstBusy } from './queries';
import { VIEW, type View } from './state';
import { GATE_X, HEDGE, HEDGE_MAX, tileAt } from './world';

function blocksView(s: View, x: number, y: number) {
  const tx = Math.floor(x), ty = Math.floor(y), t = tileAt(tx, ty);
  if (cellAt(s, tx, ty)?.ground === 'kompost') return true;
  return t === 'zaun' || t === 'laube' || t === 'nachbarlaube' || (t === 'hecke' && s.hedge[tx - HEDGE.x] > HEDGE_MAX);
}
/** Wie weit reicht der Blick von Horst in diese Richtung? */
export function castRay(s: View, angle: number, max = VIEW.range) {
  for (let d = 0.1; d < max; d += 0.1) if (blocksView(s, s.horst.x + Math.cos(angle) * d, s.horst.y + Math.sin(angle) * d)) return d;
  return max;
}
export function sees(s: View, x: number, y: number) {
  if (horstBusy(s)) return false;
  const dx = x - s.horst.x, dy = y - s.horst.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  const off = Math.abs(Math.atan2(Math.sin(a - s.horst.angle), Math.cos(a - s.horst.angle)));
  return d <= VIEW.range && off <= VIEW.half && castRay(s, a, d) >= d;
}
export function hidden(s: View) { return s.player.duck && s.player.y >= HEDGE.y - 1 && s.player.y < HEDGE.y && Math.floor(s.player.x) !== GATE_X; }
export const seesPlayer = (s: View) => !hidden(s) && sees(s, s.player.x, s.player.y);
