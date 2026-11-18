/**
 * fidelity-role-source (#642): the fidelity gate reads section roles from the
 * shared section-shape contract, not a list of its own.
 *
 * Proof shape (brief criterion 1): spawn the real verifier with cwd in a temp
 * folder outside the repo so only a __dirname-relative load of
 * .claude/skills/_shared/schemas/section-shape-contract.ts can resolve. The
 * scratch site is the recorded internal-gate fidelity project, copied like the
 * replay lane does, with comp-section-hero's consumes_shape replaced per case:
 *
 * - ["hero"]: declared only by the contract's 13th entry — must exit 0. Any
 *   private copy missing hero fails, so the pass proves contract sourcing.
 * - ["not-a-contract-role"]: undeclared everywhere — must exit non-zero with
 *   COMPONENT_SHAPE_UNDECLARED naming the role.
 * - ["toString"]: an Object prototype key — `role in SECTION_SHAPE_BY_ROLE`
 *   would admit it; own-key membership (Object.hasOwn) rejects it.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { afterAll, expect, test } from 'bun:test';

const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const VERIFIER = path.join(REPO_ROOT, '.claude', 'skills', 'dev-build-astro', 'scripts', 'verify-mockup-fidelity.js');
const RECORDED_PROJECT = path.join(import.meta.dir, 'fixtures', 'internal-gate-function', 'recordings', 'fidelity', 'project');

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

interface GateRun {
  status: number | null;
  output: string;
}

// Copies the recorded fidelity project into temp scratch and rewrites
// comp-section-hero's consumes_shape. Returns the temp root: the verifier
// runs with it as cwd so every relative arg resolves inside the copy.
function siteWithHeroRoles(roles: string[]): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fidelity-role-source-'));
  cleanupPaths.push(root);
  const project = path.join(root, 'project');
  fs.cpSync(RECORDED_PROJECT, project, { recursive: true });
  const mapPath = path.join(project, '_component-map.json');
  const map = JSON.parse(fs.readFileSync(mapPath, 'utf8')) as {
    components: Record<string, { consumes_shape?: string[] }>;
  };
  const hero = map.components['comp-section-hero'];
  if (!hero) throw new Error('recorded fidelity project lacks comp-section-hero');
  hero.consumes_shape = roles;
  fs.writeFileSync(mapPath, JSON.stringify(map, null, 2) + '\n', 'utf8');
  return root;
}

function runGate(cwd: string): GateRun {
  const result = spawnSync(process.execPath, [
    VERIFIER, 'project',
    '--mockup-path', 'project/mockup.html',
    '--component-library-path', 'project/_component-library.html',
    '--strict',
  ], { cwd, encoding: 'utf8' });
  return { status: result.status, output: `${result.stdout || ''}${result.stderr || ''}` };
}

test('gate accepts consumes_shape "hero" from a cwd outside the repo', () => {
  const result = runGate(siteWithHeroRoles(['hero']));
  expect(result.status, result.output).toBe(0);
  expect(result.output.includes('COMPONENT_SHAPE_UNDECLARED'), result.output).toBe(false);
});

test('gate rejects a role the contract does not declare', () => {
  const result = runGate(siteWithHeroRoles(['not-a-contract-role']));
  expect(result.status, result.output).not.toBe(0);
  expect(
    result.output.includes('COMPONENT_SHAPE_UNDECLARED') && result.output.includes('"not-a-contract-role"'),
    result.output
  ).toBe(true);
});

test('gate rejects the prototype key "toString" (own-key membership)', () => {
  const result = runGate(siteWithHeroRoles(['toString']));
  expect(result.status, result.output).not.toBe(0);
  expect(
    result.output.includes('COMPONENT_SHAPE_UNDECLARED') && result.output.includes('"toString"'),
    result.output
  ).toBe(true);
});
