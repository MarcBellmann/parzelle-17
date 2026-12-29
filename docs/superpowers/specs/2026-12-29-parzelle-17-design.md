# Parzelle 17: Entwurf

Stand: 29.12.2026. „(Vorschlag)“ markiert Entscheidungen von Claude, die der Auftraggeber noch nicht ausdrücklich bestätigt hat.

## Absicht

Ein deutscher Kleingarten-Simulator, leicht satirisch und zugleich realistisch. Es ist das erste Spiel des Auftraggebers, ohne Vorerfahrung in der Spieleentwicklung. Zweites Ziel: KI-gestützte Entwicklung lernen und möglichst viel automatisieren.

Der Witz entsteht, weil das Spiel echte Regeln (Drittelregelung, 24-m²-Laube, Mittagsruhe) todernst nimmt. Figuren werden liebevoll gezeichnet, nicht verhöhnt.

## Ziele

- Eine vollständige Saison von März bis Oktober, spielbar im Browser, auf Deutsch.
- Freies Herumlaufen mit eigener Figur in einer Pixelwelt.
- Gemütliches Tempo. Rückmeldung zum Prototyp: „derzeit geht das alles etwas zu schnell“.
- Horst ist eine spürbare Gefahr, der man ausweichen kann.
- Jede Änderung wird automatisch geprüft.

## Nicht-Ziele

Mehrspieler, Konten, Server, Bezahlung, 3D, weitere Sprachen, mehrere Saisons, Handysteuerung (Vorschlag: erste Version für Tastatur am Rechner).

## Was es zum Fehlschlag machen würde

Hektik, Strafen für langsames Spielen, Textwände, Witze auf Kosten von Gruppen, Gartenwissen, das falsch ist.

## Wege, die wir verglichen haben

1. **Webseite ohne Engine:** am einfachsten, aber ohne Bewegung.
2. **Phaser (gewählt):** lebendige 2D-Welt im Browser, per Link teilbar, gut automatisierbar.
3. **Godot:** am mächtigsten, aber mehr Einarbeitung und weniger automatisierbar.

Steuerung: Klicken mit Wochenrunden oder freies Laufen. **Gewählt: freies Laufen.** Preis dafür: mehr Aufwand, laufende Zeit statt Runden.

## Spielablauf

**Zeit (Vorschlag).** Ein Spieltag steht für eine Kalenderwoche. 32 Spieltage, vier je Monat, März bis Oktober. Ein Tag läuft von 8 bis 20 Uhr und dauert 8 Minuten. In den Einstellungen gibt es „gemütlich“ (12 Minuten) und „zügig“ (5 Minuten). Die Einstellung ändert nur die Uhr; Lauftempo, Arbeitsdauer und Horsts Reaktionszeit bleiben gleich. „Gemütlich“ ist damit bewusst auch leichter. Die Uhr steht still bei Briefen, Gesprächen, Menüs, Pause und wenn das Fenster nicht aktiv ist. Am Gartentor kann man jederzeit nach Hause fahren und den Tag beenden; um 20 Uhr endet er von selbst ohne Strafe. Wer stattdessen verbotenerweise in der Laube übernachtet, startet am nächsten Tag schon um 6 Uhr, riskiert aber, dass Horst es morgens bemerkt. Eine Saison dauert damit etwa vier Stunden, verteilt auf viele Sitzungen. Gespeichert wird automatisch nach jedem Tag im Browser.

**Einstieg.** Die ersten drei Tage führen je eine Sache ein: roden und säen, gießen, Horst. Höchstens ein Ereignis pro Tag.

**Steuerung.** Pfeiltasten oder WASD zum Laufen, E oder Leertaste zum Handeln, Zahlen 1 bis 6 für Werkzeuge, Esc für Pause. Werkzeuge: Hacke, Gießkanne, Saatgut, Heckenschere, Korb, Hand. Keine Ausdauerleiste; die Grenze ist allein die Zeit.

**Welt.** Parzelle 17 mit 6 × 8 Kacheln Pflanzfläche, Laube (Feldbett, Lager), Kompost, Wassertonne und Hecke. Dazu der Vereinsweg, die einsehbaren Ränder der Nachbarparzellen und das Vereinsheim mit Schwarzem Brett und kleinem Laden.

## Garten

Acht Pflanzen (Vorschlag): Radieschen, Salat, Kartoffeln, Möhren, Zwiebeln, Tomaten, Zucchini, Buschbohnen. Jede hat Aussaatfenster, Reifezeit, Wasserbedarf, Frostempfindlichkeit und gute wie schlechte Beetnachbarn nach üblichem Gartenwissen. Die Werte stehen in einer Datendatei mit Quellenangabe.

Tomaten, Zucchini und Bohnen erfrieren vor den Eisheiligen (Mitte Mai). Zucchini tragen absurd viel; ab der fünften nimmt sie niemand mehr geschenkt. Wetter je Tag: mild, Regen, trocken, Hitze, Frost (nur bis Mitte Mai und ab Oktober). Wildblumen locken Bienen an und erhöhen den Ertrag, gelten Horst aber als Unkraut.

Einnahmen: Verkauf am Gartentor. Ausgaben: Saatgut, Pflichtbeiträge, Dekoration. Man kann nicht pleitegehen: Radieschensamen sind bei leerem Geldbeutel gratis.

## Horst und die Regeln

Horst patrouilliert auf dem Vereinsweg nach einem lesbaren Tagesplan und hat ein sichtbares Blickfeld. **Ein Verstoß kommt nur in die Akte, wenn er ihn sieht.** Hecken, Laube und Kompost verdecken die Sicht. Bemerkt er etwas, erscheint zuerst ein Fragezeichen; wer binnen drei Sekunden aufhört oder in Deckung geht, kommt davon. Ablenken geht mit einem Plausch, einem Bier oder einer Frage zu Rindenmulch.

Verstöße: Lärm in der Mittagsruhe (13 bis 15 Uhr), Hecke über 1,25 m, zu großer Pool, Übernachten in der Laube, zu viel Wildwuchs. Dauerhafte Verstöße wie die Hecke zählen höchstens einmal je Woche. Paragrafen der Gartenordnung sind erfunden; echte Regeln werden sinngemäß richtig wiedergegeben.

**Vereinsfrieden** (0 bis 100) steigt durch Gespräche, Geschenke und Gemeinschaftsarbeit. Nachbarn: Horst (Parzelle 16), Frau Yıldız (18, großzügig, bestes Gemüse der Anlage) und Jonas (19, Lastenrad, Permakultur, ahnungslos). Rund 20 Ereignisse, darunter Eisheilige, Sommerfest, Jahreshauptversammlung, Aufstellpool und Zucchinischwemme.

### Zwei Arten von Verstößen (Vorschlag)

- **Handlungen** (Lärm, Übernachten): Es gilt die Drei-Sekunden-Regel. Wer rechtzeitig aufhört oder in Deckung geht, bekommt nichts.
- **Zustände** (Hecke, Pool, Wildwuchs): Sieht Horst sie, hängt ein Zettel am Tor mit drei Spieltagen Frist. Erst wenn er den Zustand nach Ablauf noch einmal sieht, gibt es einen Aktenvermerk. Ablenken verhindert, dass er hinsieht.

**Die Hecke ist eine Abwägung:** Über 1,25 m verdeckt sie den ganzen Garten, ist aber selbst ein Verstoß. Eine erlaubte Hecke schützt nur, wer sich direkt dahinter duckt.

**Warum man Regeln bricht:** Die Motorheckenschere ist viermal so schnell wie die Handschere, aber laut. Der Pool belegt vier Beetkacheln, hebt aber die Trägheit bei Hitze auf und lockt Nachbarn an (Vereinsfrieden). Übernachten bringt zwei Stunden. Wildblumen bringen Ertrag.

**Akte:** Drei Vermerke ergeben eine Abmahnung per Brief. Gemeinschaftsarbeit tilgt einen Vermerk. Während der Saison wird niemand gekündigt.

## Ende

Schlussbegehung Ende Oktober: mindestens ein Drittel Gemüseanbau (Pflicht), Hecke höchstens 1,25 m, höchstens eine Abmahnung, Vereinsfrieden mindestens 50. Wer das Drittel verfehlt, erhält die Kündigung. Von den übrigen drei Punkten darf einer fehlen, ab Frieden 70 zwei. „Perfekt“ heißt: alles erfüllt, leere Akte, Frieden mindestens 80.

**Das Drittel** bezieht sich auf die 48 Kacheln Pflanzfläche, also 16 Kacheln im Durchschnitt von Mai bis September. Eine Kachel zählt, wenn Gemüse darauf wächst oder vor höchstens zwei Spieltagen geerntet wurde. Wildblumen, Pool, Liegestuhl und Dekoration belegen dieselben Kacheln und konkurrieren damit um den Platz.

 Ausgänge: Pachtvertrag, Kündigung oder, bei perfekter Führung, die Wahl in den Vorstand. Nach jedem Monat gibt es einen kurzen Zwischenstand, damit das Ergebnis nicht überrascht.

## Technik (Entscheidungen von Claude)

- TypeScript, Phaser und Vite. Briefe, Dialoge und Menüs als HTML über der Spielfläche.
- Spielregeln als eigenes Modul ohne Phaser, mit festem Zufallsstartwert. Dort liegen auch Uhr, Horsts Weg und Sicht, damit Bots alles ohne Grafik spielen können.
- Ereignisse, Pflanzen und Texte als Daten, damit neue Inhalte keinen neuen Code brauchen.
- Pixelgrafik, per Skript erzeugt. Einfache Geräusche per Code, abschaltbar.
- Der Prototyp unter `prototyp/` bleibt als Anschauung, sein Code wird nicht übernommen.

## Automatisierung

Ein Befehl prüft alles, lokal und bei jedem Push: Typen, Regeltests, Datenprüfung (z. B. jede Pflanze hat ein gültiges Aussaatfenster), Bot-Partien mit mehreren Spielweisen und ein Browsertest mit Screenshots.

Fairness-Grenzen (Vorschlag): sorgfältiger Bot erhält mindestens 85 % Pachtverträge, Faulpelz und Rebell höchstens 5 %, „ignoriert Horst“ 20 bis 60 %. Ein gemütlicher Bot, der nur die halbe Tageszeit nutzt, muss mindestens 70 % schaffen: So bleibt langsames Spielen straffrei. Gemessen wird bei 8 Minuten je Tag.

Besteht alles, wird die Seite automatisch veröffentlicht. Das Repository liegt auf GitHub, die Prüfungen laufen dort über GitHub Actions. Veröffentlicht wird erst ab Schritt 3, nach ausdrücklichem Ja des Auftraggebers (Vorschlag: GitHub Pages). Ob der Code dafür öffentlich sein darf, wird dann gefragt. `docs/automatisierung.md` erklärt jeden Schritt und warum es ihn gibt.

## Reihenfolge

1. **Spielbarer Ausschnitt:** laufen, drei Pflanzen, vier Tage im April, Horst mit Blickfeld, Hecke mit Hand- und Motorschere, Zettel am Tor und eine Abmahnung (im Ausschnitt schon nach dem ersten Vermerk, Frist ein Tag), Prüfbefehl. Danach spielt der Auftraggeber und entscheidet über Tempo und Horst.
2. **Ganze Saison:** alle Pflanzen, Wetter, Nachbarn, Ereignisse, Enden, Bot-Grenzen.
3. **Feinschliff:** Grafik, Ton, Einstieg, Veröffentlichung.

## Dem Umsetzenden überlassen

Dateistruktur, genaue Zahlenwerte innerhalb der Fairness-Grenzen, Bildauflösung, Wortlaut der Texte im beschriebenen Ton.
