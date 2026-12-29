export type PlantId = 'radieschen' | 'salat' | 'spinat' | 'moehre' | 'zwiebel' | 'erbse' | 'kartoffel' | 'tomate' | 'gurke' | 'zucchini' | 'bohne' | 'kuerbis'
  | 'stiefmuetterchen' | 'ringelblume' | 'lavendel' | 'sonnenblume' | 'kresse';
export interface Plant {
  name: string; cost: number; price: number;
  /** Aussaat oder Pflanzung in Spieltagen. Ein Spieltag ist eine Woche, vier sind ein Monat, Tag 1 ist Anfang März. */
  sow: [number, number][]; house?: [number, number];
  ripe: number; again?: number; // Tage bis zur ersten und zu jeder weiteren Ernte
  frost?: boolean; shade?: boolean; fruit?: boolean; flower?: boolean; // frostempfindlich, schattenverträglich, braucht Bestäuber
  family: string; good: PlantId[]; bad: PlantId[];
}
/** Übliches Gartenwissen für Mitteleuropa, auf ganze Wochen gerundet. */
export const PLANTS: Record<PlantId, Plant> = {
  radieschen: { name: 'Radieschen', cost: 1, price: 3, sow: [[1, 26]], ripe: 4, shade: true, family: 'Kreuzblütler', good: ['salat', 'moehre', 'erbse'], bad: ['gurke'] },
  salat: { name: 'Salat', cost: 1, price: 4, sow: [[1, 22]], ripe: 7, shade: true, family: 'Korbblütler', good: ['radieschen', 'moehre', 'zwiebel', 'bohne'], bad: [] },
  spinat: { name: 'Spinat', cost: 1, price: 4, sow: [[1, 8], [21, 26]], ripe: 7, shade: true, family: 'Fuchsschwanzgewächse', good: ['erbse', 'kartoffel', 'tomate'], bad: [] },
  moehre: { name: 'Möhren', cost: 1, price: 6, sow: [[1, 14]], ripe: 13, family: 'Doldenblütler', good: ['zwiebel', 'salat', 'radieschen', 'erbse'], bad: [] },
  zwiebel: { name: 'Zwiebeln', cost: 1, price: 7, sow: [[1, 8]], ripe: 18, family: 'Lauchgewächse', good: ['moehre', 'salat', 'gurke'], bad: ['bohne', 'erbse'] },
  erbse: { name: 'Erbsen', cost: 1, price: 6, sow: [[1, 8]], ripe: 12, family: 'Hülsenfrüchtler', good: ['moehre', 'radieschen', 'spinat', 'gurke'], bad: ['zwiebel', 'kartoffel', 'tomate', 'bohne'] },
  kartoffel: { name: 'Kartoffeln', cost: 2, price: 8, sow: [[5, 11]], ripe: 14, family: 'Nachtschattengewächse', good: ['spinat', 'bohne'], bad: ['tomate', 'erbse', 'gurke', 'kuerbis'] },
  tomate: { name: 'Tomaten', cost: 4, price: 6, sow: [[11, 14]], house: [7, 14], ripe: 10, again: 2, frost: true, family: 'Nachtschattengewächse', good: ['spinat', 'salat', 'zwiebel'], bad: ['kartoffel', 'erbse', 'gurke'] },
  gurke: { name: 'Gurken', cost: 3, price: 5, sow: [[11, 16]], house: [7, 16], ripe: 8, again: 2, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel', 'erbse', 'salat'], bad: ['tomate', 'kartoffel', 'radieschen'] },
  zucchini: { name: 'Zucchini', cost: 3, price: 3, sow: [[11, 16]], ripe: 7, again: 1, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel'], bad: ['gurke'] },
  bohne: { name: 'Buschbohnen', cost: 1, price: 4, sow: [[11, 19]], ripe: 9, again: 3, frost: true, family: 'Hülsenfrüchtler', good: ['kartoffel', 'gurke', 'zucchini', 'salat'], bad: ['zwiebel', 'erbse'] },
  kuerbis: { name: 'Kürbis', cost: 3, price: 16, sow: [[11, 14]], ripe: 16, frost: true, fruit: true, family: 'Kürbisgewächse', good: ['bohne', 'zwiebel'], bad: ['kartoffel', 'gurke'] },
  // Blumen: `ripe` ist der Blühbeginn, `again` die Zeit bis zum nächsten Strauß
  stiefmuetterchen: { name: 'Stiefmütterchen', cost: 1, price: 0, sow: [[1, 6]], ripe: 1, again: 3, flower: true, shade: true, family: 'Veilchengewächse', good: [], bad: [] },
  ringelblume: { name: 'Ringelblumen', cost: 1, price: 0, sow: [[5, 14]], ripe: 8, again: 2, flower: true, family: 'Korbblütler', good: [], bad: [] },
  lavendel: { name: 'Lavendel', cost: 3, price: 0, sow: [[5, 12]], ripe: 8, again: 3, flower: true, family: 'Lippenblütler', good: [], bad: [] },
  sonnenblume: { name: 'Sonnenblumen', cost: 1, price: 0, sow: [[7, 12]], ripe: 11, again: 4, flower: true, family: 'Korbblütler', good: [], bad: [] },
  kresse: { name: 'Kapuzinerkresse', cost: 1, price: 0, sow: [[11, 16]], ripe: 7, again: 2, flower: true, shade: true, frost: true, family: 'Kapuzinerkressengewächse', good: [], bad: [] },
};
export const PLANT_IDS = Object.keys(PLANTS) as PlantId[];
export const MONTHS = ['März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober'];

export type Ground = 'wild' | 'gras' | 'beet' | 'weg' | 'blumen' | 'tonne' | 'kompost' | 'grill' | 'feuer' | 'werkbank';
export const BUILD_GROUPS: { name: string; ids: BuildId[] }[] = [
  { name: 'Boden', ids: ['beet', 'weg', 'blumen'] }, { name: 'Gemütlich', ids: ['grill', 'feuer'] }, { name: 'Nützlich', ids: ['tonne', 'kompost'] },
  { name: 'Gewächshaus', ids: ['haus2', 'haus3'] }, { name: 'Abreißen', ids: ['entfernen'] },
];
export type BuildId = 'beet' | 'weg' | 'blumen' | 'grill' | 'feuer' | 'tonne' | 'kompost' | 'haus2' | 'haus3' | 'entfernen';
export const BUILDS: { id: BuildId; name: string; cost: number; time: number; info: string }[] = [
  { id: 'beet', name: 'Beet', cost: 0, time: 2, info: 'Hier wächst Gemüse. Nicht drauftreten.' },
  { id: 'weg', name: 'Weg', cost: 1, time: 1, info: 'Darauf läufst du schneller, und kein Beet leidet.' },
  { id: 'blumen', name: 'Wildblumen', cost: 1, time: 1, info: 'Pflegeleicht. Bienen bringen mehr Gurken, Zucchini und Kürbis im Umkreis.' },
  { id: 'grill', name: 'Grill', cost: 20, time: 2, info: 'Bratwurst verbindet. Nicht in der Mittagsruhe.' },
  { id: 'feuer', name: 'Feuerschale', cost: 15, time: 2, info: 'Ab 17 Uhr. Dann dauert der Tag bis 22 Uhr. Nicht bei Trockenheit.' },
  { id: 'tonne', name: 'Tonne', cost: 12, time: 2, info: 'Noch eine Stelle zum Wasserholen.' },
  { id: 'kompost', name: 'Kompost', cost: 10, time: 2, info: 'Mehr Ertrag auf Beeten bis zwei Felder entfernt.' },
  { id: 'haus2', name: 'Gewächshaus 2 × 2', cost: 35, time: 5, info: 'Schützt vor Frost, hält aber den Regen ab. Braucht eine Genehmigung.' },
  { id: 'haus3', name: 'Gewächshaus 3 × 3', cost: 60, time: 7, info: 'Schützt vor Frost, hält aber den Regen ab. Braucht eine Genehmigung.' },
  { id: 'entfernen', name: 'Entfernen', cost: 0, time: 1, info: 'Macht Gebautes wieder zu Rasen und nimmt Pflanzen heraus.' },
];
export type UpgradeId = 'hacke' | 'bretter' | 'kanne' | 'sae' | 'korb' | 'akku' | 'schlauch' | 'computer';
/** Bessere Werkzeuge von der Werkbank. */
export const UPGRADES: { id: UpgradeId; name: string; cost: number; info: string }[] = [
  { id: 'bretter', name: 'Trittbretter', cost: 20, info: 'Beete werden beim Betreten nicht mehr fest.' },
  { id: 'hacke', name: 'Gute Hacke', cost: 25, info: 'Alles mit der Hacke geht doppelt so schnell.' },
  { id: 'kanne', name: 'Große Kanne', cost: 30, info: 'Fasst doppelt so viel Wasser.' },
  { id: 'sae', name: 'Säleiste', cost: 40, info: 'Bepflanzt drei Beete nebeneinander auf einmal.' },
  { id: 'korb', name: 'Erntewagen', cost: 45, info: 'Erntet drei Beete nebeneinander auf einmal.' },
  { id: 'akku', name: 'Akkuschere', cost: 60, info: 'Fast so schnell wie die Motorschere, aber leise.' },
  { id: 'schlauch', name: 'Gartenschlauch', cost: 90, info: 'Gießt drei Beete auf einmal, nie wieder nachfüllen.' },
  { id: 'computer', name: 'Bewässerungscomputer', cost: 240, info: 'Gießt jeden Morgen alles. Horst sagt, das sei kein Gärtnern.' },
];
export type Tool = 'hacke' | 'kanne' | 'saat' | 'schere' | 'korb' | 'hand' | 'bauen';
export const TOOLS: { id: Tool; name: string }[] = [
  { id: 'hacke', name: 'Hacke' }, { id: 'kanne', name: 'Gießkanne' }, { id: 'saat', name: 'Saatgut' },
  { id: 'schere', name: 'Heckenschere' }, { id: 'korb', name: 'Korb' }, { id: 'hand', name: 'Hand' }, { id: 'bauen', name: 'Bauen' },
];
export type Weather = 'mild' | 'trocken' | 'regen' | 'hitze' | 'frost';
export const WEATHER: Record<Weather, string> = { mild: 'mild', trocken: 'trocken', regen: 'Regen', hitze: 'Hitze', frost: 'klar, nachts Frost' };

export interface Card { id: string; kind: 'brief' | 'gespraech' | 'bericht'; from: string; title: string; text: string; choices: string[]; acts?: string[]; off?: boolean[] }
const VEREIN = 'KGV Abendfrieden 1923 e. V.';
const card = (id: string, kind: Card['kind'], from: string, title: string, text: string, ...choices: string[]): Card => ({ id, kind, from, title, text, choices });

export const CARDS = {
  tag1: () => card('info', 'brief', VEREIN, 'Überlassung der Parzelle 17 auf Probe',
    'Sehr geehrtes Neumitglied,\n\nmindestens ein Drittel der Pflanzfläche ist mit Gemüse zu bebauen. Nach Abzug von Laube, Hof und einer Fläche, über die wir nicht sprechen, sind das 37 Felder. Ihr Vorgänger hatte 36.\n\nNeulingen gewähren wir ein Aufbaujahr: Im März genügen 4 Felder, danach wird es jeden Monat etwas mehr. Fangen Sie klein an, aber pflegen Sie es.\n\nBeginnen Sie mit Hacke (1) und Saatgut (3). Was wann gesät wird, steht im Gartenkalender (K). Lassen Sie sich Zeit. Der Vorstand tut das auch.\n\nMit Gartenfreundesgruß\nDer Vorstand\n\nPS: Laufen mit Pfeiltasten oder WASD. Zum Arbeiten E gedrückt halten. Alles Weitere unter Esc.', 'Ärmel hochkrempeln'),
  tag2: () => card('info', 'gespraech', 'Frau Yıldız, Parzelle 18', 'Durst', '„Schön geworden! Aber gießen musst du schon. Die Tonne steht auf dem Hof vor der Laube, da machst du die Kanne voll. Jeden zweiten Tag reicht, aber drei trockene, und alles ist hin. Frag nicht, woher ich das weiß. Ich weiß es von deinem Vorgänger.“', 'Danke, Frau Yıldız'),
  tag3: () => card('info', 'gespraech', 'Frau Yıldız, Parzelle 18', 'Horst kommt',
    '„Heute kontrolliert Horst die Hecken, um 11 Uhr und um halb sechs. Erlaubt sind 1,25 m. Deine ist höher. Dafür sieht er so auch nicht rein.\n\nIn der Laube liegt noch eine Motorschere (Taste 4 zweimal drücken und auswählen). Die ist viermal so schnell. Aber zwischen 13 und 15 Uhr ist Mittagsruhe! Wenn er dich dabei drei Sekunden lang sieht, schreibt er es auf.“', 'Hecke im Blick behalten'),
  tag4: () => card('info', 'gespraech', 'Jonas, Parzelle 19', 'Raumkonzept', '„Hey! Mit B kannst du alles selbst anlegen, einfach da, wo du stehst: Beete, Wege, sogar ein Gewächshaus. Lass Wege dazwischen, wenn du auf den Beeten rumläufst, wird der Boden fest.\n\nUnd unten an der Hecke ist Schatten, da wächst nur Salat. Hab ich aus einem Podcast.“', 'Danke, Jonas'),
  eisheilige: () => card('info', 'gespraech', 'Frau Yıldız, Parzelle 18', 'Die Eisheiligen', '„Morgen Nacht kommen die Eisheiligen, mit Frost. Danach darf alles raus: Tomaten, Gurken, Zucchini, Bohnen. Keinen Tag früher!“', 'Tomaten festhalten'),
  antrag: () => card('antrag', 'brief', VEREIN, 'Formular 12b', 'Antrag auf Errichtung eines lichtdurchlässigen Baukörpers zu gärtnerischen Zwecken.\n\nBearbeitungszeit: drei Tage. Bitte in doppelter Ausfertigung. Bitte nicht nachfragen.', 'Antrag stellen', 'Lieber nicht'),
  antragLaeuft: (n: number) => card('info', 'brief', VEREIN, 'Formular 12b', `Ihr Antrag befindet sich in Bearbeitung. Voraussichtliche Dauer: noch ${n} ${n === 1 ? 'Tag' : 'Tage'}.\n\nDurch Ihre Nachfrage hat sich nichts verlängert. Diesmal.`, 'Verstanden'),
  genehmigt: () => card('info', 'brief', VEREIN, 'Genehmigung', 'Ihrem Antrag 12b wird stattgegeben. Die Genehmigung gilt für genau ein Gewächshaus.\n\nWir weisen darauf hin, dass Glas durchsichtig ist.', 'Einrahmen'),
  vermerk: (why: string, n: number) => card('info', 'brief', VEREIN, 'Aktenvermerk', `Sehr geehrtes Probemitglied,\n\n${why}\n\nDies ist Vermerk Nr. ${n}. Jeder dritte Vermerk löst eine Abmahnung aus.`, 'Zur Kenntnis genommen'),
  zettel: (cm: number) => card('info', 'brief', 'Zettel am Gartentor', 'Ihre Hecke', `${(cm / 100).toFixed(2).replace('.', ',')} m. Erlaubt: 1,25 m.\n\nIch habe zweimal gemessen. Einmal für Sie, einmal für mich.\n\nFrist: drei Tage.\n\nGez. Horst`, 'Zettel einstecken'),
  heckeGut: () => card('info', 'gespraech', 'Horst, am Gartentor', 'Nachmessung', '„Unter eins fünfundzwanzig. Kann man nichts sagen.“\n\nEr wirkt enttäuscht. Der Zettel ist weg.', 'Freundlich nicken'),
  abmahnung: (why: string) => card('info', 'brief', VEREIN, 'Abmahnung', `Sehr geehrtes Probemitglied,\n\n${why}\n\nWir fordern Sie auf, dies künftig zu unterlassen und auch nicht so zu schauen.\n\nEs handelt sich um Ihren dritten Vermerk. Die Akte hat jetzt einen eigenen Ordner.\n\nMit Gartenfreundesgruß\nDer Vorstand`, 'Abheften'),
  heim: () => card('heim', 'gespraech', 'Gartentor', 'Feierabend?', 'Das Fahrrad lehnt am Zaun. Der Rest des Tages läuft dir nicht weg.', 'Nach Hause fahren', 'Noch bleiben'),
  horst: (bier: boolean, strauss: boolean): Card => ({ ...card('horst', 'gespraech', 'Horst, über die Hecke', 'Plausch', '„Na. Auch schon da.“', 'Nach Rindenmulch fragen', 'Nach dem Wetter fragen', ...(bier ? ['Ein Bier anbieten (2 €)'] : []), ...(strauss ? ['Einen Blumenstrauß schenken'] : [])), acts: ['mulch', 'wetter', ...(bier ? ['bier'] : []), ...(strauss ? ['strauss'] : [])] }),
  strauss: () => card('info', 'gespraech', 'Horst', 'Blumen', '„Für mich?“\n\nHorst sucht im Strauß nach einem Verstoß. Er findet keinen. Dann geht er sehr schnell in seine Laube, eine Vase holen.', 'Leise lächeln'),
  grillen: (geld: number): Card => { const a: [string, string][] = [['Bratwurst für alle (6 €)', 'wurst'], ['Nur Gemüse vom Beet (2 €)', 'gemuese'], ['Doch nicht', 'nein']]; const ok = a.filter(([, k]) => k === 'nein' || geld >= (k === 'wurst' ? 6 : 2)); return { ...card('grillen', 'gespraech', 'Am Grill', 'Was kommt drauf?', 'Die Kohle glüht. Drei Parzellen weiter hebt jemand die Nase.', ...ok.map(x => x[0])), acts: ok.map(x => x[1]) }; },
  wurst: () => card('info', 'gespraech', 'Am Grill', 'Bratwurst', 'Horst ist da, bevor die erste Wurst liegt. „Sie müssen die öfter wenden.“ Er nimmt dir die Zange ab.\n\nFrau Yıldız bringt Salat, Jonas eine Marinade, die noch lebt.', 'Teller verteilen'),
  gemuese: () => card('info', 'gespraech', 'Am Grill', 'Grillgemüse', 'Jonas ist gerührt. Frau Yıldız würzt nach. Horst steht am Zaun und sagt laut: „Das ist kein Grillen, das ist Erwärmen.“', 'Teller verteilen'),
  feuer: (verbot: boolean): Card => ({ ...card('feuer', 'gespraech', 'An der Feuerschale', verbot ? 'Waldbrandgefahr' : 'Ein Feuer?', verbot ? 'Seit Tagen kein Regen. Am Vereinsheim hängt ein Schild: „Offenes Feuer verboten. Auch kleines. Auch gemütliches.“' : 'Das Holz ist trocken, der Abend mild. Heute darf es bis 22 Uhr gehen.', verbot ? 'Trotzdem anzünden (3 €)' : 'Anzünden (3 €)', 'Lieber nicht'), acts: ['an', 'nein'] }),
  feuerGeschichte: (n: number) => card('info', 'gespraech', 'Am Lagerfeuer', 'Es knistert', ['Horst erzählt vom großen Heckenstreit 1987. Es gab keine Sieger. Es gab auch keine Hecke mehr.', 'Jonas spielt Gitarre. Er kann drei Akkorde. Horst kennt zu allen dreien denselben Schlager.', 'Frau Yıldız verrät ihr Geheimnis für große Tomaten: „Ich rede mit ihnen.“ Horst nickt. „Ich mit den Kartoffeln.“ Stille.', 'Horst schaut lange ins Feuer. „Eigentlich“, sagt er, „ist es ganz schön hier.“ Alle tun so, als hätten sie nichts gehört.'][n % 4], 'Noch ein Scheit auflegen'),
  werkbank: (money: number, owned: UpgradeId[]): Card => { const l = UPGRADES.filter(u => !owned.includes(u.id)); return { ...card('werkbank', 'gespraech', 'An der Werkbank', 'Werkzeug bestellen', l.length ? `Auf der Werkbank liegt der Katalog „Der Kleingärtner“, Ausgabe 1994. Die Preise gelten noch.\n\nDu hast ${money} €.` : 'Du besitzt alles, was der Katalog hergibt. Horst nennt es „Fuhrpark“.', ...l.map(u => `${u.name}, ${u.cost} €: ${u.info}`), 'Zurück'), acts: [...l.map(u => u.id), 'nein'], off: [...l.map(u => u.cost > money), false] }; },
  etappe: (n: number) => card('info', ...([
    ['gespraech', 'Frau Yıldız, Parzelle 18', 'Die ersten drei Felder', '„Klein, aber ordentlich! So fängt man an. Hier, unser alter Grill. Er rostet nur außen.“\n\nDu kannst einmal kostenlos einen Grill aufstellen (B). Dazu 5 € für Saatgut.', 'Danke!'],
    ['gespraech', 'Frau Yıldız, Parzelle 18', 'Acht Felder', '„Jetzt reden schon die Leute. Nur Gutes! Setz ein paar Blumen dazu, dann reden sie noch besser. Und schau mal auf die Werkbank im Hof, da gibt es gutes Werkzeug.“\n\nSie steckt dir 10 € zu.', 'Danke!'],
    ['gespraech', 'Jonas, Parzelle 19', 'Vierzehn Felder', '„Wow, richtig regenerativ. Ich hab hier eine Feuerschale aus einer Waschmaschinentrommel. Ist quasi Kunst.“\n\nDu kannst einmal kostenlos eine Feuerschale aufstellen (B).', 'Danke, Jonas'],
    ['brief', VEREIN, 'Zwanzig Felder', 'Der Vorstand hat Ihre Fortschritte bemerkt und einen Zuschuss von 15 € bewilligt. Bitte freuen Sie sich im Rahmen der Ruhezeiten.', 'Im Rahmen freuen'],
    ['gespraech', 'Horst, über die Hecke', 'Achtundzwanzig Felder', '„Hab nachgezählt. Achtundzwanzig.“\n\nEr legt 20 € auf den Zaunpfahl. „Für Dünger. Nicht für Quatsch.“', 'Nicken'],
    ['brief', VEREIN, 'Ein Drittel', 'Sie bewirtschaften ein volles Drittel. Beiliegend 25 € und eine Urkunde. Die Urkunde ist nach Gebrauch zurückzugeben.', 'Urkunde ansehen'],
  ] as const)[n] as [Card['kind'], string, string, string, string]),
  mulch: () => card('info', 'gespraech', 'Horst', 'Rindenmulch', '„Rindenmulch. Da machen die meisten schon beim Kauf den ersten Fehler.“\n\nEr redet jetzt etwa eine Stunde. Auch, wenn du weggehst.', 'Langsam weggehen'),
  bier: () => card('info', 'gespraech', 'Horst', 'Ein Bier', '„Aber nur eins.“\n\nHorst sieht für zwei Stunden nur noch das Bier.', 'Prost'),
  wetter: (w: Weather | null) => card('info', 'gespraech', 'Horst', 'Das Knie', { mild: '„Morgen mild. Sagt das Knie.“', trocken: '„Morgen trocken. Gießen Sie, sag ich.“', regen: '„Morgen Regen. Das linke Knie irrt sich nie.“', hitze: '„Morgen Hitze. Da gieß ich zweimal. Und schau, wer’s nicht tut.“', frost: '„Morgen Nacht friert’s. Tomaten vor den Eisheiligen, das machen nur Zugezogene.“', x: '„Für morgen sagt das Knie nichts. Das ist kein gutes Zeichen.“' }[w ?? 'x'], 'Bedächtig nicken'),
  schonGeredet: () => card('info', 'gespraech', 'Horst', 'Plausch', '„Für heute ist alles gesagt.“', 'Verstanden'),
};
