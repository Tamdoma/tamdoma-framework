#!/usr/bin/env bun

import { RUN_STATUS_PROTOCOL } from '../../../lifecycle';
import type { CommandRequest } from '../../command-boundaries';
import type { HostEffects } from '../../connector-contract';
import type { CommandResult } from '../../diagnostics-rendering';
import type { RuntimeKind } from '../../driver-model';
import { completeArtifactByPath } from '../../historical-bootstrap-fixtures';
import { completeRecords, targetFixture, transcriptFixtures } from '../../self-test-fixtures';
import type { TranscriptSource } from '../../transcript-policy';

export function createClearEffects(mergeEffects: HostEffects): HostEffects {
  return {
    ...createImplementationEffects(mergeEffects),
    execute: (request: CommandRequest): Promise<CommandResult> => clearCommandResult(request),
    fileExists: (): Promise<boolean> => Promise.resolve().then(() => true),
    findTranscript: (runtime: RuntimeKind, sessionId: string): Promise<TranscriptSource | undefined> =>
      Promise.resolve().then(() =>
        runtime === 'claude'
          ? { sourcePath: 'claude.jsonl', raw: transcriptFixtures().claude }
          : { sourcePath: 'pi.jsonl', raw: JSON.stringify({ type: 'session', id: sessionId }) }
      )
  };
}

export function createImplementationEffects(mergeEffects: HostEffects): HostEffects {
  return {
    ...mergeEffects,
    execute: (request: CommandRequest): Promise<CommandResult> => implementationCommandResult(request),
    readText: (filePath: string): Promise<string> => Promise.resolve().then(() => completeArtifactByPath(filePath))
  };
}

function clearCommandResult(request: CommandRequest): Promise<CommandResult> {
  const verb = request.args.find((arg) => arg === 'phase' || arg === 'status-read');
  if (verb === 'phase')
    return Promise.resolve({ exitStatus: 0, stdout: JSON.stringify(targetFixture('C-ready')), stderr: '' });
  if (verb === 'status-read')
    return Promise.resolve({
      exitStatus: 0,
      stdout: JSON.stringify({
        slug: 'sample',
        phase: 'C-ready',
        runStatusFilePath: 'issues/open/sample/run-status.yaml',
        statusState: 'present',
        status: { protocol: RUN_STATUS_PROTOCOL, next_step: 'check.review', records: completeRecords() },
        terminalSentence: 'fixture'
      }),
      stderr: ''
    });
  return Promise.reject(new Error(`unexpected clear fixture command ${JSON.stringify(request)}`));
}

function implementationCommandResult(request: CommandRequest): Promise<CommandResult> {
  const verb = request.args.find((arg) => arg === 'phase' || arg === 'status-read');
  if (verb === 'phase')
    return Promise.resolve({ exitStatus: 0, stdout: JSON.stringify(targetFixture('I-ready')), stderr: '' });
  if (verb === 'status-read')
    return Promise.resolve({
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
    });
  return Promise.reject(new Error(`unexpected implementation fixture command ${JSON.stringify(request)}`));
}
