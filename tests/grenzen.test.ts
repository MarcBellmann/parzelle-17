import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

/** Bewacht die Schichten: Regeln (sim) ← Texte (text) ← Oberfläche (ui) und Zeichnung (game). Nur main.ts verbindet sie. */
const files = (dir: string) => readdirSync(`src/${dir}`).filter(f => f.endsWith('.ts')).map(f => [`${dir}/${f}`, readFileSync(`src/${dir}/${f}`, 'utf8')] as const);
const imports = (code: string) => [...code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map(m => m[1]);
const bare = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');

describe.each(files('sim'))('%s', (_, code) => {
  test('braucht nur andere Regeln, keinen Browser und kein Phaser', () => {
    for (const i of imports(code)) expect(i).toMatch(/^\.\/\w+$/);
    expect(bare(code)).not.toMatch(/\b(document|window|localStorage|Phaser|Date\.now|Math\.random)\b/);
  });
  test('enthält keinen Wortlaut', () => { expect(bare(code)).not.toMatch(/[„“€]|\\n/); });
});
const ALLOWED: Record<string, RegExp> = { text: /^(\.\.\/sim|\.\/\w+)$/, ui: /^(\.\.\/sim|\.\.\/text\/\w+|\.\.\/game\/art|\.\/\w+)$/, game: /^(phaser|\.\.\/sim|\.\/\w+)$/ };
describe.each(['text', 'ui', 'game'].flatMap(d => files(d).map(([f, code]) => [f, d, code] as const)))('%s', (_, dir, code) => {
  test('nutzt nur die erlaubten Schichten', () => { for (const i of imports(code)) expect(i).toMatch(ALLOWED[dir]); });
  test('liest den Spielstand nur', () => {
    const names = [...code.matchAll(/import (?:type )?\{([^}]*)\} from '\.\.\/sim'/g)].flatMap(m => m[1].split(',').map(n => n.replace('type', '').trim()));
    for (const n of ['State', 'step', 'choose', 'command', 'planAt', 'newGame', 'load']) expect(names).not.toContain(n);
  });
});
