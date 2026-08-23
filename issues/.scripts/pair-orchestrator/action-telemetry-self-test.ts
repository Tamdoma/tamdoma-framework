#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { ActionTelemetryRequest, ActionTelemetryTranscript, ActionTelemetryUsage } from './action-telemetry';
import { emitActionTelemetry, observeClaudeActionWindow } from './action-telemetry';
import { parseActionTelemetryRecord, renderActionTelemetryRecord } from './action-telemetry-codec';
import type { ActionTelemetryRecord } from './action-telemetry-model';
import {
  ACTION_TELEMETRY_PROTOCOL,
  ACTION_TELEMETRY_PROTOCOL_V1,
  DERIVED_RECORD_RUNTIME,
  summarizeUsageReport
} from './action-telemetry-model';
import type { ActionTelemetryWriteEffects } from './action-telemetry-store';
import type { ChildActivitySummary } from './child-registry';
import {
  actionTelemetryPaths,
  appendActionTelemetryRecord,
  readActionTelemetryRecords,
  reportActionTelemetry
} from './action-telemetry-store';
import { assert, assertThrows } from './test-harness';

const BASE: ActionTelemetryRecord = {
  protocol: ACTION_TELEMETRY_PROTOCOL,
  targetKey: 'issue:sample',
  actionId: 'planning-position-a',
  semanticKey: 'planning_position',
  slot: 'a',
  runtime: 'claude',
  startedAt: '2026-08-07T10:00:00.000Z',
  completedAt: '2026-08-07T10:04:00.000Z',
  outcome: 'success',
  outcomeReason: 'artifact-advance',
  retryCount: 0,
  clearCount: 0
};

function record(overrides: Partial<ActionTelemetryRecord>): ActionTelemetryRecord {
  return { ...BASE, ...overrides };
}

function writeFixtureConfig(root: string): void {
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'issues', 'config.yaml'),
    'issues_root: issues\nscripts_dir: issues/.scripts\nworktree_root: issues/worktrees\nbranch_prefix: worktree-\ngrounding: none\n'
  );
}

// A filesystem-backed stand-in for the host effects the driver writes through, so the store's
// rotation and append behavior is exercised against real files.
function writeEffects(): ActionTelemetryWriteEffects {
  return {
    appendText: (filePath, content): Promise<void> => fs.promises.appendFile(filePath, content, 'utf8'),
    readText: (filePath): Promise<string> => fs.promises.readFile(filePath, 'utf8'),
    fileExists: (filePath): Promise<boolean> => Promise.resolve(fs.existsSync(filePath)),
    async createTextExclusive(filePath: string, content: string): Promise<boolean> {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      if (fs.existsSync(filePath)) return false;
      await fs.promises.writeFile(filePath, content, 'utf8');
      return true;
    },
    async writeTextAtomic(filePath: string, content: string): Promise<void> {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      await fs.promises.writeFile(filePath, content, 'utf8');
    },
    removeFile: (filePath): Promise<void> => fs.promises.rm(filePath)
  };
}

function claudeTranscript(lines: readonly object[]): string {
  return lines.map((line) => JSON.stringify({ sessionId: 'claude-session', ...line })).join('\n');
}

function runCodecSelfTests(): void {
  const full = record({
    parentSessionId: 'claude-session',
    modelCalls: 9,
    toolCalls: 21,
    childSpawnCount: 3,
    childFailureCount: 1,
    compactionCount: 1,
    contextTokenCount: 205_000,
    outputTokens: 18_000,
    diffFingerprint: 'planningA:abc',
    dispatchContextTokens: 205_000,
    anomalies: [{ kind: 'repeated-full-read', detail: 'skills/consult-issue/SKILL.md', count: 4 }]
  });
  const line = renderActionTelemetryRecord(full);
  assert(line.endsWith('\n'), 'expected one newline-terminated JSON line per record');
  assert(
    JSON.stringify(parseActionTelemetryRecord(line, 'actions.jsonl')) === JSON.stringify(full),
    'expected a fully populated record to round-trip'
  );
  assert(
    line.includes('"dispatchContextTokens":205000'),
    'expected v2 dispatch context tokens to carry an explicit unit'
  );
  // Chunk 10 deliverable 4: the classify verdict rides the same row as its spend, so "did round 2
  // earn its dispatch?" is answerable from this store rather than from re-reading every issue's
  // artifacts. A derived record carries no pane counters at all — absent, never zero.
  const derived = record({
    semanticKey: 'planning_rebuttal_round2_classify',
    runtime: DERIVED_RECORD_RUNTIME,
    classifyVerdict: 'not-required',
    classifySource: 'derived'
  });
  const derivedLine = renderActionTelemetryRecord(derived);
  assert(
    JSON.stringify(parseActionTelemetryRecord(derivedLine, 'actions.jsonl')) === JSON.stringify(derived),
    'expected a derived classification record to round-trip'
  );
  assert(
    derivedLine.includes('"classifyVerdict":"not-required"') &&
      derivedLine.includes('"classifySource":"derived"') &&
      !derivedLine.includes('contextTokenCount') &&
      !derivedLine.includes('modelCalls'),
    `expected a derived record to carry its verdict and no pane counters, got ${derivedLine}`
  );
  // Every row written before this chunk parses unchanged: the two keys are optional additions.
  assert(
    parseActionTelemetryRecord(renderActionTelemetryRecord(BASE), 'actions.jsonl').classifyVerdict === undefined,
    'expected a record with no classification to stay parseable and unclassified'
  );
  runLegacyCodecSelfTests();
}

function runLegacyCodecSelfTests(): void {
  const legacy = JSON.stringify({
    ...BASE,
    protocol: ACTION_TELEMETRY_PROTOCOL_V1,
    contextTokens: 12_345
  });
  const legacyParsed = parseActionTelemetryRecord(legacy, 'legacy-actions.jsonl');
  assert(
    legacyParsed.protocol === ACTION_TELEMETRY_PROTOCOL_V1 && legacyParsed.contextTokenCount === 12_345,
    'expected v1 contextTokens rows to remain readable at the v2 boundary'
  );
  assert(
    !Object.prototype.hasOwnProperty.call(legacyParsed, 'dispatchContextTokens'),
    'expected v1 rows not to invent a v2 dispatch metric'
  );
  assertThrows(
    () =>
      parseActionTelemetryRecord(
        JSON.stringify({ ...BASE, protocol: ACTION_TELEMETRY_PROTOCOL_V1, dispatchContextTokens: 12_345 }),
        'actions.jsonl'
      ),
    'unexpected key'
  );
  assertThrows(
    () =>
      parseActionTelemetryRecord(
        JSON.stringify({ ...legacyParsed, protocol: ACTION_TELEMETRY_PROTOCOL_V1, boundModel: 'x' }),
        'legacy-actions.jsonl'
      ),
    'unexpected key'
  );
  const sparse = parseActionTelemetryRecord(renderActionTelemetryRecord(BASE), 'actions.jsonl');
  assert(
    sparse.modelCalls === undefined && sparse.childSpawnCount === undefined && sparse.anomalies === undefined,
    'expected unobservable fields to stay absent rather than round-trip as zero'
  );
  assertThrows(
    () => parseActionTelemetryRecord(JSON.stringify({ ...BASE, surprise: 1 }), 'actions.jsonl'),
    'unexpected key'
  );
  assertThrows(
    () => parseActionTelemetryRecord(JSON.stringify({ ...BASE, protocol: 'orchestrator-action/v0' }), 'actions.jsonl'),
    ACTION_TELEMETRY_PROTOCOL
  );
  assertThrows(
    () => parseActionTelemetryRecord(JSON.stringify({ ...BASE, retryCount: -1 }), 'actions.jsonl'),
    'non-negative integer'
  );
  assertThrows(
    () => parseActionTelemetryRecord(JSON.stringify({ ...BASE, slot: 'c' }), 'actions.jsonl'),
    'expected one of'
  );
  // W7a renamed the capability classes to staffing roles. Rows written before it carry the old
  // names, so the reader maps each one to the current vocabulary.
  const legacyMappings = { mechanical: 'implementer', standard: 'consultant', critical: 'judge' } as const;
  Object.entries(legacyMappings).forEach(([legacy, role]) => {
    const parsed = parseActionTelemetryRecord(
      JSON.stringify({ ...BASE, modelClass: legacy, modelClassSource: 'policy-default' }),
      'actions.jsonl'
    );
    assert(parsed.modelClass === role, `expected persisted ${legacy} to map on read to ${role}`);
  });
  const current = parseActionTelemetryRecord(
    JSON.stringify({ ...BASE, modelClass: 'implementer', modelClassSource: 'policy-default' }),
    'actions.jsonl'
  );
  assert(current.modelClass === 'implementer', 'expected a role name to parse in the same field');
}

async function runRotationSelfTests(root: string): Promise<void> {
  const line = renderActionTelemetryRecord(BASE);
  const rotationBytes = Buffer.byteLength(line, 'utf8') * 2;
  const effects = writeEffects();
  const append = (actionId: string): Promise<void> =>
    appendActionTelemetryRecord({ execRoot: root, record: record({ actionId }), effects, rotationBytes });
  await append('a1');
  await append('a2');
  const paths = actionTelemetryPaths(root);
  assert(!fs.existsSync(paths.rolled), 'expected no roll before the cap is exceeded');
  await append('a3');
  assert(fs.existsSync(paths.rolled), 'expected the current file to roll once it would exceed the cap');
  const all = await readActionTelemetryRecords(root);
  assert(
    all.map((entry) => entry.actionId).join(',') === 'a1,a2,a3',
    `expected the rolled file to be read before the current one, got ${all.map((entry) => entry.actionId).join(',')}`
  );
  await append('a4');
  await append('a5');
  assert(
    fs.readdirSync(paths.directory).length === 2,
    'expected retention to keep exactly the current file and one rolled file'
  );
}

function runReportSelfTests(): void {
  const records = [
    record({ contextTokenCount: 100, modelCalls: 4, childSpawnCount: 2, childFailureCount: 1 }),
    record({
      actionId: 'planning-position-b',
      slot: 'b',
      contextTokenCount: 50,
      modelCalls: 6,
      outcome: 'stop',
      outcomeReason: 'blocked'
    }),
    record({
      semanticKey: 'check_review',
      actionId: 'check-review-a',
      retryCount: 1,
      clearCount: 1,
      contextTokenCount: 20
    })
  ];
  const report = summarizeUsageReport(records, { groupBy: ['target', 'semantic-key'] });
  assert(report.groups.length === 2, `expected one group per target+semantic-key pair, got ${report.groups.length}`);
  const planning = report.groups.find((group) => group.key === 'issue:sample|planning_position');
  assert(
    planning?.actions === 2 && planning.successes === 1 && planning.stops === 1 && planning.contextTokenCount === 150,
    'expected per-group action, outcome and token aggregation'
  );
  assert(
    planning?.compactionCount === undefined,
    'expected a counter no record supplied to stay absent from the group rather than sum to zero'
  );
  assert(
    report.totals.actions === 3 && report.totals.retryCount === 1 && report.totals.clearCount === 1,
    'expected totals across every selected record'
  );
  const bySlot = summarizeUsageReport(records, { groupBy: ['slot', 'outcome'] });
  assert(
    bySlot.groups.map((group) => group.key).join(',') === 'a|success,b|stop',
    `expected slot and outcome grouping, got ${bySlot.groups.map((group) => group.key).join(',')}`
  );
  assert(
    summarizeUsageReport(records, { groupBy: ['target'], since: '2026-08-07T10:04:00.001Z' }).totals.actions === 0,
    'expected --since to exclude records completed before the cutoff'
  );
}

function runAnomalySelfTests(): void {
  const growth = summarizeUsageReport(
    [
      record({ outcomeReason: 'phase-progress', contextTokenCount: 100, completedAt: '2026-08-07T10:00:00.000Z' }),
      record({ actionId: 'implementation-position-a', contextTokenCount: 180, completedAt: '2026-08-07T11:00:00.000Z' })
    ],
    { groupBy: ['target'] }
  );
  assert(
    growth.anomalies.some((anomaly) => anomaly.kind === 'unexplained-context-growth'),
    'expected growth on the same pane after a phase advance with no clear to surface as an anomaly'
  );
  const cleared = summarizeUsageReport(
    [
      record({ outcomeReason: 'phase-progress', contextTokenCount: 100 }),
      record({ actionId: 'implementation-position-a', contextTokenCount: 180, clearCount: 1 })
    ],
    { groupBy: ['target'] }
  );
  assert(cleared.anomalies.length === 0, 'expected a taken clear to explain the growth');
}

function runWindowSelfTests(): void {
  const raw = claudeTranscript([
    { type: 'user', message: { role: 'user', content: 'earlier prompt' } },
    {
      type: 'assistant',
      message: { content: [{ type: 'tool_use', name: 'Read', id: 't0', input: { file_path: 'a.md' } }] }
    },
    { type: 'user', message: { role: 'user', content: [{ type: 'text', text: 'consult-issue planning slot a' }] } },
    {
      type: 'assistant',
      message: {
        content: [
          { type: 'tool_use', name: 'Read', id: 't1', input: { file_path: 'a.md' } },
          { type: 'tool_use', name: 'Read', id: 't2', input: { file_path: 'a.md' } },
          { type: 'tool_use', name: 'Read', id: 't3', input: { file_path: 'a.md', offset: 40, limit: 10 } }
        ]
      }
    },
    {
      type: 'assistant',
      message: {
        content: [
          { type: 'tool_use', name: 'Task', id: 'c1', input: { subagent_type: 'Explore', description: 'map modules' } },
          { type: 'tool_use', name: 'Task', id: 'c2', input: { subagent_type: 'Explore', description: 'map modules' } }
        ]
      }
    },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'c2', is_error: true }] } },
    { type: 'assistant', isCompactSummary: true, message: { content: [] } }
  ]);
  const observation = observeClaudeActionWindow(raw, 'claude-session', 'claude.jsonl', 'consult-issue planning slot a');
  assert(observation !== undefined, 'expected the dispatched prompt head to locate the action window');
  assert(
    observation.modelCalls === 3 && observation.toolCalls === 5,
    `expected only in-window calls to count, got ${observation.modelCalls}/${observation.toolCalls}`
  );
  assert(
    observation.childSpawnCount === 2 && observation.childFailureCount === 1 && observation.compactionCount === 1,
    'expected child spawns, child failures and compactions counted from the transcript'
  );
  assert(
    observation.anomalies.some(
      (anomaly) => anomaly.kind === 'repeated-full-read' && anomaly.detail === 'a.md' && anomaly.count === 2
    ),
    'expected repeated whole-file reads to be an anomaly and the ranged read to be excluded'
  );
  assert(
    observation.anomalies.some((anomaly) => anomaly.kind === 'duplicate-child-identity' && anomaly.count === 2),
    'expected the same child identity spawned twice to be an anomaly'
  );
  assert(
    observeClaudeActionWindow(raw, 'claude-session', 'claude.jsonl', 'never dispatched') === undefined,
    'expected an unlocatable window to yield no counters rather than counters covering the whole transcript'
  );
  assert(
    observeClaudeActionWindow(raw, 'other-session', 'claude.jsonl', 'consult-issue planning slot a') === undefined,
    'expected records from another session to be excluded'
  );
}

async function runEmptyStoreSelfTest(root: string): Promise<void> {
  const report = await reportActionTelemetry({ execRoot: root, groupBy: ['target', 'semantic-key'] });
  assert(
    report.groups.length === 0 && report.totals.actions === 0 && report.anomalies.length === 0,
    'expected an empty store to report an empty result rather than fail'
  );
}

function emitRequest(root: string, overrides: Partial<ActionTelemetryRequest>): ActionTelemetryRequest {
  return {
    execRoot: root,
    targetKey: 'issue:sample',
    actionId: 'planning-position-a',
    semanticKey: 'planning_position',
    slot: 'a',
    runtime: 'claude',
    sessionId: 'claude-session',
    promptHead: 'consult-issue planning slot a',
    startedAt: BASE.startedAt,
    completedAt: BASE.completedAt,
    outcome: 'success',
    outcomeReason: 'artifact-advance',
    retryCount: 0,
    clearCount: 0,
    diffFingerprint: 'planningA:abc',
    readTranscript: (): Promise<ActionTelemetryTranscript | undefined> => Promise.resolve(undefined),
    readUsage: (): Promise<ActionTelemetryUsage | undefined> => Promise.resolve(undefined),
    readChildActivity: (): Promise<ChildActivitySummary | undefined> => Promise.resolve(undefined),
    effects: { ...writeEffects(), warn: (): void => {} },
    narrate: (): void => {},
    ...overrides
  };
}

async function runEmitSelfTests(root: string): Promise<void> {
  const narrations: string[] = [];
  const warnings: string[] = [];
  const sink = {
    warn: (message: string): void => {
      warnings.push(message);
    }
  };
  const claude = claudeTranscript([
    { type: 'user', message: { role: 'user', content: 'consult-issue planning slot a' } },
    {
      type: 'assistant',
      message: {
        model: 'claude-opus-4-1',
        usage: {
          input_tokens: 12_000,
          cache_read_input_tokens: 175_000,
          cache_creation_input_tokens: 18_000,
          output_tokens: 900
        },
        content: [
          { type: 'tool_use', name: 'Read', id: 't1', input: { file_path: 'a.md' } },
          { type: 'tool_use', name: 'Read', id: 't2', input: { file_path: 'a.md' } }
        ]
      }
    }
  ]);
  await emitActionTelemetry(
    emitRequest(root, {
      readTranscript: () => Promise.resolve({ sourcePath: 'claude.jsonl', raw: claude }),
      readUsage: () => Promise.resolve({ contextTokenCount: 205_000, outputTokens: 900 }),
      effects: { ...writeEffects(), ...sink },
      narrate: (reason: string): void => {
        narrations.push(reason);
      }
    })
  );
  const [written] = await readActionTelemetryRecords(root);
  assert(
    written.modelCalls === 1 && written.toolCalls === 2 && written.contextTokenCount === 205_000,
    'expected the emitted record to carry observed call geometry and the chunk 01 token totals'
  );
  assert(
    written.parentSessionId === 'claude-session' && written.diffFingerprint === 'planningA:abc',
    'expected the parent session and artifact fingerprint on the record'
  );
  assert(
    warnings.length === 0 && narrations.some((reason) => reason.includes('repeated-full-read')),
    'expected a one-line anomaly summary handed to the caller narration channel'
  );

  await runPiEmitSelfTest(root, sink);
  await runShadowClearEmitSelfTest(root, sink);
  await runModelClassifyEmitSelfTest(root, sink);
  await runNonFatalEmitSelfTest(root);
}

async function runModelClassifyEmitSelfTest(root: string, sink: { warn: (message: string) => void }): Promise<void> {
  await emitActionTelemetry(
    emitRequest(root, {
      actionId: 'planning-rebuttal-round2-classify',
      semanticKey: 'planning_rebuttal_round2_classify',
      classifyVerdict: 'required',
      classifySource: 'model',
      effects: { ...writeEffects(), ...sink }
    })
  );
  const records = await readActionTelemetryRecords(root);
  const classified = records[records.length - 1];
  assert(
    classified.classifyVerdict === 'required' && classified.classifySource === 'model',
    'expected a dispatched classification to record its verdict beside its model-turn spend'
  );
}

// Stage 2 of the context rollout: a reset the active policy declined to take is still recorded, so
// the ledger can price the per-step flip before it happens.
async function runShadowClearEmitSelfTest(root: string, sink: { warn: (message: string) => void }): Promise<void> {
  await emitActionTelemetry(
    emitRequest(root, { shadowClearReason: 'fresh-step', effects: { ...writeEffects(), ...sink } })
  );
  const records = await readActionTelemetryRecords(root);
  const shadowed = records[records.length - 1];
  assert(
    shadowed.shadowClearReason === 'fresh-step' && shadowed.clearCount === 0,
    'expected a would-clear record to state the shadowed reason and no executed reset'
  );
  assert(
    records[0].shadowClearReason === undefined,
    'expected an unshadowed action to leave the field absent rather than record an empty reason'
  );
}

// pi records expose no tool, child or compaction event, so those counters must be absent.
async function runPiEmitSelfTest(root: string, sink: { warn: (message: string) => void }): Promise<void> {
  await emitActionTelemetry(
    emitRequest(root, {
      runtime: 'pi',
      sessionId: 'pi-session',
      readTranscript: () =>
        Promise.resolve({ sourcePath: 'pi.jsonl', raw: JSON.stringify({ type: 'session', id: 'pi-session' }) }),
      readUsage: () => Promise.resolve({ contextTokenCount: 199_000 }),
      effects: { ...writeEffects(), ...sink }
    })
  );
  const pi = (await readActionTelemetryRecords(root))[1];
  assert(
    pi.contextTokenCount === 199_000 && pi.modelCalls === undefined && pi.childSpawnCount === undefined,
    'expected a component-less adapter to record tokens with the call counters absent'
  );
}

async function runNonFatalEmitSelfTest(root: string): Promise<void> {
  const failures: string[] = [];
  await emitActionTelemetry(
    emitRequest(root, {
      readTranscript: (): Promise<ActionTelemetryTranscript | undefined> =>
        Promise.reject(new Error('simulated telemetry read failure')),
      effects: {
        ...writeEffects(),
        warn: (message: string): void => {
          failures.push(message);
        }
      }
    })
  );
  assert(
    failures.length === 1 &&
      failures[0].includes('pair-orchestrator-action-telemetry-write-failed') &&
      failures[0].includes('simulated telemetry read failure'),
    `expected a structured non-fatal warning, got ${JSON.stringify(failures)}`
  );
}

export async function runActionTelemetrySelfTests(root: string): Promise<void> {
  writeFixtureConfig(path.join(root, 'empty'));
  writeFixtureConfig(path.join(root, 'rotation'));
  writeFixtureConfig(path.join(root, 'emit'));
  runCodecSelfTests();
  runReportSelfTests();
  runAnomalySelfTests();
  runWindowSelfTests();
  await runEmptyStoreSelfTest(path.join(root, 'empty'));
  await runRotationSelfTests(path.join(root, 'rotation'));
  await runEmitSelfTests(path.join(root, 'emit'));
}
