#!/usr/bin/env bun

import { classifyPromptSurface, parseSnapshotEnvelope, stripFaintGhostText } from '../../../pair-orchestrator';
import type { CommandRequest, WatchdogPaneSurface } from '../watchdog-contract';
import { CommandExecutionError, herdrRequest, runCommandWithRetry, structuredWarning } from '../watchdog-contract';

// ANSI format lets classifiers drop faint autosuggest ghost text (stripFaintGhostText)
// that a plain-text read would misreport as staged composer input.
export function paneReadRequest(controlRoot: string, paneId: string): CommandRequest {
  return herdrRequest(controlRoot, ['pane', 'read', paneId, '--format', 'ansi']);
}

// A herdr snapshot or pane read that fails past its retry is a degraded observation of one pane,
// not a host-fatal condition: the exhausted attempt is reported through the same structured warning
// as the retried one, and the caller sees a non-input surface it must not dispatch into.
export function readDefaultSurface(controlRoot: string, paneId: string): WatchdogPaneSurface {
  try {
    const snapshot = parseSnapshotEnvelope(
      runCommandWithRetry(herdrRequest(controlRoot, ['api', 'snapshot']), 'herdr', structuredWarning),
      'herdr api snapshot'
    );
    const paneText = runCommandWithRetry(paneReadRequest(controlRoot, paneId), 'herdr', structuredWarning);
    return classifyPromptSurface(snapshot, paneId, stripFaintGhostText(paneText));
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    structuredWarning({
      boundary: 'herdr',
      command: error.request.command,
      args: error.request.args,
      cwd: error.request.cwd,
      timeoutMs: error.request.timeoutMs,
      status: error.status,
      stdout: error.stdout,
      stderr: error.stderr
    });
    return { kind: 'non-input', reason: 'surface-read-failed' };
  }
}
