#!/usr/bin/env bun

import * as path from 'path';
import { RUN_STATUS_PROTOCOL } from '../../../lifecycle';
import type { BoundPairObservation } from '../../adoption-evidence';
import { renderPairFile } from '../../adoption-lock-policy';
import type { MemoryLockStore } from '../../adoption-self-test';
import { memoryLockEffects } from '../../adoption-self-test';
import type { CommandRequest, PaneLayoutObservation } from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import type { CommandResult } from '../../diagnostics-rendering';
import { boundPairFileFixture, declaredTargetFixture } from '../../pair-binding-self-test';
import type { DiscoveredPair } from '../../pair-discovery';
import { targetFixture, transcriptFixtures } from '../../self-test-fixtures';
import type { TranscriptSource } from '../../transcript-policy';
export function createRepairChecklistSelfTestContext(pair: DiscoveredPair) {
  const target = declaredTargetFixture('sample');

  const pairPath = path.join(target.controlRoot, target.pairFilePath);

  const records = boundPairFileFixture({ tabId: 'tab-1', aPane: 'pane-a', bPane: 'pane-b' });

  const layout: PaneLayoutObservation = {
    tabId: 'tab-1',
    workspaceId: 'workspace-1',
    panes: [
      { paneId: 'pane-a', rect: { x: 18, y: 1, width: 65, height: 38 } },
      { paneId: 'pane-b', rect: { x: 83, y: 1, width: 64, height: 38 } }
    ]
  };

  const observation: BoundPairObservation = {
    pair,
    paneText: { a: '', b: '' },
    observedSessions: { a: 'claude-session-2', b: 'pi-session' }
  };

  const mergeStore: MemoryLockStore = {
    directories: new Set(),
    files: new Map([[pairPath, renderPairFile(records)]]),
    processStartedAt: new Map([[1, 'start']])
  };

  const mergeEffects: HostEffects = {
    ...memoryLockEffects('D:\\repo', 1, mergeStore),
    execute: (request: CommandRequest): Promise<CommandResult> =>
      Promise.resolve().then(() => {
        if (request.args.includes('phase'))
          return { exitStatus: 0, stdout: JSON.stringify(targetFixture('I-ready')), stderr: '' };
        if (request.args.includes('status-read')) {
          return {
            exitStatus: 0,
            stdout: JSON.stringify({
              slug: 'sample',
              phase: 'I-ready',
              runStatusFilePath: 'issues/open/sample/run-status.yaml',
              statusState: 'present',
              status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'implementation.execute', records: {} },
              terminalSentence: 'fixture'
            }),
            stderr: ''
          };
        }
        throw new Error(`unexpected merge fixture command ${JSON.stringify(request)}`);
      }),
    findTranscript: (runtime, sessionId): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() => {
        if (runtime === 'claude' && sessionId === 'claude-session-2') {
          return {
            sourcePath: 'claude-2.jsonl',
            raw: JSON.stringify({
              type: 'assistant',
              sessionId,
              message: {
                model: 'claude-older',
                usage: { input_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 }
              }
            })
          };
        }
        return runtime === 'pi' ? { sourcePath: 'pi.jsonl', raw: transcriptFixtures().pi } : undefined;
      })
  };
  return { layout, mergeEffects, mergeStore, observation, pair, pairPath, records, target };
}
export type RepairChecklistSelfTestContext = ReturnType<typeof createRepairChecklistSelfTestContext>;
