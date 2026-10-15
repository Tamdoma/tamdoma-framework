/**
 * audit-routes.test.ts
 *
 * Renders test-audit-design-impeccable through the real inject-context.ts:
 * - a handoff with route: default resolves the `default` route
 * - a handoff with route: rendered-variants resolves that route
 * - an undeclared route exits non-zero naming the route
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';

const repoRoot = path.resolve(__dirname, '../../..');
const script = path.join(repoRoot, '.claude/skills/_shared/scripts/inject-context.ts');
const specRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-routes-spec-'));

afterAll(() => fs.rmSync(specRoot, { recursive: true, force: true }));

function writeHandoff(body: Record<string, unknown>): string {
  const file = path.join(specRoot, `handoff-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(file, JSON.stringify({ $schema: 'handoff-v1', mode: 'direct', inputs: {}, outputs: {}, ...body }));
  return file;
}

interface RunResult { code: number; stdout: string; stderr: string }

function run(args: string[]): RunResult {
  const proc = Bun.spawnSync(['bun', script, ...args], {
    env: { ...process.env, TAMDOMA_TEST_SPEC_ROOT: specRoot },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return {
    code: proc.exitCode,
    stdout: proc.stdout.toString(),
    stderr: proc.stderr.toString(),
  };
}

const sectionTitles = (stdout: string): string[] =>
  stdout.split(/\n---\n+/).map((s) => s.split('\n')[0].trim()).filter((l) => l.startsWith('## '));

test('handoff with route default resolves default', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, route: 'default', objective: 'test' });
  const r = run(['test-audit-design-impeccable', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: phases/whole-skill-default'), `missing default subroutine: ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('## Subroutine: phases/rendered-variant-review'), 'rendered-variants subroutine leaked into default').toBeTruthy();
});

test('handoff with route rendered-variants resolves it', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, route: 'rendered-variants', objective: 'test' });
  const r = run(['test-audit-design-impeccable', handoff]);
  expect(r.code === 0, `expected exit 0, got ${r.code}: ${r.stderr}`).toBeTruthy();
  const subs = sectionTitles(r.stdout).filter((t) => t.startsWith('## Subroutine:'));
  expect(subs.includes('## Subroutine: phases/rendered-variant-review'), `missing rendered-variants subroutine: ${subs.join(', ')}`).toBeTruthy();
  expect(!subs.includes('## Subroutine: phases/whole-skill-default'), 'default subroutine leaked into rendered-variants').toBeTruthy();
});

test('undeclared route exits non-zero naming the route', () => {
  const handoff = writeHandoff({ blueprint: null, phase: null, route: 'bogus-route', objective: 'test' });
  const r = run(['test-audit-design-impeccable', handoff]);
  expect(r.code !== 0, 'expected non-zero exit').toBeTruthy();
  expect(r.stderr.includes('bogus-route'), `stderr should name the route: ${r.stderr}`).toBeTruthy();
});
