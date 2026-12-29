# Was hier automatisch läuft, und warum

Grundidee: Eine KI schreibt schnell viel Code. Verlässlich wird das erst, wenn Maschinen das Ergebnis prüfen. Der Mensch entscheidet, was Spaß macht.

**Ein Befehl für alles:** `npm run pruefen`

| Schritt | Befehl | Was er findet |
|---|---|---|
| Typen | `npm run typen` | Tippfehler und Teile, die nicht zusammenpassen |
| Regeltests | `npm test` | Verstöße gegen einzelne Spielregeln, z. B. „Frost trifft Tomaten“ |
| Bots | `npm run bots` | Unfaires Spiel: Sechs Spielweisen spielen je 20 ganze Saisons |
| Browsertest | `npm run e2e` | Fehler im echten Spiel; legt Screenshots in `test-results/` ab |

Nach jedem Push führt GitHub dieselben Prüfungen aus (`.github/workflows/pruefen.yml`).

## Was man davon übertragen kann

1. **Regeln von der Darstellung trennen.** `src/sim` kennt keine Grafik. Nur deshalb kann ein Bot einen Tag in Sekundenbruchteilen spielen. Mehr dazu in [aufbau.md](aufbau.md).
2. **Zufall wiederholbar machen.** Gleicher Startwert, gleiche Partie. Mit `?seed=5` in der Adresse lässt sich eine Partie erneut starten.
3. **Ziele als Zahlen festhalten.** „Gemütliches Spielen darf nicht bestraft werden“ heißt hier: Der gemütliche Bot besteht mindestens 70 %.
4. **Fehler in Tests verwandeln.** Die Bots bestanden ohne Hecke, weil sie vor der Kontrolle heimfuhren. Dafür gibt es jetzt einen Test.

## Was nicht automatisch geht

Ob ein Witz zündet, ob das Tempo angenehm ist, ob Horst nervt oder Spaß macht. Das muss jemand spielen.

## Beispiel: ein Fehler, den erst der Browsertest fand

Beim Planen mit gezogener Maus fehlte immer eine Kachel. Der Screenshot zeigte, warum: Die Spielfläche war zu groß und verdeckte die Werkzeugleiste. Jetzt prüft ein Test, dass sich beide nicht überlappen.
