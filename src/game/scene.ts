import Phaser from 'phaser';
import { rainedOn, CATCH, COLS, GATE_X, HEDGE, HEDGE_MAX, PLANTS, ROWS, TRAMPLED, VIEW, action, interaction, castRay, cellPos, hidden, horstBusy, houseSpot, inBuild, shaded, target, tileAt, type Ground, type View } from '../sim';
import { T, makeArt } from './art';

const GROUND: Record<Ground, string> = { wild: 'wild0', gras: 'gras1', beet: 'beet', weg: 'platte', mulch: 'mulch', blumen: 'blumen', tonne: 'platte', kompost: 'gras0', grill: 'platte', feuer: 'platte', werkbank: 'platte' };
const THING: Partial<Record<Ground, string>> = { tonne: 'tonne', kompost: 'kiste', grill: 'grill', feuer: 'feuer', werkbank: 'werkbank' };
/** Zeichnet den Zustand. Trifft selbst keine Spielentscheidungen. */
export class Garten extends Phaser.Scene {
  private fields: Record<'soil' | 'steps' | 'thing' | 'plant' | 'weed' | 'plan', Phaser.GameObjects.Image>[] = [];
  private glass!: Phaser.GameObjects.Graphics; private draft!: Phaser.GameObjects.Graphics;
  private hedge: (Phaser.GameObjects.Image | null)[] = [];
  private me!: Phaser.GameObjects.Image; private horst!: Phaser.GameObjects.Image; private note!: Phaser.GameObjects.Image;
  private guests: Phaser.GameObjects.Image[] = []; private flame!: Phaser.GameObjects.Image; private glow!: Phaser.GameObjects.Graphics;
  private view!: Phaser.GameObjects.Graphics; private marks!: Phaser.GameObjects.Graphics; private light!: Phaser.GameObjects.Rectangle;
  private rain!: Phaser.GameObjects.Graphics;
  private alert!: Phaser.GameObjects.Text;
  constructor(private getState: () => View, private tick: (dt: number) => void, private onPlan: (x: number, y: number, first: boolean) => void) { super('garten'); }

  create() {
    makeArt(this);
    const at = (x: number, y: number, key: string, depth = 0) => this.add.image(x * T, y * T, key).setOrigin(0).setDepth(depth);
    /** Bild, dessen Unterkante auf der Grundlinie steht. */
    const stand = (x: number, base: number, key: string) => this.add.image(x * T, base * T, key).setOrigin(0, 1).setDepth(base * 10);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const t = tileAt(x, y);
      if (t === 'zaun') at(x, y, 'zaun', (y + 1) * 10);
      else at(x, y, t === 'weg' ? 'weg' : t === 'nachbar' ? 'nachbar' : `gras${(x * 3 + y * 5) % 3}`);
    }
    stand(6, 4, 'laube'); stand(6.05, 5.95, 'zwerg'); stand(1, 4, 'laube2'); stand(22, 4, 'laube2');
    for (let i = 0; i < 9; i++) { at(1 + (i % 3), 5 + Math.floor(i / 3), 'beet', 1); at(1 + (i % 3), 4.9 + Math.floor(i / 3), 'kartoffel1', 2); }
    for (let i = 0; i < 20; i++) { at(21 + (i % 5), 5 + Math.floor(i / 5), 'beet', 1); at(21 + (i % 5), 4.9 + Math.floor(i / 5), i % 2 ? 'kartoffel2' : 'radieschen1', 2); }
    this.getState().cells.forEach((_, i) => {
      const { x, y } = cellPos(i);
      this.fields.push({ soil: at(x, y, 'wild0', 1), steps: at(x, y, 'spuren', 2).setAlpha(0.7), plant: at(x, y - 0.12, 'kartoffel0', 3), weed: at(x, y, 'unkraut', 4), thing: stand(x, y + 1, 'tonne'), plan: at(x, y, 'beet', 6).setAlpha(0.6) });
    });
    for (let i = 0; i < HEDGE.w; i++) this.hedge.push(HEDGE.x + i === GATE_X ? null : stand(HEDGE.x + i, HEDGE.y + 1, 'hecke-hoch'));
    stand(GATE_X, HEDGE.y + 1, 'tor');
    this.note = stand(GATE_X + 0.3, HEDGE.y + 0.8, 'zettel').setDepth(131);
    this.view = this.add.graphics().setDepth(5); this.marks = this.add.graphics().setDepth(900);
    this.me = this.add.image(0, 0, 'ich-v0').setOrigin(0.5, 0.95); this.horst = this.add.image(0, 0, 'horst-v0').setOrigin(0.5, 0.95);
    this.guests = ['yildiz', 'jonas'].map(k => this.add.image(0, 0, `${k}-v0`).setOrigin(0.5, 0.95));
    this.flame = this.add.image(0, 0, 'flamme0').setOrigin(0.5, 1); this.glow = this.add.graphics().setDepth(810).setBlendMode(Phaser.BlendModes.ADD);
    this.alert = this.add.text(0, 0, '', { fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#fff', stroke: '#a5321f', strokeThickness: 4, resolution: 3 }).setOrigin(0.5, 1).setDepth(950);
    this.glass = this.add.graphics().setDepth(780); this.draft = this.add.graphics().setDepth(790);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.point(p, true)); this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) this.point(p, false); });
    this.rain = this.add.graphics().setDepth(805);
    this.light = this.add.rectangle(0, 0, COLS * T, ROWS * T, 0xff9a4a, 0).setOrigin(0).setDepth(800);
  }

  private point(p: Phaser.Input.Pointer, first: boolean) {
    const x = Math.floor(p.worldX / T), y = Math.floor(p.worldY / T);
    if (this.getState().tool === 'bauen' && inBuild(x, y)) this.onPlan(x, y, first);
  }

  update(time: number, delta: number) {
    this.tick(delta / 1000);
    const s = this.getState();
    s.cells.forEach((c, i) => {
      const pos = cellPos(i); if (!inBuild(pos.x, pos.y)) { if (this.fields[i].soil.visible) Object.values(this.fields[i]).forEach(o => o.setVisible(false)); return; }
      const f = this.fields[i];
      f.soil.setTexture(c.ground === 'beet' && (c.wet || rainedOn(s, pos.x, pos.y)) ? 'beet-nass' : c.ground === 'wild' && !((i * 5) % 3) ? 'wild1' : GROUND[c.ground]);
      f.steps.setVisible(c.ground === 'beet' && c.trampled >= TRAMPLED);
      f.thing.setVisible(!!THING[c.ground]).setTexture(THING[c.ground] ?? 'tonne');
      f.plan.setVisible(!!c.plan); if (c.plan) f.plan.setTexture(THING[c.plan] ?? GROUND[c.plan]).setTint(0x9fc4ff);
      f.weed.setVisible(c.weed); f.plant.setVisible(!!c.plant);
      if (c.plant) { const g = c.age / PLANTS[c.plant].ripe; f.plant.setTexture(c.plant + (g >= 1 ? 2 : g >= 0.4 ? 1 : 0)).setTint(c.dry >= 2 && !c.wet ? 0xd8c890 : 0xffffff); }
    });
    this.hedge.forEach((h, i) => h?.setTexture(s.hedge[i] > HEDGE_MAX ? 'hecke-hoch' : 'hecke-kurz'));
    this.note.setVisible(s.note !== null);

    const pose = (img: Phaser.GameObjects.Image, key: string, x: number, y: number, dx: number, dy: number, moving: boolean) => {
      const side = Math.abs(dx) > Math.abs(dy), f = moving ? Math.floor(time / 160) % 2 : 0;
      img.setTexture(`${key}-${side ? 's' : dy < 0 ? 'h' : 'v'}${f}`).setFlipX(side && dx < 0).setPosition(x * T, y * T + 4).setDepth(y * 10);
    };
    const p = s.player, h = s.horst;
    pose(this.me, 'ich', p.x, p.y, p.fx, p.fy, p.moving);
    this.me.setScale(1, p.duck ? 0.65 : 1).setAlpha(hidden(s) ? 0.75 : 1);
    if (s.work.t > 0) this.me.y += Math.sin(time / 50);
    pose(this.horst, 'horst', h.x, h.y, Math.cos(h.angle), Math.sin(h.angle), h.moving);

    this.guests.forEach((img, i) => { const g = s.guests[i]; img.setVisible(!!g); if (g) pose(img, g.who, g.x, g.y, s.party!.x + 0.5 - g.x, s.party!.y + 0.5 - g.y, g.moving); });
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
    if (s.suspicion > 0) bar(h.x, h.y - 2.6, s.suspicion / CATCH, 0xff5a42);
    const m = s.minute;
    if (m < 600) this.light.setFillStyle(0xbcd4ff, (0.16 * (600 - m)) / 120);
    else if (m < 1170) this.light.setFillStyle(0xff8a3c, Math.max(0, (0.26 * (m - 1020)) / 180));
    else this.light.setFillStyle(0x141c4a, Math.min(0.62, 0.22 + (0.4 * (m - 1170)) / 90));
  }

  private drawHouses(s: View, plan: boolean) {
    const g = this.glass.clear(), d = this.draft.clear().setAlpha(0.9), inside = (h: View['houses'][number]) => s.player.x > h.x - 0.4 && s.player.x < h.x + h.size + 0.4 && s.player.y > h.y - 0.4 && s.player.y < h.y + h.size + 0.9;
    for (const h of s.houses) {
      const x = h.x * T, y = h.y * T, w = h.size * T;
      if (!h.built) { d.fillStyle(0x9fc4ff, 0.25).fillRect(x, y, w, w).lineStyle(1, 0xffffff, 0.9).strokeRect(x + 0.5, y + 0.5, w - 1, w - 1); continue; }
      g.fillStyle(0xdff3f7, inside(h) || plan ? 0.12 : 0.3).fillRect(x, y - 5, w, w + 5).lineStyle(1, 0xf7fbf9, 0.95).strokeRect(x + 0.5, y - 4.5, w - 1, w + 4);
      for (let i = 1; i < h.size * 2; i++) g.lineBetween(x + i * 8, y - 5, x + i * 8, y + w);
      g.lineStyle(2, 0xf7fbf9, 1).lineBetween(x, y + w / 2, x + w, y + w / 2);
    }
    if (!plan) return;
    d.lineStyle(1, 0xffffff, 0.28);
    s.cells.forEach((_, i) => { const { x, y } = cellPos(i); if (!inBuild(x, y)) return; if (shaded(s, x, y)) d.fillStyle(0x10203a, 0.3).fillRect(x * T, y * T, T, T); d.strokeRect(x * T + 0.5, y * T + 0.5, T, T); });
    if (!s.build.startsWith('haus')) return;
    const size = s.build === 'haus2' ? 2 : 3, at = houseSpot(s, size);
    d.lineStyle(2, 0xffe37a, 1).strokeRect(at.x * T, at.y * T, size * T, size * T);
  }
}
