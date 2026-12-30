# Wie der Code aufgeteilt ist

```
src/sim    Regeln      Was passiert? Kennt weder Browser noch Texte.
src/text   Wortlaut    Briefe, Hinweise, Namen. Macht aus Daten deutsche Sätze.
src/ui     Bedienung   Leisten, Menüs, Karten als HTML.
src/game   Zeichnung   Spielwelt mit Phaser, Grafik, Ton.
src/main.ts            Verbindet alles: Tasten, Uhr, Speichern.
```

**Der Weg einer Eingabe:** Taste oder Klick → `main.ts` → Befehl an `src/sim` → neuer Zustand → `ui` und `game` zeigen ihn an.

Drei Regeln halten die Teile getrennt:

1. Alles außerhalb von `src/sim` importiert Regeln nur über `src/sim/index.ts`.
2. `ui`, `game` und `text` bekommen den Zustand als `View`. Den können sie lesen, aber nicht ändern. Der Compiler meldet jeden Versuch.
3. In `src/sim` steht kein Wortlaut. Ein Zettel von Horst ist dort nur `{ id: 'zettel', cm: 137 }`.

`tests/grenzen.test.ts` prüft Importe und Wortlaut, `npm run typen` das Schreibverbot.

## Wo ändere ich was?

| Ich möchte … | Datei |
|---|---|
| einen Brief umschreiben | `src/text/cards.ts` |
| Preise, Pflanzen, Werkzeuge ändern | `src/sim/data.ts`, Namen in `src/text/names.ts` |
| ändern, was gut oder schlecht wächst | `src/sim/garden.ts` |
| Horst strenger machen | `src/sim/horst.ts`, sein Blick in `src/sim/sight.ts` |
| ein Menü umbauen | `src/ui/menu.ts` (Inhalt), `src/ui/ui.ts` (Aussehen) |
| Tasten und Favoriten ändern | `src/ui/choice.ts` |
| Tore und Beete der Nachbarn, Tagesrunde von Frau Yıldız | `src/sim/world.ts`, `src/sim/yildiz.ts` |
| Pflanzen, Figuren oder Lauben anders zeichnen | `src/game/figures.ts` |
| Stufen und Preise im Werkzeugbaum | `src/sim/data.ts` (`TREE`), Anzeige in `src/ui/tree.ts` |
| Preise und Reifezeiten der Pflanzen | `src/sim/data.ts` (`PLANTS`), bewacht von `tests/balance.test.ts` |
| das Gewächshaus anders zeichnen | `src/game/greenhouse.ts` |
| Geräte, Möbel oder Menüsymbole anders zeichnen | `src/game/art.ts` |
| Rasen, Beete oder Wege anders zeichnen | `src/game/ground.ts` |
| Farben der Jahreszeiten, Beete der Nachbarn | `src/game/seasons.ts` |
| Schatten und Sonnenstand | `src/game/light.ts` |
| Bewegung, Lichtstimmung, Regen | `src/game/scene.ts` |
