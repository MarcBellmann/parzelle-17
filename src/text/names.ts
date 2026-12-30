import { monthOf, type Branch, type BuildId, type PlantId, type UpgradeId, type Weather } from '../sim';

export const PLANT_NAMES: Record<PlantId, string> = {
  radieschen: 'Radieschen',
  salat: 'Salat',
  spinat: 'Spinat',
  moehre: 'Möhren',
  zwiebel: 'Zwiebeln',
  erbse: 'Erbsen',
  kartoffel: 'Kartoffeln',
  tomate: 'Tomaten',
  gurke: 'Gurken',
  zucchini: 'Zucchini',
  bohne: 'Buschbohnen',
  kuerbis: 'Kürbis',
  stiefmuetterchen: 'Stiefmütterchen',
  ringelblume: 'Ringelblumen',
  lavendel: 'Lavendel',
  sonnenblume: 'Sonnenblumen',
  kresse: 'Kapuzinerkresse',
};
export const BUILD_TEXT: Record<BuildId, { name: string; info: string }> = {
  beet: { name: 'Beet', info: 'Hier wächst Gemüse. Nicht drauftreten.' },
  weg: { name: 'Plattenweg', info: 'Darauf läufst du am schnellsten, und kein Beet leidet.' },
  mulch: { name: 'Mulchweg', info: 'Kostet nichts, der Haufen liegt am Vereinsheim. Etwas langsamer als Platten. Horst hat dazu eine Meinung.' },
  blumen: { name: 'Wildblumen', info: 'Pflegeleicht. Bienen bringen mehr Gurken, Zucchini und Kürbis im Umkreis.' },
  grill: { name: 'Grill', info: 'Bratwurst verbindet. Nicht in der Mittagsruhe.' },
  feuer: { name: 'Feuerschale', info: 'Ab 17 Uhr. Dann dauert der Tag bis 22 Uhr. Nicht bei Trockenheit.' },
  tonne: { name: 'Tonne', info: 'Noch eine Stelle zum Wasserholen.' },
  kompost: { name: 'Kompost', info: 'Mehr Ertrag auf Beeten bis zwei Felder entfernt.' },
  haus2: { name: 'Gewächshaus 2 × 2', info: 'Schützt vor Frost, hält aber den Regen ab. Braucht eine Genehmigung.' },
  haus3: { name: 'Gewächshaus 3 × 3', info: 'Schützt vor Frost, hält aber den Regen ab. Braucht eine Genehmigung.' },
  entfernen: { name: 'Entfernen', info: 'Macht Gebautes wieder zu Rasen und nimmt Pflanzen heraus.' },
};
export const BRANCH_NAMES: Record<Branch, string> = { boden: 'Boden', wasser: 'Wasser', ernte: 'Saat und Ernte', nachbarn: 'Hecke und Nachbarn' };
export const UPGRADE_TEXT: Record<UpgradeId, { name: string; info: string }> = {
  hacke: { name: 'Gute Hacke', info: 'Alles mit der Hacke geht doppelt so schnell.' },
  bretter: { name: 'Trittbretter', info: 'Beete werden beim Betreten nicht mehr fest.' },
  mulchen: { name: 'Mulchdecke', info: 'Weniger als halb so viel neues Unkraut.' },
  terra: { name: 'Terra preta', info: 'Ein Fünftel mehr Ertrag auf allen Beeten. Rezept geheim.' },
  kanne: { name: 'Große Kanne', info: 'Fasst doppelt so viel Wasser.' },
  tonkugeln: { name: 'Tonkugeln', info: 'Pflanzen überstehen eine trockene Woche mehr.' },
  schlauch: { name: 'Gartenschlauch', info: 'Gießt drei Beete auf einmal, nie wieder nachfüllen.' },
  computer: { name: 'Bewässerungscomputer', info: 'Gießt jeden Morgen alles. Horst sagt, das sei kein Gärtnern.' },
  sae: { name: 'Säleiste', info: 'Bepflanzt drei Beete nebeneinander auf einmal.' },
  korb: { name: 'Erntewagen', info: 'Erntet drei Beete nebeneinander auf einmal.' },
  kasse: { name: 'Vertrauenskasse', info: '15 % mehr beim Verkauf am Gartentor. Horst zählt heimlich nach.' },
  bienen: { name: 'Bienenstock', info: 'Bestäubt den ganzen Garten, dazu jeden Abend 4 € für Honig.' },
  schnur: { name: 'Richtschnur', info: 'Du schneidest auf 1,05 m statt 1,15 m. Hält länger.' },
  akku: { name: 'Akkuschere', info: 'Fast so schnell wie die Motorschere, aber leise.' },
  bank: { name: 'Gartenbank', info: 'Immer sitzt jemand drauf. Jeden Abend 1 Frieden.' },
  nadel: { name: 'Vereinsnadel in Bronze', info: 'Horst schaut doppelt so lange hin, bevor er etwas aufschreibt.' },
};
export const WEATHER: Record<Weather, string> = { mild: 'mild', trocken: 'trocken', regen: 'Regen', hitze: 'Hitze', frost: 'klar, nachts Frost' };
export const MONTHS = ['März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober'];
export const dateName = (day: number) => `${((day - 1) % 4) + 1}. Woche im ${MONTHS[monthOf(day)]}`;
/** 137 → „1,37 m“ */
export const meters = (cm: number) => `${(cm / 100).toFixed(2).replace('.', ',')} m`;
