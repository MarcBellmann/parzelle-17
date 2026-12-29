// Spielt viele Partien mit verschiedenen Spielweisen: node prototyp/bot.js [Partien]
const G = require('./game.js');
const N = Number(process.argv[2]) || 2000;
const idx = (s, f) => s.cells.findIndex(f);
const first = c => 0;
const last = c => c.choices.length - 1;
function garden(s, crop) {
  let i;
  while (s.hours > 0) {
    if ((i = idx(s, c => c.plant && c.age >= G.PLANTS[c.plant].weeks)) >= 0) { G.act(s, 'ernten', i); continue; }
    if ((i = idx(s, c => c.weed)) >= 0) { G.act(s, 'jaeten', i); continue; }
    if (G.area(s) >= G.NEED + 1) return;
    if ((i = idx(s, c => c.t === 'beet' && !c.plant && !c.used)) >= 0) { if (G.act(s, crop, i) && G.act(s, 'radieschen', i)) return; continue; }
    if ((i = idx(s, c => c.t === 'wild')) < 0 || G.act(s, 'roden', i)) return;
  }
}
const drain = (s, p) => { let g = 0; while (s.queue.length && g++ < 50) { let i = p(s.queue[0], s), n = s.queue.length, q = s.queue[0]; G.choose(s, i); if (s.queue[0] === q && s.queue.length === n) G.choose(s, 0); if (s.queue[0] === q) G.choose(s, 1); } if (g >= 50) throw Error('Karte hängt'); };
const bots = {
  'Musterpächter': { card: first, week(s) { G.act(s, 'horst'); drain(s, first); if (s.weather[s.week] === 'trocken') G.act(s, 'giessen'); if (s.hedge > 120 && (s.week === 0 || s.week === 3)) G.act(s, 'hecke'); garden(s, 'kartoffel'); } },
  'Nur Gärtner': { card: first, week(s) { if (s.forecast === 'trocken') G.act(s, 'giessen'); garden(s, 'radieschen'); } },
  'Tomatenfan': { card: first, week(s) { if (s.week === 3) G.act(s, 'hecke'); garden(s, 'tomate'); } },
  'Rebell': { card: last, week(s) { G.act(s, 'sonntag'); drain(s, last); garden(s, 'kartoffel'); } },
  'Faulpelz': { card: first, week() {} },
};
for (const [name, b] of Object.entries(bots)) {
  const r = { vorstand: 0, paechter: 0, kuendigung: 0 }; let area = 0, peace = 0;
  for (let n = 0; n < N; n++) {
    const s = G.newGame(n * 7919 + 1); let guard = 0;
    while (!s.over) { drain(s, b.card); b.week(s); drain(s, b.card); G.endWeek(s); if (guard++ > 10) throw Error('Partie endet nicht'); }
    r[s.over]++; area += G.area(s); peace += s.peace;
    if (!Number.isFinite(s.money + s.peace + s.hours) || s.hours < 0 || s.money < 0) throw Error('Ungültiger Zustand');
  }
  const p = x => (100 * x / N).toFixed(0).padStart(3) + ' %';
  console.log(`${name.padEnd(14)} Vorstand ${p(r.vorstand)} | Pächter ${p(r.paechter)} | Kündigung ${p(r.kuendigung)} | Ø Felder ${(area / N).toFixed(1)} | Ø Frieden ${(peace / N).toFixed(0)}`);
}
