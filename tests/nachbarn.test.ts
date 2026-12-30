import { describe, expect, test } from 'vitest';
import { GATE_X, PLOTS, choose, interaction, load, newGame, step, tileAt, yildizAt, type State } from '../src/sim';
import { endDay } from '../src/sim/day';
import { startParty } from '../src/sim/party';
import { IDLE } from '../src/sim/step';
import { cellIndex } from '../src/sim/world';

const fresh = () => { const s = newGame(5); s.cards = []; return s; };
/** Läuft wirklich, mit denselben Hindernissen wie im Spiel. */
const walk = (s: State, x: number, y: number) => { for (let i = 0; i < 600; i++) { const dx = x - s.player.x, dy = y - s.player.y; if (Math.hypot(dx, dy) < 0.15) return true; step(s, 0.03, { ...IDLE, dx: Math.abs(dx) > 0.07 ? Math.sign(dx) : 0, dy: Math.abs(dy) > 0.07 ? Math.sign(dy) : 0 }); } return false; };
const out = (s: State) => { expect(walk(s, GATE_X + 0.5, 13.6)).toBe(true); };

describe('Besuch bei den Nachbarn', () => {
  test.each(['horst', 'yildiz'] as const)('durch das Tor zu %s und zurück', who => {
    const s = fresh(), gate = PLOTS[who].gate + 0.5; out(s);
    expect(walk(s, gate, 13.6)).toBe(true); expect(walk(s, gate, 9.5)).toBe(true); expect(walk(s, gate, 13.6)).toBe(true); expect(walk(s, GATE_X + 0.5, 11.4)).toBe(true);
  });
  test('neben dem Tor bleibt die Hecke dicht, Beete und Lauben sind tabu', () => {
    const s = fresh(); out(s); walk(s, 6.5, 13.6); expect(walk(s, 6.5, 11)).toBe(false);
    s.player.x = 1.5; s.player.y = 13.6; expect(walk(s, 1.5, 11)).toBe(false);
    s.player.x = 2.5; s.player.y = 9.5; expect(walk(s, 2.5, 6.5)).toBe(false); expect(tileAt(2, 2)).toBe('nachbarlaube');
  });
  test('Frau Yıldız gibt einmal am Tag einen Tipp, das hebt den Frieden', () => {
    const s = fresh(), y = yildizAt(s)!; Object.assign(s.player, { x: y.x - 1, y: y.y + 1 }); const talk = interaction(s)!;
    expect(talk.what).toEqual({ do: 'reden', who: 'yildiz' }); talk.run(s); expect(s.cards[0].id).toBe('yildiz'); expect(s.peace).toBe(52); choose(s, 0);
    interaction(s)!.run(s); expect(s.cards[0].id).toBe('yildizSchon'); expect(s.peace).toBe(52); s.cards = []; endDay(s); expect(s.visited).toBe(false);
  });
  test('über die Hecke hinweg drängt sie sich nicht vor', () => { const s = fresh(); Object.assign(s.player, { x: 19.5, y: 9.7 }); for (s.minute = 480; s.minute < 1200; s.minute += 5) expect(interaction(s)?.key).not.toBe('yildiz'); });
  test('sie steht nie in Beet, Hecke oder Laube', () => { const s = fresh(); for (s.minute = 480; s.minute < 1320; s.minute++) { const y = yildizAt(s)!; expect(tileAt(Math.floor(y.x), Math.floor(y.y))).toBe('nachbar'); } });
  test('zum Grillen kommt sie durch die Tore herüber', () => {
    const s = fresh(); s.cells[cellIndex(15, 7)].ground = 'grill'; startParty(s, 'grill', s.minute + 120, false); expect(yildizAt(s)).toBeNull();
    for (let i = 0; i < 400; i++) { step(s, 0.05, IDLE); const g = s.guests[0]; expect(['nachbar', 'nachbartor', 'weg', 'tor', 'bau']).toContain(tileAt(Math.floor(g.x), Math.floor(g.y))); }
    expect(Math.hypot(s.guests[0].x - 15.5, s.guests[0].y - 7.5)).toBeLessThan(2);
  });
  test('ein Spielstand von vor den Besuchen lädt weiter', () => { const s = JSON.parse(JSON.stringify(newGame(5))); delete s.visited; expect(load(JSON.stringify(s))?.visited).toBe(false); });
});
