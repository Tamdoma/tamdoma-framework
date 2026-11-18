/**
 * unit-dispatch-signal test (criteria 1-3)
 *
 * The unit-dispatch predicate is: work.items non-empty AND
 * inputs.manifest_path a string. Completion of a non-batch handoff naming a
 * manifest writes/reads no outcome store or lock; a items-without-manifest
 * dispatch never reaches the evaluator; single, rewrite and repair batch
 * dispatches still record their units.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, resolveRepoPathField } from '../infrastructure/paths';
import { mutateHookStateStrict, readHookState } from '../infrastructure/hook-state';
import { parseHandoffFile } from '../infrastructure/handoff';
import { completeDispatch } from '../posttool/skill-completion';
import type { SkillDispatch } from '../infrastructure/hook-state';

const SKILL = 'test-uds-worker';
const SESSION = 'sess-uds';
const STAGE7_HANDOFF = path.resolve(import.meta.dir, 'fixtures', 'outcome-spine', 'stage-7', 'worker-handoff.json');

let project: TempProjectRoot;
let previousCwd = '';

beforeAll(() => {
  project = createTempProjectRoot('unit-dispatch-signal-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);
  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    '---\nname: ' + SKILL + '\ndescription: uds fixture\nargument-kind: handoff\noutput-type: log\n---\n# t\n'
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
});

function writeProjectFile(rel: string, content: string): string {
  const abs = resolveRepoPathField(rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  return abs;
}

function specFile(rel: string, content: string): string {
  return writeProjectFile('/.spec/' + rel, content);
}

function specAbs(rel: string): string {
  return path.join(project.root, '.spec', rel);
}

function seedDispatch(label: string, handoffRel: string, logRel: string): SkillDispatch {
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: SKILL,
    handoff_path: '/.spec/' + handoffRel,
    log_path: logRel,
    window_key: normalizeRepoRelative('/.spec/' + handoffRel),
    opened_at: Date.now() - 1000,
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches ?? {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function writeHandoff(rel: string, handoff: Record<string, unknown>): string {
  specFile(rel, JSON.stringify(handoff, null, 2));
  return '/.spec/' + rel;
}

function factsLog(units: Array<{ unit_id: string; result: string; outputs?: string[] }>): string {
  return '---\nskill: ' + SKILL + '\nresult: DONE\ncoverage: complete\nunits:\n'
    + units.map((u) => `  - unit_id: ${u.unit_id}\n    result: ${u.result}\n    outputs: ${JSON.stringify(u.outputs ?? [])}\n    findings: []`).join('\n')
    + '\n---\n\n# log\n';
}

function dispatchOf(key: string): SkillDispatch | undefined {
  return readHookState(true).skill_dispatches?.[key];
}

function storeAt(dir: string): { requests: Record<string, { units: Record<string, { disposition: string; attempts: unknown[] }> }> } {
  return JSON.parse(fs.readFileSync(path.join(dir, 'unit-outcomes.json'), 'utf8'));
}

function complete(label: string, handoff: Record<string, unknown>, logContent: string | null): void {
  const handoffRef = writeHandoff('testing/handoffs/' + label + '.json', handoff);
  const logRef = '/.spec/testing/logs/' + SKILL + '/' + label + '.md';
  if (logContent !== null) specFile('testing/logs/' + SKILL + '/' + label + '.md', logContent);
  const dispatch = seedDispatch(label, 'testing/handoffs/' + label + '.json', logRef);
  completeDispatch(dispatch, {
    skillName: SKILL,
    argsPath: handoffRef,
    handoff: parseHandoffFile(handoffRef)!.handoff,
  });
}

// Criterion 1: a non-batch handoff naming a crawl manifest writes no
// unit-outcomes.json, no lock, and reads no store — including beside an
// existing store. The lock is the store-touch observable: every read/write
// the evaluator makes goes through withOutcomeLock.
describe('criterion 1: non-batch manifest_path touches no store', () => {
  const manifestDir = path.join('.temp', 'uds-crawl');

  function crawlManifest(): void {
    writeProjectFile(path.join(manifestDir, 'crawl-manifest.json'), JSON.stringify({ urls: ['https://fixture.example/'] }));
  }

  function handoffOf(work: unknown): Record<string, unknown> {
    const inputs: Record<string, unknown> = { manifest_path: manifestDir + '/crawl-manifest.json' };
    const body: Record<string, unknown> = {
      $schema: 'handoff-v1', id: 'crawl', mode: 'direct', skill: SKILL,
      inputs,
      outputs: { log_path: '/.spec/testing/logs/' + SKILL + '/crawl.md' },
    };
    if (work !== undefined) body.work = work;
    return body;
  }

  test('no work.items: neither store nor lock appears', () => {
    resetHookState();
    crawlManifest();
    const dir = specAbs('../.temp/uds-crawl');
    complete('crawl-noitems', handoffOf(undefined), factsLog([]));
    expect(fs.existsSync(path.join(dir, 'unit-outcomes.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'unit-outcomes.json.lock'))).toBe(false);
    expect(dispatchOf('.spec/testing/handoffs/crawl-noitems.json')?.failure_evidence ?? '').not.toContain('unit-outcomes eval error');
  });

  test('empty items array: neither store nor lock appears', () => {
    resetHookState();
    crawlManifest();
    const dir = specAbs('../.temp/uds-crawl');
    complete('crawl-empty', handoffOf({ items: [] }), factsLog([]));
    expect(fs.existsSync(path.join(dir, 'unit-outcomes.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir, 'unit-outcomes.json.lock'))).toBe(false);
  });

  test('beside an existing store: bytes identical, no lock', () => {
    resetHookState();
    crawlManifest();
    const dir = specAbs('../.temp/uds-crawl');
    const seeded = JSON.stringify({ schema_version: 1, requests: { 'sha256:seeded': { phase: 'p', manifest_path: 'seeded', units: {} } } }, null, 2) + '\n';
    fs.writeFileSync(path.join(dir, 'unit-outcomes.json'), seeded);
    complete('crawl-seeded', handoffOf(undefined), factsLog([]));
    expect(fs.readFileSync(path.join(dir, 'unit-outcomes.json'), 'utf8')).toBe(seeded);
    expect(fs.existsSync(path.join(dir, 'unit-outcomes.json.lock'))).toBe(false);
  });
});

// Criterion 2: a dispatch carrying work.items but no manifest_path — the
// outcome-spine stage-7 worker-handoff.json — never reaches the evaluator and
// records no dispatch failure. If the predicate lost its manifest conjunct
// the evaluator would throw 'carries no inputs.manifest_path'.
test('criterion 2: items without manifest records no dispatch failure', () => {
  resetHookState();
  const fixture = JSON.parse(fs.readFileSync(STAGE7_HANDOFF, 'utf8')) as { work: { items: unknown[] }; inputs: unknown; outputs: { log_path: string } };
  expect(fixture.work.items.length).toBeGreaterThan(0);
  expect(fixture.inputs).toEqual({});
  const handoffRef = writeHandoff('testing/handoffs/stage7-worker.json', { ...fixture, skill: SKILL });
  specFile('workspaces/site/logs/testing/test-stop-worker/2026-10-08-proof.md', factsLog([{ unit_id: 'u-c', result: 'done' }]));
  const dispatch = seedDispatch('stage7', 'testing/handoffs/stage7-worker.json', fixture.outputs.log_path);
  completeDispatch(dispatch, {
    skillName: SKILL,
    argsPath: handoffRef,
    handoff: parseHandoffFile(handoffRef)!.handoff,
  });
  const stored = dispatchOf('.spec/testing/handoffs/stage7-worker.json');
  expect(stored?.failure_evidence).toBeUndefined();
  expect(stored?.completed_at).not.toBeUndefined();
});

// Criterion 3: single-item, rewrite and repair dispatches still record units.
describe('criterion 3: batch dispatches still record their units', () => {
  const batchDir = path.join('.temp', 'uds-batch');

  function batchFixture(): { manifestRel: string } {
    const dir = specAbs('../.temp/uds-batch');
    fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'out', 'u1.txt'), 'u1 bytes\n');
    writeProjectFile(path.join(batchDir, 'manifest.yaml'), [
      'blueprint: test-bp',
      'output_dir: out',
      'units:',
      '  - unit_id: u1',
      '    path: u1.txt',
      '',
    ].join('\n'));
    return { manifestRel: batchDir + '/manifest.yaml' };
  }

  function batchHandoff(id: string, manifestRel: string, items: unknown[]): Record<string, unknown> {
    return {
      $schema: 'handoff-v1', id, mode: 'direct', skill: SKILL,
      blueprint: 'test-bp', phase: 'units',
      inputs: { manifest_path: manifestRel },
      outputs: { log_path: '/.spec/testing/logs/' + SKILL + '/' + id + '.md' },
      work: { batchId: 'b1', items },
    };
  }

  test('single-item dispatch records a complete unit; a rewrite round records its second attempt', () => {
    const { manifestRel } = batchFixture();
    const dir = specAbs('../.temp/uds-batch');
    const artifactRel = batchDir + '/out/u1.txt';
    complete('b1-r1', batchHandoff('b1-r1', manifestRel, [{ unit_id: 'u1' }]), factsLog([{ unit_id: 'u1', result: 'done', outputs: [artifactRel] }]));
    const store1 = storeAt(dir);
    const requestId = Object.keys(store1.requests)[0];
    expect(store1.requests[requestId].units.u1.disposition).toBe('complete');

    // Rewrite dispatch: same manifest (now carrying the rewrite mark), same
    // unit re-sent with new bytes, new attempt id — the store keeps both.
    fs.writeFileSync(path.join(dir, 'out', 'u1.txt'), 'u1 rewritten bytes\n');
    const rewritten = fs.readFileSync(path.join(dir, 'manifest.yaml'), 'utf8')
      + 'rewrite:\n  unit_ids: [u1]\n  prep_run: 2026-11-18-rewrite\n';
    fs.writeFileSync(path.join(dir, 'manifest.yaml'), rewritten);
    complete('b1-r2', batchHandoff('b1-r2', manifestRel, [{ unit_id: 'u1' }]), factsLog([{ unit_id: 'u1', result: 'done', outputs: [artifactRel] }]));
    const store2 = storeAt(dir);
    const request2 = store2.requests[requestId];
    expect(request2.units.u1.attempts.length).toBe(2);
    expect(request2.units.u1.disposition).toBe('complete');
  });

  test('repair dispatch records its unit beside the repairs envelope', () => {
    const dir = specAbs('../.temp/uds-repair');
    fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'out', 'u3.txt'), 'repaired bytes\n');
    const repairsAbs = path.join(dir, 'repairs.json');
    fs.writeFileSync(repairsAbs, JSON.stringify({
      blueprint: 'test-bp', output_dir: 'out', gate_handoff_id: 'gate-1',
      repairs: [{ unit_id: 'u3', path: 'out/u3.txt', kind: 'functional', items: ['stale copy'], group: null }],
      operator_dispositions: [],
    }, null, 2));
    const handoff: Record<string, unknown> = {
      $schema: 'handoff-v1', id: 'rep-1', mode: 'direct', skill: SKILL,
      blueprint: 'test-bp', phase: 'review',
      inputs: { manifest_path: '.temp/uds-repair/repairs.json' },
      outputs: { log_path: '/.spec/testing/logs/' + SKILL + '/rep-1.md' },
      work: { batchId: 'rep-1', items: [{ unit_id: 'u3', path: '.temp/uds-repair/out/u3.txt' }] },
    };
    complete('rep-1', handoff, factsLog([{ unit_id: 'u3', result: 'done', outputs: ['.temp/uds-repair/out/u3.txt'] }]));
    const store = storeAt(dir);
    const units = Object.values(store.requests).flatMap((request) => Object.keys(request.units));
    expect(units).toContain('u3');
    const record = Object.values(store.requests).flatMap((request) => Object.values(request.units)).find((unit) => (unit as { unit_id?: string }).unit_id === 'u3');
    expect(record?.disposition).toBe('complete');
  });
});
