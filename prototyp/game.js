// WEGWERF-PROTOTYP: Spielregeln ohne Oberfläche. Läuft im Browser und in Node (bot.js).
(function (root) {
  const W = 6, H = 4, WEEKS = 4, HOURS = 7, NEED = 8, HEDGE_MAX = 125;
  const PLANTS = {
    radieschen: { name: 'Radieschen', icon: '🌱', ripe: '🔴', cost: 2, weeks: 3, value: 6, info: 'Nach 3 Wochen reif. Verzeiht fast alles.' },
    kartoffel: { name: 'Kartoffeln', icon: '🥔', ripe: '🥔', cost: 3, weeks: 14, value: 0, info: 'Reif erst im Sommer, zählt aber als Gemüse.' },
    tomate: { name: 'Tomaten', icon: '🍅', ripe: '🍅', cost: 5, weeks: 14, value: 0, info: 'Im Baumarkt schon im Angebot. Warum wohl.' },
  };
  const WEATHER = {
    regen: { name: 'Regen', icon: '🌧️' }, mild: { name: 'Mild', icon: '⛅' },
    trocken: { name: 'Trocken', icon: '☀️' }, frost: { name: 'Nachtfrost', icon: '❄️' },
  };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  function rnd(s) { // mulberry32, damit jede Partie wiederholbar ist
    s.seed = (s.seed + 0x6D2B79F5) | 0;
    let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];
  const peace = (s, n) => { s.peace = clamp(s.peace + n, 0, 100); };
  const cash = (s, n) => { s.money = Math.max(0, s.money + n); };
  const hours = (s, n) => { s.hours = Math.max(0, s.hours + n); };

  // Jede Wahl: [Knopftext, Wirkung(s) => Ergebnistext, Bedingung?]
  const EVENTS = [
    { id: 'zwerg', from: 'Horst, über den Zaun', title: 'Der Zwerg', text: '„Ihr Gartenzwerg schaut zu mir rüber. Seit Dienstag.“', choices: [
      ['Zwerg umdrehen', s => { peace(s, 6); return 'Der Zwerg schaut jetzt auf den Kompost. Horst nickt. Der Zwerg wirkt gebrochen.'; }],
      ['„Der schaut, wohin er will.“', s => { peace(s, -8); s.file++; return 'Horst holt sein Notizbuch. Es ist Band 14.'; }],
      ['Zweiten Zwerg dazustellen (8 €)', s => { cash(s, -8); peace(s, -3); s.dwarfs++; return 'Jetzt schauen zwei. Horst zieht erstmals seit 1998 die Gardine zu.'; }, s => s.money >= 8] ] },
    { id: 'grill', from: 'Samstag, 18:40 Uhr', title: 'Rauchzeichen', text: 'Horst grillt. Der Rauch zieht exakt in deine Laube. Er hebt eine Bratwurst zum Gruß.', choices: [
      ['Rübergehen und mitessen (1 Std.)', s => { hours(s, -1); peace(s, 10); return 'Vier Würste, zwei Bier und ein Vortrag über Rindenmulch. Ihr duzt euch jetzt. Fast.'; }],
      ['Auf die Gartenordnung verweisen', s => { peace(s, -10); return '„Paragraf neun gilt für Holzkohle. Das ist Gas.“ Er hat recht. Er hat immer recht.'; }] ] },
    { id: 'pflicht', from: 'Aushang am Vereinsheim', title: 'Gemeinschaftsarbeit', text: 'Samstag, 8:00 Uhr: Der Weg wird geharkt. Mitzubringen: Harke, Freude. Ersatzweise 15 €.', choices: [
      ['Mitharken (2 Std.)', s => { hours(s, -2); peace(s, 9); return 'Zwölf Leute, drei Harken. Neun haben beraten. Du giltst jetzt als fleißig.'; }],
      ['Freikaufen (15 €)', s => { cash(s, -15); peace(s, -2); return 'Du erhältst eine Quittung in dreifacher Ausfertigung.'; }, s => s.money >= 15],
      ['„Aushang? Welcher Aushang?“', s => { peace(s, -7); s.file++; return 'Man zeigt dir ein Foto, auf dem du den Aushang liest.'; }] ] },
    { id: 'schnecken', from: 'Beet, morgens um sechs', title: 'Besuch', text: 'Schleimspuren. Viele. Sie kommen eindeutig von Horsts Seite.', choices: [
      ['Von Hand absammeln (1 Std.)', s => { hours(s, -1); return '43 Schnecken im Eimer. Du hast angefangen, ihnen Namen zu geben.'; }],
      ['Bierfalle aufstellen (3 €)', s => { cash(s, -3); peace(s, 2); return 'Die Schnecken sind weg. Horst fragt, ob noch Bier da ist.'; }, s => s.money >= 3],
      ['Abwarten', s => { const c = pick(s, s.cells.filter(x => x.plant)) ; if (!c) return 'Sie finden bei dir nichts zu fressen und ziehen enttäuscht weiter.'; const n = PLANTS[c.plant].name; kill(c); return `Ein Beet ${n} ist jetzt ein Beet ohne ${n}.`; }] ] },
    { id: 'tausch', from: 'Frau Yıldız, Parzelle 18', title: 'Zu viel Setzgut', text: '„Ich hab Kartoffeln übrig. Willst du? Mein Mann redet schon mit denen.“', choices: [
      ['Gern annehmen', s => { const c = s.cells.find(x => x.t === 'beet' && !x.plant && !x.used); peace(s, 4); if (!c) { cash(s, 4); return 'Kein Beet frei. Du verkaufst sie für 4 € weiter und sagst es ihr lieber nicht.'; } plant(c, 'kartoffel'); return 'Sie setzt sie dir gleich selbst ein. In perfekter Reihe. Mit Schnur.'; }],
      ['Höflich ablehnen', s => { peace(s, -2); return '„Kein Problem“, sagt sie. Es ist ein Problem.'; }] ] },
    { id: 'radio', from: 'Sonntag, 13:07 Uhr', title: 'Mittagsruhe', text: 'Dein Radio läuft auf Zimmerlautstärke. Horst steht am Zaun. Mit einem Messgerät.', choices: [
      ['Sofort ausschalten', s => { peace(s, 3); return 'Stille. Man hört nur noch die Autobahn, die ist genehmigt.'; }],
      ['Lauter drehen', s => { peace(s, -12); s.file++; hours(s, 1); return '„Dreiundfünfzig Dezibel“, flüstert Horst. Es war ein guter Song. Du arbeitest beschwingt eine Stunde mehr.'; }] ] },
    { id: 'pool', from: 'Prospekt im Briefkasten', title: 'Aufstellpool, nur 19 €', text: 'Drei Meter Durchmesser. Laut Gartenordnung erlaubt: zwei Meter achtzig.', choices: [
      ['Kaufen. Wer misst das schon?', s => { cash(s, -19); hours(s, 2); s.file++; return 'Horst misst das. Aber du bist erfrischt und schaffst zwei Stunden mehr.'; }, s => s.money >= 19],
      ['Prospekt kompostieren', s => { peace(s, 1); return 'Hochglanzpapier gehört nicht auf den Kompost, ruft jemand.'; }] ] },
  ];

  function plant(c, p) { Object.assign(c, { plant: p, age: 0, hp: 2, weed: false }); }
  function kill(c) { Object.assign(c, { plant: null, age: 0, hp: 0, weed: false }); }
  const area = s => s.cells.filter(c => c.plant || c.used).length;
  const wild = s => s.cells.filter(c => c.t === 'wild').length;

  function newGame(seed) {
    const s = { seed: seed | 0, week: 0, hours: 0, money: 40, peace: 50, file: 0, hedge: 132, dwarfs: 1, crop: 0,
      queue: [], seen: [], log: [], watered: false, sunday: false, truth: false, over: null, cells: [] };
    for (let i = 0; i < W * H; i++) {
      const x = i % W, y = Math.floor(i / W);
      const t = x < 2 && y < 2 ? 'laube' : i === W - 1 ? 'kompost' : [14, 15, 16].includes(i) ? 'beet' : 'wild';
      s.cells.push({ t, plant: null, age: 0, hp: 0, weed: false, used: false });
    }
    const frost = rnd(s) < 0.7 ? 2 : 3; // Woche 3 oder 4
    s.weather = [0, 1, 2, 3].map(i => i === frost ? 'frost' : pick(s, ['regen', 'mild', 'trocken']));
    s.queue.push({ kind: 'brief', from: 'KGV Abendfrieden 1923 e. V.', title: 'Überlassung der Parzelle 17 auf Probe',
      text: `Sehr geehrtes Neumitglied,\n\ndie Parzelle wird Ihnen für vier Wochen probeweise überlassen. Zur Schlussbegehung erwarten wir:\n\n1. Obst- oder Gemüseanbau auf mindestens einem Drittel der Fläche (${NEED} Felder)\n2. Heckenhöhe höchstens 1,25 m\n3. höchstens zwei Aktenvermerke\n4. ein Mindestmaß an Vereinsfrieden (50)\n\nPunkt 1 ist Pflicht. Bei den übrigen drücken wir ein Auge zu. Eines.\n\nIhr Vorgänger ist nicht freiwillig gegangen.\n\nMit Gartenfreundesgruß\nDer Vorstand`,
      choices: [['Zur Kenntnis genommen', () => null]] });
    startWeek(s);
    return s;
  }

  function startWeek(s) {
    s.hours = HOURS; s.watered = s.sunday = s.truth = s.chatted = false;
    const real = s.weather[s.week];
    s.forecast = rnd(s) < 0.7 ? real : pick(s, ['regen', 'mild', 'trocken']);
    if (s.week === 1) s.queue.push(warning(s));
    const e = pick(s, EVENTS.filter(e => !s.seen.includes(e.id)));
    s.seen.push(e.id);
    s.queue.push({ kind: 'event', ...e });
  }

  function warning(s) {
    const high = s.hedge > HEDGE_MAX, cm = s.hedge - HEDGE_MAX;
    if (high) s.file++;
    return { kind: 'brief', from: 'KGV Abendfrieden 1923 e. V.', title: 'Abmahnung', text: high
      ? `Sehr geehrtes Probemitglied,\n\nanlässlich einer zufälligen Begehung (Dauer: 3 Std.) wurde an Ihrer Hecke eine Überhöhe von ${cm} cm festgestellt. Gemessen wurde an der höchsten Stelle, bei Windstille, durch zwei Zeugen.\n\nWir fordern Sie auf, die Hecke unverzüglich in einen satzungsgemäßen Gemütszustand zu versetzen.\n\nDer Vorgang wurde zur Akte genommen.`
      : `Sehr geehrtes Probemitglied,\n\nanlässlich einer zufälligen Begehung wurde festgestellt, dass Ihre Hecke die zulässige Höhe NICHT überschreitet. Dies hat bei mehreren Mitgliedern Misstrauen ausgelöst.\n\nWir mahnen Sie hiermit vorsorglich ab.\n\nEin Aktenvermerk unterbleibt, da kein Formular für diesen Fall existiert.`,
      choices: [['Abheften', () => null],
        ['Widerspruch einlegen (1 Std.)', s => { hours(s, -1); if (rnd(s) < 0.5) { s.file = Math.max(0, s.file - 1); return 'Dem Widerspruch wird stattgegeben, weil er in Schriftgröße 11 verfasst war. Ein Aktenvermerk entfällt.'; } peace(s, -4); return 'Ihr Widerspruch wurde abgelehnt. Gegen die Ablehnung kann kein Widerspruch eingelegt werden. Dagegen schon.'; }]] };
  }

  function choose(s, i) {
    const card = s.queue[0]; if (!card) return;
    const c = card.choices[i]; if (!c || (c[2] && !c[2](s))) return;
    s.queue.shift();
    const out = c[1](s);
    if (out) s.queue.unshift({ kind: 'folge', from: card.from, title: card.title, text: out, choices: [['Weiter', () => null]] });
  }

  // Liefert null bei Erfolg, sonst eine Begründung.
  function act(s, a, i) {
    if (s.over || s.queue.length) return 'Erst die Post lesen.';
    const c = s.cells[i];
    const need = n => s.hours < n ? 'Dafür reicht die Zeit diese Woche nicht mehr.' : null;
    let e;
    if (a === 'roden') { if (c.t !== 'wild') return 'Hier gibt es nichts zu roden.'; if ((e = need(1))) return e; c.t = 'beet'; hours(s, -1); return null; }
    if (a === 'jaeten') { if (!c.weed) return 'Hier wächst kein Unkraut. Noch nicht.'; if ((e = need(1))) return e; c.weed = false; hours(s, -1); return null; }
    if (a === 'ernten') { if (!c.plant || c.age < PLANTS[c.plant].weeks) return 'Das ist noch nicht reif.'; const v = PLANTS[c.plant].value + (wild(s) >= 4 ? 1 : 0); cash(s, v); s.crop++; kill(c); c.used = true; return null; }
    if (PLANTS[a]) {
      if (c.t !== 'beet') return c.t === 'wild' ? 'Hier muss erst gerodet werden.' : 'Hier kann man nichts pflanzen.';
      if (c.plant) return 'Das Beet ist schon belegt.';
      if (s.money < PLANTS[a].cost) return 'Dafür reicht das Geld nicht.';
      if ((e = need(1))) return e; plant(c, a); cash(s, -PLANTS[a].cost); hours(s, -1); return null;
    }
    if (a === 'giessen') { if (s.watered) return 'Diese Woche ist schon gegossen.'; if ((e = need(1))) return e; s.watered = true; hours(s, -1); return null; }
    if (a === 'hecke') { if (s.hedge <= 120) return 'Kürzer wäre ein eigener Verstoß.'; if ((e = need(2))) return e; s.hedge = 120; hours(s, -2); return null; }
    if (a === 'horst') { if (s.chatted) return 'Horst hat für diese Woche alles gesagt.'; if ((e = need(1))) return e; s.chatted = s.truth = true; hours(s, -1); peace(s, 6);
      const w = s.weather[s.week]; s.queue.push({ kind: 'folge', from: 'Horst, über den Zaun', title: 'Plausch', text: { frost: '„Heute Nacht wird’s frostig. Mein Knie sagt das. Tomaten vor den Eisheiligen, das machen nur Zugezogene.“', trocken: '„Trocken bleibt’s. Die im Radio haben ja keine Ahnung. Gießen, sag ich. Aber morgens!“', regen: '„Regen kommt. Können Sie sich das Gießen sparen. Ich gieß trotzdem.“', mild: '„Bleibt mild. Das ist nicht normal. Früher war April noch April.“' }[w], choices: [['Bedächtig nicken', () => null]] }); return null; }
    if (a === 'sonntag') { if (s.sunday) return 'Es gibt nur einen Sonntag pro Woche.'; s.sunday = true; hours(s, 3); peace(s, -5); if (rnd(s) < 0.6) { s.file++; s.queue.push({ kind: 'folge', from: 'Horst, über den Zaun', title: '13:04 Uhr', text: 'Ein Klicken hinter der Hecke. Horst hat eine neue Kamera. Aktenvermerk.', choices: [['Lächeln', () => null]] }); } return null; }
  }

  function endWeek(s) {
    if (s.over || s.queue.length) return;
    const w = s.weather[s.week], notes = [];
    let frost = 0, dry = 0, weeds = 0, choked = 0;
    s.cells.forEach(c => {
      if (!c.plant) return;
      if (w === 'frost' && c.plant === 'tomate') { kill(c); frost++; return; }
      if (w === 'trocken' && !s.watered) c.hp--;
      if (c.weed) c.hp--;
      if (c.hp <= 0) { c.weed ? choked++ : dry++; kill(c); return; }
      c.age++;
      if (!c.weed && rnd(s) < 0.15 + wild(s) * 0.008) { c.weed = true; weeds++; }
    });
    s.hedge += w === 'regen' ? 5 : 3;
    notes.push(`${WEATHER[w].icon} ${{ regen: 'Es hat geregnet. Die Hecke dankt es mit fünf Zentimetern.', mild: 'Eine milde Woche. Niemand hatte Grund zu klagen, es wurde trotzdem geklagt.', trocken: 'Kein Tropfen Regen.' + (s.watered ? ' Zum Glück hast du gegossen.' : ' Und gegossen hat auch niemand.'), frost: 'Nachtfrost. Im Vereinsheim fiel mehrfach der Satz „Hab ich doch gesagt“.' }[w]}`);
    if (frost) notes.push(`🍅 Tomatenbeete erfroren: ${frost}. Der Baumarkt hat Nachschub.`);
    if (dry) notes.push(`🥀 Vertrocknete Beete: ${dry}.`);
    if (choked) notes.push(`🌿 Vom Unkraut überwuchert: ${choked}.`);
    if (weeds) notes.push(`🌿 Neues Unkraut in Beeten: ${weeds}. Horst nennt es „Haltung“.`);
    if (wild(s) > 10) { peace(s, -3); notes.push('🐝 Dein Wildwuchs summt. Die Bienen sind begeistert, die Nachbarn nicht (−3 Frieden).'); }
    s.week++;
    const card = { kind: 'bericht', from: `Woche ${s.week} von ${WEEKS}`, title: 'Was geschah', text: notes.join('\n\n'), choices: [['Weiter', () => null]] };
    s.queue.push(card);
    if (s.week >= WEEKS) finish(s); else startWeek(s);
  }

  function checks(s) {
    return [
      [`Gemüse auf mindestens ${NEED} Feldern`, area(s) >= NEED, `${area(s)} Felder`],
      ['Hecke höchstens 1,25 m', s.hedge <= HEDGE_MAX, `${(s.hedge / 100).toFixed(2).replace('.', ',')} m`],
      ['Höchstens 2 Aktenvermerke', s.file <= 2, `${s.file}`],
      ['Vereinsfrieden mindestens 50', s.peace >= 50, `${s.peace}`],
    ];
  }
  function finish(s) {
    const fails = checks(s).filter(c => !c[1]).length;
    s.over = fails === 0 && s.peace >= 70 && s.file === 0 ? 'vorstand' : fails <= 1 && area(s) >= NEED ? 'paechter' : 'kuendigung';
  }
  const ENDINGS = {
    vorstand: ['In den Vorstand gewählt', 'Keine Akte, gerade Hecke, alle mögen dich. Die Versammlung wählte dich einstimmig zum Schriftführer. Du warst nicht anwesend. Die Amtszeit beträgt vier Jahre, faktisch lebenslang.'],
    paechter: ['Pachtvertrag erteilt', 'Der Vorstand hat „keine durchgreifenden Bedenken“. Das ist das größte Lob, das hier je ausgesprochen wurde. Horst reicht dir die Hand und misst dabei deinen Zaun.'],
    kuendigung: ['Kündigung', 'Die Parzelle ist binnen 14 Tagen besenrein zu übergeben. Ja, auch die Beete. Horst winkt zum Abschied. Er hat Tränen in den Augen und die nächste Akte schon angelegt.'],
  };
  const api = { W, H, WEEKS, HOURS, NEED, HEDGE_MAX, PLANTS, WEATHER, ENDINGS, newGame, choose, act, endWeek, area, wild, checks };
  if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(this);
