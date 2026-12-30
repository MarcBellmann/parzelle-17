import Phaser from 'phaser';
import './ui/style.css';
import { COLS, PLANTS, ROWS, choose, command, newGame, planAt, step, type Input, type State } from './sim';
import { T } from './game/art';
import { Garten } from './game/scene';
import { motor, setSound, soundOn, sounds, unlock } from './game/sound';
import { clearSave, loadFavorites, readSave, saveFavorites, writeSave } from './storage';
import { SLOTS, available, commands, currentChoice, look, same, slotOf, type Choice, type Slot } from './ui/choice';
import { entries, hasMenu, type Menu } from './ui/menu';
import { cardText } from './text/cards';
import { ENDE, INFO } from './text/frame';
import { PLAN_NOTES } from './text/hints';
import { tree } from './ui/tree';
import { calendar, closeCard, drawHud, openCard, settings, verdict } from './ui/ui';

const start = (tempo?: number) => newGame(Number(new URLSearchParams(location.search).get('seed')) || Date.now() % 2 ** 31, tempo);
let s: State = readSave() ?? start();
let menu: Menu | null = null, note = '', reading = false;
let inHand: Choice = slotOf(s.tool) === 'werkzeug' ? currentChoice(s) : { tool: 'hacke' };
const favorites = loadFavorites();
let paused = false, shown = '', savedDay = s.day, working = '';
const keys = new Set<string>();

const down = (...c: string[]) => c.some(k => keys.has(k));
const input = (): Input => ({
  dx: Number(down('ArrowRight', 'KeyD')) - Number(down('ArrowLeft', 'KeyA')), dy: Number(down('ArrowDown', 'KeyS')) - Number(down('ArrowUp', 'KeyW')),
  work: down('KeyE', 'Space'), use: down('KeyF'), duck: down('ShiftLeft', 'ShiftRight'),
});

let answer: ((i: number) => void) | null = null, options = 0;
function show(id: string, o: Parameters<typeof openCard>[0], pick: (i: number) => void) {
  if (shown === id) return;
  shown = id; options = o.choices.length; answer = i => { if (o.off?.[i]) return; shown = ''; answer = null; closeCard(); pick(i); };
  openCard(o, i => answer?.(i));
}
const openMenu = (slot: Slot) => { menu = hasMenu(slot) ? { slot, tab: PLANTS[s.seedKind].flower ? 'blumen' : 'gemuese' } : null; };
const take = (c: Choice) => { for (const x of commands(c)) command(s, x); if (slotOf(c.tool) === 'werkzeug') inHand = c; menu = null; note = ''; };
/** Erster Druck wechselt zum Platz, der zweite öffnet oder schließt sein Untermenü. Ein Mausklick macht beides. */
function useSlot(slot: Slot, click: boolean) {
  const again = slotOf(s.tool) === slot, open = menu?.slot === slot;
  if (!again) take(slot === 'werkzeug' ? inHand : { tool: slot });
  note = ''; menu = null; if (!open && (again || click)) openMenu(slot);
}
/** Nimmt einen Favoriten, oder belegt den Platz mit dem, was man gerade benutzt. Liegt es dort schon, wird er leer. */
function useFavorite(i: number, pin: boolean) {
  const f = favorites[i], now = currentChoice(s), key = SLOTS.length + 1 + i;
  if (pin) { favorites[i] = same(f, now) ? null : now; saveFavorites(favorites); note = favorites[i] ? `Auf Taste ${key} gelegt: ${look(s, now).name.replace(/ \d.*|, .*/, '')}` : `Taste ${key} ist wieder frei.`; }
  else if (!f) note = `Taste ${key} ist noch frei. Umschalt + ${key} legt hier ab, was du gerade benutzt.`;
  else if (available(s, f)) take(f);
  else note = `${look(s, f).name} hast du noch nicht.`;
}
let last = { x: 0, y: 0 };
/** Kacheln per Maus vormerken. Beim Ziehen zählt jede Kachel einmal, Gewächshäuser nur per Klick. */
function place(x: number, y: number, first: boolean) {
  if (shown || (!first && ((last.x === x && last.y === y) || s.build.startsWith('haus')))) return;
  const from = first ? { x, y } : last, n = Math.max(1, Math.abs(x - from.x), Math.abs(y - from.y));
  for (let i = 1; i <= n; i++) note = PLAN_NOTES[planAt(s, Math.round(from.x + ((x - from.x) * i) / n), Math.round(from.y + ((y - from.y) * i) / n), s.build)]; // schnelle Züge lückenlos füllen
  last = { x, y };
}
let cardNo = 0;
function dialogs() {
  if (paused) show('pause', { kind: 'gespraech', from: `Tag ${s.day}`, title: 'Pause', text: INFO, choices: ['Weiterspielen', 'Neu anfangen'], extra: settings(s.tempo, soundOn(), { tempo: minutes => command(s, { do: 'tempo', minutes }), sound: setSound }) }, i => {
    paused = false; if (i === 1) restart();
  });
  else if (reading) show('kalender', { kind: 'kalender', from: 'Grün: im Freien. Blau: nur im Gewächshaus. Rot umrandet: diese Woche.', title: 'Gartenkalender', text: 'Klick auf eine Pflanze, um ihr Saatgut zu nehmen. Schließen mit K oder Esc.', choices: ['Schließen'], extra: calendar(s, p => { command(s, { do: 'saatgut', plant: p }); command(s, { do: 'werkzeug', tool: 'saat' }); menu = null; answer?.(0); }) }, () => { reading = false; });
  else if (s.cards.length) {
    const c = s.cards[0];
    if (!shown) { sounds.brief(); show(`karte${cardNo++}`, { ...cardText(c), off: c.off, ...(c.id === 'werkbank' && { kind: 'werkzeugbaum', extra: tree(s, c.acts, i => answer?.(i)), onlyLast: true }) }, i => choose(s, i)); }
  } else if (s.over) show('ende', { kind: 'brief', from: 'KGV Abendfrieden 1923 e. V.', title: ENDE[s.over][0], text: ENDE[s.over][1], extra: verdict(s), choices: ['Noch einmal von vorn'] }, restart);
}
function restart() { menu = null; inHand = { tool: 'hacke' }; s = start(s.tempo); savedDay = 1; clearSave(); }

addEventListener('keydown', e => {
  unlock();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && !(e.target instanceof HTMLInputElement)) e.preventDefault();
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'Escape') { if (paused || reading) answer?.(0); else if (s.cards[0]?.id === 'werkbank') answer?.(options - 1); else if (menu) menu = null; else if (!shown) paused = true; return; }
  const n = /^(?:Digit|Numpad)(\d)$/.exec(e.code), num = n ? Number(n[1]) - 1 : -1;
  if (e.code === 'KeyK' && reading) { answer?.(0); return; }
  if (answer) { // Nur ein neuer Tastendruck beantwortet eine Karte, nie eine gehaltene Taste.
    if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) { if (e.code !== 'KeyE' && e.code !== 'KeyF') { if (e.code === 'Space' && e.target instanceof HTMLButtonElement) e.target.click(); return; } }
    if (num >= 0 && num < options) { e.preventDefault(); answer(num); }
    else if (['Enter', 'KeyE', 'KeyF', 'Space'].includes(e.code) && (options === 1 || shown === 'pause')) { e.preventDefault(); answer(0); }
    return;
  }
  note = '';
  if (e.code === 'KeyB') { useSlot('bauen', true); return; }
  if (e.code === 'KeyQ') { if (menu?.slot === 'saat') menu.tab = menu.tab === 'blumen' ? 'gemuese' : 'blumen'; else if (menu) menu = null; else openMenu(slotOf(s.tool)); return; }
  if (e.code === 'KeyK') { reading = true; keys.clear(); return; }
  const favorite = num - SLOTS.length;
  if (e.shiftKey && favorites[favorite] !== undefined) { useFavorite(favorite, true); return; }
  if (menu && n) { const hit = entries(s, menu).find(x => x.key === n[1]); if (hit) { take(hit.choice); return; } if (num < SLOTS.length && SLOTS[num] !== menu.slot) return; }
  if (SLOTS[num]) { useSlot(SLOTS[num], false); return; }
  if (favorites[favorite] !== undefined) { useFavorite(favorite, false); return; }
  if (['KeyE', 'KeyF', 'Space'].includes(e.code)) menu = null;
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
  if (s.day !== savedDay) { savedDay = s.day; writeSave(s); }
  if (s.over) clearSave();
  drawHud(s, note, menu, inHand, favorites, { slot: t => { if (!shown) useSlot(t, true); }, favorite: (i, pin) => { if (!shown) useFavorite(i, pin); }, pause: () => { if (!shown) paused = true; }, pick: e => take(e.choice), tab: t => { if (menu) menu.tab = t; }, calendar: () => { if (!shown) reading = true; } });
  dialogs();
}
tick(0); // Leisten zuerst zeichnen, damit die Spielfläche die richtige Größe misst
const game = new Phaser.Game({ type: Phaser.AUTO, parent: 'spiel', width: COLS * T, height: ROWS * T, pixelArt: true, backgroundColor: '#24331f', banner: false, audio: { noAudio: true }, input: { keyboard: false }, scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: new Garten(() => s, tick, place) });
game.events.once('ready', () => new ResizeObserver(() => game.scale.refresh()).observe(document.getElementById('spiel')!));
if (import.meta.env.DEV || new URLSearchParams(location.search).has('test')) Object.assign(window, { spiel: () => s });
