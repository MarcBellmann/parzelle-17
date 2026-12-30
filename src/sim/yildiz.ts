/** Frau Yıldız auf ihrer Parzelle. Wo sie gerade werkelt, ergibt sich allein aus der Uhrzeit. */
import { PATH_Y, type Guest, type View } from './state';
import { GATE_X, PLOTS } from './world';

const LANE = PLOTS.yildiz.gate + 0.5, FRONT = 9.7;
/** Ihre Runde: am Beet entlang, den Gang hinauf zur Laube und zurück. */
const SPOTS = [[24.4, FRONT], [22.8, FRONT], [LANE, FRONT], [LANE, 6.6], [LANE, FRONT], [23.6, FRONT]] as const;
const STAY = 40, WALK = 5; // Spielminuten
export interface Person { x: number; y: number; dx: number; dy: number; moving: boolean }
export function yildizAt(s: View): Person | null {
  if (s.guests.some(g => g.who === 'yildiz')) return null; // sie ist bei dir
  const round = Math.floor(s.minute / STAY), t = s.minute % STAY, [ax, ay] = SPOTS[round % SPOTS.length], [bx, by] = SPOTS[(round + 1) % SPOTS.length], k = Math.max(0, (t - STAY + WALK) / WALK);
  if (k) return { x: ax + (bx - ax) * k, y: ay + (by - ay) * k, dx: bx - ax, dy: by - ay, moving: true };
  const px = s.player.x - ax, py = s.player.y - ay; // Besuch schaut sie an, sonst ihre Beete
  return { x: ax, y: ay, ...(s.player.x > 20 && Math.hypot(px, py) < 3 ? { dx: px, dy: py } : ax === LANE ? { dx: 1, dy: 0 } : { dx: 0, dy: -1 }), moving: false };
}
/** Der nächste Wegpunkt eines Gastes, solange er noch nicht in deinem Garten ist. */
export function wayIn(g: Guest): { x: number; y: number } | null {
  if (g.y <= 11.6 && g.x < 20) return null;
  if (g.y < PATH_Y - 0.1 && g.x > 20) return Math.abs(g.x - LANE) < 0.1 ? { x: LANE, y: PATH_Y } : { x: LANE, y: FRONT };
  return Math.abs(g.x - GATE_X - 0.5) > 0.7 ? { x: GATE_X + 0.5, y: PATH_Y } : { x: GATE_X + 0.5, y: 11.4 };
}
