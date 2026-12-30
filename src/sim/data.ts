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
/** Übliches Gartenwissen für Mitteleuropa, auf ganze Wochen gerundet.
 *  Preise: Wer länger wartet oder mehr riskiert, verdient je Woche mehr. `weeklyProfit` rechnet es aus, tests/balance.test.ts bewacht es. */
export const PLANTS: Record<PlantId, Plant> = {
  radieschen: { cost: 1, price: 2, sow: [[1, 26]], ripe: 4, shade: true, family: 'Kreuzblütler', good: ['salat', 'moehre', 'erbse'], bad: ['gurke'] },
  salat: { cost: 2, price: 5, sow: [[1, 22]], ripe: 7, shade: true, family: 'Korbblütler', good: ['radieschen', 'moehre', 'zwiebel', 'bohne'], bad: [] },
  spinat: { cost: 1, price: 4, sow: [[1, 8], [21, 26]], ripe: 7, shade: true, family: 'Fuchsschwanzgewächse', good: ['erbse', 'kartoffel', 'tomate'], bad: [] },
  moehre: { cost: 1, price: 9, sow: [[1, 14]], ripe: 13, family: 'Doldenblütler', good: ['zwiebel', 'salat', 'radieschen', 'erbse'], bad: [] },
  zwiebel: { cost: 2, price: 14, sow: [[1, 8]], ripe: 18, family: 'Lauchgewächse', good: ['moehre', 'salat', 'gurke'], bad: ['bohne', 'erbse'] },
  erbse: { cost: 1, price: 8, sow: [[1, 8]], ripe: 12, family: 'Hülsenfrüchtler', good: ['moehre', 'radieschen', 'spinat', 'gurke'], bad: ['zwiebel', 'kartoffel', 'tomate', 'bohne'] },
  kartoffel: { cost: 3, price: 12, sow: [[5, 11]], ripe: 14, family: 'Nachtschattengewächse', good: ['spinat', 'bohne'], bad: ['tomate', 'erbse', 'gurke', 'kuerbis'] },
  tomate: { cost: 5, price: 5, sow: [[11, 14]], house: [7, 14], ripe: 10, again: 2, frost: true, family: 'Nachtschattengewächse', good: ['spinat', 'salat', 'zwiebel'], bad: ['kartoffel', 'erbse', 'gurke'] },
  gurke: { cost: 4, price: 4, sow: [[11, 16]], house: [7, 16], ripe: 8, again: 2, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel', 'erbse', 'salat'], bad: ['tomate', 'kartoffel', 'radieschen'] },
  zucchini: { cost: 3, price: 3, sow: [[11, 16]], ripe: 7, again: 2, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel'], bad: ['gurke'] },
  bohne: { cost: 2, price: 4, sow: [[11, 19]], ripe: 9, again: 3, frost: true, family: 'Hülsenfrüchtler', good: ['kartoffel', 'gurke', 'zucchini', 'salat'], bad: ['zwiebel', 'erbse'] },
  kuerbis: { cost: 4, price: 20, sow: [[11, 14]], ripe: 16, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel'], bad: ['kartoffel', 'gurke'] },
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
export type UpgradeId = 'hacke' | 'bretter' | 'mulchen' | 'terra' | 'kanne' | 'tonkugeln' | 'schlauch' | 'computer' | 'sae' | 'korb' | 'kasse' | 'bienen' | 'schnur' | 'akku' | 'bank' | 'nadel';
export type Branch = 'boden' | 'wasser' | 'ernte' | 'nachbarn';
/** Der Werkzeugbaum: vier Zweige, jeder von oben nach unten. Eine Stufe setzt die vorige voraus. */
export const TREE: Record<Branch, { id: UpgradeId; cost: number }[]> = {
  boden: [{ id: 'hacke', cost: 25 }, { id: 'bretter', cost: 30 }, { id: 'mulchen', cost: 55 }, { id: 'terra', cost: 130 }],
  wasser: [{ id: 'kanne', cost: 30 }, { id: 'tonkugeln', cost: 45 }, { id: 'schlauch', cost: 90 }, { id: 'computer', cost: 240 }],
  ernte: [{ id: 'sae', cost: 40 }, { id: 'korb', cost: 45 }, { id: 'kasse', cost: 80 }, { id: 'bienen', cost: 140 }],
  nachbarn: [{ id: 'schnur', cost: 25 }, { id: 'akku', cost: 60 }, { id: 'bank', cost: 60 }, { id: 'nadel', cost: 90 }],
};
export const UPGRADES = Object.values(TREE).flat();
/** Was man als Nächstes kaufen könnte: je Zweig die erste Stufe, die noch fehlt. */
export const nextUpgrades = (owned: readonly UpgradeId[]) => Object.values(TREE).flatMap(b => b.find(u => !owned.includes(u.id)) ?? []);
export type Tool = 'hacke' | 'kanne' | 'saat' | 'schere' | 'korb' | 'bauen';
export type Weather = 'mild' | 'trocken' | 'regen' | 'hitze' | 'frost';
