/** Ein Zeitschritt: laufen, arbeiten, Horst, Uhr. */
import { action, interaction, walkable } from './actions';
import { endDay } from './day';
import { TRAMPLED, cellAt } from './garden';
import { moveHorst, warn } from './horst';
import { moveParty } from './party';
import { catchTime, closing, has, resting } from './queries';
import { seesPlayer } from './sight';
import { END, START, clamp, type State } from './state';

export interface Input { dx: number; dy: number; work: boolean; use: boolean; duck: boolean }
export const IDLE: Input = { dx: 0, dy: 0, work: false, use: false, duck: false };
export function step(s: State, rawDt: number, input: Input) {
  if (s.cards.length || s.over) { s.locked = true; s.noisy = false; s.player.moving = false; return; }
  const dt = clamp(rawDt, 0, 0.1), p = s.player; // Aussetzer dürfen nichts überspringen
  s.minute += (dt * (END - START)) / (s.tempo * 60);

  p.duck = input.duck;
  p.moving = !!(input.dx || input.dy);
  if (p.moving) {
    const len = Math.hypot(input.dx, input.dy), on = cellAt(s, Math.floor(p.x), Math.floor(p.y))?.ground;
    const v = ((p.duck ? 1.8 : on === 'weg' ? 5.2 : on === 'mulch' ? 4.7 : on === 'beet' || on === 'wild' ? 3.4 : 4) * dt) / len, r = 0.28;
    if (input.dx) { p.fx = Math.sign(input.dx); p.fy = 0; } else { p.fx = 0; p.fy = Math.sign(input.dy); }
    const free = (x: number, y: number) => walkable(s, x - r, y - r) && walkable(s, x + r, y - r) && walkable(s, x - r, y + r) && walkable(s, x + r, y + r);
    if (free(p.x + input.dx * v, p.y)) p.x += input.dx * v;
    if (free(p.x, p.y + input.dy * v)) p.y += input.dy * v;
  }

  const under = cellAt(s, Math.floor(p.x), Math.floor(p.y));
  if (under?.ground === 'beet' && !has(s, 'bretter')) under.trampled = Math.min(TRAMPLED, under.trampled + dt);

  s.noisy = false;
  if (!input.work && !input.use) s.locked = false;
  const a = s.locked ? null : input.use ? interaction(s) : input.work ? action(s) : null;
  if (!a) s.work = { key: '', t: 0 };
  else {
    if (s.work.key !== a.key) s.work = { key: a.key, t: 0 };
    s.work.t += dt;
    s.noisy = !!a.noisy;
    if (s.work.t >= a.time) { a.run(s); s.work = { key: '', t: 0 }; if (a.once) s.locked = true; }
  }

  const offence = s.noisy && resting(s) && !s.noiseCaught;
  if (offence) { s.noiseUntil = s.minute + 20; s.noiseX = p.x; s.noiseY = p.y; }
  moveParty(s, dt);
  moveHorst(s, dt);
  s.suspicion = offence && seesPlayer(s) ? s.suspicion + dt : Math.max(0, s.suspicion - dt);
  if (s.suspicion >= catchTime(s)) {
    s.suspicion = 0; s.noiseCaught = true; s.noiseUntil = 0;
    warn(s, { type: 'laerm' });
  }
  if (s.minute >= closing(s)) endDay(s);
}
