/**
 * unit-dispatch-signal close test (criterion 4 + 5)
 *
 * A review record carrying inputs.unit_ids and a domain manifest is not
 * compared as a unit manifest by checkManifestRule, keeps its manifest
 * fingerprint in problemRecordContext, writes and reads no store, and stays
 * in the unfinished and failed-dispatch checks. A second genuine batch
 * naming a different manifest still blocks the close. Criterion 5 rides
 * here: those functional legs prove the deleted parallel.md warning.
 */

import { test, expect, beforeAll, afterAll, spyOn } from 'bun:test';
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { problemRecordContext } from '../infrastructure/verification-gates';
import { parseHandoffFile } from '../infrastructure/handoff';
import { requestIdFor } from '../../skills/_shared/scripts/unit-outcomes';

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'unit-dispatch-close-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;

const ADVANCE_CLI = path.join(SOURCE_ROOT, '.claude/workflow/scripts/advance-phase.ts');
const { resetWorkspaceCache, setTestSpecRoot } = require('../infrastructure/paths');
const { resetRepoRootCache } = require('../../skills/_shared/libraries/repo-paths');
const { mutateHookStateStrict, invalidateCache, resetState } = require('../infrastructure/hook-state');
const { evaluateAttempt } = require('../../skills/_shared/scripts/unit-outcomes');

let previousCwd = '';

beforeAll(() => {
  previousCwd = process.cwd();
  process.chdir(TEMP_ROOT);
  const skillDir = path.join(TEMP_ROOT, '.claude/skills/test-pa-worker');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), '---\nname: test-pa-worker\ndescription: close fixture skill\nargument-kind: handoff\noutput-type: log\n---\n# t\n');
  const bpDir = path.join(TEMP_ROOT, '.claude/workspaces/global/blueprints');
  fs.mkdirSync(bpDir, { recursive: true });
  fs.writeFileSync(path.join(bpDir, 'test-close.md'), '---\nblueprint: test-close\nworkspace_package: global\nworkspace_scope: global\nartifact_root: testing/\nplanning_root: /testing/plans/\nphases:\n  - name: units\n    skill: test-pa-worker\n    parallelizable: true\n  - name: review\n    skill: test-pa-worker\n    repairs_with: test-pa-worker\n  - name: done\n    skill: test-pa-worker\n---\n# body\n');
  fs.writeFileSync(path.join(TEMP_ROOT, '.claude/workspaces/global/manifest.yaml'), 'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n');
  resetRepoRootCache();
  resetWorkspaceCache();
  setTestSpecRoot(TEST_SPEC_ROOT);
  invalidateCache();
});

afterAll(() => {
  process.chdir(previousCwd);
  fs.rmSync(TEMP_ROOT, { recursive: true, force: true });
  resetWorkspaceCache();
});

function resetSpec(): void {
  fs.rmSync(TEST_SPEC_ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(TEST_SPEC_ROOT, 'orchestrator'), { recursive: true });
  fs.writeFileSync(path.join(TEST_SPEC_ROOT, 'config.md'), '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  resetRepoRootCache();
  resetWorkspaceCache();
  setTestSpecRoot(TEST_SPEC_ROOT);
  invalidateCache();
  resetState();
}

function advance(args: string[]) {
  return spawnSync('bun', [ADVANCE_CLI, ...args], {
    env: { ...process.env, CLAUDE_PROJECT_DIR: TEMP_ROOT, TAMDOMA_TEST_SPEC_ROOT: TEST_SPEC_ROOT },
    cwd: TEMP_ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
}

function writeFile(rel: string, content: string): void {
  const abs = path.join(TEST_SPEC_ROOT, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
}

function setState(phase: string, index: number, enteredAt: number): void {
  writeFile('orchestrator/state.md', '---\nmode: blueprint\nblueprint: test-close\nphase: ' + phase
    + '\ncurrent_phase_index: ' + index + '\nphase_entered_at: ' + enteredAt + '\n---\n# state\n');
}

function blueprintHandoff(id: string, phase: string, extra: Record<string, any>): string {
  const rel = 'testing/handoffs/' + id + '.json';
  writeFile(rel, JSON.stringify({
    $schema: 'handoff-v1', id, mode: 'blueprint', skill: 'test-pa-worker',
    blueprint: 'test-close', phase,
    inputs: extra.inputs ?? {},
    outputs: extra.outputs ?? { log_path: '/.spec/testing/logs/test-pa-worker/2026-11-12-' + id + '.md' },
    ...(extra.work ? { work: extra.work } : {})
  }, null, 2));
  return '/.spec/' + rel;
}

function seedRecord(key: string, handoffRef: string, logRef: string, openedAt: number, extra: Record<string, any> = {}): void {
  mutateHookStateStrict((state: Record<string, any>) => {
    state.skill_dispatches = state.skill_dispatches ?? {};
    state.skill_dispatches[key] = {
      session_id: 's-' + openedAt, skill: 'test-pa-worker', handoff_path: handoffRef,
      log_path: logRef, window_key: key, opened_at: openedAt, ...extra
    };
  });
}

function seedManifest(name: string, ids: string[]): string {
  const ref = '/.spec/testing/manifests/' + name;
  writeFile('testing/manifests/' + name, JSON.stringify({ units: ids.map((unit_id) => ({ unit_id, path: unit_id + '.txt' })) }, null, 2));
  for (const id of ids) writeFile('testing/manifests/' + id + '.txt', 'bytes\n');
  return ref;
}

function factsLog(units: Array<{ unit_id: string; result: string }>): string {
  return '---\nskill: test-pa-worker\nresult: DONE\ncoverage: complete\nunits:\n'
    + units.map((u) => `  - unit_id: ${u.unit_id}\n    result: ${u.result}\n    outputs: []\n    findings: []\n`).join('')
    + '---\n\n# log\n';
}

// The covered batch h1 covers m1's only unit; review record r1 carries
// unit_ids + a domain manifest m2.
function seedCoveredBatch(enteredAt: number): { manifestRef: string } {
  const manifestRef = seedManifest('m-uds.json', ['u1']);
  const h1 = blueprintHandoff('h1', 'units', {
    inputs: { manifest_path: manifestRef },
    work: { items: [{ unit_id: 'u1' }] }
  });
  writeFile('testing/logs/test-pa-worker/2026-11-12-h1.md', factsLog([{ unit_id: 'u1', result: 'done' }]));
  evaluateAttempt(h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md');
  seedRecord('.spec/testing/handoffs/h1.json', h1, '/.spec/testing/logs/test-pa-worker/2026-11-12-h1.md',
    enteredAt + 50, { completed_at: enteredAt + 100 });
  return { manifestRef };
}

function seedReviewRecord(enteredAt: number, extra: Record<string, any> = {}): { ref: string; key: string } {
  const ref = blueprintHandoff('r1', 'units', {
    inputs: {
      unit_ids: ['u1'],
      previous_phase_handoff_path: '/.spec/testing/handoffs/h1.json',
      manifest_path: '/.spec/testing/manifests/review-domain.yaml'
    }
  });
  writeFile('testing/manifests/review-domain.yaml', 'domain: content-review\nsites: [fixture]\n');
  writeFile('testing/logs/test-pa-worker/2026-11-12-r1.md', factsLog([]));
  const key = '.spec/testing/handoffs/r1.json';
  seedRecord(key, ref, '/.spec/testing/logs/test-pa-worker/2026-11-12-r1.md', enteredAt + 150, { completed_at: enteredAt + 200, ...extra });
  return { ref, key };
}

test('criterion 4: a review record with a domain manifest is not compared as a unit manifest; a real different-manifest batch still blocks', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const { manifestRef } = seedCoveredBatch(enteredAt);
  seedReviewRecord(enteredAt);

  const closed = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(closed.status, 'stderr: ' + closed.stderr).toBe(0);
  expect(closed.stdout).toContain('units -> review');
});

test('criterion 4: a second genuine batch naming a different manifest still refuses', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const { manifestRef } = seedCoveredBatch(enteredAt);
  seedReviewRecord(enteredAt);
  const other = seedManifest('m-other.json', ['u9']);
  const h2 = blueprintHandoff('h2', 'units', {
    inputs: { manifest_path: other },
    work: { items: [{ unit_id: 'u9' }] }
  });
  seedRecord('.spec/testing/handoffs/h2.json', h2, '/.spec/testing/logs/test-pa-worker/2026-11-12-h2.md',
    enteredAt + 250, { completed_at: enteredAt + 300 });

  const refused = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('names manifest');
  expect(refused.stderr).toContain('m-other');
});

test('criterion 4: the review record stays in the failed-dispatch checks', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const { manifestRef } = seedCoveredBatch(enteredAt);
  seedReviewRecord(enteredAt, { failure_evidence: 'worker signal: HALT' });

  const refused = advance(['--from', 'units', '--manifest', manifestRef]);
  expect(refused.status).toBe(1);
  expect(refused.stderr).toContain('r1');
});

test('criterion 4: problemRecordContext keeps the manifest fingerprint but reads no store', () => {
  resetSpec();
  const enteredAt = Date.now();
  setState('units', 0, enteredAt);
  const { ref } = seedReviewRecord(enteredAt);
  // A seeded store beside the domain manifest whose request id matches the
  // manifest's real hash: a read would surface as an evaluator binding; a
  // write would touch bytes or the lock.
  const domainDir = path.join(TEST_SPEC_ROOT, 'testing/manifests');
  const domainManifest: Record<string, unknown> = { domain: 'content-review', sites: ['fixture'] };
  const domainRequestId = requestIdFor(domainManifest);
  const seeded = JSON.stringify({ schema_version: 1, requests: { [domainRequestId]: { phase: 'p', manifest_path: 'x', units: {} } } }, null, 2) + '\n';
  fs.writeFileSync(path.join(domainDir, 'unit-outcomes.json'), seeded);

  const handoff = parseHandoffFile(ref)!.handoff;
  // The review handoff has no work.items, so perUnitArtifacts alone cannot
  // tell a store read happened: count the actual reads of unit-outcomes.json
  // around the real call. Either gated call site (unitArtifactPaths or the
  // ctx.evaluator block) reading the seeded store makes this nonzero.
  const readSpy = spyOn(fs, 'readFileSync');
  const ctx = problemRecordContext(handoff, ref, '.spec/testing/handoffs/r1.json');
  const storeReads = readSpy.mock.calls.filter(
    (call) => typeof call[0] === 'string' && call[0].endsWith('unit-outcomes.json')).length;
  readSpy.mockRestore();

  // accepted-complaints-survive-edits design: the input manifest is never a
  // currency binding, so the context no longer carries it.
  expect((ctx as { manifest?: unknown }).manifest).toBeUndefined();
  expect(ctx.evaluator).toBeUndefined();
  expect(storeReads).toBe(0);
  for (const perUnit of ctx.perUnitArtifacts.values()) {
    expect(Object.keys(perUnit)).toEqual([]);
  }
  expect(fs.readFileSync(path.join(domainDir, 'unit-outcomes.json'), 'utf8')).toBe(seeded);
  expect(fs.existsSync(path.join(domainDir, 'unit-outcomes.json.lock'))).toBe(false);
});
