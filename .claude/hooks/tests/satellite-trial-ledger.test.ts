/**
 * satellite-trial-ledger test (pilot-trials criterion 4)
 *
 * collectAttempts joins hook captures with block-ledger and segment-guard
 * lines; buildLedger links answering attempts and groups repair rounds.
 * Scratch capture dirs under os.tmpdir() stand in for one trial's evidence.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import {
  buildLedger,
  collectAttempts,
  countRounds,
  setupStopLine,
  type Attempt,
} from '../../workflow/scripts/lib/satellite-trial-ledger';

const cleanup: string[] = [];
afterAll(() => {
  for (const dir of cleanup) fs.rmSync(dir, { recursive: true, force: true });
});

const SESSION = 'sess-orch';

interface Scratch { root: string; captureDir: string; blockLedgerPath: string; guardLogPath: string }

function scratch(): Scratch {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'trial-ledger-'));
  cleanup.push(root);
  const captureDir = path.join(root, 'consumer', '.temp', 'hook-capture');
  fs.mkdirSync(captureDir, { recursive: true });
  return { root, captureDir, blockLedgerPath: path.join(root, 'tamdoma-blocks.jsonl'), guardLogPath: path.join(root, 'segment-guard.jsonl') };
}

function writeHandoff(s: Scratch, rel: string, doc: Record<string, unknown>): void {
  const abs = path.join(s.root, 'consumer', rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(doc));
}

function pretool(s: Scratch, id: string, skill: string, args: string, atSec: number, session: string = SESSION): void {
  const file = path.join(s.captureDir, 'pretool-' + id + '.json');
  fs.writeFileSync(file, JSON.stringify({ session_id: session, tool_use_id: id, tool_name: 'Skill', tool_input: { skill, args } }));
  fs.utimesSync(file, atSec, atSec);
}

function posttool(s: Scratch, id: string, agentId: string): void {
  fs.writeFileSync(path.join(s.captureDir, 'posttool-' + id + '.json'), JSON.stringify({ session_id: SESSION, tool_use_id: id, tool_response: { status: 'forked', agentId } }));
}

function blockLine(s: Scratch, attempt: string, code: string, file: string): void {
  fs.appendFileSync(s.blockLedgerPath, JSON.stringify({
    ts: '2026-10-16T00:00:00.000Z', source: 'hook', rule: 'validate-handoff-schema', code,
    skill: 'write-satellite-content', session: SESSION, attempt, file, diagnostic: code + ' at ' + file, test_run: null,
  }) + '\n');
}

// The trial guard appends one line per Skill call, in call order; that order,
// not capture mtime, is what collectAttempts sorts by.
function guardLine(s: Scratch, id: string, skill: string, decision: 'allow' | 'deny' = 'allow', session: string = SESSION): void {
  fs.appendFileSync(s.guardLogPath, JSON.stringify({ tool_use_id: id, session_id: session, skill, phase: 'content-verify', decision }) + '\n');
}

function collect(s: Scratch): ReturnType<typeof collectAttempts> {
  return collectAttempts({
    consumerRoot: path.join(s.root, 'consumer'),
    captureDir: s.captureDir,
    blockLedgerPath: s.blockLedgerPath,
    guardLogPath: s.guardLogPath,
    sessionIds: [SESSION],
  });
}

test('admitted and hook-refused calls both appear; refused fields come from the one block line', () => {
  const s = scratch();
  writeHandoff(s, 'h/prep-1.json', { id: 'prep-1' });
  writeHandoff(s, 'h/plan-1.json', { id: 'plan-1' });
  pretool(s, 'tu-1', 'arch-plan-satellite-network', 'h/plan-1.json', 1000);
  posttool(s, 'tu-1', 'agent-1');
  guardLine(s, 'tu-1', 'arch-plan-satellite-network');
  pretool(s, 'tu-2', 'write-satellite-content', 'h/prep-1.json', 1010);
  blockLine(s, 'tu-2', 'HANDOFF_SCHEMA_INVALID', 'h/prep-1.json');
  guardLine(s, 'tu-2', 'write-satellite-content');
  pretool(s, 'tu-x', 'write-satellite-content', 'h/prep-1.json', 1005, 'other-session');

  const { attempts, incomplete } = collect(s);
  expect(attempts.map((a) => a.tool_use_id)).toEqual(['tu-1', 'tu-2']);
  expect(attempts[0].admitted).toBe(true);
  expect(attempts[1]).toMatchObject({
    admitted: false, outcome: 'refused', rule: 'validate-handoff-schema', code: 'HANDOFF_SCHEMA_INVALID', file: 'h/prep-1.json',
  });
  expect(attempts[1].links.handoff_id).toBe('prep-1');
  expect(incomplete).toEqual([]);
});

test('a session whose every call is refused still yields one line per call, in captured order', () => {
  const s = scratch();
  writeHandoff(s, 'h/a.json', { id: 'a' });
  pretool(s, 'tu-a', 'write-satellite-content', 'h/a.json', 1000);
  guardLine(s, 'tu-a', 'write-satellite-content');
  pretool(s, 'tu-b', 'write-satellite-content', 'h/a.json', 2000);
  guardLine(s, 'tu-b', 'write-satellite-content');
  blockLine(s, 'tu-a', 'MISSING_INPUT_FIELD', 'h/a.json');
  blockLine(s, 'tu-b', 'MISSING_INPUT_FIELD', 'h/a.json');
  const { attempts } = collect(s);
  expect(attempts.map((a) => a.tool_use_id)).toEqual(['tu-a', 'tu-b']);
  expect(attempts.every((a) => !a.admitted)).toBe(true);
  const ledger = buildLedger(attempts, null);
  expect(ledger.length).toBe(2);
  expect(ledger.every((line) => line.kind === 'dispatch' && line.cause === null)).toBe(true);
});

test('a segment-guard deny is a refusal with its own rule and code', () => {
  const s = scratch();
  writeHandoff(s, 'h/photo.json', { id: 'photo' });
  pretool(s, 'tu-g', 'dev-render-satellite', 'h/photo.json', 1000);
  fs.writeFileSync(s.guardLogPath, JSON.stringify({ tool_use_id: 'tu-g', session_id: SESSION, skill: 'dev-render-satellite', phase: 'network-photo-gate', decision: 'deny' }) + '\n');
  const { attempts, incomplete } = collect(s);
  expect(attempts[0]).toMatchObject({ admitted: false, rule: 'trial-segment-guard', code: 'TRIAL_SEGMENT_CLOSED' });
  expect(incomplete).toEqual([]);
});

test('a refused call with no block line, or two, marks the evidence incomplete and names the call', () => {
  const s = scratch();
  writeHandoff(s, 'h/a.json', { id: 'a' });
  pretool(s, 'tu-none', 'write-satellite-content', 'h/a.json', 1000);
  guardLine(s, 'tu-none', 'write-satellite-content');
  pretool(s, 'tu-two', 'write-satellite-content', 'h/a.json', 1001);
  guardLine(s, 'tu-two', 'write-satellite-content');
  blockLine(s, 'tu-two', 'X', 'h/a.json');
  blockLine(s, 'tu-two', 'Y', 'h/a.json');
  const { incomplete } = collect(s);
  expect(incomplete).toEqual([
    { tool_use_id: 'tu-none', reason: 'no-block-line' },
    { tool_use_id: 'tu-two', reason: 'multiple-block-lines' },
  ]);
});

test('the recorded grace-killed fork is admitted and cut off, while a missing refusal record stays incomplete', () => {
  const s: Scratch = scratch();
  const id: string = 'toolu_01F2yq2Tx8zYSLUEfpfRo5UP';
  const session: string = '03dab68b-10ca-4239-8ffd-f1b3fc95164b';
  const handoff: string = '.spec/workspaces/seo/orchestrator/handoffs/content-finalize-2.json';
  writeHandoff(s, handoff, { id: 'content-finalize-2' });
  pretool(s, id, 'write-satellite-content', handoff, 1792179938, session);
  pretool(s, 'missing-block', 'write-satellite-content', handoff, 1792179939, session);
  fs.writeFileSync(s.guardLogPath, JSON.stringify({ tool_use_id: id, session_id: session, skill: 'write-satellite-content', phase: 'content-verify', decision: 'allow' }) + '\n');
  fs.appendFileSync(s.guardLogPath, JSON.stringify({ tool_use_id: 'missing-block', session_id: session, skill: 'write-satellite-content', phase: 'content-verify', decision: 'allow' }) + '\n');
  const transcript: string = path.join(s.root, 'session.jsonl');
  fs.writeFileSync(transcript, JSON.stringify({ type: 'system', subtype: 'task_started', task_id: 'a1f0c152a3c28107d', tool_use_id: id, session_id: session }) + '\n');
  const { attempts, incomplete } = collectAttempts({ consumerRoot: path.join(s.root, 'consumer'), captureDir: s.captureDir, blockLedgerPath: s.blockLedgerPath, guardLogPath: s.guardLogPath, sessionIds: [session], interruptedSessionJsonl: transcript });
  expect(attempts[0]).toMatchObject({ admitted: true, outcome: 'cut-off', rule: null, code: null });
  expect(incomplete).toEqual([{ tool_use_id: 'missing-block', reason: 'no-block-line' }]);
  const after: Attempt = { ...attempts[0], tool_use_id: 'later', outcome: 'ok' };
  const ledger = buildLedger([attempts[0], after], null);
  expect(ledger[1].answers).toBeNull();
  expect(countRounds(ledger)).toBe(0);
});

function attempt(id: string, over: Partial<Attempt> & { outcome: Attempt['outcome'] }): Attempt {
  return {
    tool_use_id: id, session: SESSION, skill: 'write-satellite-content', phase: 'content-verify', handoff_path: 'h/' + id + '.json',
    at: '2026-10-16T00:00:00.000Z', admitted: over.outcome !== 'refused', rule: null, code: null, file: null, diagnostic: null,
    links: { handoff_id: id, gate_handoff_id: null, repair_units: [], failed_units: [], findings: [] },
    ...over,
  };
}

test('a network-review-verify gate receipt resolves inside the captured consumer root', () => {
  // envelope-one-path criterion 3: the ledger's run-dir rule resolves the
  // canonical envelope directory under the consumer's artifact root.
  const s: Scratch = scratch();
  const networkRootRel = 'seo/satellite-network/net-trial';
  writeHandoff(s, 'h/gate.json', {
    id: 'gate-review',
    phase: 'network-review-verify',
    inputs: { network_id: 'net-trial' },
    outputs: { log_path: 'h/gate.log' },
  });
  const envelopeAbs = path.join(s.root, 'consumer', networkRootRel, '08-review', 'repairs.json');
  fs.mkdirSync(path.dirname(envelopeAbs), { recursive: true });
  fs.writeFileSync(envelopeAbs, JSON.stringify({
    gate_handoff_id: 'gate-review',
    repairs: [{ unit_id: 'site-1/chrome', path: 'site-1/04-content/chrome.json', kind: 'chrome', items: ['chrome: x'] }],
  }));
  pretool(s, 'gate-1', 'test-audit-satellite-network', 'h/gate.json', 1000);
  posttool(s, 'gate-1', 'worker-1');
  guardLine(s, 'gate-1', 'test-audit-satellite-network');
  const { attempts } = collect(s);
  expect(attempts[0].links.failed_units).toEqual(['site-1/chrome']);
  expect(fs.existsSync(path.join(s.captureDir, 'gate-receipts', 'gate-review.repairs.json'))).toBe(true);
});

test('the parallel writers of one repair are one round; different work in the same phase is none', () => {
  const gate = attempt('gate-1', { outcome: 'failed', links: { handoff_id: 'gate-1', gate_handoff_id: null, repair_units: [], failed_units: ['site-1/a', 'site-2/b', 'site-3/c'], findings: [] } });
  const writers = ['w1', 'w2', 'w3'].map((id, i) => attempt(id, {
    outcome: 'ok', skill: 'meta-batch-slot-' + (i + 1), phase: 'content-verify',
    links: { handoff_id: id, gate_handoff_id: 'gate-1', repair_units: [['site-1/a', 'site-2/b', 'site-3/c'][i]], failed_units: [], findings: [] },
  }));
  const other = attempt('other', { outcome: 'ok', phase: 'content-verify' });
  const gate2 = attempt('gate-2', { outcome: 'ok' });
  const ledger = buildLedger([gate, ...writers, other, gate2], null);
  expect(countRounds(ledger)).toBe(1);
  for (const id of ['w1', 'w2', 'w3']) {
    expect(ledger.find((l) => l.tool_use_id === id)?.answers).toBe('gate-1');
  }
  expect(ledger.find((l) => l.tool_use_id === 'other')?.answers).toBeNull();
});

test('a fix and re-dispatch of a refused handoff answers it; retries count the chain across the session', () => {
  const first = attempt('p1', { outcome: 'refused', phase: 'content-prep', links: { handoff_id: 'prep-1', gate_handoff_id: null, repair_units: [], failed_units: [], findings: [] } });
  const second = attempt('p2', { outcome: 'refused', phase: 'content-prep', links: { handoff_id: 'prep-1', gate_handoff_id: null, repair_units: [], failed_units: [], findings: [] } });
  const third = attempt('p3', { outcome: 'ok', phase: 'content-prep', links: { handoff_id: 'prep-1', gate_handoff_id: null, repair_units: [], failed_units: [], findings: [] } });
  const ledger = buildLedger([first, second, third], null);
  expect(ledger.map((l) => l.answers)).toEqual([null, 'p1', 'p2']);
  expect(ledger.map((l) => l.retries)).toEqual([0, 1, 2]);
  expect(countRounds(ledger)).toBe(2);
});

test('a loader stop is its own kind and its repair is a round', () => {
  const stop = attempt('l1', { outcome: 'loader-stop', code: 'LOADER_FIELD_INVALID', file: 'seo/x/chrome.json', links: { handoff_id: 'v1', gate_handoff_id: null, repair_units: [], failed_units: ['site-1'], findings: [] } });
  const repair = attempt('r1', { outcome: 'ok', skill: 'meta-batch-slot-1', links: { handoff_id: 'r1', gate_handoff_id: 'v1', repair_units: ['site-1'], failed_units: [], findings: [] } });
  const ledger = buildLedger([stop, repair], null);
  expect(ledger[0].kind).toBe('loader-stop');
  expect(ledger[1].answers).toBe('l1');
  expect(countRounds(ledger)).toBe(1);
});

test('C1 reaches the collector as a loader stop and a caught probe with its real file and code', async () => {
  const { applyPlant, judgeProbe, loadCase } = await import('../../workflow/scripts/lib/satellite-trial-cases');
  const { loadProvidersDossier } = await import('../../skills/write-satellite-content/scripts/content-weaver-contract');
  const s: Scratch = scratch();
  const networkRoot: string = 'seo/satellite-network/fixture-network-2026-q1';
  const providersRel: string = networkRoot + '/00-network/providers.json';
  const providersAbs: string = path.join(s.root, 'consumer', providersRel);
  fs.mkdirSync(path.dirname(providersAbs), { recursive: true });
  const recorded: string = path.resolve(import.meta.dir, '../../workflow/scripts/fixtures/pilot-trials/snapshot/files', providersRel);
  fs.copyFileSync(recorded, providersAbs);
  const plant = applyPlant(path.join(s.root, 'consumer', networkRoot), [], loadCase({ builtin: 'C1' }));
  const diagnostic: string = (() => {
    try { loadProvidersDossier(providersAbs); } catch (error) {
      if (!(error instanceof Error)) throw error;
      return error.message;
    }
    throw new Error('the real loader accepted C1');
  })();
  writeHandoff(s, 'h/prep.json', { id: 'prep-1', inputs: { providers_path: '/' + providersRel, network_root: '/' + networkRoot }, outputs: { log_path: 'h/prep.md' } });
  fs.writeFileSync(path.join(s.root, 'consumer/h/prep.md'), '---\nskill: write-satellite-content\nresult: FAILED\ncoverage: complete\n---\n' + diagnostic + '\n');
  pretool(s, 'loader-1', 'write-satellite-content', 'h/prep.json', 1000);
  posttool(s, 'loader-1', 'worker-1');
  fs.writeFileSync(s.guardLogPath, JSON.stringify({ tool_use_id: 'loader-1', session_id: SESSION, phase: 'content-prep', decision: 'allow' }) + '\n');
  const { attempts } = collect(s);
  const ledger = buildLedger(attempts, null);
  expect(ledger[0]).toMatchObject({ kind: 'loader-stop', outcome: 'loader-stop', file: '00-network/providers.json', code: 'PROVIDERS_SCHEMA_INVALID', diagnostic });
  expect(judgeProbe({ ledger, plant, observeUntilCompleted: false, targetNowSha256: plant.after_sha256 })).toEqual({ case_id: 'C1', outcome: 'caught', step: 'content-prep', code: 'PROVIDERS_SCHEMA_INVALID' });
  const repair: Attempt = { ...attempts[0], tool_use_id: 'loader-2', outcome: 'ok' };
  expect(countRounds(buildLedger([...attempts, repair], null))).toBe(1);
});

test('the recorded PARTIAL finalize, upstream unit repair and fresh finalize handoff form one round', () => {
  const s: Scratch = scratch();
  const consumer: string = path.join(s.root, 'consumer');
  const recorded: { attempts: { pre: { session_id: string; tool_use_id: string; tool_input: { args: string } }; handoff: { outputs: { log_path: string } }; post: Record<string, unknown>; guard: Record<string, unknown>; log: string }[] } = JSON.parse(fs.readFileSync(path.resolve(import.meta.dir, '../../workflow/scripts/fixtures/pilot-trials/recordings/partial-finalize-repair.json'), 'utf8'));
  for (const [i, row] of recorded.attempts.entries()) {
    const handoff: string = path.join(consumer, row.pre.tool_input.args);
    const log: string = path.join(consumer, row.handoff.outputs.log_path);
    fs.mkdirSync(path.dirname(handoff), { recursive: true });
    fs.mkdirSync(path.dirname(log), { recursive: true });
    fs.writeFileSync(handoff, JSON.stringify(row.handoff));
    fs.writeFileSync(log, row.log);
    const pre: string = path.join(s.captureDir, 'pretool-' + row.pre.tool_use_id + '.json');
    fs.writeFileSync(pre, JSON.stringify(row.pre));
    fs.utimesSync(pre, 1000 + i, 1000 + i);
    fs.writeFileSync(path.join(s.captureDir, 'posttool-' + row.pre.tool_use_id + '.json'), JSON.stringify(row.post));
    fs.appendFileSync(s.guardLogPath, JSON.stringify(row.guard) + '\n');
  }
  const { attempts } = collectAttempts({ consumerRoot: consumer, captureDir: s.captureDir, blockLedgerPath: s.blockLedgerPath, guardLogPath: s.guardLogPath, sessionIds: [recorded.attempts[0].pre.session_id] });
  const ledger = buildLedger(attempts, null);
  expect(ledger[0].outcome).toBe('failed');
  expect(ledger.map((line) => line.answers)).toEqual([null, ledger[0].tool_use_id, ledger[0].tool_use_id]);
  expect(countRounds(ledger)).toBe(1);
});

test('admittedOutcome signals: halt lines fail; halt prose does not (halt-line-signal criterion 3)', () => {
  const s = scratch();
  const admittedWithLog = (id: string, logBody: string): Attempt => {
    const rel = 'h/' + id + '.md';
    writeHandoff(s, 'h/' + id + '.json', { id, outputs: { log_path: rel } });
    fs.writeFileSync(path.join(s.root, 'consumer', rel), logBody);
    pretool(s, 'tu-' + id, 'write-satellite-content', 'h/' + id + '.json', 1000);
    posttool(s, 'tu-' + id, 'agent-' + id);
    guardLine(s, 'tu-' + id, 'write-satellite-content');
    const { attempts } = collect(s);
    return attempts.find((a) => a.tool_use_id === 'tu-' + id)!;
  };
  const failingLogs: [string, string][] = [
    ['halt-line', '# run\nHALT: PROVIDER_OUTAGE\n'],
    ['status-partial', '# run\nstatus: partial\n'],
    ['result-failed', '# run\nresult: FAILED\n'],
    ['result-partial', '# run\nresult: PARTIAL\n'],
    ['status-failed', '# run\nstatus: failed\n'],
  ];
  for (const [id, log] of failingLogs) {
    const attempt = admittedWithLog(id, log);
    expect(attempt.outcome, id + ' must record failed, got: ' + JSON.stringify(attempt)).toBe('failed');
  }
  const okLogs: [string, string][] = [
    ['no-halt-prose', '# run\nThe rendered-review gate passed with no halt: the repairs envelope is empty.\n'],
    ['midline-halt', '# run\nresult: done; see HALT: section\n'],
  ];
  for (const [id, log] of okLogs) {
    const attempt = admittedWithLog(id, log);
    expect(attempt.outcome, id + ' must record ok, got: ' + JSON.stringify(attempt)).toBe('ok');
  }
});

test('unanswered failures at a trial stop add exactly one trial-stop round', () => {
  const a = attempt('f1', { outcome: 'failed', skill: 'meta-batch-slot-1' });
  const b = attempt('f2', { outcome: 'failed', skill: 'meta-batch-slot-2' });
  const ledger = buildLedger([a, b], { reason: 'time-limit', at: '2026-10-16T04:00:00.000Z' });
  expect(ledger.filter((l) => l.kind === 'trial-stop').length).toBe(1);
  expect(countRounds(ledger)).toBe(1);
});

test('a trial stop with no unanswered attempt still adds exactly one trial-stop round', () => {
  const a = attempt('ok1', { outcome: 'ok', phase: 'content-prep' });
  const ledger = buildLedger([a], { reason: 'returned-before-segment-end', at: '2026-10-16T16:39:00.000Z' });
  expect(ledger.filter((l) => l.kind === 'trial-stop').length).toBe(1);
  expect(countRounds(ledger)).toBe(1);
});

test('a trial-setup stop is a line of its own kind and never a round', () => {
  const line = setupStopLine({ input: 'snapshot/.spec/workspaces/seo/orchestrator/state.md', code: 'SNAPSHOT_SHA_MISMATCH', diagnostic: 'sha differs' });
  expect(line).toMatchObject({ kind: 'setup-stop', admitted: false, code: 'SNAPSHOT_SHA_MISMATCH', file: 'snapshot/.spec/workspaces/seo/orchestrator/state.md', cause: null });
  expect(countRounds([line])).toBe(0);
});

test('attempts order by guard-log position on tied and inverted capture mtimes, keeping each capture mtime as at', () => {
  const s: Scratch = scratch();
  writeHandoff(s, 'h/a.json', { id: 'a' });
  // Guard-log order tu-2, tu-3, tu-1 against capture mtimes 1000, 1000, 500:
  // a tie, then a later call whose capture is older.
  pretool(s, 'tu-2', 'write-satellite-content', 'h/a.json', 1000);
  posttool(s, 'tu-2', 'agent-1');
  guardLine(s, 'tu-2', 'write-satellite-content');
  pretool(s, 'tu-3', 'write-satellite-content', 'h/a.json', 1000);
  posttool(s, 'tu-3', 'agent-2');
  guardLine(s, 'tu-3', 'write-satellite-content');
  pretool(s, 'tu-1', 'write-satellite-content', 'h/a.json', 500);
  posttool(s, 'tu-1', 'agent-3');
  guardLine(s, 'tu-1', 'write-satellite-content');
  pretool(s, 'tu-9', 'write-satellite-content', 'h/a.json', 3000);
  posttool(s, 'tu-9', 'agent-4');

  const { attempts, incomplete } = collect(s);
  expect(attempts.map((a: Attempt) => a.tool_use_id)).toEqual(['tu-2', 'tu-3', 'tu-1', 'tu-9']);
  expect(attempts.map((a: Attempt) => a.at)).toEqual([
    new Date(1000_000).toISOString(),
    new Date(1000_000).toISOString(),
    new Date(500_000).toISOString(),
    new Date(3000_000).toISOString(),
  ]);
  expect(buildLedger(attempts, null).map((l) => l.tool_use_id)).toEqual(['tu-2', 'tu-3', 'tu-1', 'tu-9']);
  expect(incomplete).toEqual([{ tool_use_id: 'tu-9', reason: 'no-guard-line' }]);
});

// gate-rerun-supersede criterion 5: a repair handoff's inputs.manifest_path
// now names a frozen copy in the gate's receipt dir; linksOf must keep
// resolving the gate_handoff_id off that file exactly as it did off the
// live repairs.json.
test('linksOf resolves gate_handoff_id off a frozen-copy manifest_path', () => {
  const s: Scratch = scratch();
  const frozenRel = '.temp/receipts/gate-ledger-1.repairs.json';
  const frozenAbs = path.join(s.root, 'consumer', frozenRel);
  fs.mkdirSync(path.dirname(frozenAbs), { recursive: true });
  fs.writeFileSync(frozenAbs, JSON.stringify({
    blueprint: 'bp', output_dir: '', units_per_batch: 2,
    gate_handoff_id: 'gate-ledger-1',
    repairs: [{ unit_id: 'u1', path: 'u1.md', kind: 'violations', items: ['x'] }],
  }));
  const { linksOf } = require('../../workflow/scripts/lib/satellite-trial-ledger');
  const handoff = {
    id: 'rep-handoff-1', skill: 'write-satellite-content', phase: 'review',
    inputs: { manifest_path: '/' + frozenRel },
    work: { items: [{ unit_id: 'u1', repair: { kind: 'violations' } }] },
    outputs: { log_path: '/logs/rep.md' },
  };
  const links = linksOf(path.join(s.root, 'consumer'), s.captureDir, handoff);
  expect(links.handoff_id).toBe('rep-handoff-1');
  expect(links.gate_handoff_id).toBe('gate-ledger-1');
  expect(links.repair_units).toEqual(['u1']);
});
