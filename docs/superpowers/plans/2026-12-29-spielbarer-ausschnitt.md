# Spielbarer Ausschnitt: Bauplan

**Goal:** Vier Tage im April, frei begehbar, mit drei Pflanzen, Horst samt Blickfeld, Heckenregel und automatischer Prüfung.

**Architecture:** `src/sim` enthält alle Regeln als reines TypeScript mit serialisierbarem Zustand. `src/game` zeichnet diesen Zustand mit Phaser, `src/ui` zeigt Briefe und Anzeigen als HTML. Bots und Tests nutzen nur `src/sim`.

**Tech Stack:** TypeScript, Phaser, Vite, Vitest, Playwright

**Spec:** `../specs/2026-12-29-parzelle-17-design.md`, Reihenfolge Schritt 1

## Global Constraints

- Tag 8 bis 20 Uhr in 8 Minuten; wählbar 12 und 5. Die Einstellung ändert nur die Uhr.
- Uhr steht bei Karten, Pause und inaktivem Fenster.
- 6 × 8 Kacheln Pflanzfläche, Ziel 16. Hecke höchstens 125 cm. Mittagsruhe 13 bis 15 Uhr.
- Entdeckung nach 3 Sekunden. Handschere 4 s, Motorschere 1 s je Heckenstück.
- Im Ausschnitt: Zettelfrist ein Tag, Abmahnung nach dem ersten Vermerk.
- Prototyp-Code wird nicht übernommen.

## Review Focus

- Gehaltene Leertaste, während ein Brief erscheint: Der Brief darf nicht weggeklickt werden.
- Beschädigter Spielstand: neues Spiel statt leerer Seite.
- Fensterwechsel mit gehaltener Taste: Figur bleibt stehen, Uhr steht.
- Leerer Geldbeutel: Radieschen bleiben säbar.
- Langer Bildaussetzer: Horst und Uhr springen nicht.

## Aufgaben

- [x] **1. Regeln** (`src/sim/{data,world,sim}.ts`, `tests/sim.test.ts`): `newGame(seed)`, `step(s, dt, input)`, `choose(s, i)`, `action(s)`, `endDay(s)`, `sees(s, x, y)`, `checks(s)`, `load(text)`. Tests: Uhr und Tempo, Pause bei Karten, Roden/Säen/Gießen/Ernten, Frost, Gratis-Radieschen, Hecke als Sichtschutz, Ducken, 3-Sekunden-Regel, Zettel und Abmahnung, Speicherstand.
- [x] **2. Bots** (`src/sim/bots.ts`, `tests/bots.test.ts`): sorgfältig ≥ 85 %, gemütlich (nur bis 14 Uhr) ≥ 70 %, Faulpelz ≤ 5 %. Die Grenzen für Rebell und „ignoriert Horst“ gelten erst für die ganze Saison und werden hier nur ausgegeben.
- [x] **3. Darstellung** (`src/game/{art,scene,sound}.ts`, `src/ui/ui.ts`, `src/main.ts`, `index.html`): Pixelwelt, Blickfeld, Anzeigen, Briefe, Pause mit Tempo und Ton.
- [x] **4. Browsertest** (`e2e/spiel.spec.ts`): laufen, roden, gehaltene Leertaste, Spielstand nach Neuladen, beschädigter Spielstand, Screenshot.
- [x] **5. Prüfbefehl** (`npm run pruefen`, `.github/workflows/pruefen.yml`, `docs/automatisierung.md`): Typen, Regeltests, Bots, Build, Browsertest.

Geprüft wird jede Aufgabe mit ihrem Testlauf, am Ende mit `npm run pruefen`.
