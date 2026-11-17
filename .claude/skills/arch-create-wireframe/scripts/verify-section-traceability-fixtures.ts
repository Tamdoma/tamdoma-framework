#!/usr/bin/env bun
// Runs the traceability gate over every test/section-traceability/<fixture>/ holding wireframes/, evidence/, business/
// and expected.json {verdict, codes}, and compares the verdict and sorted codes. A fixture missing any of them fails.
// Exit 0 when every fixture matches, 1 otherwise.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { Yaml } from '../../admin-add-business-records/scripts/business-facts';
import { type Shape, list, object, oneOf, text } from '../../arch-research-keywords/scripts/keyword-research';

const FIXTURE_ROOT = '.claude/skills/arch-create-wireframe/test/section-traceability';
const GATE = '.claude/skills/arch-create-wireframe/scripts/verify-section-traceability.ts';
const PARTS = ['wireframes', 'evidence', 'business', 'expected.json'] as const;
const RESULT_SHAPE = object({ verdict: oneOf(['PASS', 'FAIL'] as const), codes: list(text) });
const GATE_SHAPE = object({ verdict: oneOf(['PASS', 'FAIL'] as const), codes: list(text), details: list(text), reports: list(text) });

type Outcome = { fixture: string; ok: boolean; message: string };

const parse = <T>(shape: Shape<T>, raw: string, file: string): T =>
  shape(JSON.parse(raw) as Yaml, '', (where: string, detail: string): never => {
    throw new Error(`${file}: ${where}: ${detail}`);
  });
const sorted = (codes: readonly string[]): string => [...codes].sort().join(',');

function runFixture(fixture: string): Outcome {
  const dir = join(FIXTURE_ROOT, fixture);
  const missing = PARTS.filter((part) => !existsSync(join(dir, part)));
  if (missing.length > 0) return { fixture, ok: false, message: `missing ${missing.join(', ')}` };
  const expected = parse(RESULT_SHAPE, readFileSync(join(dir, 'expected.json'), 'utf8'), join(dir, 'expected.json'));
  const run = spawnSync('bun', [GATE, '--wireframes', join(dir, 'wireframes'), '--evidence', join(dir, 'evidence'), '--business', join(dir, 'business'), '--json'], { encoding: 'utf8' });
  if (run.status !== 0 && run.status !== 1) return { fixture, ok: false, message: `gate exit ${run.status}: ${run.stderr.trim()}` };
  if (run.stdout.trim() === '') return { fixture, ok: false, message: `gate refused (exit ${run.status}): ${run.stderr.trim()}` };
  const actual = parse(GATE_SHAPE, run.stdout, `${GATE} stdout`);
  const ok = actual.verdict === expected.verdict && sorted(actual.codes) === sorted(expected.codes);
  return {
    fixture,
    ok,
    message: ok ? `${actual.verdict} ${sorted(actual.codes)}` : `expected ${expected.verdict} [${sorted(expected.codes)}], got ${actual.verdict} [${sorted(actual.codes)}]: ${actual.details.join(' | ')}`
  };
}

const outcomes = readdirSync(FIXTURE_ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()
  .map(runFixture);
for (const outcome of outcomes) console.log(`${outcome.ok ? 'PASS' : 'FAIL'} ${outcome.fixture}: ${outcome.message}`);
const failed = outcomes.filter((outcome: Outcome) => !outcome.ok).length;
console.log(`${outcomes.length - failed}/${outcomes.length} fixtures match`);
process.exit(failed === 0 ? 0 : 1);
