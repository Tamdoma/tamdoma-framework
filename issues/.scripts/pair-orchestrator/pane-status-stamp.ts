#!/usr/bin/env bun

// Display-only pane metadata: each iteration re-stamps both panes of a pair with run-status truth
// (phase, next step, open-block state) plus an as-of clock, so an operator reading a tab sees live
// lifecycle state instead of trusting the last settled agent message. The TTL evaporates the stamp
// when the driver stops refreshing it, so a dead driver cannot leave a lying title behind.

import type { HostEffects } from './connector-contract';
import { CommandAbortedError } from './diagnostics-boundaries';
import { resolveHerdrBinaryPath } from './connector-contract';
import { SNAPSHOT_TIMEOUT_MS } from './driver-model';
import type { ReconciliationOptions } from './iteration-context';
import type { VersionedParsedRunStatus } from './lifecycle-boundary-model';
import type { FreshCapture } from './postcondition-policy';

const PANE_STATUS_SOURCE = 'pair-orchestrator';
const PANE_STATUS_TTL_MS = 3_600_000;

function openBlockSuffix(status: VersionedParsedRunStatus): string {
  if (status.kind !== 'versioned-v3' || status.blocked.unresolved.length === 0) return '';
  const latest = status.blocked.unresolved[status.blocked.unresolved.length - 1];
  return ` BLOCKED ${latest.route.kind}@${latest.slot}`;
}

export function paneStatusTitle(capture: Pick<FreshCapture, 'phase' | 'status'>, nowIso: string): string {
  return `${capture.phase} ${capture.status.next_step}${openBlockSuffix(capture.status)} @${nowIso.slice(11, 16)}Z`;
}

export interface PaneStatusStampRuntime {
  effects: Pick<HostEffects, 'execute' | 'warn' | 'now'>;
  options: Pick<ReconciliationOptions, 'execRoot'>;
  signal?: AbortSignal;
}

export async function stampPaneRunStatus(
  runtime: PaneStatusStampRuntime,
  capture: Pick<FreshCapture, 'phase' | 'status' | 'pair'>,
  herdrBinPath: string = resolveHerdrBinaryPath(process.env)
): Promise<void> {
  const nowIso = runtime.effects.now();
  const title = paneStatusTitle(capture, nowIso);
  const seq = String(Date.parse(nowIso));
  for (const paneId of [capture.pair.slots.a.paneId, capture.pair.slots.b.paneId]) {
    const warnFailure = (reason: string): void =>
      runtime.effects.warn(JSON.stringify({ kind: 'pane-status-stamp-failed', paneId, title, reason }));
    try {
      const result = await runtime.effects.execute({
        command: herdrBinPath,
        args: [
          'pane',
          'report-metadata',
          paneId,
          '--source',
          PANE_STATUS_SOURCE,
          '--title',
          title,
          '--seq',
          seq,
          '--ttl-ms',
          String(PANE_STATUS_TTL_MS)
        ],
        cwd: runtime.options.execRoot,
        timeoutMs: SNAPSHOT_TIMEOUT_MS,
        ...(runtime.signal === undefined ? {} : { signal: runtime.signal })
      });
      if (result.exitStatus !== 0) warnFailure(`exit ${result.exitStatus}: ${result.stderr.trim()}`);
    } catch (error) {
      // Display-only surface: driver shutdown propagates, every other failure warns and never
      // stalls lane dispatch.
      if (error instanceof CommandAbortedError) throw error;
      warnFailure(error instanceof Error ? error.message : String(error));
    }
  }
}
