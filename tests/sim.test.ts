import { describe, expect, test } from 'vitest';
import { GOALS, TREE, catchTime, nextUpgrades, PLANTS, PLANT_IDS, action, castRay, checks, choose, command, cropArea, factors, goalsMet, hidden, interaction, load, maxHedge, newGame, planAt, seedCost, shaded, step, target, timing, type PlantId, type State, type UpgradeId } from '../src/sim';
import { fireCard, grillCard, horstCard, workbenchCard } from '../src/sim/cards';
import { isWet } from '../src/sim/garden';
import { endDay } from '../src/sim/day';
import { sees } from '../src/sim/sight';
import { CAN } from '../src/sim/state';
import { IDLE } from '../src/sim/step';
import { cellIndex } from '../src/sim/world';

const fresh = (day = 1) => { const s = newGame(5); s.day = day; s.cards = []; return s; };
const run = (s: State, sec: number, input = {}) => { for (let t = 0; t < sec - 1e-9; t += 0.05) step(s, 0.05, { ...IDLE, ...input }); };
/** Stellt die Figur direkt unter die Kachel, Blick nach oben. */
const face = (s: State, x: number, y: number) => Object.assign(s.player, { x: x + 0.5, y: y + 1.2, fx: 0, fy: -1 });
const cell = (s: State, x: number, y: number) => s.cells[cellIndex(x, y)];
const sow = (s: State, x: number, y: number, plant: PlantId) => Object.assign(cell(s, x, y), { ground: 'beet', plant, age: 0 });
const low = (s: State) => { s.hedge = s.hedge.map(h => (h ? 115 : 0)); };

describe('Zeit', () => {
  test.each([[5, 144], [8, 90], [12, 60]])('Tempo %i Minuten: eine echte Minute sind %i Spielminuten', (tempo, want) => {
    const s = fresh(); s.tempo = tempo; run(s, 60); expect(s.minute - 480).toBeCloseTo(want, 0);
  });
  test('Karten halten die Uhr an', () => { const s = newGame(1); run(s, 5); expect(s.minute).toBe(480); });
  test('ein langer Aussetzer springt nicht', () => { const s = fresh(); step(s, 60, IDLE); expect(s.minute).toBeLessThan(481); });
  test('um 20 Uhr endet der Tag ohne Strafe', () => { const s = fresh(); s.minute = 1199.99; run(s, 0.1); expect(s.day).toBe(2); expect(s.peace).toBe(50); });
});

describe('Garten', () => {
  test('roden, säen, gießen', () => {
    const s = fresh(); face(s, 9, 8); const c = cell(s, 9, 8);
    run(s, 2.1, { work: true }); expect(c.ground).toBe('beet');
    command(s, { do: 'werkzeug', tool: 'saat' }); run(s, 0.65, { work: true }); expect(c.plant).toBe('radieschen'); expect(s.money).toBe(29);
    command(s, { do: 'werkzeug', tool: 'kanne' }); run(s, 0.4, { work: true }); expect(c.wet).toBe(true); expect(s.can).toBe(CAN - 1);
  });
  test('Ernte bringt Geld, die Fläche zählt noch zwei Tage', () => {
    const s = fresh(); s.weather.fill('mild'); const c = sow(s, 9, 6, 'radieschen'); c.age = 4; face(s, 9, 6); command(s, { do: 'werkzeug', tool: 'korb' }); run(s, 0.45, { work: true });
    expect(s.basket).toBe(3); expect(cropArea(s)).toBe(1); s.day = 3; expect(cropArea(s)).toBe(1); s.day = 4; expect(cropArea(s)).toBe(0);
  });
  test('Tomaten tragen mehrmals', () => {
    const s = fresh(20); const c = sow(s, 9, 6, 'tomate'); c.age = 10; face(s, 9, 6); command(s, { do: 'werkzeug', tool: 'korb' }); run(s, 0.45, { work: true });
    expect(c.plant).toBe('tomate'); expect(c.age).toBe(8);
  });
  test('Ernten jätet auch', () => { const s = fresh(); const c = sow(s, 9, 6, 'salat'); c.weed = true; face(s, 9, 6); s.tool = 'korb'; run(s, 0.85, { work: true }); expect(c).toMatchObject({ weed: false, plant: 'salat' }); });
  test('bei Regen ist im Freien schon gegossen, im Gewächshaus nicht', () => {
    const s = fresh(4); s.weather.fill('mild'); s.weather[4] = 'regen'; s.houses.push({ x: 14, y: 5, size: 2, built: true }); const out = sow(s, 9, 6, 'salat'), house = sow(s, 14, 6, 'salat'); endDay(s); s.cards = [];
    expect([out.wet, house.wet]).toEqual([true, false]); s.tool = 'kanne'; face(s, 9, 6); expect(action(s)).toBeNull(); face(s, 14, 6); expect(action(s)?.what).toEqual({ do: 'giessen' });
    s.tool = 'saat'; face(s, 11, 6); run(s, 0.05); run(s, 0.65, { work: true }); expect(cell(s, 11, 6)).toMatchObject({ plant: 'radieschen', wet: true });
  });
  test('drei trockene Tage töten, zwei nicht', () => {
    const s = fresh(); s.weather.fill('mild'); const c = sow(s, 9, 6, 'moehre');
    endDay(s); endDay(s); expect(c.plant).toBe('moehre'); endDay(s); expect(c.plant).toBeNull();
  });
  test('ohne Geld sind Radieschen gratis, Tomaten nicht', () => {
    const s = fresh(); s.money = 0; face(s, 9, 6); command(s, { do: 'werkzeug', tool: 'saat' });
    expect(seedCost(s, 'radieschen')).toBe(0); expect(action(s)).not.toBeNull(); s.seedKind = 'tomate'; expect(action(s)).toBeNull();
  });
});

describe('Wann', () => {
  test('Aussaatfenster', () => {
    expect(timing('tomate', 8, false)).toBe('früh'); expect(timing('tomate', 8, true)).toBe('gut'); expect(timing('tomate', 12, false)).toBe('gut');
    expect(timing('tomate', 20, false)).toBe('spät'); expect(timing('spinat', 15, false)).toBe('früh'); expect(timing('spinat', 22, false)).toBe('gut');
  });
  test('falsche Zeit halbiert das Wachstum', () => { const s = fresh(20); s.weather.fill('mild'); const c = sow(s, 9, 6, 'zwiebel'); c.badTime = true; endDay(s); expect(c.age).toBeCloseTo(0.5); });
  test('Eisheilige: Frost an Tag 10 in jeder Partie, danach bis Oktober keiner', () => {
    for (let i = 0; i < 50; i++) { const w = newGame(i * 97).weather; expect(w).toHaveLength(32); expect(w[9]).toBe('frost'); expect(w.slice(10, 28)).not.toContain('frost'); }
  });
  test('Frost trifft Tomaten im Freien, nicht im Gewächshaus, nicht Möhren', () => {
    const s = fresh(10); s.houses.push({ x: 9, y: 4, size: 2, built: true }); const a = sow(s, 9, 5, 'tomate'), b = sow(s, 14, 6, 'tomate'), c = sow(s, 16, 6, 'moehre');
    endDay(s); expect([a.plant, b.plant, c.plant]).toEqual(['tomate', null, 'moehre']);
  });
  test.each(PLANT_IDS)('%s: Daten sind schlüssig und die Pflanze kann reif werden', id => {
    const p = PLANTS[id]; expect(p.sow[0][0] + p.ripe).toBeLessThanOrEqual(32); if (!p.flower) expect(p.price).toBeGreaterThan(0);
    expect(p.good.filter(g => p.bad.includes(g) || g === id)).toEqual([]); for (const [a, b] of p.sow) { expect(a).toBeLessThanOrEqual(b); if (p.frost) expect(a).toBeGreaterThan(10); }
    for (const b of p.bad) expect(PLANTS[b].good).not.toContain(id);
  });
});

describe('Wo', () => {
  const has = (s: State, x: number, y: number, id: PlantId) => factors(s, x, y, id).map(f => f.id);
  test('Hecke wirft Schatten, eine hohe weiter', () => {
    const s = fresh(); expect(shaded(s, 15, 11)).toBe(true); expect(shaded(s, 15, 10)).toBe(true); expect(shaded(s, 15, 9)).toBe(false); low(s); expect(shaded(s, 15, 10)).toBe(false);
    expect(has(s, 15, 11, 'moehre')).toContain('schatten'); expect(has(s, 15, 11, 'salat')).not.toContain('schatten');
  });
  test('Nachbarn, Fruchtfolge, Kompost, Bienen', () => {
    const s = fresh(12); sow(s, 9, 6, 'zwiebel'); expect(has(s, 10, 6, 'moehre')).toContain('guterNachbar'); expect(has(s, 10, 6, 'bohne')).toContain('schlechterNachbar');
    cell(s, 14, 8).last = 'kartoffel'; expect(has(s, 14, 8, 'tomate')).toContain('familie');
    cell(s, 16, 8).ground = 'kompost'; cell(s, 17, 8).ground = 'blumen'; expect(has(s, 14, 8, 'zucchini')).toEqual(expect.arrayContaining(['kompost', 'bienen'])); expect(has(s, 14, 8, 'moehre')).not.toContain('bienen');
  });
  test('Trampeln macht den Boden fest, Hacken lockert ihn', () => {
    const s = fresh(); Object.assign(s.player, { x: 10.5, y: 6.5 }); run(s, 4.1); expect(cell(s, 10, 6).trampled).toBe(4); face(s, 10, 6); run(s, 0.9, { work: true }); expect(cell(s, 10, 6).trampled).toBe(0);
  });
  test('Auf dem Weg geht es schneller', () => {
    const go = (g: 'weg' | 'mulch' | 'gras') => { const s = fresh(); for (let x = 6; x < 20; x++) cell(s, x, 8).ground = g; Object.assign(s.player, { x: 8, y: 8.5 }); run(s, 1, { dx: 1 }); return s.player.x; };
    expect(go('weg')).toBeGreaterThan(go('gras') + 0.8); expect(go('mulch')).toBeGreaterThan(go('gras') + 0.4); expect(go('mulch')).toBeLessThan(go('weg'));
  });
});

describe('Bauplan', () => {
  test('planen, bauen, bezahlen', () => {
    const s = fresh(); planAt(s, 9, 8, 'weg'); expect(cell(s, 9, 8)).toMatchObject({ ground: 'wild', plan: 'weg' }); face(s, 9, 8); run(s, 1.1, { work: true }); expect(cell(s, 9, 8)).toMatchObject({ ground: 'weg', plan: null }); expect(s.money).toBe(29);
  });
  test('noch einmal klicken oder entfernen löscht die Planung', () => {
    const s = fresh(); planAt(s, 9, 8, 'weg'); planAt(s, 9, 8, 'entfernen'); expect(cell(s, 9, 8).plan).toBeNull(); expect(planAt(s, 2, 2, 'beet')).not.toBe('');
  });
  test('Mulchweg geht auch ohne Geld', () => { const s = fresh(); s.money = 0; planAt(s, 9, 8, 'mulch'); face(s, 9, 8); run(s, 1.1, { work: true }); expect(cell(s, 9, 8).ground).toBe('mulch'); expect(s.money).toBe(0); });
  test('Bewachsenes bleibt unangetastet', () => { const s = fresh(); sow(s, 9, 6, 'salat'); expect(planAt(s, 9, 6, 'weg')).not.toBe(''); expect(planAt(s, 9, 6, 'entfernen')).not.toBe(''); expect(cell(s, 9, 6).plan).toBeNull(); });
  test('Gewächshaus: Antrag, drei Tage, ein Haus', () => {
    const s = fresh(5); planAt(s, 13, 4, 'haus3'); expect(s.cards[0].id).toBe('antrag'); choose(s, 0); planAt(s, 13, 4, 'haus3'); expect(s.houses).toHaveLength(0); s.cards = [];
    endDay(s); endDay(s); expect(s.permit).toBe(8); endDay(s); expect(s.permit).toBe('da'); s.cards = [];
    expect(planAt(s, 18, 4, 'haus3')).not.toBe(''); expect(planAt(s, 13, 4, 'haus3')).toBe(''); expect(s.houses).toHaveLength(1); expect(s.permit).toBe('keine');
    s.money = 100; face(s, 14, 6); run(s, 0.05); run(s, 7.2, { work: true }); expect(s.houses[0].built).toBe(true); expect(s.money).toBe(40);
  });
  test('niemand mauert sich mit einer Tonne ein', () => { const s = fresh(); s.money = 50; planAt(s, 15, 8, 'tonne'); Object.assign(s.player, { x: 15.5, y: 8.5, fx: 1, fy: 0 }); planAt(s, 16, 8, 'weg'); run(s, 1.1, { work: true }); run(s, 3, { work: true }); expect(cell(s, 15, 8).ground).toBe('wild'); });
});

describe('Bauen im laufenden Spiel', () => {
  const at = (s: State, x: number, y: number) => { face(s, x, y); s.tool = 'bauen'; };
  test('direkt vor der Figur, die Uhr läuft', () => {
    const s = fresh(); at(s, 15, 8); s.build = 'weg'; const m = s.minute; run(s, 1.1, { work: true }); expect(cell(s, 15, 8).ground).toBe('weg'); expect(s.minute).toBeGreaterThan(m); expect(s.money).toBe(29);
  });
  const paths = (s: State) => s.cells.filter(c => c.ground === 'weg').length;
  test('Halten baut nur vor der Figur, nicht ringsum', () => { const s = fresh(), n = paths(s); at(s, 15, 8); s.build = 'weg'; run(s, 6, { work: true }); expect(paths(s)).toBe(n + 1); });
  test('beim Vorwärtslaufen entsteht ein Weg', () => { const s = fresh(), n = paths(s); at(s, 15, 10); s.build = 'weg'; for (let i = 0; i < 3; i++) { run(s, 1.05, { work: true }); run(s, 0.25, { dy: -1 }); } expect(paths(s)).toBeGreaterThanOrEqual(n + 2); });
  test('Gewächshaus wächst in Blickrichtung', () => { const s = fresh(9); s.permit = 'da'; s.money = 60; at(s, 15, 8); s.build = 'haus3'; run(s, 7.1, { work: true }); expect(s.houses).toEqual([{ x: 14, y: 6, size: 3, built: true }]); expect(s.money).toBe(0); });
  test('Entfernen nimmt Pflanzen heraus, dann erst das Beet', () => { const s = fresh(); sow(s, 9, 6, 'salat'); at(s, 9, 6); s.build = 'entfernen'; run(s, 3, { work: true }); expect(cell(s, 9, 6)).toMatchObject({ plant: null, ground: 'beet' }); });
});

describe('Hof und Werkbank', () => {
  /** Kauft, was davor fehlt, gleich mit. */
  const buyUpTo = (s: State, id: UpgradeId) => { for (const u of Object.values(TREE).find(b => b.some(u => u.id === id))!) { if (!s.owned.includes(u.id)) buy(s, u.id); if (u.id === id) return; } };
  const buy = (s: State, id: UpgradeId) => { const c = workbenchCard(s.money, s.owned); s.cards = [c]; choose(s, c.acts.indexOf(id)); s.cards = []; };
  const rich = () => { const s = fresh(); s.money = 1000; return s; };
  test('gebaut wird bis an den oberen Rand, aber nicht in der Laube', () => { const s = fresh(); expect(planAt(s, 15, 1, 'beet')).toBe(''); expect(planAt(s, 8, 2, 'beet')).not.toBe(''); });
  test('Werkbank und letzte Tonne bleiben, eine zweite macht die erste frei', () => {
    const s = fresh(); expect(planAt(s, 8, 4, 'entfernen')).not.toBe(''); expect(planAt(s, 9, 4, 'beet')).not.toBe(''); cell(s, 15, 8).ground = 'tonne'; expect(planAt(s, 9, 4, 'entfernen')).toBe('');
  });
  test('vom Hof aus: Wasser holen und Werkbank öffnen', () => { const s = fresh(); s.can = 0; s.tool = 'kanne'; face(s, 9, 4); run(s, 1.1, { work: true }); expect(s.can).toBe(CAN); face(s, 8, 4); run(s, 0.05); run(s, 0.1, { use: true }); expect(s.cards[0].id).toBe('werkbank'); });
  test('zu teuer heißt nicht wählbar', () => { const s = fresh(); buy(s, 'sae'); expect(s.owned).toEqual([]); expect(s.money).toBe(30); buy(s, 'kanne'); expect(s.owned).toEqual(['kanne']); expect(s.money).toBe(0); expect(s.can).toBe(CAN * 2); });
  test('was der Regen nass hält, lässt sich nicht gießen, auch ohne Vermerk vom Morgen', () => {
    const s = fresh(); s.weather[0] = 'regen'; s.tool = 'kanne'; sow(s, 10, 6, 'salat'); face(s, 10, 6); expect(isWet(s, 10, 6)).toBe(true); expect(action(s)).toBeNull();
    s.owned = ['schlauch']; expect(action(s)).toBeNull();
    s.houses.push({ x: 9, y: 5, size: 2, built: true }); expect(isWet(s, 10, 6)).toBe(false); expect(action(s)?.what).toEqual({ do: 'giessen' });
  });
  test('Schlauch gießt drei Beete ohne Kanne', () => { const s = rich(); buyUpTo(s, 'schlauch'); s.can = 0; const c = [9, 10, 11, 12].map(x => sow(s, x, 6, 'salat')); s.tool = 'kanne'; face(s, 10, 6); run(s, 0.05); run(s, 0.4, { work: true }); expect(c.map(c => c.wet)).toEqual([true, true, true, false]); });
  test('Säleiste bezahlt jedes Beet und überzieht nie', () => { const s = rich(); buy(s, 'sae'); s.money = 2; s.seedKind = 'moehre'; s.tool = 'saat'; face(s, 10, 6); run(s, 0.05); run(s, 0.65, { work: true }); expect(s.money).toBe(0); expect(s.cells.filter(c => c.plant).length).toBe(2); });
  test('Akkuschere ist schnell und leise', () => { const s = rich(); s.day = 3; s.minute = 800; buyUpTo(s, 'akku'); s.tool = 'schere'; Object.assign(s.player, { x: 14.5, y: 11.5, fx: 0, fy: 1 }); run(s, 0.05); run(s, 1, { work: true }); expect(s.noisy).toBe(false); run(s, 0.6, { work: true }); expect(s.hedge[8]).toBe(105); });
  test('jeder Zweig geht der Reihe nach, nach dem Kauf bleibt der Baum offen', () => {
    const s = rich(); expect(nextUpgrades(s.owned).map(u => u.id)).toEqual(['hacke', 'kanne', 'sae', 'schnur']); buy(s, 'schlauch'); expect(s.owned).toEqual([]);
    s.cards = [workbenchCard(s.money, s.owned)]; choose(s, 1); expect(s.owned).toEqual(['kanne']); expect(s.cards[0].acts).toEqual(['hacke', 'tonkugeln', 'sae', 'schnur', 'nein']); choose(s, 4); expect(s.cards).toEqual([]);
    s.money = 2000; for (const b of Object.values(TREE)) buyUpTo(s, b[3].id); expect(s.owned).toHaveLength(16); expect(workbenchCard(s.money, s.owned).acts).toEqual(['nein']);
  });
  test('Terra preta, Bienenstock und Kasse bringen mehr Geld', () => {
    const s = fresh(12); expect(factors(s, 14, 8, 'gurke').map(f => f.id)).not.toContain('bienen'); s.owned = ['terra', 'bienen', 'kasse']; expect(factors(s, 14, 8, 'gurke').map(f => f.id)).toEqual(expect.arrayContaining(['terra', 'bienen']));
    s.money = 0; s.basket = 100; endDay(s); expect(s.money).toBe(119);
  });
  test('Tonkugeln schenken eine trockene Woche', () => { for (const [owned, alive] of [[[], false], [['tonkugeln'], true]] as [UpgradeId[], boolean][]) { const s = fresh(); s.weather.fill('mild'); s.owned = owned; const c = sow(s, 10, 6, 'moehre'); for (let i = 0; i < 3; i++) { s.cards = []; endDay(s); } expect(!!c.plant).toBe(alive); } });
  test('Bank und Vereinsnadel', () => { const s = fresh(); expect(catchTime(s)).toBe(3); s.owned = ['bank', 'nadel']; expect(catchTime(s)).toBe(6); endDay(s); expect(s.peace).toBe(51); });
  test('Trittbretter und Bewässerungscomputer', () => { const s = rich(); buyUpTo(s, 'bretter'); buyUpTo(s, 'computer'); const c = sow(s, 10, 6, 'moehre'); Object.assign(s.player, { x: 10.5, y: 6.5 }); run(s, 5); expect(c.trampled).toBe(0); endDay(s); expect(c.wet).toBe(true); });
});

describe('Klein anfangen', () => {
  test('drei Felder bringen am ersten Abend einen Grill und Geld', () => {
    const s = fresh(); for (const x of [9, 10, 11]) sow(s, x, 6, 'radieschen'); endDay(s); expect(s.money).toBe(35); expect(s.free).toEqual(['grill']); expect(s.cards.map(c => c.id)).toContain('etappe');
    s.cards = []; endDay(s); expect(s.money).toBe(35);
  });
  test('Monatsziel zählt den besten Tag', () => { const s = fresh(); const c = [9, 10, 11, 12].map(x => sow(s, x, 6, 'moehre')); endDay(s); c.forEach(c => Object.assign(c, { plant: null })); endDay(s); expect(s.best[0]).toBe(4); expect(goalsMet(s)).toBe(1); });
  test('Pflege lohnt sich', () => { const s = fresh(12); const c = sow(s, 9, 6, 'moehre'); c.age = 5; expect(factors(s, 9, 6, 'moehre').map(f => f.id)).toContain('gepflegt'); c.weed = true; endDay(s); expect(factors(s, 9, 6, 'moehre').map(f => f.id)).not.toContain('gepflegt'); });
});

describe('Blumen, Grill und Feuer', () => {
  test('blühende Blumen heben den Frieden, zählen aber nicht als Gemüse', () => { const s = fresh(12); for (const x of [9, 10, 11, 12]) sow(s, x, 6, 'ringelblume').age = 9; expect(cropArea(s)).toBe(0); endDay(s); expect(s.peace).toBeGreaterThanOrEqual(52); });
  test('Strauß pflücken und Horst schenken', () => {
    const s = fresh(12); sow(s, 9, 6, 'ringelblume').age = 9; face(s, 9, 6); command(s, { do: 'werkzeug', tool: 'korb' }); run(s, 0.45, { work: true }); expect(s.bouquets).toBe(1);
    s.cards = [horstCard(false, true)]; choose(s, 2); expect(s.bouquets).toBe(0); expect(s.peace).toBe(62); expect(s.money).toBe(30);
  });
  const party = (ground: 'grill' | 'feuer', minute: number) => { const s = fresh(6); s.weather.fill('mild'); s.minute = minute; cell(s, 15, 7).ground = ground; face(s, 15, 7); run(s, 0.1, { use: true }); return s; };
  test('Bratwurst: alle kommen, Horst schaut nicht mehr', () => {
    const s = party('grill', 960); s.inspections = 2; expect(s.cards[0].id).toBe('grillen'); choose(s, 0); s.cards = []; expect(s.money).toBe(24); expect(s.peace).toBe(60); run(s, 25);
    expect(Math.hypot(s.horst.x - 15.5, s.horst.y - 7.5)).toBeLessThan(2); expect(s.guests).toHaveLength(2); expect(sees(s, 14.5, 9)).toBe(false);
    run(s, 80); expect(s.party).toBeNull(); run(s, 20); expect(s.horst.x).toBeLessThan(5);
  }, 20000);
  test('kein Grillen in der Mittagsruhe, kein Feuer vor 17 Uhr', () => { expect(party('grill', 800).cards).toHaveLength(0); expect(party('feuer', 900).cards).toHaveLength(0); });
  test('Lagerfeuer dauert bis 22 Uhr und wärmt den Frieden', () => {
    const s = party('feuer', 1140); choose(s, 0); s.cards = []; const p = s.peace; run(s, 60); expect(s.day).toBe(6); expect(s.minute).toBeGreaterThan(1200); expect(s.peace).toBeGreaterThan(p); run(s, 65); expect(s.day).toBe(7); expect(s.party).toBeNull();
  }, 20000);
  test('Feuer bei Trockenheit kann einen Vermerk bringen', () => { let n = 0; for (let i = 0; i < 40; i++) { const s = newGame(i * 31); s.day = 14; s.weather.fill('trocken'); cell(s, 15, 7).ground = 'feuer'; s.cards = [fireCard(true)]; choose(s, 0); n += s.file; } expect(n).toBeGreaterThan(15); expect(n).toBeLessThan(40); });
  test('ohne Geld bleibt nur „Doch nicht“', () => { const s = fresh(); s.money = 0; s.cards = [grillCard(0)]; choose(s, 0); expect(s.money).toBe(0); expect(s.party).toBeNull(); });
});

describe('Arbeiten und Benutzen sind getrennt', () => {
  const beside = (g: 'grill' | 'feuer' | 'werkbank' | 'tonne') => { const s = fresh(6); s.minute = 1100; cell(s, 15, 8).ground = g; sow(s, 16, 8, 'salat'); Object.assign(s.player, { x: 16, y: 9.3, fx: 0, fy: -1 }); s.tool = 'kanne'; s.can = 5; return s; };
  test.each(['grill', 'feuer', 'werkbank', 'tonne'] as const)('Gießen neben %s: E gießt, F benutzt', g => {
    for (const x of [15.6, 15.9, 16.4]) { const s = beside(g); s.player.x = x; run(s, 2, { work: true }); expect(s.cards).toEqual([]); expect(cell(s, 16, 8).wet).toBe(true); expect(s.can).toBe(4); }
    const s = beside(g); run(s, 1.1, { use: true }); expect(cell(s, 16, 8).wet).toBe(false); if (g === 'tonne') expect(s.can).toBe(CAN); else expect(s.cards).toHaveLength(1);
  });
  test('E redet nicht mit Horst und geht nicht nach Hause', () => {
    const s = fresh(); Object.assign(s.player, { x: 12.5, y: 11.6, fx: 0, fy: 1 }); run(s, 0.5, { work: true }); expect(s.cards).toEqual([]); run(s, 0.05); run(s, 0.1, { use: true }); expect(s.cards[0].id).toBe('heim');
    s.cards = []; Object.assign(s.horst, { x: 12.5, y: 13.6 }); expect(interaction(s)?.key).toBe('horst'); run(s, 0.5, { work: true }); expect(s.cards).toEqual([]);
  });
  test('mit leerer Kanne füllt auch E', () => { const s = beside('tonne'); s.can = 0; run(s, 1.1, { work: true }); expect(s.can).toBe(CAN); });
  test('gehaltenes F öffnet nichts ein zweites Mal', () => { const s = beside('werkbank'); run(s, 0.1, { use: true }); s.cards = []; run(s, 1, { use: true }); expect(s.cards).toEqual([]); });
});

describe('Feldauswahl', () => {
  test('seitlich unter der Beetreihe entlanglaufen wählt das Beet darüber', () => {
    const s = fresh(); command(s, { do: 'werkzeug', tool: 'saat' }); Object.assign(s.player, { x: 11.5, y: 7.2, fx: 0, fy: -1 });
    run(s, 0.25, { dx: -1 }); expect(s.player.fx).toBe(-1); expect(target(s)).toEqual({ x: 10, y: 6 });
  });
  test('Halten und Laufen bestellt mehrere Beete nacheinander', () => {
    const s = fresh(); command(s, { do: 'werkzeug', tool: 'saat' }); Object.assign(s.player, { x: 12.5, y: 7.2, fx: 0, fy: -1 });
    for (let i = 0; i < 3; i++) { run(s, 0.65, { work: true }); run(s, 0.3, { dx: -1 }); }
    expect(s.cells.filter(c => c.plant).length).toBe(3);
  });
  test('Blickrichtung hat Vorrang, wenn sie etwas ergibt', () => { const s = fresh(); Object.assign(s.player, { x: 13.5, y: 8.5, fx: 1, fy: 0 }); expect(target(s)).toEqual({ x: 14, y: 8 }); });
  test('Hecke schneiden über die Blumenreihe hinweg, ohne sie zu betreten', () => {
    const s = fresh(12); for (let x = 6; x < 20; x++) if (x !== 12) sow(s, x, 11, 'kresse'); s.tool = 'schere'; Object.assign(s.player, { x: 15.5, y: 10.6, fx: 0, fy: 1 });
    run(s, 4.1, { work: true }); expect(s.hedge[9]).toBe(115); expect(cell(s, 15, 11).trampled).toBe(0);
  });
  test('nichts außerhalb der Reichweite', () => { const s = fresh(); Object.assign(s.player, { x: 15.5, y: 14.4, fx: 0, fy: 1 }); expect(action(s)).toBeNull(); });
});

describe('Hecke', () => {
  const weeks = (day: number) => { const s = fresh(day); low(s); s.weather.fill('mild'); let n = 0; while (maxHedge(s) <= 125) { endDay(s); n++; } return n; };
  test('im Mai ist sie nach vier Wochen wieder zu hoch, im September dauert es länger', () => { expect(weeks(9)).toBe(4); expect(weeks(25)).toBeGreaterThan(6); });
});

describe('Horst', () => {
  const atGate = (s: State) => Object.assign(s.horst, { x: 12.5, y: 13.6, angle: -Math.PI / 2 });
  test('hohe Hecke verdeckt, niedrige nicht', () => {
    const s = fresh(3); atGate(s); expect(sees(s, 14.5, 9)).toBe(false); low(s); expect(sees(s, 14.5, 9)).toBe(true);
  });
  test('sieht nicht hinter sich und nicht durch die Laube', () => {
    const s = fresh(3); atGate(s); low(s); s.horst.angle = Math.PI / 2; expect(sees(s, 12.5, 9)).toBe(false);
    Object.assign(s.horst, { x: 12, y: 2.5, angle: Math.PI }); expect(castRay(s, Math.PI)).toBeLessThan(2.5);
  });
  test('Ducken hilft nur direkt hinter der Hecke', () => {
    const s = fresh(); Object.assign(s.player, { x: 14.5, y: 11.5, duck: true }); expect(hidden(s)).toBe(true);
    s.player.y = 9; expect(hidden(s)).toBe(false);
  });
  const noisy = () => { const s = fresh(3); s.minute = 800; low(s); s.hedge[8] = 200; s.tool = 'schere'; s.motor = true; atGate(s); Object.assign(s.player, { x: 14.5, y: 11.5, fx: 0, fy: 1 }); return s; };
  test('nach drei Sekunden Lärm in Sichtweite folgt ein Vermerk', () => {
    const s = noisy();
    for (let i = 0; i < 200 && !s.cards.length; i++) { s.hedge[8] = 125; step(s, 0.05, { ...IDLE, work: true }); if (i === 40) expect(s.file).toBe(0); }
    expect(s.file).toBe(1);
  });
  test('wer rechtzeitig aufhört, kommt davon', () => {
    const s = noisy(); for (let i = 0; i < 40; i++) { s.hedge[8] = 125; step(s, 0.05, { ...IDLE, work: true }); }
    expect(s.suspicion).toBeGreaterThan(1); run(s, 4); expect(s.suspicion).toBe(0); expect(s.file).toBe(0);
  });
  const inspectAt = (s: State) => { s.minute = 660; for (let i = 0; i < 400 && !s.cards.length; i++) step(s, 0.05, IDLE); };
  test('Zettel, nach drei Tagen Vermerk, beim dritten Vermerk Abmahnung', () => {
    const s = fresh(3); inspectAt(s); expect(s.note).toBe(3); expect(s.file).toBe(0);
    for (let d = 3; d < 6; d++) { s.cards = []; endDay(s); } expect(s.file).toBe(0);
    s.cards = []; inspectAt(s); expect(s.file).toBe(1); expect(s.warnings).toBe(0);
    for (let d = 6; d < 13; d++) endDay(s); expect(s.file).toBe(3); expect(s.warnings).toBe(1);
  });
  test('früh nach Hause fahren umgeht die Kontrolle nicht', () => {
    const s = fresh(3); endDay(s); expect(s.note).toBe(3); expect(s.cards.map(c => c.id)).toContain('zettel');
  });
  test('gestutzte Hecke erledigt den Zettel', () => {
    const s = fresh(3); inspectAt(s); s.cards = []; low(s); endDay(s);
    expect(s.note).toBeNull(); expect(s.warnings).toBe(0); expect(s.cards.map(c => c.id)).toContain('heckeGut');
  });
  test('ein Plausch lenkt ab', () => {
    const s = fresh(3); low(s); atGate(s); s.player.fy = 1; s.player.y = 11.4;
    run(s, 0.1, { use: true }); expect(s.cards[0].id).toBe('horst'); choose(s, 0); expect(sees(s, 12.5, 11)).toBe(false);
  });
});

describe('Spielstand und Ende', () => {
  test('Speichern und Laden', () => { const s = newGame(3); expect(load(JSON.stringify(s))).toEqual(s); });
  test('alte Stände mit der Hand in der Hand', () => { const s = newGame(3); expect(load(JSON.stringify({ ...s, tool: 'hand' }))?.tool).toBe('korb'); });
  test('Stand der Version 4 behält den Garten und verwirft die Briefe', () => {
    const s = newGame(3); s.money = 77; const old = { ...s, v: 4, cards: [{ id: 'info', title: 'Alt', text: 'Alt', choices: ['Ok'] }] };
    expect(load(JSON.stringify(old))).toEqual({ ...s, cards: [] });
  });
  test.each([null, '', '{', '{}', '{"v":1}', 'null'])('beschädigter Stand %s wird verworfen', t => { expect(load(t)).toBeNull(); });
  const last = (goals: number, file = 0, peace = 50) => { const s = fresh(32); low(s); s.inspections = 2; Object.assign(s, { best: GOALS.map((g, i) => (i < goals ? g : 0)), file, peace }); endDay(s); return s.over; };
  test('Enden', () => { expect(last(4)).toBe('kuendigung'); expect(last(5)).toBe('pacht'); expect(last(7, 0, 80)).toBe('vorstand'); expect(last(7, 1, 80)).toBe('pacht'); });
  test('nach dem letzten Tag steht der Bescheid', () => { const s = fresh(32); endDay(s); expect(checks(s)).toHaveLength(4); expect(maxHedge(s)).toBeGreaterThan(125); });
});
