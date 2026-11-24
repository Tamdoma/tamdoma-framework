// Section-root band rule (brief criteria 1-2, plan D1/D2/D5): the Step 9 gate
// refuses a comp-section-* comp-wrapper whose data-section root sits inside
// another element — the Buffalo #842 band-outside-root shape — naming the
// component, while the verified band-inside shape, comp-label siblings,
// comp-block-*/standalone wrappers, and bare section[data-section] markup all
// pass. Every committed component library must stay violation-free (B R7).
import { expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { findSectionRootViolations } from '../scripts/lib/section-root-band.js';

const skillDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(skillDir, '..', '..', '..');
const fixtureRoot = path.join(skillDir, 'kit', 'fixtures', 'section-root-band');
const gateScript = path.join(skillDir, 'scripts', 'verify-section-root-band.ts');

interface GateRun {
  exitCode: number;
  output: string;
}

function runGate(libraryPath: string): GateRun {
  const proc = Bun.spawnSync(['bun', gateScript, '--library', libraryPath], { cwd: repoRoot });
  return { exitCode: proc.exitCode, output: proc.stdout.toString() + proc.stderr.toString() };
}

function committedLibraries(root: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name === '_component-library.html') found.push(full);
    }
  };
  walk(path.join(root, '.claude'));
  return found.sort();
}

test('negative: nested data-section root is refused and names the component', () => {
  const libraryPath = path.join(fixtureRoot, 'negative.html');
  const violations = findSectionRootViolations(fs.readFileSync(libraryPath, 'utf8'));
  expect(violations.map((v) => v.componentId)).toEqual(['comp-section-local-area']);
  expect(violations[0].dataSection).toBe('local-area');
  expect(violations[0].ancestorTag).toBe('div');

  const gate = runGate(libraryPath);
  expect(gate.exitCode).toBe(1);
  expect(gate.output).toContain('SECTION_BAND_OUTSIDE_ROOT');
  expect(gate.output).toContain('comp-section-local-area');
});

test('positive: band inside the data-section root passes with comp-label siblings', () => {
  const libraryPath = path.join(fixtureRoot, 'positive.html');
  expect(findSectionRootViolations(fs.readFileSync(libraryPath, 'utf8'))).toEqual([]);
  const gate = runGate(libraryPath);
  expect(gate.exitCode).toBe(0);
  expect(gate.output).not.toContain('SECTION_BAND_OUTSIDE_ROOT');
});

test('scope: block wrappers, standalone wrappers and bare section markup are not refused', () => {
  const libraryPath = path.join(fixtureRoot, 'scope.html');
  expect(findSectionRootViolations(fs.readFileSync(libraryPath, 'utf8'))).toEqual([]);
  expect(runGate(libraryPath).exitCode).toBe(0);
});

test('committed component libraries carry no nested section roots', () => {
  const libraries = committedLibraries(repoRoot);
  expect(libraries.length).toBeGreaterThanOrEqual(5);
  const violations = libraries.flatMap((lib) =>
    findSectionRootViolations(fs.readFileSync(lib, 'utf8')).map((v) => `${lib}:${v.componentId}`)
  );
  expect(violations).toEqual([]);
});
