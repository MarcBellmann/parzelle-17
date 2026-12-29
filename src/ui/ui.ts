import { PLANTS, PLANT_IDS, type PlantId, type Tool } from '../sim/data';
import { monthOf, timing } from '../sim/garden';
import { GOALS, action, canMax, has, checks, cropArea, maxHedge, resting, shears, type State } from '../sim/sim';
import { icon } from '../game/art';
import { HEDGE_MAX } from '../sim/world';
import { actionText, hint, sowingAdvice } from '../text/hints';
import { checkName, checkValue } from '../text/checks';
import { BUILD_TEXT, MONTHS, PLANT_NAMES, WEATHER, dateName, meters } from '../text/names';
import { TOOLS, entries, hasMenu, type Entry, type Menu, type Tab } from './menu';

const $ = (id: string) => document.getElementById(id)!;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
const once = new Map<string, string>();
/** Baut einen Bereich nur neu, wenn sich sein Inhalt geändert hat. */
const changed = (key: string, value: unknown) => { const v = JSON.stringify(value); if (once.get(key) === v) return false; once.set(key, v); return true; };

export function drawHud(s: State, note: string, menu: Menu | null, on: { tool: (t: Tool) => void; pause: () => void; pick: (e: Entry) => void; tab: (t: Tab) => void; calendar: () => void }) {
  const month = monthOf(s.day), clock = Math.floor(s.minute / 5) * 5, time = `${Math.floor(clock / 60)}:${String(clock % 60).padStart(2, '0')} Uhr`;
  const items: [string, boolean][] = [[dateName(s.day), false], [resting(s) ? `${time} · Mittagsruhe` : time, resting(s)], [WEATHER[s.weather[s.day - 1]], false], [`${s.money} €`, false],
    [month < GOALS.length ? `Gemüse ${cropArea(s)} · Ziel im ${MONTHS[month]}: ${GOALS[month]}${Math.max(s.best[month], cropArea(s)) >= GOALS[month] ? ' ✓' : ''}` : `Gemüse ${cropArea(s)}`, false], [`Hecke ${meters(maxHedge(s))}`, maxHedge(s) > HEDGE_MAX], [`Frieden ${s.peace}`, s.peace < 50], [`Vermerke ${s.file}`, s.file > 0], ...(s.bouquets ? [[`Sträuße ${s.bouquets}`, false] as [string, boolean]] : [])];
  if (changed('status', items)) { const b = el('button', 'Pause (Esc)'); b.onclick = on.pause; $('status').replaceChildren(...items.map(([t, bad]) => el('span', t, bad ? 'bad' : '')), b); }
  const button = (o: { key: string; name: string; icon: string; note?: string; pressed?: boolean; open?: boolean }, click: () => void) => {
    const b = el('button', '', 'taste'), img = el('img'); img.src = icon(o.icon); img.alt = '';
    b.append(...(o.key ? [el('kbd', o.key)] : []), img, el('span', o.name), ...(o.note ? [el('small', o.note)] : []));
    if (o.pressed !== undefined) b.setAttribute('aria-pressed', String(o.pressed));
    if (o.open !== undefined) { b.setAttribute('aria-expanded', String(o.open)); b.append(el('i', '', 'mehr')); }
    b.onclick = () => { click(); b.blur(); }; return b;
  };
  if (changed('werkzeuge', [s.tool, s.can, s.seedKind, s.motor, s.akku, s.owned.length, s.basket, s.day >= 3, s.build, menu?.tool])) $('werkzeuge').replaceChildren(...TOOLS.map((t, i) => button({
    key: String(i + 1), icon: { hacke: 'i-hacke', kanne: has(s, 'schlauch') ? 'i-schlauch' : 'i-kanne', saat: `${s.seedKind}2`, schere: { hand: 'i-schere', motor: 'i-motor', akku: 'i-akku' }[shears(s)], korb: 'i-korb', hand: 'i-hand', bauen: 'i-bauen' }[t],
    name: { hacke: 'Hacke', kanne: has(s, 'schlauch') ? 'Schlauch' : `Gießen ${s.can}/${canMax(s)}`, saat: PLANT_NAMES[s.seedKind], schere: { hand: 'Heckenschere', motor: 'Motorschere', akku: 'Akkuschere' }[shears(s)], korb: s.basket ? `Korb, ${s.basket} €` : 'Ernten', hand: 'Hand', bauen: s.tool === 'bauen' ? BUILD_TEXT[s.build].name.replace('Gewächshaus', 'Glashaus') : 'Bauen' }[t],
    pressed: s.tool === t, open: hasMenu(s, t) ? menu?.tool === t : undefined }, () => on.tool(t))), el('div', '', 'luecke'), button({ key: 'K', icon: 'i-kalender', name: 'Kalender' }, on.calendar));
  const list = menu ? entries(s, menu) : [];
  if (changed('untermenue', [menu, list])) {
    const box = $('untermenue'); box.hidden = !menu;
    if (menu) {
      const info = el('p', '', 'info'), rest = (list.find(e => e.active) ?? list[0]).info, groups = el('div', '', 'gruppen'); info.textContent = rest;
      for (const g of new Set(list.map(e => e.group))) {
        const row = el('div', '', 'reihe'), d = el('div'); if (g) d.append(el('h3', g)); d.append(row); groups.append(d);
        for (const e of list.filter(e => e.group === g)) { const b = button({ ...e, pressed: e.active }, () => on.pick(e)); if (e.off) b.classList.add('fern'); b.onmouseenter = () => { info.textContent = e.info; }; b.onmouseleave = () => { info.textContent = rest; }; row.append(b); }
      }
      const tabs = el('div', '', 'reiter');
      if (menu.tool === 'saat') { for (const [t, name] of [['gemuese', 'Gemüse'], ['blumen', 'Blumen']] as const) { const b = el('button', name); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(menu.tab === t)); b.onclick = () => on.tab(t); tabs.append(b); } tabs.append(el('span', 'Q: Gemüse oder Blumen')); }
      box.replaceChildren(...(menu.tool === 'saat' ? [tabs] : []), groups, info);
    }
  }
  const building = s.tool === 'bauen';
  const a = action(s), advice = sowingAdvice(s);
  const text = s.cards.length ? '' : building && note ? note : [a ? `E halten: ${actionText(a.what)}` : hint(s), advice, !menu && hasMenu(s, s.tool) ? 'Q: Auswahl' : ''].filter(Boolean).join(' · ');
  if (changed('hinweis', text)) $('hinweis').textContent = text;
}

export function openCard(o: { kind: string; from: string; title: string; text: string; choices: string[]; off?: boolean[]; extra?: HTMLElement }, pick: (i: number) => void) {
  const k = $('karte'), box = el('div', '', 'wahl'), h = el('h2', o.title);
  h.id = 'karte-titel'; k.className = o.kind;
  o.choices.forEach((c, i) => { const b = el('button', o.choices.length > 1 ? `${i + 1}. ${c}` : c); b.disabled = !!o.off?.[i]; b.onclick = () => pick(i); box.append(b); });
  k.replaceChildren(el('div', o.from, 'von'), h, el('p', o.text, 'text'), ...(o.extra ? [o.extra] : []), box);
  $('schleier').hidden = false; k.scrollTop = 0; k.focus();
}
export const closeCard = () => { $('schleier').hidden = true; };

export function verdict(s: State) {
  const t = el('table');
  for (const c of checks(s)) { const r = t.insertRow(); if (!c.ok) r.className = 'bad'; for (const x of [c.ok ? '✓' : '✗', checkName(c), checkValue(c)]) r.insertCell().textContent = x; }
  return t;
}
export function settings(tempo: number, sound: boolean, on: { tempo: (n: number) => void; sound: (v: boolean) => void }) {
  const d = el('div'), f = el('fieldset'); f.append(el('legend', 'Tempo'));
  for (const [n, name] of [[12, 'Gemütlich, 12 Minuten je Tag'], [8, 'Normal, 8 Minuten je Tag'], [5, 'Zügig, 5 Minuten je Tag']] as const) {
    const l = el('label'), i = el('input'); i.type = 'radio'; i.name = 'tempo'; i.checked = n === tempo; i.onchange = () => on.tempo(n); l.append(i, ` ${name}`); f.append(l);
  }
  const g = el('fieldset'), l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = sound; i.onchange = () => on.sound(i.checked); l.append(i, ' Ton an'); g.append(l); d.append(f, g);
  return d;
}

/** Gartenkalender: zugleich Nachschlagewerk und Saatgutauswahl. */
export function calendar(s: State, pick: (p: PlantId) => void) {
  const t = el('table', '', 'kalender'), head = t.createTHead().insertRow();
  for (const x of ['Pflanze', ...MONTHS.map(m => m.slice(0, 3)), 'Reif nach', 'Verträgt sich']) head.append(el('th', x));
  const body = t.createTBody(), names = (l: PlantId[]) => l.map(p => PLANT_NAMES[p]).join(', ');
  for (const id of PLANT_IDS) {
    const p = PLANTS[id], r = body.insertRow(), b = el('button', PLANT_NAMES[id]), now = timing(id, s.day, false), house = timing(id, s.day, true);
    b.onclick = () => pick(id); b.setAttribute('aria-pressed', String(id === s.seedKind));
    const first = r.insertCell(); first.append(b, el('small', `${p.cost} €${p.flower ? ', Blume' : ` → ${p.price} €${p.again ? ', mehrmals' : ''}`}${p.shade ? ', auch Schatten' : ''}`));
    if (now === 'gut') first.append(el('small', ' jetzt', 'jetzt')); else if (house === 'gut') first.append(el('small', ' jetzt im Gewächshaus', 'jetzt'));
    for (let m = 0; m < 8; m++) { const c = r.insertCell(), w = el('div', '', 'wochen'); for (let d = m * 4 + 1; d <= m * 4 + 4; d++) { const free = timing(id, d, false) === 'gut'; w.append(el('i', '', `${free ? 'frei' : timing(id, d, true) === 'gut' ? 'haus' : ''}${d === s.day ? ' heute' : ''}`)); } c.append(w); }
    r.insertCell().textContent = p.flower ? `blüht nach ${p.ripe} ${p.ripe === 1 ? 'Woche' : 'Wochen'}` : `${p.ripe} Wochen`;
    const n = r.insertCell(); n.append(el('div', p.good.length ? `+ ${names(p.good)}` : id === 'ringelblume' ? '+ allem Gemüse' : p.flower ? 'Bienen und Frieden' : ''), el('div', p.bad.length ? `− ${names(p.bad)}` : '', 'schlecht'));
  }
  const d = el('div', '', 'rollen'); d.append(t); return d;
}
