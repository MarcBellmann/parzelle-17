/** Folgen der Antworten auf Karten. */
import { info, workbenchCard } from './cards';
import { UPGRADES } from './data';
import { endDay } from './day';
import { warn } from './horst';
import { startParty } from './party';
import { canMax, fireBan } from './queries';
import { FIRE_COST, addPeace, random, type State } from './state';

export function choose(s: State, i: number) {
  const c = s.cards[0];
  const act = c?.acts[i];
  if (!act || c.off?.[i]) return;
  s.cards.shift();
  if (c.id === 'heim' && act === 'ja') endDay(s);
  if (c.id === 'antrag' && act === 'ja') s.permit = s.day + 3;
  if (c.id === 'horst') {
    s.chatted = true;
    addPeace(s, act === 'strauss' ? 12 : act === 'bier' ? 8 : 4);
    if (act === 'mulch') { s.distractedUntil = s.minute + 60; s.cards.push(info({ id: 'mulch' })); }
    if (act === 'wetter') s.cards.push(info({ id: 'wetter', weather: s.weather[s.day] ?? null }));
    if (act === 'bier') { s.money -= 2; s.distractedUntil = s.minute + 120; s.cards.push(info({ id: 'bier' })); }
    if (act === 'strauss') { s.bouquets--; s.distractedUntil = s.minute + 30; s.cards.push(info({ id: 'strauss' })); }
  }
  if (c.id === 'werkbank' && act !== 'nein') {
    const u = UPGRADES.find(u => u.id === act)!;
    s.money -= u.cost; s.owned.push(u.id);
    if (u.id === 'akku') { s.akku = true; s.motor = false; }
    if (u.id === 'kanne') s.can = canMax(s);
    s.cards.unshift(workbenchCard(s.money, s.owned)); // offen lassen, bis man zurückgeht wählt
  }
  if (c.id === 'grillen' && act !== 'nein') {
    const wurst = act === 'wurst'; s.grilled = true; s.money -= wurst ? 6 : 2; s.distractedUntil = 0;
    addPeace(s, wurst ? 10 : 5); startParty(s, 'grill', s.minute + 120, wurst); s.cards.push(wurst ? info({ id: 'wurst' }) : info({ id: 'gemuese' }));
  }
  if (c.id === 'feuer' && act === 'an') {
    s.money -= FIRE_COST; s.distractedUntil = 0;
    startParty(s, 'feuer', 22 * 60, true); addPeace(s, 4); s.cards.push(info({ id: 'feuerGeschichte', day: s.day }));
    if (fireBan(s) && random(s) < 0.7) warn(s, { type: 'feuer' });
  }
}
