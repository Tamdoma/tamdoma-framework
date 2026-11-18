/**
 * Check 19 (@import layer(...)) proofs — issue #647, layer-import-check.
 *
 * checkCascadeLayerDiscipline must follow `@import "<file>" layer(<name>)`
 * from the Tailwind entry stylesheet: a sheet reached only through layered
 * imports is layered, a sheet also reached unlayered still fails, and an
 * unlayered global rule in the entry still fails.
 */
import { afterAll, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { checkCascadeLayerDiscipline } = require('../scripts/lib/architecture/css-checks.js') as {
  checkCascadeLayerDiscipline: (projectPath: string) => {
    ok: boolean;
    files: { file: string; line: number; content: string }[];
    message: string;
  };
};

const roots: string[] = [];
function tmp(): string {
  const dir = mkdtempSync(join(tmpdir(), 'css-layer-imports-'));
  roots.push(dir);
  return dir;
}
afterAll(() => {
  for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function write(root: string, rel: string, content: string): void {
  const abs = join(root, rel);
  mkdirSync(join(abs, '..'), { recursive: true });
  writeFileSync(abs, content);
}

const VARIANT = 'html .mount-motion { transform: translateY(0); }\n@import "./deep.css";\n';
const DEEP = 'p { margin: 0; }\n';

test('layer-imported sheet and its nested import pass', () => {
  const project = tmp();
  write(project, 'src/styles/app.css', [
    '@import "tailwindcss";',
    '@import "./variant.css" layer(components);',
    '',
  ].join('\n'));
  write(project, 'src/styles/variant.css', VARIANT);
  write(project, 'src/styles/deep.css', DEEP);

  const result = checkCascadeLayerDiscipline(project);
  expect(result.ok).toBe(true);
});

test('sheet also reached by an unlayered import fails naming the file', () => {
  const project = tmp();
  write(project, 'src/styles/app.css', [
    '@import "tailwindcss";',
    '@import "./variant.css" layer(components);',
    '@import "./variant.css";',
    '',
  ].join('\n'));
  write(project, 'src/styles/variant.css', VARIANT);
  write(project, 'src/styles/deep.css', DEEP);

  const result = checkCascadeLayerDiscipline(project);
  expect(result.ok).toBe(false);
  expect(result.files.some((v) => v.file === 'src/styles/variant.css')).toBe(true);
});

test('unlayered global rule in the entry stylesheet still fails', () => {
  const project = tmp();
  write(project, 'src/styles/app.css', [
    '@import "tailwindcss";',
    '',
    'a { color: inherit; }',
    '',
  ].join('\n'));

  const result = checkCascadeLayerDiscipline(project);
  expect(result.ok).toBe(false);
  expect(result.files.some((v) => v.file === 'src/styles/app.css')).toBe(true);
});
