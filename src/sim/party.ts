/** Grillen und Lagerfeuer mit Gästen. */
import { END, PATH_Y, START, addPeace, clamp, type Party, type State } from './state';
import { BUILD, GATE_X } from './world';
import { wayIn, yildizAt } from './yildiz';

/** Plätze rund um Grill oder Feuer. */
export const seat = (p: Party, i: number) => ({ x: clamp(p.x + 0.5 + [-1.2, 1.2, 0.1][i], 6.4, 19.6), y: Math.max(p.x < 11 ? 4.4 : 1.4, p.y + [0.7, 0.8, -0.35][i]) });
export function startParty(s: State, kind: Party['kind'], until: number, horst: boolean) {
  const i = s.cells.map((c, i) => ({ c, i, d: Math.hypot(BUILD.x + (i % BUILD.w) + 0.5 - s.player.x, BUILD.y + Math.floor(i / BUILD.w) + 0.5 - s.player.y) })).filter(o => o.c.ground === kind).sort((a, b) => a.d - b.d)[0].i;
  s.party = { kind, x: BUILD.x + (i % BUILD.w), y: BUILD.y + Math.floor(i / BUILD.w), until, horst, warmth: 0 };
  const from = yildizAt(s) ?? { x: GATE_X + 0.5, y: PATH_Y };
  s.guests = [{ who: 'yildiz', x: from.x, y: from.y, moving: true }, { who: 'jonas', x: GATE_X + 1.1, y: PATH_Y, moving: true }];
}
export function moveParty(s: State, dt: number) {
  const p = s.party; if (!p) return;
  if (s.minute >= p.until) { s.party = null; s.guests = []; return; }
  s.guests.forEach((g, i) => {
    const to = wayIn(g) ?? seat(p, i + 1), dx = to.x - g.x, dy = to.y - g.y, d = Math.hypot(dx, dy);
    g.moving = d > 0.05; if (g.moving) { const k = Math.min(1, (2.4 * dt) / d); g.x += dx * k; g.y += dy * k; }
  });
  // Am Feuer zählt das Dabeisein: alle 20 Spielminuten in der Nähe ein Punkt
  if (p.kind === 'feuer' && Math.hypot(s.player.x - p.x - 0.5, s.player.y - p.y - 0.5) < 3) { const was = Math.floor(p.warmth / 20); p.warmth += (dt * (END - START)) / (s.tempo * 60); if (Math.floor(p.warmth / 20) > was) addPeace(s, 1); }
}
