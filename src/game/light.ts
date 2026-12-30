import type Phaser from 'phaser';
import { COLS, ROWS } from '../sim';
import { clamp } from './pix';

const T = 16, W = COLS * T, H = ROWS * T;
const dark = new Map<string, HTMLCanvasElement>();
function silhouette(scene: Phaser.Scene, key: string) { let c = dark.get(key); if (!c) { const s = scene.textures.get(key).getSourceImage() as HTMLCanvasElement; c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d')!; g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#10182c'; g.fillRect(0, 0, c.width, c.height); dark.set(key, c); } return c; }
/** Wohin fällt der Schatten eines Pixels Höhe? Die Sonne wandert im Süden von Ost nach West. */
export function sun(minute: number) { const t = clamp((minute - 480) / 720, 0, 1), low = Math.abs(t - 0.42) / 0.58; return { dx: (t - 0.42) * 2.3, dy: -0.3 - low * 0.12, a: 0.36 * (1 - Math.max(0, (t - 0.86) / 0.14) * 0.75) }; }
/** Wirft einen Schatten: Bild, Mitte der Standlinie und wie weit es nach hinten reicht. */
export interface Caster { key: string; x: number; base: number; depth?: number }
/** Alle Schatten in einem Bild, damit sich überlappende nicht doppelt abdunkeln. */
export class Shadows {
  readonly image: Phaser.GameObjects.Image;
  private still = document.createElement('canvas'); private stillKey = '';
  constructor(private scene: Phaser.Scene) { scene.textures.createCanvas('schatten', W, H); this.still.width = W; this.still.height = H; this.image = scene.add.image(0, 0, 'schatten').setOrigin(0).setDepth(2.5); }
  /** `fixed` steht still und wird nur neu gezeichnet, wenn sich `key` oder der Sonnenstand merklich ändert. */
  draw(key: string, fixed: () => Caster[], moving: Caster[], minute: number, time: number, clouds: boolean) {
    const now = `${key}|${Math.floor(minute / 4)}`;
    if (now !== this.stillKey) { this.stillKey = now; const g = this.still.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); this.cast(g, fixed(), minute); }
    const t = this.scene.textures.get('schatten') as Phaser.Textures.CanvasTexture, g = t.getContext(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.drawImage(this.still, 0, 0); this.cast(g, moving, minute);
    if (clouds) { g.fillStyle = 'rgba(16,24,44,.32)'; for (let n = 0; n < 3; n++) { const X = ((time * 0.006 + n * 190) % (W + 220)) - 110, Y = 40 + n * 80; g.beginPath(); for (const [x, y, r] of [[0, 0, 34], [30, 8, 26], [-30, 6, 24], [8, -14, 24]]) { g.moveTo(X + x + r, Y + y); g.ellipse(X + x, Y + y, r, r * 0.6, 0, 0, 7); } g.fill(); } }
    t.refresh();
  }
  private cast(g: CanvasRenderingContext2D, casters: Caster[], minute: number) {
    const { dx, dy } = sun(minute); g.imageSmoothingEnabled = false;
    for (const c of casters) { const i = silhouette(this.scene, c.key); for (let d = 0; d <= (c.depth ?? 0); d += 3) { g.setTransform(1, 0, -dx, -dy, c.x, c.base - d); g.drawImage(i, -i.width / 2, -i.height); } }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
}
