import type { CommandRequest } from './command-boundaries';
import { CommandExecutionError, asArray, asObject, required } from './command-boundaries';
import type { HerdrConnector } from './connector-contract';
import { connectorTestEffectDefaults } from './connector-overlap-self-test';
import type { CommandResult } from './diagnostics-rendering';
import { createHerdrConnector } from './herdr-connector';
import { createOperationalState } from './reconciliation-scheduler';
import { cloneFixture, fixtureSnapshotRecord, snapshotFixture } from './self-test-fixtures';
import type { TranscriptSource } from './transcript-policy';
import { connectorTestPane } from './wake-host-self-test';

export function connectorStatusFixtures() {
  const workingFixture = snapshotFixture();
  asObject(
    asArray(required(fixtureSnapshotRecord(workingFixture), 'agents', 'snapshot'), 'agents')[1],
    'agent'
  ).agent_status = 'working';
  const idleFixture = cloneFixture();
  asObject(
    asArray(required(fixtureSnapshotRecord(idleFixture), 'agents', 'snapshot'), 'agents')[1],
    'agent'
  ).agent_status = 'idle';
  return { idleFixture, workingFixture };
}

export function rawBoundaryFailureFixture(
  root: string,
  failedVerb: 'send-text' | 'send-keys'
): {
  calls: CommandRequest[];
  connector: ReturnType<typeof createHerdrConnector>;
  pane: ReturnType<typeof connectorTestPane>;
} {
  const pane = connectorTestPane('b');
  const emptyComposer = '────────────────────\n❯\n────────────────────\n';
  const stagedComposer = '────────────────────\n❯ text\n────────────────────\n';
  const { idleFixture } = connectorStatusFixtures();
  const calls: CommandRequest[] = [];
  let promptAttempts = 0;
  let readCount = 0;
  const connector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          calls.push(request);
          if (request.args[1] === 'prompt') {
            promptAttempts += 1;
            if (failedVerb === 'send-keys' && promptAttempts === 2)
              return {
                exitStatus: 0,
                stdout: JSON.stringify({ result: { agent: { agent_status: 'working' } } }),
                stderr: ''
              };
            throw new CommandExecutionError(
              request,
              'nonzero-exit',
              1,
              '',
              '{"error":{"code":"agent_not_ready"}}',
              'Command failed'
            );
          }
          if (request.args[1] === 'snapshot') return { exitStatus: 0, stdout: JSON.stringify(idleFixture), stderr: '' };
          if (request.args[1] === 'read') {
            readCount += 1;
            return { exitStatus: 0, stdout: readCount === 4 ? stagedComposer : emptyComposer, stderr: '' };
          }
          if (request.args[1] === failedVerb && (failedVerb === 'send-text' || request.args[3] === 'enter'))
            throw new CommandExecutionError(request, 'nonzero-exit', 1, 'raw stdout', 'raw stderr', 'Command failed');
          return { exitStatus: 0, stdout: '', stderr: '' };
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState(),
    1
  );
  return { calls, connector, pane };
}

export function stalledPromptConnectorFixture(
  root: string,
  stalledStderr: string,
  nextSnapshot: () => ReturnType<typeof snapshotFixture> = snapshotFixture
): { calls: string[]; connector: HerdrConnector } {
  const calls: string[] = [];
  const connector = createHerdrConnector(
    root,
    {
      ...connectorTestEffectDefaults(),
      execute: (request: CommandRequest): Promise<CommandResult> =>
        Promise.resolve().then(() => {
          calls.push(request.args.slice(0, 2).join(' '));
          if (request.args[1] === 'snapshot')
            return { exitStatus: 0, stdout: JSON.stringify(nextSnapshot()), stderr: '' };
          if (request.args[1] === 'read')
            return { exitStatus: 0, stdout: '────────────────────\n❯\n────────────────────', stderr: '' };
          throw new CommandExecutionError(request, 'nonzero-exit', 1, '', stalledStderr, 'Command failed');
        }),
      warn: (): void => undefined,
      sleep: (): Promise<void> => Promise.resolve().then(() => undefined),
      findTranscript: (): Promise<TranscriptSource | undefined> => Promise.resolve().then(() => undefined)
    },
    createOperationalState()
  );
  return { calls, connector };
}
