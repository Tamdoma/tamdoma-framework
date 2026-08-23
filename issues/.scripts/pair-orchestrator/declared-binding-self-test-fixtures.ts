#!/usr/bin/env bun

import type { MemoryLockStore } from './adoption-self-test';
import { memoryLockEffects } from './adoption-self-test';
import { renderPairFile } from './adoption-lock-policy';
import type { PaneListEntry, SnapshotTab } from './command-boundaries';
import { OrchestratorRefusalError } from './command-boundaries';
import type { HostEffects } from './connector-contract';
import type { DeclaredPairBindRequest } from './declared-pair-binding';
import { bindDeclaredPair } from './declared-pair-binding';
import type { RuntimeKind, Slot } from './driver-model';
import type { DeclaredPairEntry } from './pair-adoption';
import { requiredPairFile } from './pair-adoption';
import { declaredTargetFixture, seriesLeafTargetFixture } from './pair-binding-self-test';
import { parsePaneListEnvelope } from './pair-discovery';
import { parsePairFile } from './pair-file-codec';
import type { PairFile, PairRecord } from './postcondition-policy';
import { transcriptFixtures } from './self-test-fixtures';
import { assert } from './test-harness';
import type { TranscriptSource } from './transcript-policy';

export const BINDING_CONTROL_ROOT = 'D:\\repo';

export function bindingPairPath(slug: string): string {
  return `${BINDING_CONTROL_ROOT}\\issues\\open\\${slug}\\pair.yaml`;
}

export function bootstrapRecord(runtime: RuntimeKind, sessionId: string, slot: Slot): PairRecord {
  return {
    runtime,
    session_id: sessionId,
    bootstrap_pending: true,
    role: slot === 'a' ? 'strategist' : 'implementer'
  };
}

export function bindingEntry(pairFile: PairFile, slug = 'sample'): DeclaredPairEntry {
  return { kind: 'pair', target: declaredTargetFixture(slug), pairPath: bindingPairPath(slug), pairFile };
}

export function seriesLeafBindingEntry(pairFile: PairFile, series = 'demo-series', leaf = 'sample'): DeclaredPairEntry {
  return {
    kind: 'pair',
    target: seriesLeafTargetFixture(series, leaf),
    pairPath: bindingPairPath(`${series}\\${leaf}`),
    pairFile
  };
}

export function bindablePairFile(): PairFile {
  return { a: bootstrapRecord('claude', 'claude-session', 'a'), b: bootstrapRecord('pi', 'pi-session', 'b') };
}

export function bindingTabs(): readonly SnapshotTab[] {
  return [
    { tabId: 'tab-1', workspaceId: 'workspace-1', label: 'sample' },
    { tabId: 'tab-2', workspaceId: 'workspace-2', label: 'other' }
  ];
}

// Built through the real pane-list parser rather than hand-authored PaneListEntry literals, so the
// fixture shape is proved to be a reachable herdr observation: pane-b is the registry-invisible pi
// pane this issue exists for, carrying neither `agent` nor `agent_session`.
export function bindingPanes(): readonly PaneListEntry[] {
  return parsePaneListEnvelope(
    JSON.stringify({
      id: 'cli:pane:list',
      result: {
        type: 'pane_list',
        panes: [
          {
            pane_id: 'pane-a',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            cwd: BINDING_CONTROL_ROOT,
            agent: 'claude',
            agent_session: { agent: 'claude', value: 'claude-session' },
            agent_status: 'idle'
          },
          {
            pane_id: 'pane-b',
            tab_id: 'tab-1',
            workspace_id: 'workspace-1',
            cwd: BINDING_CONTROL_ROOT,
            agent_status: 'unknown'
          }
        ]
      }
    })
  );
}

export function bindingStore(seeded: Readonly<Record<string, string>> = {}): MemoryLockStore {
  return {
    directories: new Set(),
    files: new Map(Object.entries(seeded)),
    processStartedAt: new Map([[1, 'start']])
  };
}

export function seededPairStore(pairFile: PairFile, slug = 'sample'): MemoryLockStore {
  return bindingStore({ [bindingPairPath(slug)]: renderPairFile(pairFile) });
}

export function bindingEffects(store: MemoryLockStore, logs: string[] = []): HostEffects {
  const transcripts = transcriptFixtures();
  return {
    ...memoryLockEffects(BINDING_CONTROL_ROOT, 1, store),
    log: (line: string): void => {
      logs.push(line);
    },
    findTranscript: (runtime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() => {
        if (runtime === 'claude' && sessionId === 'claude-session')
          return { sourcePath: 'claude.jsonl', raw: transcripts.claude };
        if (runtime === 'claude' && sessionId === 'claude-session-2')
          return {
            sourcePath: 'claude2.jsonl',
            raw: transcripts.claude.split('claude-session').join('claude-session-2')
          };
        if (runtime === 'claude' && sessionId === 'claude-corrupt')
          return { sourcePath: 'corrupt.jsonl', raw: '{malformed' };
        if (runtime === 'pi' && sessionId === 'wrong-pi') return { sourcePath: 'pi.jsonl', raw: transcripts.pi };
        return undefined;
      })
  };
}

export function storedPairFile(store: MemoryLockStore, slug = 'sample'): Required<PairFile> {
  const raw = store.files.get(bindingPairPath(slug));
  if (raw === undefined) throw new Error(`Expected a written pair file at ${bindingPairPath(slug)}`);
  return requiredPairFile(parsePairFile(raw, 'pair.yaml'), 'pair.yaml');
}

export function roundTripPairFile(pairFile: PairFile): PairFile {
  return parsePairFile(renderPairFile(pairFile), 'pair.yaml');
}

export async function expectBindingRefusal(request: DeclaredPairBindRequest, expected: string): Promise<void> {
  try {
    await bindDeclaredPair(request);
  } catch (error) {
    assert(
      error instanceof OrchestratorRefusalError &&
        error.reason === 'pair-evidence-absent' &&
        error.message.includes(expected),
      `expected pair-evidence-absent binding refusal (${expected}), got ${String(error)}`
    );
    return;
  }
  throw new Error(`expected binding refusal: ${expected}`);
}
