#!/usr/bin/env bun

import * as path from 'path';
import type { IssuesOrchestrator } from '../lifecycle';
import { type MergeQueueSummary } from '../merge-drain';
import type { ReleaseLaunch } from './adoption-lock-policy';
import { evaluateAdoption, renderPairFile } from './adoption-lock-policy';
import type { RefusalClass } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import { runSameRuntimeAdoptionSelfTests } from './context-policy-self-test';
import type { CommandResult } from './diagnostics-rendering';
import { diagnosticsRunDirectory, diagnosticsRunFileName } from './diagnostics-rendering';
import type { DiagnosticsRun } from './driver-model';
import type { DiscoveredPair } from './pair-discovery';
import {
  mergeDriverPairFileUpdate,
  pairFileReleased,
  pairRecordEqual,
  parsePairFile,
  releasePairFile
} from './pair-file-codec';
import { pairRecordLocation } from './postcondition-policy';
import { adoptionEvidence, transcriptFixtures } from './self-test-fixtures';
import { assert, assertRefusal, assertRefusalMessage } from './test-harness';
import type { TranscriptSource } from './transcript-policy';
import { decideBootstrapContextSkip, parseTranscriptTurnEvidence } from './transcript-policy';
import { captureWatchSourceSnapshot } from './watch-sources';
import { healthyMergerFixture } from './self-test-fixtures';
import { createManualTriggerSource } from './supervision-trigger-source';

interface AdoptionSelfTestContext {
  evidence: ReturnType<typeof adoptionEvidence>;
  records: ReturnType<typeof evaluateAdoption>;
}

function assertLaunchStaffingRoundTrip(records: ReturnType<typeof evaluateAdoption>): void {
  const launchStaffed = {
    a: { ...records.a, launch_model: 'runtime-one-judge', launch_effort: 'high' as const },
    b: { ...records.b, launch_model: 'runtime-two-judge', launch_effort: 'high' as const }
  };
  const parsed = parsePairFile(renderPairFile(launchStaffed));
  assert(
    parsed.a?.launch_model === 'runtime-one-judge' &&
      parsed.a.launch_effort === 'high' &&
      parsed.b?.launch_model === 'runtime-two-judge' &&
      parsed.b.launch_effort === 'high',
    'expected pair.yaml to retain the configured launch model and effort beside live session staffing'
  );
  const preserved = mergeDriverPairFileUpdate(launchStaffed, launchStaffed, {
    a: { ...launchStaffed.a, launch_model: 'later-binding' },
    b: launchStaffed.b
  });
  assert(
    preserved.a.launch_model === 'runtime-one-judge',
    'expected a later binding change not to rewrite the staffing this pane launched with'
  );
}

function assertTranscriptEvidence(): void {
  const turnFixtures = transcriptFixtures();
  assert(
    JSON.stringify(
      parseTranscriptTurnEvidence({
        runtime: 'claude',
        raw: turnFixtures.claude,
        sessionId: 'claude-session',
        sourcePath: 'claude.jsonl'
      })
    ) === JSON.stringify({ state: 'settled', sequence: 2 }),
    'expected the latest Claude assistant record to prove settled turn evidence'
  );
  assert(
    parseTranscriptTurnEvidence({
      runtime: 'claude',
      raw: `${turnFixtures.claude}\n${JSON.stringify({ type: 'user', sessionId: 'claude-session', message: {} })}`,
      sessionId: 'claude-session',
      sourcePath: 'claude.jsonl'
    }).state === 'in-progress',
    'expected a latest Claude user record to prove in-progress turn evidence'
  );
  assert(
    JSON.stringify(
      parseTranscriptTurnEvidence({
        runtime: 'pi',
        raw: turnFixtures.pi,
        sessionId: 'pi-session',
        sourcePath: 'pi.jsonl'
      })
    ) === JSON.stringify({ state: 'settled', sequence: 1 }),
    'expected the latest pi assistant message to prove settled turn evidence'
  );
  assert(
    parseTranscriptTurnEvidence({
      runtime: 'pi',
      raw: turnFixtures.pi,
      sessionId: 'other-session',
      sourcePath: 'pi.jsonl'
    }).state === 'absent',
    'expected mismatched pi session turn evidence to remain absent'
  );
  const freshPiAfterStale = `${turnFixtures.pi}\n${JSON.stringify({ type: 'session', id: 'fresh-pi' })}`;
  assert(
    parseTranscriptTurnEvidence({
      runtime: 'pi',
      raw: freshPiAfterStale,
      sessionId: 'fresh-pi',
      sourcePath: 'pi-multi.jsonl'
    }).state === 'absent',
    'expected a fresh empty pi session not to inherit stale settled turns'
  );
}

function basicAdoptionContext(pair: DiscoveredPair): AdoptionSelfTestContext {
  const evidence = adoptionEvidence(pair);
  const records = evaluateAdoption(evidence);
  assert(records.a !== undefined && records.b !== undefined, 'expected both adoption provenance records');
  assert(
    'model' in records.a && records.a.model === 'claude-opus-4-1' && records.b.role === 'implementer',
    'expected transcript-derived pair provenance'
  );
  assert(
    JSON.stringify(parsePairFile(renderPairFile(records))) === JSON.stringify(records),
    'expected pair.yaml round trip'
  );
  assertLaunchStaffingRoundTrip(records);
  const unboundBootstrapEnrollment = parsePairFile(
    'a:\n  runtime: "claude"\n  session_id: "enroll-a"\n  bootstrap_pending: true\n  role: "strategist"\n'
  );
  assert(
    unboundBootstrapEnrollment.a !== undefined &&
      'bootstrap_pending' in unboundBootstrapEnrollment.a &&
      pairRecordLocation(unboundBootstrapEnrollment.a) === undefined,
    'expected an unbound bootstrap enrollment record to remain legal at rest'
  );
  assertRefusalMessage(
    () => parsePairFile('a:\n  runtime: "claude"\n  model: "claude-opus-4-1"\n  role: "strategist"\n'),
    'pair-record-incompatible',
    'tab_id, workspace_id, pane_id, session_id'
  );
  const compatiblePeer = evaluateAdoption({ ...evidence, existingPair: { a: records.a } });
  assert(compatiblePeer.a !== undefined && compatiblePeer.b !== undefined, 'expected compatible peer records');
  assert(
    pairRecordEqual(compatiblePeer.a, records.a) && pairRecordEqual(compatiblePeer.b, records.b),
    'expected compatible peer preservation'
  );
  const released = releasePairFile(records);
  const releasedReadoption = evaluateAdoption({ ...evidence, existingPair: released });
  assert(
    pairFileReleased(releasedReadoption) && JSON.stringify(releasedReadoption) === JSON.stringify(released),
    'expected release marker to survive reconciliation passes'
  );
  const adoptedAfterRelease = evaluateAdoption({ ...evidence, existingPair: released, releasedMode: 'clear-released' });
  assert(
    !pairFileReleased(adoptedAfterRelease) && pairRecordEqual(adoptedAfterRelease.a, records.a),
    'expected explicit adopt to clear the release marker and re-drive'
  );
  return { evidence, records };
}

function assertAdoptionRefusals(
  pair: DiscoveredPair,
  covered: Set<RefusalClass>,
  context: AdoptionSelfTestContext
): void {
  const { evidence, records } = context;
  const grammarMissing = { ...evidence, grammarRuntimes: new Set(['claude']) };
  assertRefusal(() => evaluateAdoption(grammarMissing), 'grammar-missing');
  covered.add('grammar-missing');
  const skillMissing = {
    ...evidence,
    installedSkills: { ...evidence.installedSkills, b: new Set(['consult-issue', 'check-issue']) }
  };
  assertRefusal(() => evaluateAdoption(skillMissing), 'skill-missing');
  covered.add('skill-missing');
  assertRefusal(() => evaluateAdoption({ ...evidence, slotMarkers: { a: 'b', b: 'b' } }), 'slot-marker-missing');
  covered.add('slot-marker-missing');
  runSameRuntimeAdoptionSelfTests(pair, evidence, covered);
  assertRefusal(() => evaluateAdoption({ ...evidence, statusState: 'absent' }), 'run-status-absent');
  covered.add('run-status-absent');
  assertRefusal(() => evaluateAdoption({ ...evidence, statusState: 'malformed' }), 'run-status-malformed');
  const fixtureUsageA = evidence.transcriptUsage.a;
  assert(fixtureUsageA.kind === 'usage', 'expected fixture slot a usage');
  const mismatchedUsage = {
    ...evidence,
    transcriptUsage: {
      ...evidence.transcriptUsage,
      a: { kind: 'usage' as const, usage: { ...fixtureUsageA.usage, sessionId: 'different' } }
    }
  };
  assertRefusal(() => evaluateAdoption(mismatchedUsage), 'transcript-model');
  assertRefusal(
    () =>
      evaluateAdoption({
        ...evidence,
        transcriptUsage: {
          ...evidence.transcriptUsage,
          a: { kind: 'usage', usage: { ...fixtureUsageA.usage, model: '<synthetic>' } }
        }
      }),
    'transcript-model'
  );
  covered.add('transcript-model');
  const fallbackRefresh = evaluateAdoption({
    ...evidence,
    existingPair: { a: { ...records.a, model: 'different-model' } }
  });
  assert(
    fallbackRefresh.a !== undefined && 'model' in fallbackRefresh.a && fallbackRefresh.a.model === 'claude-opus-4-1',
    'expected model drift to refresh pair.yaml to the currently serving model'
  );
}

function assertBootstrapAdoption(pair: DiscoveredPair, context: AdoptionSelfTestContext): void {
  const { evidence } = context;
  const bootstrap = evaluateAdoption({
    ...evidence,
    transcriptUsage: { ...evidence.transcriptUsage, b: { kind: 'bootstrap-pending' } }
  });
  assert(
    'bootstrap_pending' in bootstrap.b && bootstrap.b.bootstrap_pending,
    'expected an explicit bootstrap-pending pair.yaml record'
  );
  assert(
    JSON.stringify(parsePairFile(renderPairFile(bootstrap))) === JSON.stringify(bootstrap),
    'expected bootstrap-pending pair.yaml round trip'
  );
  const consumedBootstrap = parsePairFile(
    renderPairFile({
      ...bootstrap,
      b: { ...bootstrap.b, context_skip_consumed: true }
    })
  );
  assert(
    consumedBootstrap.b !== undefined &&
      'bootstrap_pending' in consumedBootstrap.b &&
      consumedBootstrap.b.context_skip_consumed === true &&
      decideBootstrapContextSkip(consumedBootstrap.b.context_skip_consumed) === 'refuse',
    'expected a persisted bootstrap skip to remain consumed after a driver restart'
  );
  const sameSessionReadoption = evaluateAdoption({
    ...evidence,
    existingPair: consumedBootstrap,
    transcriptUsage: { ...evidence.transcriptUsage, b: { kind: 'bootstrap-pending' } }
  });
  assert(
    'bootstrap_pending' in sameSessionReadoption.b,
    'expected same-session re-adoption to remain bootstrap-pending'
  );
  assert(
    sameSessionReadoption.b.context_skip_consumed === true,
    'expected same-session re-adoption to preserve consumed bootstrap provenance'
  );
  assert(
    decideBootstrapContextSkip(sameSessionReadoption.b.context_skip_consumed) === 'refuse',
    'expected re-adoption to refuse a second bootstrap skip'
  );
  const newSessionPair: DiscoveredPair = {
    ...pair,
    slots: { ...pair.slots, b: { ...pair.slots.b, sessionId: 'pi-session-new' } }
  };
  const newSessionBootstrap = evaluateAdoption({
    ...evidence,
    pair: newSessionPair,
    existingPair: consumedBootstrap,
    transcriptUsage: { ...evidence.transcriptUsage, b: { kind: 'bootstrap-pending' } }
  });
  assert(
    'bootstrap_pending' in newSessionBootstrap.b &&
      newSessionBootstrap.b.session_id === 'pi-session-new' &&
      newSessionBootstrap.b.context_skip_consumed === undefined,
    'expected a genuinely new session to receive a fresh bootstrap marker'
  );
  const completedBootstrap = evaluateAdoption({ ...evidence, existingPair: consumedBootstrap });
  assert(
    'model' in completedBootstrap.b && completedBootstrap.b.model === 'gpt-5.6-sol',
    'expected the next transcript read to complete bootstrap provenance'
  );
}

function assertIncompatiblePairRecords(context: AdoptionSelfTestContext, covered: Set<RefusalClass>): void {
  const { evidence, records } = context;
  assertRefusal(
    () =>
      evaluateAdoption({
        ...evidence,
        existingPair: { a: { ...records.a, runtime: 'pi', model: 'gpt-5.6-sol' } }
      }),
    'pair-record-incompatible'
  );
  assertRefusal(
    () =>
      evaluateAdoption({
        ...evidence,
        existingPair: { a: { ...records.a, runtime: 'pi', model: 'gpt-5.6-sol', released: true } }
      }),
    'pair-record-incompatible'
  );
  covered.add('pair-record-incompatible');
  assertRefusal(
    () => parsePairFile('a:\n  runtime: claude\n  model: x\n  role: implementer\n'),
    'pair-record-incompatible'
  );
  assertRefusal(
    () => parsePairFile('a:\n  runtime: claude\n  model: x\n  role: strategist\n  released: false\n'),
    'pair-record-incompatible'
  );
  assertRefusal(
    () => parsePairFile('a:\n  runtime: claude\n  tab_id: tab\n  model: x\n  role: strategist\n'),
    'pair-record-incompatible'
  );
}

export function runAdoptionSelfTests(pair: DiscoveredPair, covered: Set<RefusalClass>): void {
  assertTranscriptEvidence();
  const context = basicAdoptionContext(pair);
  assertAdoptionRefusals(pair, covered, context);
  assertBootstrapAdoption(pair, context);
  assertIncompatiblePairRecords(context, covered);
}

export interface MemoryLockStore {
  directories: Set<string>;
  files: Map<string, string>;
  processStartedAt: Map<number, string>;
}

function initializeMemoryDiagnosticsRun(
  root: string,
  workspaceId: string,
  pid: number,
  store: MemoryLockStore
): DiagnosticsRun {
  const runId = `20260728T000000000Z-${String(pid).padStart(10, '0')}`;
  const filePath = path.join(diagnosticsRunDirectory(root, workspaceId), diagnosticsRunFileName(runId));
  store.files.set(filePath, store.files.get(filePath) ?? '');
  return { runId, filePath };
}

function memoryStoreFileEffects(
  store: MemoryLockStore
): Pick<
  HostEffects,
  | 'readText'
  | 'appendText'
  | 'fileExists'
  | 'createTextExclusive'
  | 'listDirectory'
  | 'writeTextAtomic'
  | 'removeFile'
  | 'makeDirectoryExclusive'
  | 'removeDirectory'
> {
  return {
    readText: (filePath): Promise<string> =>
      Promise.resolve().then(() => {
        const value = store.files.get(filePath);
        if (value === undefined) throw new Error(`Missing memory file ${filePath}`);
        return value;
      }),
    listDirectory: (directory): Promise<readonly string[]> =>
      Promise.resolve().then(() =>
        [...store.files.keys()]
          .filter((filePath) => path.dirname(filePath) === directory)
          .map((filePath) => path.basename(filePath))
      ),
    appendText: (filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        store.files.set(filePath, `${store.files.get(filePath) ?? ''}${content}`);
      }),
    fileExists: (filePath): Promise<boolean> =>
      Promise.resolve().then(() => store.files.has(filePath) || store.directories.has(filePath)),
    createTextExclusive: (filePath, content): Promise<boolean> =>
      Promise.resolve().then(() => {
        if (store.files.has(filePath)) return false;
        store.directories.add(path.dirname(filePath));
        store.files.set(filePath, content);
        return true;
      }),
    writeTextAtomic: (filePath, content): Promise<void> =>
      Promise.resolve().then(() => {
        store.files.set(filePath, content);
      }),
    removeFile: (filePath): Promise<void> =>
      Promise.resolve().then(() => {
        store.files.delete(filePath);
      }),
    makeDirectoryExclusive: (directory): Promise<boolean> =>
      Promise.resolve().then(() => {
        if (store.directories.has(directory)) return false;
        store.directories.add(directory);
        return true;
      }),
    removeDirectory: (directory): Promise<void> =>
      Promise.resolve().then(() => {
        store.directories.delete(directory);
        [...store.files.keys()]
          .filter((filePath) => filePath.startsWith(`${directory}${path.sep}`))
          .forEach((filePath) => store.files.delete(filePath));
      })
  };
}

export function memoryLockEffects(
  root: string,
  pid: number,
  store: MemoryLockStore,
  workspaceId = 'workspace-1'
): HostEffects {
  return {
    ...memoryStoreFileEffects(store),
    execute: (): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected command');
      }),
    spawnRelease: (): Promise<ReleaseLaunch> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected release launch');
      }),
    readWatchSources: captureWatchSourceSnapshot,
    readUncommittedSourcePaths: (): Promise<readonly string[]> => Promise.resolve([]),
    findTranscript: (): Promise<TranscriptSource> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected transcript');
      }),
    resolveContextWindow: (): Promise<number> =>
      Promise.resolve().then(() => {
        throw new Error('unexpected context window');
      }),
    readOrchestratorConfig: (): Promise<IssuesOrchestrator | undefined> => Promise.resolve().then(() => undefined),
    discoverMergeQueueSummary: (): Promise<MergeQueueSummary> =>
      Promise.resolve().then(() => ({
        eligibleIdentities: [],
        eligibleCount: 0,
        signature: 'empty',
        heldExclusions: []
      })),
    reconcileDedicatedMergerOwnership: () => Promise.resolve(healthyMergerFixture()),
    initializeDiagnosticsRun: (execRoot): DiagnosticsRun =>
      initializeMemoryDiagnosticsRun(execRoot, workspaceId, pid, store),
    processStartedAt: (ownerPid): Promise<string | undefined> =>
      Promise.resolve().then(() => store.processStartedAt.get(ownerPid)),
    sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
    now: (): string => new Date(Date.UTC(2026, 6, 28, 0, 0, 0, pid)).toISOString(),
    pid,
    herdrBinPath: 'herdr-fixture',
    homeDirectory: root,
    temporaryDirectory: root,
    socketPath: path.join(root, 'sessions', 'fixture', 'herdr.sock'),
    workspaceId,
    paneId: 'pane-fixture',
    execRoot: root,
    subscribeControls: (): (() => void) => () => undefined,
    openTriggerSource: (): ReturnType<typeof createManualTriggerSource> => createManualTriggerSource(),
    log: (): void => undefined,
    warn: (): void => undefined
  };
}
