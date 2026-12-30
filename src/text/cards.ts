import { GOALS, UPGRADES, type Report, type Act, type Card, type Offence } from '../sim';
import { checkName, checkValue } from './checks';
import { MONTHS, UPGRADE_TEXT, WEATHER, dateName, meters } from './names';

/** Briefe, Gespräche und Berichte. Die Regeln liefern nur Kennung und Zahlen, hier steht der Wortlaut. */
export interface Page { kind: 'brief' | 'gespraech' | 'bericht'; from: string; title: string; text: string; choices: string[] }
const VEREIN = 'KGV Abendfrieden 1923 e. V.';
const page = (kind: Page['kind'], from: string, title: string, text: string, ...choices: string[]): Page => ({ kind, from, title, text, choices });

const STAGES: Page[] = ([
    ['gespraech', 'Frau Yıldız, Parzelle 18', 'Die ersten drei Felder', '„Klein, aber ordentlich! So fängt man an. Hier, unser alter Grill. Er rostet nur außen.“\n\nDu kannst einmal kostenlos einen Grill aufstellen (B). Dazu 5 € für Saatgut.', 'Danke!'],
    ['gespraech', 'Frau Yıldız, Parzelle 18', 'Acht Felder', '„Jetzt reden schon die Leute. Nur Gutes! Setz ein paar Blumen dazu, dann reden sie noch besser. Und schau mal auf die Werkbank im Hof, da gibt es gutes Werkzeug.“\n\nSie steckt dir 10 € zu.', 'Danke!'],
    ['gespraech', 'Jonas, Parzelle 19', 'Vierzehn Felder', '„Wow, richtig regenerativ. Ich hab hier eine Feuerschale aus einer Waschmaschinentrommel. Ist quasi Kunst.“\n\nDu kannst einmal kostenlos eine Feuerschale aufstellen (B).', 'Danke, Jonas'],
    ['brief', VEREIN, 'Zwanzig Felder', 'Der Vorstand hat Ihre Fortschritte bemerkt und einen Zuschuss von 15 € bewilligt. Bitte freuen Sie sich im Rahmen der Ruhezeiten.', 'Im Rahmen freuen'],
    ['gespraech', 'Horst, über die Hecke', 'Achtundzwanzig Felder', '„Hab nachgezählt. Achtundzwanzig.“\n\nEr legt 20 € auf den Zaunpfahl. „Für Dünger. Nicht für Quatsch.“', 'Nicken'],
    ['brief', VEREIN, 'Ein Drittel', 'Sie bewirtschaften ein volles Drittel. Beiliegend 25 € und eine Urkunde. Die Urkunde ist nach Gebrauch zurückzugeben.', 'Urkunde ansehen'],
  ] as [Page['kind'], string, string, string, string][]).map(p => page(...p));

/** Tipps beim Besuch, je Monat zwei. Sie müssen zu den Pflanzendaten in src/sim/data.ts passen. */
const YILDIZ: [string, string][] = [
  ['„Im März? Radieschen, Spinat, Zwiebeln. Die halten Kälte aus. Tomaten halten nur Reden aus.“', '„Setz Möhren neben Zwiebeln. Die passen aufeinander auf. Wie mein Mann und ich, nur leiser.“'],
  ['„Jetzt kommen die Kartoffeln in die Erde. Horst macht das auch, aber mit Wasserwaage.“', '„Unten an der Hecke ist Schatten. Salat mag das, Radieschen auch. Alles andere schmollt.“'],
  ['„Nach den Eisheiligen darf alles raus. Vorher schläft bei mir die Tomate im Wohnzimmer. Auf dem Sessel.“', '„Bohnen neben Gurken, das ist Liebe. Bohnen neben Zwiebeln, das ist Eigentümerversammlung.“'],
  ['„Gurken und Zucchini brauchen Bienen. Pflanz Blumen in die Nähe, dann kommen sie von allein.“', '„Tee? Setz dich. Unkraut läuft nicht weg. Leider.“'],
  ['„Bei Hitze zählt ein Tag für zwei. Lieber einmal mehr gießen als einmal zu spät.“', '„Zucchini musst du dauernd ernten. Dreh dich einmal um, und du hast ein Kanu.“'],
  ['„Jetzt kannst du noch einmal Spinat säen. Der mag den Herbst. Einer muss ja.“', '„Nicht zweimal hintereinander dieselbe Familie ins selbe Beet. Das gibt Ärger, frag meine Schwägerin.“'],
  ['„Säen lohnt sich kaum noch. Jetzt wird geerntet, gekocht und verschenkt. In der Reihenfolge.“', '„Riechst du das? So riecht September. Horst sagt, das ist mein Kompost.“'],
  ['„Ernte alles, bevor es friert. Kürbis verzeiht viel, aber das nicht.“', '„Ein ganzes Jahr hast du geschafft! Dein Vorgänger ist im Juli weggezogen. Nachts.“'],
];
function offence(o: Offence): string {
  if (o.type === 'hecke') return `bei Ihrer Hecke wurde nach Ablauf der Frist erneut eine Überhöhe von ${o.over} cm festgestellt. Es herrschte Windstille.`;
  if (o.type === 'laerm') return 'Sie haben während der Mittagsruhe eine motorbetriebene Heckenschere geführt. Der Zeuge H. gibt an, er habe „fast geschlafen“.';
  return 'Sie haben trotz Waldbrandgefahr ein Feuer entzündet. Der Zeuge H. saß zur Beweissicherung bis zum Schluss daneben.';
}
const ANSWERS: Partial<Record<Act, string>> = { mulch: 'Nach Rindenmulch fragen', wetter: 'Nach dem Wetter fragen', bier: 'Ein Bier anbieten (2 €)', strauss: 'Einen Blumenstrauß schenken', wurst: 'Bratwurst für alle (6 €)', gemuese: 'Nur Gemüse vom Beet (2 €)', nein: 'Doch nicht' };
const answers = (acts: readonly Act[]) => acts.map(a => ANSWERS[a] ?? a);
const order = (a: Act) => { const u = UPGRADES.find(u => u.id === a); return u ? `${UPGRADE_TEXT[u.id].name}, ${u.cost} €: ${UPGRADE_TEXT[u.id].info}` : 'Zurück'; };

export function cardText(c: Card): Page {
  switch (c.id) {
    case 'tag1': return page('brief', VEREIN, 'Überlassung der Parzelle 17 auf Probe',
    'Sehr geehrtes Neumitglied,\n\nmindestens ein Drittel der Pflanzfläche ist mit Gemüse zu bebauen. Nach Abzug von Laube, Hof und einer Fläche, über die wir nicht sprechen, sind das 37 Felder. Ihr Vorgänger hatte 36.\n\nNeulingen gewähren wir ein Aufbaujahr: Im März genügen 4 Felder, danach wird es jeden Monat etwas mehr. Fangen Sie klein an, aber pflegen Sie es.\n\nBeginnen Sie mit Hacke (1) und Saatgut (3). Was wann gesät wird, steht im Gartenkalender (K). Lassen Sie sich Zeit. Der Vorstand tut das auch.\n\nMit Gartenfreundesgruß\nDer Vorstand\n\nPS: Laufen mit Pfeiltasten oder WASD. Zum Arbeiten E gedrückt halten, mit F benutzt du Dinge und sprichst Leute an. Alles Weitere unter Esc.', 'Ärmel hochkrempeln');
    case 'tag2': return page('gespraech', 'Frau Yıldız, Parzelle 18', 'Durst', '„Schön geworden! Aber gießen musst du schon. Die Tonne steht auf dem Hof vor der Laube, da machst du die Kanne voll. Jeden zweiten Tag reicht, aber drei trockene, und alles ist hin. Frag nicht, woher ich das weiß. Ich weiß es von deinem Vorgänger.\n\nUnd komm mal rüber, wenn du Zeit hast. Mein Tor ist gleich rechts am Weg, das ist immer offen.“', 'Danke, Frau Yıldız');
    case 'tag3': return page('gespraech', 'Frau Yıldız, Parzelle 18', 'Horst kommt',
    '„Heute kontrolliert Horst die Hecken, um 11 Uhr und um halb sechs. Erlaubt sind 1,25 m. Deine ist höher. Dafür sieht er so auch nicht rein.\n\nIn der Laube liegt noch eine Motorschere (bei den Werkzeugen, Taste 1). Die ist viermal so schnell. Aber zwischen 13 und 15 Uhr ist Mittagsruhe! Wenn er dich dabei drei Sekunden lang sieht, schreibt er es auf.“', 'Hecke im Blick behalten');
    case 'tag4': return page('gespraech', 'Jonas, Parzelle 19', 'Raumkonzept', '„Hey! Mit B kannst du alles selbst anlegen, einfach da, wo du stehst: Beete, Wege, sogar ein Gewächshaus. Lass Wege dazwischen, wenn du auf den Beeten rumläufst, wird der Boden fest.\n\nUnd unten an der Hecke ist Schatten, da wächst nur Salat. Hab ich aus einem Podcast.“', 'Danke, Jonas');
    case 'eisheilige': return page('gespraech', 'Frau Yıldız, Parzelle 18', 'Die Eisheiligen', '„Morgen Nacht kommen die Eisheiligen, mit Frost. Danach darf alles raus: Tomaten, Gurken, Zucchini, Bohnen. Keinen Tag früher!“', 'Tomaten festhalten');
    case 'antrag': return page('brief', VEREIN, 'Formular 12b', 'Antrag auf Errichtung eines lichtdurchlässigen Baukörpers zu gärtnerischen Zwecken.\n\nBearbeitungszeit: drei Tage. Bitte in doppelter Ausfertigung. Bitte nicht nachfragen.', 'Antrag stellen', 'Lieber nicht');
    case 'genehmigt': return page('brief', VEREIN, 'Genehmigung', 'Ihrem Antrag 12b wird stattgegeben. Die Genehmigung gilt für genau ein Gewächshaus.\n\nWir weisen darauf hin, dass Glas durchsichtig ist.', 'Einrahmen');
    case 'heckeGut': return page('gespraech', 'Horst, am Gartentor', 'Nachmessung', '„Unter eins fünfundzwanzig. Kann man nichts sagen.“\n\nEr wirkt enttäuscht. Der Zettel ist weg.', 'Freundlich nicken');
    case 'heim': return page('gespraech', 'Gartentor', 'Feierabend?', 'Das Fahrrad lehnt am Zaun. Der Rest des Tages läuft dir nicht weg.', 'Nach Hause fahren', 'Noch bleiben');
    case 'strauss': return page('gespraech', 'Horst', 'Blumen', '„Für mich?“\n\nHorst sucht im Strauß nach einem Verstoß. Er findet keinen. Dann geht er sehr schnell in seine Laube, eine Vase holen.', 'Leise lächeln');
    case 'wurst': return page('gespraech', 'Am Grill', 'Bratwurst', 'Horst ist da, bevor die erste Wurst liegt. „Sie müssen die öfter wenden.“ Er nimmt dir die Zange ab.\n\nFrau Yıldız bringt Salat, Jonas eine Marinade, die noch lebt.', 'Teller verteilen');
    case 'gemuese': return page('gespraech', 'Am Grill', 'Grillgemüse', 'Jonas ist gerührt. Frau Yıldız würzt nach. Horst steht am Zaun und sagt laut: „Das ist kein Grillen, das ist Erwärmen.“', 'Teller verteilen');
    case 'mulch': return page('gespraech', 'Horst', 'Rindenmulch', '„Rindenmulch. Da machen die meisten schon beim Kauf den ersten Fehler.“\n\nEr redet jetzt etwa eine Stunde. Auch, wenn du weggehst.', 'Langsam weggehen');
    case 'bier': return page('gespraech', 'Horst', 'Ein Bier', '„Aber nur eins.“\n\nHorst sieht für zwei Stunden nur noch das Bier.', 'Prost');
    case 'schonGeredet': return page('gespraech', 'Horst', 'Plausch', '„Für heute ist alles gesagt.“', 'Verstanden');
    case 'antragLaeuft': return page('brief', VEREIN, 'Formular 12b', `Ihr Antrag befindet sich in Bearbeitung. Voraussichtliche Dauer: noch ${c.days} ${c.days === 1 ? 'Tag' : 'Tage'}.\n\nDurch Ihre Nachfrage hat sich nichts verlängert. Diesmal.`, 'Verstanden');
    case 'vermerk': return page('brief', VEREIN, 'Aktenvermerk', `Sehr geehrtes Probemitglied,\n\n${offence(c.why)}\n\nDies ist Vermerk Nr. ${c.count}. Jeder dritte Vermerk löst eine Abmahnung aus.`, 'Zur Kenntnis genommen');
    case 'zettel': return page('brief', 'Zettel am Gartentor', 'Ihre Hecke', `${meters(c.cm)}. Erlaubt: 1,25 m.\n\nIch habe zweimal gemessen. Einmal für Sie, einmal für mich.\n\nFrist: drei Tage.\n\nGez. Horst`, 'Zettel einstecken');
    case 'abmahnung': return page('brief', VEREIN, 'Abmahnung', `Sehr geehrtes Probemitglied,\n\n${offence(c.why)}\n\nWir fordern Sie auf, dies künftig zu unterlassen und auch nicht so zu schauen.\n\nEs handelt sich um Ihren dritten Vermerk. Die Akte hat jetzt einen eigenen Ordner.\n\nMit Gartenfreundesgruß\nDer Vorstand`, 'Abheften');
    case 'feuerGeschichte': return page('gespraech', 'Am Lagerfeuer', 'Es knistert', ['Horst erzählt vom großen Heckenstreit 1987. Es gab keine Sieger. Es gab auch keine Hecke mehr.', 'Jonas spielt Gitarre. Er kann drei Akkorde. Horst kennt zu allen dreien denselben Schlager.', 'Frau Yıldız verrät ihr Geheimnis für große Tomaten: „Ich rede mit ihnen.“ Horst nickt. „Ich mit den Kartoffeln.“ Stille.', 'Horst schaut lange ins Feuer. „Eigentlich“, sagt er, „ist es ganz schön hier.“ Alle tun so, als hätten sie nichts gehört.'][c.day % 4], 'Noch ein Scheit auflegen');
    case 'wetter': return page('gespraech', 'Horst', 'Das Knie', { mild: '„Morgen mild. Sagt das Knie.“', trocken: '„Morgen trocken. Gießen Sie, sag ich.“', regen: '„Morgen Regen. Das linke Knie irrt sich nie.“', hitze: '„Morgen Hitze. Da gieß ich zweimal. Und schau, wer’s nicht tut.“', frost: '„Morgen Nacht friert’s. Tomaten vor den Eisheiligen, das machen nur Zugezogene.“', x: '„Für morgen sagt das Knie nichts. Das ist kein gutes Zeichen.“' }[c.weather ?? 'x'], 'Bedächtig nicken');
    case 'etappe': return STAGES[c.stage];
    case 'horst': return c.home
      ? page('gespraech', 'Horst, Parzelle 16', 'Besuch', '„Das Tor war zu.“\n\nEr schaut auf deine Schuhe. „Aber wenn Sie schon mal da sind.“', ...answers(c.acts))
      : page('gespraech', 'Horst, über die Hecke', 'Plausch', '„Na. Auch schon da.“', ...answers(c.acts));
    case 'yildiz': return page('gespraech', 'Frau Yıldız, Parzelle 18', 'Besuch', YILDIZ[Math.min(7, Math.floor((c.day - 1) / 4))][c.day % 2], 'Danke für den Tipp');
    case 'yildizSchon': return page('gespraech', 'Frau Yıldız, Parzelle 18', 'Schon wieder da?', '„Ich freu mich ja, aber deine Beete gießen sich nicht von allein. Komm morgen wieder.“', 'Bis morgen');
    case 'grillen': return page('gespraech', 'Am Grill', 'Was kommt drauf?', 'Die Kohle glüht. Drei Parzellen weiter hebt jemand die Nase.', ...answers(c.acts));
    case 'feuer': return c.ban
      ? page('gespraech', 'An der Feuerschale', 'Waldbrandgefahr', 'Seit Tagen kein Regen. Am Vereinsheim hängt ein Schild: „Offenes Feuer verboten. Auch kleines. Auch gemütliches.“', 'Trotzdem anzünden (3 €)', 'Lieber nicht')
      : page('gespraech', 'An der Feuerschale', 'Ein Feuer?', 'Das Holz ist trocken, der Abend mild. Heute darf es bis 22 Uhr gehen.', 'Anzünden (3 €)', 'Lieber nicht');
    case 'werkbank': return page('gespraech', 'An der Werkbank', 'Werkzeug bestellen', c.acts.length > 1 ? `Der Katalog „Der Kleingärtner“, Ausgabe 1994. Die Preise gelten noch. Du hast ${c.money} €.` : 'Du besitzt alles, was der Katalog hergibt. Horst nennt es „Fuhrpark“.', ...c.acts.map(order));
    case 'feierabend': return page('bericht', dateName(c.report.day), 'Feierabend', reportText(c.report), 'Nächster Tag');
  }
}

function reportText(r: Report): string {
  const l: string[] = [];
  if (r.sold) l.push(`Verkauf am Gartentor: ${r.sold} €.`);
  if (r.honey) l.push(`Honig vom Bienenstock: ${r.honey} €.`);
  if (r.weather === 'regen') l.push('Es hat geregnet. Alle Beete im Freien sind versorgt.');
  if (r.weather === 'frost') l.push('Nachts hat es gefroren.');
  if (r.frozen) l.push(`Erfrorene Pflanzen: ${r.frozen}. Der Baumarkt freut sich auf dich.`);
  if (r.dried) l.push(`Vertrocknete Felder: ${r.dried}.`);
  if (r.weeds) l.push(`Neues Unkraut: ${r.weeds}.`);
  if (r.ripe) l.push(`Neu erntereif: ${r.ripe}.`);
  if (r.praise) l.push(`Deine Blumen werden vom Weg aus bewundert (+${r.praise} Frieden).`);
  if (r.bench) l.push('Auf deiner Bank saß wieder jemand (+1 Frieden).');
  if (r.month < GOALS.length) l.push(`Gemüse: ${r.area} Felder. Ziel im ${MONTHS[r.month]}: ${GOALS[r.month]}${r.goalMet ? ', geschafft.' : '.'}`);
  if (r.checks) l.push('', `Zwischenstand ${MONTHS[r.month]}:`, ...r.checks.map(c => `${c.ok ? '✓' : '✗'} ${checkName(c)}: ${checkValue(c)}`));
  return `${l.join('\n')}\n\nMorgen: ${WEATHER[r.tomorrow]}.`;
}
