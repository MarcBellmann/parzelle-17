export type PlantId = 'radieschen' | 'salat' | 'spinat' | 'moehre' | 'zwiebel' | 'erbse' | 'kartoffel' | 'tomate' | 'gurke' | 'zucchini' | 'bohne' | 'kuerbis'
  | 'stiefmuetterchen' | 'ringelblume' | 'lavendel' | 'sonnenblume' | 'kresse';
export interface Plant {
  cost: number; price: number;
  /** Aussaat oder Pflanzung in Spieltagen. Ein Spieltag ist eine Woche, vier sind ein Monat, Tag 1 ist Anfang März. */
  sow: [number, number][]; house?: [number, number];
  ripe: number; again?: number; // Tage bis zur ersten und zu jeder weiteren Ernte
  frost?: boolean; shade?: boolean; fruit?: boolean; flower?: boolean; // frostempfindlich, schattenverträglich, braucht Bestäuber
  family: string; good: PlantId[]; bad: PlantId[];
}
/** Übliches Gartenwissen für Mitteleuropa, auf ganze Wochen gerundet. */
export const PLANTS: Record<PlantId, Plant> = {
  radieschen: { cost: 1, price: 3, sow: [[1, 26]], ripe: 4, shade: true, family: 'Kreuzblütler', good: ['salat', 'moehre', 'erbse'], bad: ['gurke'] },
  salat: { cost: 1, price: 4, sow: [[1, 22]], ripe: 7, shade: true, family: 'Korbblütler', good: ['radieschen', 'moehre', 'zwiebel', 'bohne'], bad: [] },
  spinat: { cost: 1, price: 4, sow: [[1, 8], [21, 26]], ripe: 7, shade: true, family: 'Fuchsschwanzgewächse', good: ['erbse', 'kartoffel', 'tomate'], bad: [] },
  moehre: { cost: 1, price: 6, sow: [[1, 14]], ripe: 13, family: 'Doldenblütler', good: ['zwiebel', 'salat', 'radieschen', 'erbse'], bad: [] },
  zwiebel: { cost: 1, price: 7, sow: [[1, 8]], ripe: 18, family: 'Lauchgewächse', good: ['moehre', 'salat', 'gurke'], bad: ['bohne', 'erbse'] },
  erbse: { cost: 1, price: 6, sow: [[1, 8]], ripe: 12, family: 'Hülsenfrüchtler', good: ['moehre', 'radieschen', 'spinat', 'gurke'], bad: ['zwiebel', 'kartoffel', 'tomate', 'bohne'] },
  kartoffel: { cost: 2, price: 8, sow: [[5, 11]], ripe: 14, family: 'Nachtschattengewächse', good: ['spinat', 'bohne'], bad: ['tomate', 'erbse', 'gurke', 'kuerbis'] },
  tomate: { cost: 4, price: 6, sow: [[11, 14]], house: [7, 14], ripe: 10, again: 2, frost: true, family: 'Nachtschattengewächse', good: ['spinat', 'salat', 'zwiebel'], bad: ['kartoffel', 'erbse', 'gurke'] },
  gurke: { cost: 3, price: 5, sow: [[11, 16]], house: [7, 16], ripe: 8, again: 2, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel', 'erbse', 'salat'], bad: ['tomate', 'kartoffel', 'radieschen'] },
  zucchini: { cost: 3, price: 3, sow: [[11, 16]], ripe: 7, again: 1, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel'], bad: ['gurke'] },
  bohne: { cost: 1, price: 4, sow: [[11, 19]], ripe: 9, again: 3, frost: true, family: 'Hülsenfrüchtler', good: ['kartoffel', 'gurke', 'zucchini', 'salat'], bad: ['zwiebel', 'erbse'] },
  kuerbis: { cost: 3, price: 16, sow: [[11, 14]], ripe: 16, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel'], bad: ['kartoffel', 'gurke'] },
  // Blumen: `ripe` ist der Blühbeginn, `again` die Zeit bis zum nächsten Strauß
  stiefmuetterchen: { cost: 1, price: 0, sow: [[1, 6]], ripe: 1, again: 3, flower: true, shade: true, family: 'Veilchengewächse', good: [], bad: [] },
  ringelblume: { cost: 1, price: 0, sow: [[5, 14]], ripe: 8, again: 2, flower: true, family: 'Korbblütler', good: [], bad: [] },
  lavendel: { cost: 3, price: 0, sow: [[5, 12]], ripe: 8, again: 3, flower: true, family: 'Lippenblütler', good: [], bad: [] },
  sonnenblume: { cost: 1, price: 0, sow: [[7, 12]], ripe: 11, again: 4, flower: true, family: 'Korbblütler', good: [], bad: [] },
  kresse: { cost: 1, price: 0, sow: [[11, 16]], ripe: 7, again: 2, flower: true, shade: true, frost: true, family: 'Kapuzinerkressengewächse', good: [], bad: [] },
};
export const PLANT_IDS = Object.keys(PLANTS) as PlantId[];

export type Ground = 'wild' | 'gras' | 'beet' | 'weg' | 'mulch' | 'blumen' | 'tonne' | 'kompost' | 'grill' | 'feuer' | 'werkbank';
export type BuildId = 'beet' | 'weg' | 'mulch' | 'blumen' | 'grill' | 'feuer' | 'tonne' | 'kompost' | 'haus2' | 'haus3' | 'entfernen';
export const BUILDS: { id: BuildId; cost: number; time: number }[] = [
  { id: 'beet', cost: 0, time: 2 },
  { id: 'weg', cost: 1, time: 1 },
  { id: 'mulch', cost: 0, time: 1 },
  { id: 'blumen', cost: 1, time: 1 },
  { id: 'grill', cost: 20, time: 2 },
  { id: 'feuer', cost: 15, time: 2 },
  { id: 'tonne', cost: 12, time: 2 },
  { id: 'kompost', cost: 10, time: 2 },
  { id: 'haus2', cost: 35, time: 5 },
  { id: 'haus3', cost: 60, time: 7 },
  { id: 'entfernen', cost: 0, time: 1 },
];
export type UpgradeId = 'hacke' | 'bretter' | 'kanne' | 'sae' | 'korb' | 'akku' | 'schlauch' | 'computer';
/** Bessere Werkzeuge von der Werkbank. */
export const UPGRADES: { id: UpgradeId; cost: number }[] = [
  { id: 'bretter', cost: 20 },
  { id: 'hacke', cost: 25 },
  { id: 'kanne', cost: 30 },
  { id: 'sae', cost: 40 },
  { id: 'korb', cost: 45 },
  { id: 'akku', cost: 60 },
  { id: 'schlauch', cost: 90 },
  { id: 'computer', cost: 240 },
];
export type Tool = 'hacke' | 'kanne' | 'saat' | 'schere' | 'korb' | 'bauen';
export type Weather = 'mild' | 'trocken' | 'regen' | 'hitze' | 'frost';
