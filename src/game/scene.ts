import Phaser from 'phaser';
import { catchTime, COLS, GATE_X, HEDGE, HEDGE_MAX, PLANTS, PLOTS, ROWS, yildizAt, isWet, dryLimit, TRAMPLED, VIEW, action, interaction, castRay, cellPos, hidden, horstBusy, houseSpot, inBuild, shaded, target, tileAt, type Ground, type View } from '../sim';
import { T, makeArt, put } from './art';
import { Ground as Soil } from './ground';
import { hedges } from './hedges';
import { Shadows, sun, type Caster } from './light';
import { hash } from './pix';
import { neighbourCrop, seasonOf } from './seasons';

/** Vorschau für Geplantes. Den echten Boden malt ground.ts. */
const GHOST: Partial<Record<Ground, string>> = { gras: 'gras', beet: 'beet', weg: 'platte', mulch: 'mulch', blumen: 'blumen' };
const THING: Partial<Record<Ground, string>> = { tonne: 'tonne', kompost: 'kiste', grill: 'grill', feuer: 'feuer', werkbank: 'werkbank' };
/** Zeichnet den Zustand. Trifft selbst keine Spielentscheidungen. */
export class Garten extends Phaser.Scene {
  private fields: Record<'steps' | 'thing' | 'plant' | 'weed' | 'plan', Phaser.GameObjects.Image>[] = [];
  private houses: { base: Phaser.GameObjects.Image; roof: Phaser.GameObjects.Image }[] = []; private draft!: Phaser.GameObjects.Graphics;
  private hedge: (Phaser.GameObjects.Image | null)[] = [];
  private me!: Phaser.GameObjects.Image; private horst!: Phaser.GameObjects.Image; private note!: Phaser.GameObjects.Image;
  private guests: Phaser.GameObjects.Image[] = []; private flame!: Phaser.GameObjects.Image; private glow!: Phaser.GameObjects.Graphics;
  private view!: Phaser.GameObjects.Graphics; private marks!: Phaser.GameObjects.Graphics; private light!: Phaser.GameObjects.Rectangle;
  private soil = new Soil(); private season = -1; private shadows!: Shadows; private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private crops: { img: Phaser.GameObjects.Image; plot: 'horst' | 'yildiz'; i: number }[] = []; private fences: Phaser.GameObjects.Image[] = []; private fx!: Phaser.GameObjects.Graphics; private grade!: Phaser.GameObjects.Rectangle;
  private rain!: Phaser.GameObjects.Graphics;
  private alert!: Phaser.GameObjects.Text;
  constructor(private getState: () => View, private tick: (dt: number) => void, private onPlan: (x: number, y: number, first: boolean) => void) { super('garten'); }

  create() {
    makeArt(this); this.paintWorld(this.getState()); this.add.image(0, 0, 'boden').setOrigin(0).setDepth(1); this.shadows = new Shadows(this);
    const at = (x: number, y: number, key: string, depth = 0) => this.add.image(x * T, y * T, key).setOrigin(0).setDepth(depth);
    /** Bild, dessen Unterkante auf der Grundlinie steht. */
    const stand = (x: number, base: number, key: string) => this.add.image(x * T, base * T, key).setOrigin(0, 1).setDepth(base * 10);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (tileAt(x, y) === 'zaun') this.fences.push(this.add.image(x * T, (y + 1) * T, `zaun-${x}-${y}`).setOrigin(0, 1).setDepth((y + 1) * 10));
    }
    const o = 1 / 16; // Umrandete Bilder sind links einen Bildpunkt breiter
    stand(6 - o, 4, 'laube'); stand(6.05 - o, 5.95, 'zwerg'); stand(1 - o, 4, 'laube2'); stand(22 - o, 4, 'laube2');
    for (const plot of ['horst', 'yildiz'] as const) { const b = PLOTS[plot].beds; for (let i = 0; i < b.w * b.h; i++) this.crops.push({ img: stand(b.x + (i % b.w) - o, 5.95 + Math.floor(i / b.w), 'kartoffel-0'), plot, i: i + Math.floor(i / b.w) }); }
    this.getState().cells.forEach((_, i) => {
      const { x, y } = cellPos(i);
      this.fields.push({ steps: at(x, y, 'spuren', 2).setAlpha(0.7), plant: this.add.image((x + 0.5) * T, y * T + 17, 'kartoffel-0').setOrigin(0.5, 1).setDepth((y + 1) * 10 - 1), weed: this.add.image((x + 0.5) * T, (y + 1) * T + 1, 'unkraut').setOrigin(0.5, 1).setDepth((y + 1) * 10 - 0.5), thing: stand(x, y + 1, 'tonne').setOrigin(0.5, 1), plan: at(x, y, 'beet', 6).setAlpha(0.6) });
    });
    for (let i = 0; i < HEDGE.w; i++) this.hedge.push(HEDGE.x + i === GATE_X ? null : stand(HEDGE.x + i, HEDGE.y + 1, `front-hoch-${i}`));
    for (const x of [GATE_X, PLOTS.horst.gate, PLOTS.yildiz.gate]) stand(x, HEDGE.y + 1, 'tor');
    this.note = stand(GATE_X + 0.3, HEDGE.y + 0.8, 'zettel').setDepth(131);
    this.view = this.add.graphics().setDepth(5); this.marks = this.add.graphics().setDepth(900);
    this.me = this.add.image(0, 0, 'ich-v0').setOrigin(0.5, 0.95); this.horst = this.add.image(0, 0, 'horst-v0').setOrigin(0.5, 0.95);
    this.guests = ['yildiz', 'jonas'].map(k => this.add.image(0, 0, `${k}-v0`).setOrigin(0.5, 0.95));
    this.flame = this.add.image(0, 0, 'flamme0').setOrigin(0.5, 1); this.glow = this.add.graphics().setDepth(810).setBlendMode(Phaser.BlendModes.ADD);
    this.alert = this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#fff', stroke: '#a5321f', strokeThickness: 4, resolution: 3 }).setOrigin(0.5, 1).setDepth(950);
    this.draft = this.add.graphics().setDepth(790);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.point(p, true)); this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) this.point(p, false); });
    this.fx = this.add.graphics().setDepth(700); this.grade = this.add.rectangle(0, 0, COLS * T, ROWS * T, 0xffffff, 0).setOrigin(0).setDepth(799).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.rain = this.add.graphics().setDepth(805);
    this.light = this.add.rectangle(0, 0, COLS * T, ROWS * T, 0xff9a4a, 0).setOrigin(0).setDepth(800);
  }

  private point(p: Phaser.Input.Pointer, first: boolean) {
    const x = Math.floor(p.worldX / T), y = Math.floor(p.worldY / T);
    if (this.getState().tool === 'bauen' && inBuild(x, y)) this.onPlan(x, y, first);
  }

  update(time: number, delta: number) {
    this.tick(delta / 1000);
    const s = this.getState(); this.paintWorld(s);
    for (const { img, plot, i } of this.crops) { const c = neighbourCrop(s.day, plot, i); img.setVisible(!!c); if (c) img.setTexture(`${c.plant}-${c.stage}`); }
    s.cells.forEach((c, i) => {
      const pos = cellPos(i), f = this.fields[i]; if (!inBuild(pos.x, pos.y)) { if (f.weed.visible) Object.values(f).forEach(o => o.setVisible(false)); return; }
      f.steps.setVisible(c.ground === 'beet' && c.trampled >= TRAMPLED);
      f.thing.setVisible(!!THING[c.ground]).setTexture(THING[c.ground] ?? 'tonne').setX((pos.x + 0.5) * T);
      f.plan.setVisible(!!c.plan); if (c.plan) f.plan.setTexture(THING[c.plan] ?? GHOST[c.plan] ?? 'gras').setTint(0x9fc4ff);
      f.weed.setVisible(c.weed).setFlipX(i % 2 === 0); f.plant.setVisible(!!c.plant);
      if (c.plant) { const g = c.age / PLANTS[c.plant].ripe; f.plant.setTexture(`${c.plant}-${g >= 1 ? 4 : g >= 0.7 ? 3 : g >= 0.4 ? 2 : g >= 0.15 ? 1 : 0}`).setRotation(this.calm ? 0 : (Math.sin(time / 620 + pos.x * 0.7 + pos.y * 0.3) + Math.sin(time / 270 + pos.x * 1.9)) * 0.045).setTint(c.dry >= dryLimit(s) - 1 && !isWet(s, pos.x, pos.y) ? 0xd8c890 : 0xffffff); }
    });
    this.hedge.forEach((h, i) => h?.setTexture(`front-${s.hedge[i] > HEDGE_MAX ? 'hoch' : 'kurz'}-${i}`));
    this.note.setVisible(s.note !== null);

    const pose = (img: Phaser.GameObjects.Image, key: string, x: number, y: number, dx: number, dy: number, moving: boolean) => {
      const side = Math.abs(dx) > Math.abs(dy), f = moving ? Math.floor(time / 115) % 4 : 0;
      img.setTexture(`${key}-${side ? 's' : dy < 0 ? 'h' : 'v'}${f}`).setFlipX(side && dx < 0).setPosition(x * T, y * T + 4).setDepth(y * 10);
    };
    const p = s.player, h = s.horst;
    pose(this.me, 'ich', p.x, p.y, p.fx, p.fy, p.moving);
    this.me.setScale(1, p.duck ? 0.65 : 1).setAlpha(hidden(s) ? 0.75 : 1);
    if (s.work.t > 0) this.me.y += Math.sin(time / 50);
    pose(this.horst, 'horst', h.x, h.y, Math.cos(h.angle), Math.sin(h.angle), h.moving);

    this.guests.forEach((img, i) => { const g = s.guests[i], home = i === 0 ? yildizAt(s) : null; img.setVisible(!!g || !!home); if (home) pose(img, 'yildiz', home.x, home.y, home.dx, home.dy, home.moving); if (g) pose(img, g.who, g.x, g.y, s.party!.x + 0.5 - g.x, s.party!.y + 0.5 - g.y, g.moving); });
    const fire = s.party?.kind === 'feuer' ? s.party : null, grill = s.party?.kind === 'grill' ? s.party : null;
    this.flame.setVisible(!!fire); this.glow.clear();
    if (fire) {
      const x = (fire.x + 0.5) * T, y = (fire.y + 0.6) * T, flick = Math.sin(time / 90) * 2 + Math.sin(time / 37);
      this.flame.setTexture(`flamme${Math.floor(time / 140) % 2}`).setPosition(x, y).setDepth((fire.y + 1) * 10 + 1);
      const k = Math.min(1, Math.max(0.25, (s.minute - 1080) / 120));
      for (const [r, a] of [[70, 0.07], [46, 0.1], [24, 0.14]]) this.glow.fillStyle(0xff8a2c, a * k).fillCircle(x, y - 4, r + flick);
    }
    if (grill) for (let i = 0; i < 5; i++) { const q = ((time / 1800 + i / 5) % 1); this.glow.fillStyle(0xd8d8d0, 0.2 * (1 - q)).fillCircle((grill.x + 0.5) * T + Math.sin(q * 5 + i) * 5, (grill.y + 0.1) * T - q * 34, 2 + q * 6); }

    this.rain.clear();
    if (s.weather[s.day - 1] === 'regen') {
      this.rain.lineStyle(1, 0xd6ecff, 0.55);
      for (let i = 0; i < 110; i++) { const y = ((i * 53 + time * 0.22) % (ROWS * T + 12)) - 12, x = (i * 97 + Math.floor((i * 53 + time * 0.22) / (ROWS * T + 12)) * 31) % (COLS * T); this.rain.lineBetween(x, y, x - 1, y + 5); }
    }

    this.decorate(s, time);
    // Blickfeld: genau die Strahlen, mit denen auch die Regeln rechnen
    this.view.clear();
    if (!horstBusy(s)) {
      const pts = [new Phaser.Math.Vector2(h.x * T, h.y * T)];
      for (let i = 0; i <= 24; i++) { const a = h.angle - VIEW.half + (i / 24) * 2 * VIEW.half, d = castRay(s, a); pts.push(new Phaser.Math.Vector2((h.x + Math.cos(a) * d) * T, (h.y + Math.sin(a) * d) * T)); }
      this.view.fillStyle(s.suspicion > 0 ? 0xd23b2a : 0xffe37a, s.suspicion > 0 ? 0.42 : 0.3).fillPoints(pts, true);
    }
    this.alert.setText(s.suspicion > 0 ? '?' : s.minute < s.distractedUntil && !s.party ? '…' : s.minute < s.noiseUntil ? '!' : '').setPosition(h.x * T, h.y * T - 19);

    this.marks.clear();
    const a = action(s), use = interaction(s), t = target(s), kind = tileAt(t.x, t.y);
    const building = s.tool === 'bauen';
    this.drawHouses(s, building);
    if (!(building && s.build.startsWith('haus')) && (a || kind === 'bau')) this.marks.lineStyle(1, a ? 0xffffff : 0x22301f, a ? 0.95 : 0.4).strokeRect(t.x * T + 0.5, t.y * T + 0.5, T - 1, T - 1);
    const bar = (x: number, y: number, k: number, color: number) => { this.marks.fillStyle(0x22301f, 0.85).fillRect(x * T - 9, y * T, 18, 4).fillStyle(color, 1).fillRect(x * T - 8, y * T + 1, 16 * Math.min(1, k), 2); };
    if (use?.at) this.marks.lineStyle(1, 0xffe37a, 0.9).strokeRect(use.at.x * T + 1.5, use.at.y * T + 1.5, T - 3, T - 3);
    const doing = [a, use].find(o => o?.key === s.work.key);
    if (doing?.time && s.work.t > 0) bar(p.x, p.y - 1.7, s.work.t / doing.time, 0xffe37a);
    if (s.suspicion > 0) bar(h.x, h.y - 2.6, s.suspicion / catchTime(s), 0xff5a42);
    this.light.setFillStyle(0x141c4a, Math.max(0, Math.min(0.5, (s.minute - 1140) / 360)));
  }

  /** Boden und Hecken neu malen, sobald sich Beete, Wetter oder Jahreszeit ändern. */
  private paintWorld(s: View) {
    if (this.soil.update(s)) put(this, 'boden', this.soil.pix);
    if (this.season !== seasonOf(s)) { this.season = seasonOf(s); for (const [k, p] of hedges(this.season)) put(this, k, p); }
  }
  private drawShadows(s: View, time: number, wet: boolean) {
    const mid = (f: Phaser.GameObjects.Image, depth: number): Caster => ({ key: f.texture.key, x: f.x + f.width * (0.5 - f.originX), base: f.y, depth });
    const moving: Caster[] = [];
    this.fields.forEach((f, i) => { const { x, y } = cellPos(i); if (f.thing.visible) moving.push({ key: f.thing.texture.key, x: (x + 0.5) * T, base: (y + 1) * T - 1, depth: 6 }); if (f.plant.visible) moving.push({ key: f.plant.texture.key, x: (x + 0.5) * T, base: (y + 1) * T - 2 }); });
    for (const h of s.houses) if (h.built) moving.push({ key: `haus${h.size}`, x: (h.x + h.size / 2) * T, base: (h.y + h.size) * T - 1 });
    for (const { img } of this.crops) if (img.visible) moving.push(mid(img, 0));
    for (const m of [this.me, this.horst, ...this.guests]) if (m.visible) moving.push({ key: m.texture.key, x: m.x, base: m.y });
    this.shadows.draw(s.hedge.map(h => Number(h > HEDGE_MAX)).join(''), () => [
      ...this.fences.map(f => mid(f, 9)), ...this.hedge.filter(h => !!h).map(h => mid(h, 6)),
      { key: 'laube', x: 8 * T, base: 4 * T - 1, depth: 30 }, { key: 'laube2', x: 2.5 * T, base: 4 * T - 1, depth: 24 }, { key: 'laube2', x: 23.5 * T, base: 4 * T - 1, depth: 24 }, { key: 'zwerg', x: 6.55 * T, base: 5.95 * T },
    ], moving, s.minute, time, !this.calm && !wet);
    this.shadows.image.setAlpha(sun(s.minute).a * (wet ? 0.4 : 1));
  }
  /** Lichtstimmung und Kleinigkeiten, die sich bewegen. */
  private decorate(s: View, time: number) {
    const wet = s.weather[s.day - 1] === 'regen', p = s.player, g = this.fx.clear(), m = s.minute;
    this.drawShadows(s, time, wet);
    const cool = Math.max(0, (600 - m) / 120), warm = Math.max(0, Math.min(1, (m - 960) / 200)) * (1 - Math.max(0, Math.min(1, (m - 1170) / 90)) * 0.6);
    this.grade.setFillStyle(wet ? 0xb4c4d4 : cool ? Phaser.Display.Color.GetColor(255 - 34 * cool, 255 - 16 * cool, 255) : Phaser.Display.Color.GetColor(255, 255 - 30 * warm, 255 - 80 * warm), 1);
    // Abends brennt in den Lauben Licht
    const lamp = Math.max(0, Math.min(1, (m - 1110) / 60)); if (lamp) for (const [x, y] of [[8.7, 2.85], [3, 3.1], [24, 3.1]]) for (const r of [22, 13, 7]) this.glow.fillStyle(0xffc65a, 0.09 * lamp).fillCircle(x * T, y * T, r);
    if (lamp) for (const h of s.houses) if (h.built) for (const r of [1.1, 0.75, 0.4]) this.glow.fillStyle(0xffd27a, 0.07 * lamp).fillCircle((h.x + h.size / 2) * T, (h.y + h.size / 2) * T, r * h.size * T * 0.6);
    // Reifes funkelt
    s.cells.forEach((c, i) => {
      if (!c.plant || c.age < PLANTS[c.plant].ripe) return; const q = this.calm ? 0.5 : (time / 2600 + hash(i, 5, 65)) % 1 * 4; if (q > 1) return;
      const { x, y } = cellPos(i), X = x * T + 4 + Math.floor(hash(i, 6, 65) * 8), Y = y * T + 2 + Math.floor(hash(i, 7, 65) * 7), n = q > 0.25 && q < 0.75 ? 2 : 1; g.fillStyle(0xfffbe0, 0.95).fillRect(X - n, Y, n * 2 + 1, 1).fillRect(X, Y - n, 1, n * 2 + 1);
    });
    if (this.calm) return;
    // Schmetterlinge über Blumen
    if (!wet && s.minute < 1140) s.cells.forEach((c, i) => {
      if (c.ground !== 'blumen' && !(c.plant && PLANTS[c.plant].flower && c.age >= PLANTS[c.plant].ripe)) return; if (hash(i, 1, 60) > 0.55) return; const { x, y } = cellPos(i), t = time / 900 + i * 3;
      const X = Math.round((x + 0.5) * T + Math.sin(t) * 13 + Math.sin(t * 2.3) * 5), Y = Math.round((y + 0.2) * T + Math.cos(t * 1.4) * 9), open = Math.floor(time / 110 + i) % 2, col = [0xffffff, 0xf7d24b, 0xf08a5c, 0x8fb8f0][i % 4];
      g.fillStyle(0x2a1f1a, 1).fillRect(X, Y, 1, 3).fillStyle(col, 1); if (open) g.fillRect(X - 2, Y - 1, 2, 2).fillRect(X + 1, Y - 1, 2, 2).fillRect(X - 1, Y + 1, 1, 1).fillRect(X + 1, Y + 1, 1, 1); else g.fillRect(X - 1, Y - 1, 1, 3).fillRect(X + 1, Y - 1, 1, 3);
    });
    // Rauch aus dem Schornstein, solange es kühl ist
    for (let i = 0; i < 7; i++) { const q = (time / 3400 + i / 7) % 1; g.fillStyle(0xf0efe8, 0.3 * (1 - q)).fillCircle(9.15 * T + q * 16 + Math.sin(q * 7 + i) * 3, 7 - q * 26 + 4, 2 + q * 5); }
    if (wet) for (let i = 0; i < 46; i++) { const q = (time / 420 + hash(i, 2, 61)) % 1, n = Math.floor(time / 420 + hash(i, 2, 61)); g.lineStyle(1, 0xe2f1ff, 0.55 * (1 - q)).strokeEllipse(hash(i, n, 62) * COLS * T, hash(i, n, 63) * ROWS * T, 1 + q * 6, 0.6 + q * 3); }
    // Regen läuft am Glas herunter
    if (wet) s.houses.forEach((h, n) => { if (h.built) for (let i = 0; i < h.size * 5; i++) { const q = (time / 1500 + hash(i, n, 66)) % 1, x = Math.floor(hash(i, n, 67) * (h.size * T - 4)) + 2; g.fillStyle(0xeaf7ff, 0.75 * (1 - q)).fillRect(h.x * T + x, Math.round((h.y + q * (h.size - 0.7)) * T), 1, 3); } });
    // Staub beim Laufen, Spritzer und Krümel bei der Arbeit
    if (p.moving) for (let i = 0; i < 3; i++) { const q = (time / 420 + i / 3) % 1; g.fillStyle(0xe6d8b4, 0.4 * (1 - q)).fillCircle(p.x * T - p.fx * (4 + q * 9), p.y * T + 3 - p.fy * (2 + q * 8) - q * 3, 1 + q * 2); }
    if (s.work.t > 0) { const [, kx, ky] = s.work.key.split(':').map(Number), t = Number.isFinite(kx) ? { x: kx, y: ky } : target(s), X = (t.x + 0.5) * T, Y = (t.y + 0.6) * T, col = s.tool === 'kanne' ? 0x9fd8f5 : s.tool === 'schere' ? 0x74b05a : s.tool === 'hacke' || s.tool === 'bauen' ? 0x8a5f40 : 0xf3e08a;
      for (let i = 0; i < 12; i++) { const q = (time / 480 + i / 12) % 1, a = hash(i, 3, 64) * 6.28, d = 3 + hash(i, 4, 64) * 8; g.fillStyle(col, 1 - q * 0.6).fillRect(Math.round(X + Math.cos(a) * d * q), Math.round(Y + Math.sin(a) * d * 0.5 * q - Math.sin(q * 3.14) * 9), 2, 2); } }
  }

  private house(i: number) {
    return this.houses[i] ??= { base: this.add.image(0, 0, 'sockel2').setOrigin(0).setDepth(2.2), roof: this.add.image(0, 0, 'haus2').setOrigin(0, 1) };
  }
  private drawHouses(s: View, plan: boolean) {
    const d = this.draft.clear().setAlpha(0.9), p = s.player;
    const show = (i: number, h: View['houses'][number], alpha: number, blue: boolean) => {
      const { base, roof } = this.house(i), front = h.y + h.size;
      base.setVisible(true).setTexture(`sockel${h.size}`).setPosition(h.x * T, h.y * T).setAlpha(blue ? 0.5 : 1);
      // Bis knapp vor die eigenen Pflanzen, aber hinter allem, was davor steht
      roof.setTexture(`haus${h.size}`).setPosition(h.x * T - 2, front * T).setDepth(front * 10 - 0.3).setTint(blue ? 0x9fc4ff : 0xffffff);
      roof.setAlpha(roof.visible && !this.calm ? roof.alpha + (alpha - roof.alpha) * 0.15 : alpha).setVisible(true);
    };
    s.houses.forEach((h, i) => {
      const inside = p.x > h.x - 0.4 && p.x < h.x + h.size + 0.4 && p.y > h.y - 0.4 && p.y < h.y + h.size + 0.2;
      show(i, h, !h.built ? 0.55 : inside || plan ? 0.3 : 1, !h.built);
    });
    let used = s.houses.length;
    if (plan && s.build.startsWith('haus')) { const size = s.build === 'haus2' ? 2 : 3; show(used++, { ...houseSpot(s, size), size, built: false }, 0.6, true); }
    for (let i = used; i < this.houses.length; i++) { this.houses[i].base.setVisible(false); this.houses[i].roof.setVisible(false); }
    if (!plan) return;
    d.lineStyle(1, 0xffffff, 0.28);
    s.cells.forEach((_, i) => { const { x, y } = cellPos(i); if (!inBuild(x, y)) return; if (shaded(s, x, y)) d.fillStyle(0x10203a, 0.3).fillRect(x * T, y * T, T, T); d.strokeRect(x * T + 0.5, y * T + 0.5, T, T); });
    if (!s.build.startsWith('haus')) return;
    const size = s.build === 'haus2' ? 2 : 3, at = houseSpot(s, size);
    d.lineStyle(2, 0xffe37a, 1).strokeRect(at.x * T, at.y * T, size * T, size * T);
  }
}
