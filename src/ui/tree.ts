import { TREE, nextUpgrades, type Branch, type UpgradeId, type View } from '../sim';
import { icon } from '../game/art';
import { BRANCH_NAMES, UPGRADE_TEXT } from '../text/names';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
/** Der Werkzeugbaum an der Werkbank. `acts` sind die gerade offenen Stufen, `pick` bekommt ihre Nummer. */
export function tree(s: View, acts: readonly string[], pick: (i: number) => void) {
  const box = el('div', '', 'baum'), open = nextUpgrades(s.owned).map(u => u.id);
  const state = (id: UpgradeId, cost: number) => (s.owned.includes(id) ? 'hat' : !open.includes(id) ? 'zu' : cost > s.money ? 'teuer' : 'frei');
  for (const [branch, steps] of Object.entries(TREE) as [Branch, (typeof TREE)[Branch]][]) {
    const col = el('div', '', 'zweig'); col.append(el('h3', BRANCH_NAMES[branch]));
    for (const { id, cost } of steps) {
      const st = state(id, cost), i = acts.indexOf(id), b = el('button', '', `stufe ${st}`), img = el('img'), text = el('div'), { name, info } = UPGRADE_TEXT[id];
      img.src = icon(`w-${id}`); img.alt = ''; b.disabled = st !== 'frei'; b.onclick = () => pick(i);
      text.append(el('b', name), el('p', info), el('small', st === 'hat' ? '✓ gehört dir' : st === 'zu' ? `${cost} €, erst die Stufe darüber` : st === 'teuer' ? `${cost} €, es fehlen ${cost - s.money} €` : `${cost} € · Taste ${i + 1}`));
      b.append(img, text); col.append(b);
    }
    box.append(col);
  }
  return box;
}
