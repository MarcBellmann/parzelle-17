import Phaser from 'phaser';
import './ui/style.css';
import { PLANTS, TOOLS, type Tool } from './sim/data';
import { choose, load, newGame, planAt, setTool, step, type Input, type State } from './sim/sim';
import { COLS, ROWS } from './sim/world';
import { T } from './game/art';
import { Garten } from './game/scene';
import { motor, setSound, soundOn, sounds, unlock } from './game/sound';
import { calendar, closeCard, drawHud, entries, hasMenu, type Entry, type Menu, openCard, settings, verdict } from './ui/ui';

const KEY = 'p17-spielstand';
const store = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v: string | null) => { try { v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch { /* ohne Speicher spielbar */ } } };
const start = (tempo?: number) => newGame(Number(new URLSearchParams(location.search).get('seed')) || Date.now() % 2 ** 31, tempo);
let s: State = load(store.get()) ?? start();
let menu: Menu | null = null, planNote = '', reading = false;
let paused = false, shown = '', savedDay = s.day, working = '';
const keys = new Set<string>();

const INFO = 'Laufen: Pfeiltasten oder WASD\nHandeln: E oder Leertaste halten\nWerkzeug: 1 bis 6\nGartenkalender: K\nBauen: B, Kacheln vormerken per Mausklick\nUntermenü öffnen: Taste noch einmal oder Q, dann Ziffer\nDucken: Umschalt halten, direkt hinter der Hecke\nNach Hause: am Gartentor handeln';
const down = (...c: string[]) => c.some(k => keys.has(k));
const input = (): Input => ({
  dx: Number(down('ArrowRight', 'KeyD')) - Number(down('ArrowLeft', 'KeyA')), dy: Number(down('ArrowDown', 'KeyS')) - Number(down('ArrowUp', 'KeyW')),
  work: down('KeyE', 'Space'), duck: down('ShiftLeft', 'ShiftRight'),
});

let answer: ((i: number) => void) | null = null, options = 0;
function show(id: string, o: Parameters<typeof openCard>[0], pick: (i: number) => void) {
  if (shown === id) return;
  shown = id; options = o.choices.length; answer = i => { if (o.off?.[i]) return; shown = ''; answer = null; closeCard(); pick(i); };
  openCard(o, i => answer?.(i));
}
const ENDE = {
  vorstand: ['In den Vorstand gewählt', 'Keine Akte, gerade Hecke, alle mögen dich. Die Versammlung hat dich einstimmig zum Schriftführer gewählt. Du warst nicht anwesend. Die Amtszeit beträgt vier Jahre, faktisch lebenslang.'],
  pacht: ['Pachtvertrag erteilt', 'Der Vorstand hat „keine durchgreifenden Bedenken“. Das ist das größte Lob, das hier je ausgesprochen wurde. Horst reicht dir die Hand und misst dabei deinen Zaun.'],
  kuendigung: ['Kündigung', 'Die Parzelle ist binnen 14 Tagen besenrein zu übergeben. Ja, auch die Beete. Horst winkt zum Abschied und hat Tränen in den Augen.'],
} as const;
const openMenu = (t: Tool) => { menu = hasMenu(s, t) ? { tool: t, tab: PLANTS[s.seedKind].flower ? 'blumen' : 'gemuese' } : null; };
const choosing = (e: Entry) => { e.pick(s); menu = null; planNote = ''; };
/** Erster Druck nimmt das Werkzeug, der zweite öffnet oder schließt sein Untermenü. Ein Mausklick macht beides. */
function useTool(t: Tool, click: boolean) {
  const again = s.tool === t; setTool(s, t); planNote = '';
  if (menu?.tool === t) menu = null; else if (again || click) openMenu(t); else menu = null;
}
let last = { x: 0, y: 0 };
/** Kacheln per Maus vormerken. Beim Ziehen zählt jede Kachel einmal, Gewächshäuser nur per Klick. */
function place(x: number, y: number, first: boolean) {
  if (shown || (!first && ((last.x === x && last.y === y) || s.build.startsWith('haus')))) return;
  const from = first ? { x, y } : last, n = Math.max(1, Math.abs(x - from.x), Math.abs(y - from.y));
  for (let i = 1; i <= n; i++) planNote = planAt(s, Math.round(from.x + ((x - from.x) * i) / n), Math.round(from.y + ((y - from.y) * i) / n), s.build); // schnelle Züge lückenlos füllen
  last = { x, y };
}
let cardNo = 0;
function dialogs() {
  if (paused) show('pause', { kind: 'gespraech', from: `Tag ${s.day}`, title: 'Pause', text: INFO, choices: ['Weiterspielen', 'Neu anfangen'], extra: settings(s.tempo, soundOn(), { tempo: n => { s.tempo = n; }, sound: setSound }) }, i => {
    paused = false; if (i === 1) restart();
  });
  else if (reading) show('kalender', { kind: 'kalender', from: 'Grün: im Freien. Blau: nur im Gewächshaus. Rot umrandet: diese Woche.', title: 'Gartenkalender', text: 'Klick auf eine Pflanze, um ihr Saatgut zu nehmen. Schließen mit K oder Esc.', choices: ['Schließen'], extra: calendar(s, p => { s.seedKind = p; s.tool = 'saat'; menu = null; answer?.(0); }) }, () => { reading = false; });
  else if (s.cards.length) {
    const c = s.cards[0];
    if (!shown) { sounds.brief(); show(`karte${cardNo++}`, c, i => choose(s, i)); }
  } else if (s.over) show('ende', { kind: 'brief', from: 'KGV Abendfrieden 1923 e. V.', title: ENDE[s.over][0], text: ENDE[s.over][1], extra: verdict(s), choices: ['Noch einmal von vorn'] }, restart);
}
function restart() { menu = null; s = start(s.tempo); savedDay = 1; store.set(null); }

addEventListener('keydown', e => {
  unlock();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !(e.target instanceof HTMLInputElement)) e.preventDefault();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape') { if (paused) answer?.(0); else if (reading) answer?.(0); else if (menu) menu = null; else if (!shown) paused = true; return; }
  const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code), num = n ? Number(n[1]) - 1 : -1;
  if (e.code === 'KeyK' && reading) { answer?.(0); return; }
  if (answer) { // Nur ein neuer Tastendruck beantwortet eine Karte, nie eine gehaltene Taste.
    if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) { if (e.code !== 'KeyE') { if (e.code === 'Space' && e.target instanceof HTMLButtonElement) e.target.click(); return; } }
    if (num >= 0 && num < options) { e.preventDefault(); answer(num); }
    else if (['Enter', 'KeyE', 'Space'].includes(e.code) && (options === 1 || shown === 'pause')) { e.preventDefault(); answer(0); }
    return;
  }
  planNote = '';
  if (e.code === 'KeyB') { setTool(s, 'bauen'); if (menu?.tool === 'bauen') menu = null; else openMenu('bauen'); return; }
  if (e.code === 'KeyQ') { if (menu?.tool === 'saat') menu.tab = menu.tab === 'blumen' ? 'gemuese' : 'blumen'; else if (menu) menu = null; else openMenu(s.tool); return; }
  if (e.code === 'KeyK') { reading = true; keys.clear(); return; }
  if (menu && n) { const hit = entries(s, menu).find(x => x.key === n[1]); if (hit) { choosing(hit); return; } if (num !== TOOLS.findIndex(t => t.id === menu!.tool)) return; }
  if (num >= 0 && num < TOOLS.length) { useTool(TOOLS[num].id, false); return; }
  if (['KeyE', 'Space'].includes(e.code)) menu = null;
  keys.add(e.code);
});
addEventListener('keyup', e => { keys.delete(e.code); });
addEventListener('pointerdown', unlock);
const leave = () => { keys.clear(); motor(false); if (!s.cards.length && !s.over) paused = true; };
addEventListener('blur', leave);
document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });

function tick(dt: number) {
  const before = s.suspicion, done = working;
  if (!paused && !reading) step(s, dt, input());
  working = s.work.key;
  if (done && !working && keys.size && !s.cards.length) sounds.fertig();
  if (!before && s.suspicion) sounds.alarm();
  motor(s.noisy && !paused && !reading);
  if (s.day !== savedDay) { savedDay = s.day; store.set(JSON.stringify(s)); }
  if (s.over) store.set(null);
  drawHud(s, planNote, menu, { tool: t => { if (!shown) useTool(t, true); }, pause: () => { if (!shown) paused = true; }, pick: choosing, tab: t => { if (menu) menu.tab = t; }, calendar: () => { if (!shown) reading = true; } });
  dialogs();
}
tick(0); // Leisten zuerst zeichnen, damit die Spielfläche die richtige Größe misst
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'spiel', width: COLS * T, height: ROWS * T, pixelArt: true, backgroundColor: '#24331f', banner: false, audio: { noAudio: true }, input: { keyboard: false }, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: new Garten(() => s, tick, place) });
game.events.once('ready', () => new ResizeObserver(() => game.scale.refresh()).observe(document.getElementById('spiel')!));
if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) Object.assign(window, { spiel: () => s });
