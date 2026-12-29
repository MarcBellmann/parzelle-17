let ctx: AudioContext | null = null;
let on = true;
try { on = localStorage.getItem('p17-ton') !== 'aus'; } catch { /* ohne Speicher bleibt der Ton an */ }
export const soundOn = () => on;
export function setSound(v: boolean) { on = v; if (!v) motor(false); try { localStorage.setItem('p17-ton', v ? 'an' : 'aus'); } catch { /* egal */ } }
export function unlock() { ctx ??= new AudioContext(); void ctx.resume(); }
function tone(freq: number, to: number, len: number, type: OscillatorType, vol: number) {
  if (!on || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(); o.stop(t + len);
}
export const sounds = { fertig: () => tone(220, 440, 0.12, 'triangle', 0.12), brief: () => tone(520, 390, 0.25, 'sine', 0.1), alarm: () => tone(600, 900, 0.2, 'square', 0.05) };
let hum: { o: OscillatorNode; g: GainNode } | null = null;
export function motor(run: boolean) {
  if (run && on && ctx && !hum) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = 82; g.gain.value = 0.05; o.connect(g).connect(ctx.destination); o.start(); hum = { o, g };
  } else if ((!run || !on) && hum) { hum.o.stop(); hum = null; }
}
