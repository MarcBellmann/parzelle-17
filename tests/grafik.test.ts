import { describe, expect, test } from 'vitest';
import { PLANT_IDS, newGame } from '../src/sim';
import { LOOKS, person, plant } from '../src/game/figures';
import { greenhouse } from '../src/game/greenhouse';
import { Ground } from '../src/game/ground';
import { hedges } from '../src/game/hedges';
import { sun } from '../src/game/light';
import { neighbourCrop } from '../src/game/seasons';

const same = (a: Uint8ClampedArray, b: Uint8ClampedArray) => Buffer.compare(Buffer.from(a.buffer), Buffer.from(b.buffer)) === 0;
const filled = (d: Uint8ClampedArray) => d.some((v, i) => i % 4 === 3 && v > 0);

test('jede Pflanze sieht in jeder ihrer fünf Stufen anders aus', () => {
  for (const id of PLANT_IDS) { const all = [0, 1, 2, 3, 4].map(g => plant(id, g).d); for (const d of all) expect(filled(d), id).toBe(true); for (let g = 1; g < 5; g++) expect(same(all[g], all[g - 1]), `${id} ${g}`).toBe(false); }
});
test('ausgewachsene Pflanzen sind untereinander verschieden', () => { const seen = new Set(PLANT_IDS.map(id => Buffer.from(plant(id, 4).d.buffer).toString('base64'))); expect(seen.size).toBe(PLANT_IDS.length); });
test('durch das Gewächshaus sieht man hindurch, sein Rahmen ist fest', () => {
  for (const n of [2, 3]) { const d = greenhouse(n).d, a = Array.from({ length: d.length / 4 }, (_, i) => d[i * 4 + 3]), glass = a.filter(v => v > 0 && v < 180).length, solid = a.filter(v => v === 255).length; expect(glass).toBeGreaterThan(solid * 0.6); expect(solid).toBeGreaterThan(200); }
});
test('Figuren bewegen beim Laufen die Beine', () => { for (const l of Object.values(LOOKS)) for (const d of ['v', 'h', 's'] as const) expect(same(person(l, d, 1).d, person(l, d, 3).d)).toBe(false); });

describe('Boden', () => {
  test('stückweise nachgemalt gleicht er dem komplett neu gemalten', () => {
    const s = newGame(5), part = new Ground(); for (const c of s.cells) c.ground = 'wild'; part.update(s);
    for (const [i, g] of [[100, 'beet'], [101, 'weg'], [40, 'mulch'], [139, 'blumen'], [100, 'gras'], [60, 'beet']] as const) { s.cells[i].ground = g; expect(part.update(s)).toBe(true); }
    s.cells[60].wet = true; part.update(s);
    const whole = new Ground(); whole.update(s); expect(same(part.pix.d, whole.pix.d)).toBe(true);
  });
  test('ohne Änderung wird nichts gemalt', () => { const s = newGame(5), g = new Ground(); expect(g.update(s)).toBe(true); expect(g.update(s)).toBe(false); });
  test('ein neuer Monat färbt den Rasen um', () => { const s = newGame(5), g = new Ground(); g.update(s); const before = g.pix.d.slice(); s.day = 31; expect(g.update(s)).toBe(true); expect(same(before, g.pix.d)).toBe(false); });
});
test('für alle acht Monate gibt es dieselben Heckenstücke', () => { const keys = [...hedges(0).keys()]; for (let m = 1; m < 8; m++) expect([...hedges(m).keys()]).toEqual(keys); });
test('morgens fällt der Schatten nach Westen, abends nach Osten', () => { expect(sun(500).dx).toBeLessThan(0); expect(sun(1100).dx).toBeGreaterThan(0); });
test('bei den Nachbarn wächst es im Sommer, im März ist Horsts Beet leer', () => { expect(neighbourCrop(1, 'horst', 0)).toBeNull(); expect(neighbourCrop(19, 'horst', 0)).toEqual({ plant: 'kartoffel', stage: 4 }); expect(neighbourCrop(32, 'yildiz', 0)).toBeNull(); });
