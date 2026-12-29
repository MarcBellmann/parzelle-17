/** Horsts Tageslauf, Kontrollen und Vermerke. */
import { info, type Offence } from './cards';
import { seat } from './party';
import { distracted, maxHedge } from './queries';
import { HOME, PATH_Y, addPeace, type State } from './state';
import { GATE_X, HEDGE_MAX } from './world';

const PLAN: { from: number; x: number; home?: boolean; check?: number }[] = [
  { from: 0, x: 0, home: true }, { from: 570, x: 22 }, { from: 610, x: 0, home: true }, { from: 660, x: GATE_X + 0.5, check: 1 },
  { from: 700, x: 0, home: true }, { from: 810, x: 22 }, { from: 850, x: 0, home: true }, { from: 960, x: 22 },
  { from: 1000, x: 0, home: true }, { from: 1050, x: GATE_X + 0.5, check: 2 }, { from: 1090, x: 0, home: true },
];
export function moveHorst(s: State, dt: number) {
  const h = s.horst;
  h.moving = false;
  if (distracted(s) && !s.party) return;
  const plan = PLAN.filter(p => p.from <= s.minute).at(-1)!, alarm = s.minute < s.noiseUntil;
  const goal = alarm ? { x: GATE_X + 0.5, y: PATH_Y } : plan.home ? HOME : { x: plan.x, y: PATH_Y };
  const mine = h.x > 5 && h.y < PATH_Y - 0.05, inGarden = !mine && h.y < PATH_Y - 0.05;
  let nx = goal.x, ny = goal.y;
  if (mine) { // zu Besuch oder auf dem Heimweg durch dein Tor
    if (s.party?.horst) ({ x: nx, y: ny } = h.y > 11.6 ? { x: GATE_X + 0.5, y: 11.4 } : seat(s.party, 0));
    else ({ x: nx, y: ny } = h.y < 11.3 || Math.abs(h.x - GATE_X - 0.5) > 0.1 ? { x: GATE_X + 0.5, y: 11.4 } : { x: GATE_X + 0.5, y: PATH_Y });
  }
  else if (inGarden) { nx = HOME.x; if (s.party?.horst) ny = PATH_Y; } // durch das eigene Tor
  else if (s.party?.horst) { nx = GATE_X + 0.5; ny = Math.abs(h.x - nx) > 0.05 ? PATH_Y : 11.4; }
  else if (goal.y < PATH_Y && Math.abs(h.x - HOME.x) > 0.05) { nx = HOME.x; ny = PATH_Y; }
  const dx = nx - h.x, dy = ny - h.y, d = Math.hypot(dx, dy), go = 2.2 * dt;
  if (d > 0.05) {
    const k = Math.min(1, go / d);
    h.x += dx * k; h.y += dy * k; h.moving = true; h.angle = Math.atan2(dy, dx);
    return;
  }
  if (s.party?.horst) { h.angle = Math.atan2(s.party.y + 0.5 - h.y, s.party.x + 0.5 - h.x); return; }
  h.angle = alarm ? Math.atan2(s.noiseY - h.y, s.noiseX - h.x) : -Math.PI / 2;
  if (!alarm && plan.check && s.day >= 3 && s.inspections < plan.check) { s.inspections = plan.check; inspect(s); }
}
export function inspect(s: State) {
  const bad = maxHedge(s) > HEDGE_MAX;
  if (bad && s.note === null) { s.note = s.day; s.cards.push(info({ id: 'zettel', cm: maxHedge(s) })); }
  else if (bad && s.day - s.note! >= 3) { s.note = s.day; warn(s, { type: 'hecke', over: maxHedge(s) - HEDGE_MAX }); }
  else if (!bad && s.note !== null) { s.note = null; addPeace(s, 5); s.cards.push(info({ id: 'heckeGut' })); }
}
export function warn(s: State, why: Offence) { s.file++; addPeace(s, -6);
  if (s.file % 3 === 0) { s.warnings++; s.cards.push(info({ id: 'abmahnung', why })); } else s.cards.push(info({ id: 'vermerk', why, count: s.file }));
 }
