/**
 * check-batch-lane-trace Test
 *
 * Fixture coverage for the batch-lane trace checker CLI:
 * - passing fixtures exit 0 with {"pass":true,"failure":null}
 * - negative fixtures each exit non-zero with their named failure
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import type { BatchLaneTraceExtension } from '../../workflow/scripts/check-batch-lane-trace';
import { slotGroupMembers, type SlotPool } from '../../workflow/scripts/run-batch-lane-trace';
import type { TraceReceipt } from '../../workflow/scripts/lib/session-trace';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const checker = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'check-batch-lane-trace.ts');
const HEAD = Bun.spawnSync(['git', '-C', repoRoot, 'rev-parse', 'HEAD']).stdout.toString().trim();

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

type Receipt = TraceReceipt<BatchLaneTraceExtension>;

interface Fixture {
  dir: string;
  receiptPath: string;
  receipt: Receipt;
  batchHandoffPaths: string[];
  transcriptPaths: string[];
  prepTranscriptPath: string;
  repairTranscriptPath: string;
  envelopePaths: string[];
  repairHandoffPath: string;
  artifactPath: string;
  save(): void;
}

const UNITS = ['u1', 'u2', 'u3', 'u4', 'u5'];
const SLOTS = ['meta-batch-slot-6', 'meta-batch-slot-7', 'meta-batch-slot-8', 'meta-batch-slot-9', 'meta-batch-slot-10'];
const OPUS = { model: 'claude-opus-5-5', effort: 'medium' };
const SONNET = { model: 'claude-sonnet-5-5', effort: 'high' };
const DECLARED_PINS: Record<string, { model: string; effort: string; source: string }> = {
  'write-content': { ...SONNET, source: 'write-content-frontmatter' },
  'write-batch': { ...SONNET, source: 'write-batch-frontmatter' },
};

function writeJson(filePath: string, value: unknown): void {
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n');
}

function writeTranscript(filePath: string, agentId: string, sessionId: string, overrides: Record<string, unknown> = {}, pin: { model: string; effort: string } = SONNET): void {
  const entries = [
    { type: 'user', agentId, sessionId, version: '2.1.280', message: { role: 'user', content: 'x' } },
    {
      type: 'assistant', agentId, sessionId, version: '2.1.280', effort: pin.effort,
      message: { role: 'assistant', model: pin.model, content: [] },
      ...overrides,
    },
  ];
  fs.writeFileSync(filePath, entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n');
}

function writePassingFixture(): Fixture {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'batch-lane-trace-check-'));
  cleanupPaths.push(dir);

  const manifestPath = path.join(dir, 'manifest.yaml');
  fs.writeFileSync(manifestPath, 'units:\n' + UNITS.map((u) => '  - unit_id: ' + u + '\n').join(''));

  const assignmentsPath = path.join(dir, 'assignments.yaml');
  fs.writeFileSync(assignmentsPath, 'batches:\n' + UNITS.map((u, i) => '  - batch_id: ' + (i + 1) + '\n    unit_ids: [' + u + ']\n').join(''));

  const batchHandoffPaths = UNITS.map((unit, i) => {
    const handoffPath = path.join(dir, 'handoff-b' + (i + 1) + '.json');
    writeJson(handoffPath, { skill: 'write-batch', work: { items: [{ unit_id: unit }] } });
    return handoffPath;
  });

  const repairHandoffPath = path.join(dir, 'repair-handoff.json');
  writeJson(repairHandoffPath, { skill: 'write-batch', work: { items: [{ unit_id: 'u3' }] } });

  const envelopePaths = ['gate-clean', 'gate-fail', 'gate-rerun'].map((name, i) => {
    const envelopePath = path.join(dir, name + '.json');
    const repairs = i === 1 ? [{ unit_id: 'u3', path: 'content/u3.md', kind: 'replace', items: ['x'] }] : [];
    writeJson(envelopePath, { gate_handoff_id: 'gate-ho-' + (i + 1), repairs });
    return envelopePath;
  });

  const prepTranscriptPath = path.join(dir, 't-prep.jsonl');
  writeTranscript(prepTranscriptPath, 'a-prep', 'sess-prep', {}, SONNET);

  const transcriptPaths = SLOTS.map((slot, i) => {
    const transcriptPath = path.join(dir, 't' + (i + 1) + '.jsonl');
    writeTranscript(transcriptPath, 'a' + (i + 1), 'sess-slot-' + (i + 1));
    return transcriptPath;
  });

  const repairTranscriptPath = path.join(dir, 't-repair.jsonl');
  writeTranscript(repairTranscriptPath, 'a-repair', 'sess-repair');

  const artifactPath = path.join(dir, 'artifact.txt');
  fs.writeFileSync(artifactPath, 'evidence\n');
  const artifactSha = crypto.createHash('sha256').update(fs.readFileSync(artifactPath)).digest('hex');

  const slotEvents = SLOTS.map((slot, i) => ({
    slot,
    session_id: 'sess-slot-' + (i + 1),
    agent_id: 'a' + (i + 1),
    dispatched_at: '2026-09-26T10:00:0' + (i + 1) + 'Z',
    stopped_at: '2026-09-26T10:05:0' + (i + 1) + 'Z',
  }));

  const argv = ['claude', '-p', '--model', 'sonnet', '--effort', 'high', 'dispatch', '--dangerously-skip-permissions'];
  const receipt: Receipt = {
    label: 'fixture',
    source_revision: HEAD,
    sessions: [
      {
        argv,
        cwd: dir,
        session_id: 'sess-prep',
        dispatches: [{
          session_id: 'sess-prep',
          skill: 'write-content',
          handoff_path: '/trace-prep-001.json',
          tool_use_id: 'tu-prep',
          agent_id: 'a-prep',
          child_transcript_path: prepTranscriptPath,
          dispatched_at: '2026-09-26T09:00:00Z',
          stopped_at: '2026-09-26T09:04:00Z',
        }],
      },
      ...SLOTS.map((slot, i) => ({
        argv,
        cwd: dir,
        session_id: 'sess-slot-' + (i + 1),
        dispatches: [{
          session_id: 'sess-slot-' + (i + 1),
          skill: slot,
          handoff_path: '/' + path.basename(batchHandoffPaths[i]),
          tool_use_id: 'tu' + (i + 1),
          agent_id: 'a' + (i + 1),
          child_transcript_path: transcriptPaths[i],
          dispatched_at: slotEvents[i].dispatched_at,
          stopped_at: slotEvents[i].stopped_at,
        }],
      })),
      {
        argv,
        cwd: dir,
        session_id: 'sess-repair',
        dispatches: [{
          session_id: 'sess-repair',
          skill: 'meta-batch-slot-6',
          handoff_path: '/' + path.basename(repairHandoffPath),
          tool_use_id: 'tu-repair',
          agent_id: 'a-repair',
          child_transcript_path: repairTranscriptPath,
          dispatched_at: '2026-09-26T11:00:00Z',
          stopped_at: '2026-09-26T11:04:00Z',
        }],
      },
    ],
    gates: [
      { gate_handoff_id: 'gate-ho-1', repairs_path: envelopePaths[0], repairs_sha256: '', repair_unit_ids: [], accepted: true },
      { gate_handoff_id: 'gate-ho-2', repairs_path: envelopePaths[1], repairs_sha256: '', repair_unit_ids: ['u3'], accepted: false },
      { gate_handoff_id: 'gate-ho-3', repairs_path: envelopePaths[2], repairs_sha256: '', repair_unit_ids: [], accepted: true },
    ],
    extension: {
      workspace: dir,
      manifest_path: manifestPath,
      assignments_path: assignmentsPath,
      units: [...UNITS],
      batches: SLOTS.map((slot, i) => ({
        batch_id: 'b' + (i + 1),
        handoff_path: batchHandoffPaths[i],
        unit_ids: [UNITS[i]],
        slot,
      })),
      slot_events: slotEvents,
      overlap: { overlap_start: '2026-09-26T10:00:05Z', overlap_end: '2026-09-26T10:05:01Z' },
      declared_pins: DECLARED_PINS,
      mutation: { unit_id: 'u3', path: 'content/u3.md', description: 'appended SERP line', before_sha256: 'aa', after_sha256: 'bb' },
      repair_handoff_path: repairHandoffPath,
      artifact_sha256: { [artifactPath]: artifactSha },
    },
  };

  const receiptPath = path.join(dir, 'trace-receipt.json');
  const fixture: Fixture = {
    dir,
    receiptPath,
    receipt,
    batchHandoffPaths,
    transcriptPaths,
    prepTranscriptPath,
    repairTranscriptPath,
    envelopePaths,
    repairHandoffPath,
    artifactPath,
    save: () => writeJson(receiptPath, receipt),
  };
  fixture.save();
  return fixture;
}

function runChecker(fixture: Fixture): { code: number; result: { pass: boolean; failure: string | null } } {
  const proc = Bun.spawnSync(['bun', checker, '--receipt', fixture.receiptPath], {
    cwd: fixture.dir,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env },
  });
  return { code: proc.exitCode, result: JSON.parse(proc.stdout.toString()) as { pass: boolean; failure: string | null } };
}

test('passing fixture exits 0', () => {
  const fixture = writePassingFixture();
  const { code, result } = runChecker(fixture);
  expect(code).toBe(0);
  expect(result).toEqual({ pass: true, failure: null });
});

test('unrelated transcript exits non-zero with unrelated-child', () => {
  const fixture = writePassingFixture();
  writeTranscript(fixture.transcriptPaths[0], 'other-agent', 'sess-slot-1');
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('unrelated-child');
});

test('batch dispatch through another group slot exits non-zero with slot-group-mismatch', () => {
  const fixture = writePassingFixture();
  fixture.receipt.sessions[1].dispatches[0].skill = 'meta-batch-slot-1';
  fixture.receipt.extension.batches[0].slot = 'meta-batch-slot-1';
  fixture.receipt.extension.slot_events[0].slot = 'meta-batch-slot-1';
  fixture.save();
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('slot-group-mismatch');
});

test('repair dispatch through another group slot exits non-zero with slot-group-mismatch', () => {
  const fixture = writePassingFixture();
  fixture.receipt.sessions[6].dispatches[0].skill = 'meta-batch-slot-2';
  fixture.save();
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('slot-group-mismatch');
});

test('slot model mismatch exits non-zero with model-mismatch', () => {
  const fixture = writePassingFixture();
  writeTranscript(fixture.transcriptPaths[0], 'a1', 'sess-slot-1', { message: { role: 'assistant', model: 'claude-opus-5-5', content: [] } });
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('model-mismatch');
});

test('direct model mismatch exits non-zero with model-mismatch', () => {
  const fixture = writePassingFixture();
  writeTranscript(fixture.prepTranscriptPath, 'a-prep', 'sess-prep', { message: { role: 'assistant', model: 'claude-opus-5-5', content: [] } }, SONNET);
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('model-mismatch');
});

test('slot effort mismatch exits non-zero with effort-mismatch', () => {
  const fixture = writePassingFixture();
  writeTranscript(fixture.transcriptPaths[0], 'a1', 'sess-slot-1', { effort: 'medium' });
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('effort-mismatch');
});

test('direct effort mismatch exits non-zero with effort-mismatch', () => {
  const fixture = writePassingFixture();
  writeTranscript(fixture.prepTranscriptPath, 'a-prep', 'sess-prep', { effort: 'medium' }, SONNET);
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('effort-mismatch');
});

test('sequential slot timestamps without overlap exit 0', () => {
  const fixture = writePassingFixture();
  fixture.receipt.extension.slot_events.forEach((event, i) => {
    event.dispatched_at = '2026-09-26T10:0' + i + ':00Z';
    event.stopped_at = '2026-09-26T10:0' + i + ':30Z';
    const dispatch = fixture.receipt.sessions[i + 1].dispatches[0];
    dispatch.dispatched_at = event.dispatched_at;
    dispatch.stopped_at = event.stopped_at;
  });
  fixture.receipt.extension.overlap = { overlap_start: '2026-09-26T10:04:00Z', overlap_end: '2026-09-26T10:00:30Z' };
  fixture.save();
  const { code, result } = runChecker(fixture);
  expect(code).toBe(0);
  expect(result).toEqual({ pass: true, failure: null });
});

test('recorded overlap differing from measured exits non-zero with overlap-mismatch', () => {
  const fixture = writePassingFixture();
  fixture.receipt.extension.overlap.overlap_start = '2026-09-26T10:00:04Z';
  fixture.save();
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('overlap-mismatch');
});

test('duplicate unit across handoffs exits non-zero with coverage-duplicate', () => {
  const fixture = writePassingFixture();
  writeJson(fixture.batchHandoffPaths[4], { skill: 'write-batch', work: { items: [{ unit_id: 'u1' }] } });
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('coverage-duplicate');
});

test('missing unit exits non-zero with coverage-missing', () => {
  const fixture = writePassingFixture();
  writeJson(fixture.batchHandoffPaths[4], { skill: 'write-batch', work: { items: [{ unit_id: 'u99' }] } });
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('coverage-missing');
});

test('repair naming a second unit exits non-zero with repair-scope', () => {
  const fixture = writePassingFixture();
  writeJson(fixture.repairHandoffPath, { skill: 'write-batch', work: { items: [{ unit_id: 'u3' }, { unit_id: 'u4' }] } });
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('repair-scope');
});

test('stale gate evidence exits non-zero with stale-gate-evidence', () => {
  const fixture = writePassingFixture();
  writeJson(fixture.envelopePaths[0], { gate_handoff_id: 'gate-ho-stale', repairs: [] });
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('stale-gate-evidence');
});

test('gate passed after mutation exits non-zero with failing-gate-scope', () => {
  const fixture = writePassingFixture();
  fixture.receipt.gates[1].accepted = true;
  fixture.save();
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('failing-gate-scope');
});

test('artifact changed after capture exits non-zero with artifact-changed', () => {
  const fixture = writePassingFixture();
  fs.writeFileSync(fixture.artifactPath, 'tampered\n');
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('artifact-changed');
});

test('revision mismatch exits non-zero with revision-mismatch', () => {
  const fixture = writePassingFixture();
  fixture.receipt.source_revision = 'deadbeef';
  fixture.save();
  const { code, result } = runChecker(fixture);
  expect(code).not.toBe(0);
  expect(result.failure).toBe('revision-mismatch');
});

const POOL: SlotPool = {
  session_max_claims: 5,
  groups: [
    { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1', 'meta-batch-slot-2'], capacity: 2 },
    { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6', 'meta-batch-slot-7'], capacity: 2 },
  ],
};

test('slotGroupMembers returns the members of the group matching the worker pin', () => {
  expect(slotGroupMembers(POOL, SONNET)).toEqual(['meta-batch-slot-6', 'meta-batch-slot-7']);
  expect(slotGroupMembers(POOL, OPUS)).toEqual(['meta-batch-slot-1', 'meta-batch-slot-2']);
});

test('slotGroupMembers throws when no group matches the worker pin', () => {
  expect(() => slotGroupMembers(POOL, { model: 'claude-haiku-5-0', effort: 'low' })).toThrow('no slot group');
});
