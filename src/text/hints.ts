import { dryLimit, isWet, rainedOn, BUILDS, DAYS, FIRE_COST, FIRE_FROM, PLANTS, buildCost, cellAt, factors, fixed, has, houseAt, resting, seedCost, shaded, target, tileAt, timing, type Factor, type PlanNote, type View, type What } from '../sim';
import { BUILD_TEXT, PLANT_NAMES } from './names';

const FACTORS: Record<Factor['id'], string> = { zeit: 'falsche Zeit', schatten: 'zu schattig', fest: 'Boden festgetreten', schlechterNachbar: 'schlechter Nachbar', guterNachbar: 'guter Nachbar', familie: 'gleiche Familie wie zuvor', kompost: 'Kompost', bienen: 'Bienen', gepflegt: 'gut gepflegt', gewaechshaus: 'Gewächshaus', terra: 'Terra preta' };
const factorText = (f: Factor) => `${f.grow * f.yield >= 1 ? '+' : '−'} ${FACTORS[f.id]}`;
export const PLAN_NOTES: Record<PlanNote, string> = { '': '', ausserhalb: 'Hier kann man nichts anlegen.', gebraucht: 'Das wird hier gebraucht.', passtNicht: 'Das Gewächshaus passt hier nicht hin.', besetzt: 'Hier steht schon etwas.', bewachsen: 'Hier wächst noch etwas.', imHaus: 'Nicht im Gewächshaus.', abgebaut: 'Gewächshaus abgebaut und zum halben Preis verkauft.' };

/** Beschriftung der Handlungstaste. */
export function actionText(w: What): string {
  switch (w.do) {
    case 'grillen': return 'Grillen';
    case 'feuer': return 'Feuer machen';
    case 'werkbank': return 'Werkzeug bestellen';
    case 'roden': return 'Beet roden';
    case 'rasen': return 'Rasen anlegen';
    case 'jaeten': return 'Unkraut jäten';
    case 'lockern': return 'Boden lockern';
    case 'giessen': return 'Gießen';
    case 'fuellen': return 'Kanne füllen';
    case 'antrag': return 'Formular 12b ausfüllen';
    case 'antragFragen': return 'Nach dem Antrag fragen';
    case 'hausAbbauen': return 'Gewächshaus abbauen';
    case 'feierabend': return 'Feierabend machen';
    case 'reden': return w.who === 'horst' ? 'Mit Horst reden' : 'Mit Frau Yıldız reden';
    case 'anlegen': return `${BUILD_TEXT[w.build].name} anlegen${price(w.cost)}`;
    case 'haus': return BUILD_TEXT[w.build].name + price(w.cost);
    case 'geplantesHaus': return `${BUILD_TEXT[w.build].name} bauen${price(w.cost)}`;
    case 'saeen': return `${PLANT_NAMES[w.plant]} setzen (${w.cost ? `${w.cost} €` : 'gratis'})`;
    case 'ernten': return PLANTS[w.plant].flower ? 'Strauß pflücken' : `${PLANT_NAMES[w.plant]} ernten`;
    case 'herausnehmen': return `${PLANT_NAMES[w.plant]} herausnehmen`;
    case 'schneiden': return { hand: 'Hecke schneiden', motor: 'Motorschere', akku: 'Akkuschere' }[w.shears];
  }
}
const price = (cost: number) => (cost ? ` (${cost} €)` : '');

/** Hinweis, wenn die Handlungstaste gerade nichts tut. */
export function hint(s: View): string {
  const { x, y } = target(s), t = tileAt(x, y);
  if (s.tool === 'bauen') {
    const b = BUILDS.find(b => b.id === s.build)!, { name, info } = BUILD_TEXT[b.id], c = cellAt(s, x, y);
    if (t !== 'bau') return `${info} Hier kann man nichts anlegen.`;
    return s.money < buildCost(s, b.id) ? `${name} kostet ${b.cost} €. So viel hast du noch nicht.` : c && fixed(s, c) ? 'Das wird hier gebraucht.' : c?.plant ? 'Hier wächst noch etwas.' : info;
  }
  if (t === 'hecke' && s.tool !== 'schere') return 'Für die Hecke brauchst du die Heckenschere (Werkzeuge, 1).';
  if (t !== 'bau') return '';
  const c = cellAt(s, x, y)!, h = houseAt(s, x, y, false), shade = shaded(s, x, y) ? ' · Schatten' : '';
  if (c.ground === 'grill') return s.grilled ? 'Für heute ist die Kohle verbraucht.' : resting(s) ? 'In der Mittagsruhe raucht hier nichts.' : '';
  if (c.ground === 'feuer') return s.party?.kind === 'feuer' ? 'Bleib in der Nähe, das hebt den Frieden.' : s.minute < FIRE_FROM ? 'Feuer gibt es ab 17 Uhr.' : s.money < FIRE_COST ? 'Holz kostet 3 €.' : '';
  if (h && !h.built) return s.tool === 'hacke' ? 'Für das Gewächshaus fehlt noch Geld.' : 'Geplantes Gewächshaus. Bauen mit der Hacke.';
  if (c.plan) return s.tool === 'hacke' ? 'Dafür reicht das Geld noch nicht, oder du stehst im Weg.' : 'Hier ist etwas geplant. Bauen mit der Hacke.';
  if (c.ground === 'wild') return 'Verwildert. Mit der Hacke wird ein Beet daraus.' + shade;
  if (c.weed) return 'Unkraut bremst das Wachstum. Hacke oder Ernten (2) hilft.';
  if (s.tool === 'kanne' && s.can === 0 && !has(s, 'schlauch')) return 'Die Kanne ist leer. Die Tonne steht auf dem Hof vor der Laube, füllen mit F.';
  if (s.tool === 'saat' && !c.plant && c.ground === 'beet' && s.money < seedCost(s, s.seedKind)) return 'Dafür reicht das Geld nicht.';
  if (c.plant) {
    const p = PLANTS[c.plant], f = factors(s, x, y, c.plant).map(factorText);
    return `${PLANT_NAMES[c.plant]}: ${c.age >= p.ripe ? (p.flower ? 'blüht (Strauß pflücken mit Ernten, 2)' : 'reif (Ernten, 2)') : `${Math.floor((c.age / p.ripe) * 100)} %`}${rainedOn(s, x, y) ? ', vom Regen gegossen' : c.wet ? ', gegossen' : c.dry >= dryLimit(s) - 1 ? ', kurz vorm Vertrocknen' : c.dry ? ', trocken' : ''}${s.weather[s.day - 1] === 'regen' && !isWet(s, x, y) ? ', unter Glas kommt kein Regen an' : ''}${f.length ? ` · ${f.join(', ')}` : ''}`;
  }
  return c.ground === 'beet' && s.tool !== 'saat' ? 'Leeres Beet. Saatgut (3) wählen.' + shade : '';
}
/** Vorschau vor dem Säen: Was spricht hier und heute für oder gegen diese Pflanze? */
export function sowingAdvice(s: View): string {
  const { x, y } = target(s), c = cellAt(s, x, y), p = PLANTS[s.seedKind], when = timing(s.seedKind, s.day, !!houseAt(s, x, y));
  if (s.tool !== 'saat' || !c || c.ground !== 'beet' || c.plant) return '';
  const notes = factors(s, x, y, s.seedKind).filter(f => f.id !== 'zeit').map(factorText);
  if (when !== 'gut') notes.unshift(`− zu ${when}${when === 'früh' && p.frost ? ', Frostgefahr' : ''}`);
  if (s.day + p.ripe > DAYS) notes.unshift(p.flower ? '− blüht nicht mehr' : '− wird nicht mehr reif');
  if (p.flower && !notes.length) return 'guter Platz, gute Zeit · blühende Blumen heben den Frieden';
  return notes.join(', ') || 'guter Platz, gute Zeit';
}
