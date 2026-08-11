import {
  WORKING_AGENT_PROMPT_TIMEOUT_MS,
  classifyPromptSurface,
  failedDelivery,
  OrchestratorRefusalError,
  stagedEvidenceFromPromptSurface,
  workingAgentPromptArguments,
  workingAgentPromptResultFailure,
  type DeliveryOutcome,
  type SessionSnapshot,
  type StagedDeliveryEvidence
} from '../pair-orchestrator';
import {
  CommandExecutionError,
  command,
  createNodeEffects,
  type CommandRequest,
  type CommandResult,
  type HostEffects
} from './pane-host';
import {
  OPERATOR_USAGE,
  RECOVERY_PHRASE,
  RefusalError,
  acquireSnapshot,
  automaticSelection,
  buildLiveAgents,
  explicitSelection,
  indexPiTranscripts,
  listPiPanes,
  operatorGuidance,
  parseCliMode,
  readWatcherEvidence,
  renderRefusal,
  type ExplicitRunInput
} from './pane-selector';

class NudgeDeliveryError extends CommandExecutionError {
  readonly delivery: Extract<DeliveryOutcome, { kind: 'failed-delivery' }>;

  constructor(error: CommandExecutionError, delivery: Extract<DeliveryOutcome, { kind: 'failed-delivery' }>) {
    super(error.request, {
      exitStatus: error.exitStatus,
      stdout: error.stdout,
      stderr: error.stderr,
      reason: JSON.stringify(delivery)
    });
    this.name = 'NudgeDeliveryError';
    this.delivery = delivery;
  }
}

async function readPromptSurface(
  effects: HostEffects,
  execRoot: string,
  paneId: string
): Promise<{
  paneRead: CommandResult;
  readRequest: CommandRequest;
  surface: ReturnType<typeof classifyPromptSurface>;
}> {
  const snapshot = await acquireSnapshot(effects, execRoot);
  const readRequest = command(
    ['pane', 'read', paneId, '--source', 'detection', '--lines', '8', '--format', 'text'],
    execRoot
  );
  const paneRead = await effects.execute(readRequest);
  const surface = classifyPromptSurface(snapshot, paneId, paneRead.stdout);
  return { paneRead, readRequest, surface };
}

async function requireEmptyPromptSurface(effects: HostEffects, execRoot: string, paneId: string): Promise<void> {
  const { paneRead, readRequest, surface } = await readPromptSurface(effects, execRoot, paneId);
  if (surface.kind !== 'empty-input') {
    throw new CommandExecutionError(readRequest, {
      exitStatus: 1,
      stdout: paneRead.stdout,
      stderr: JSON.stringify(surface),
      reason: 'Nudge delivery refused on a non-empty or non-input prompt surface'
    });
  }
}

async function postFailureStagedEvidence(
  effects: HostEffects,
  execRoot: string,
  paneId: string
): Promise<StagedDeliveryEvidence> {
  try {
    const { surface } = await readPromptSurface(effects, execRoot, paneId);
    return stagedEvidenceFromPromptSurface(surface, RECOVERY_PHRASE);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { kind: 'surface-read-failure', reason: error.message };
  }
}

function requireWorkingNudgeResult(request: CommandRequest, result: CommandResult, paneId: string): void {
  const reason = workingAgentPromptResultFailure(result.stdout, `herdr agent prompt ${paneId}`);
  if (reason === null) return;
  throw new CommandExecutionError(request, {
    exitStatus: result.exitStatus,
    stdout: result.stdout,
    stderr: result.stderr,
    reason
  });
}

async function deliverNudge(effects: HostEffects, execRoot: string, paneId: string): Promise<void> {
  await requireEmptyPromptSurface(effects, execRoot, paneId);
  const promptRequest = command(
    workingAgentPromptArguments(paneId, RECOVERY_PHRASE, WORKING_AGENT_PROMPT_TIMEOUT_MS),
    execRoot
  );
  try {
    const result = await effects.execute(promptRequest);
    requireWorkingNudgeResult(promptRequest, result, paneId);
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    throw new NudgeDeliveryError(
      error,
      failedDelivery({
        paneId,
        action: 'nudge',
        staged: await postFailureStagedEvidence(effects, execRoot, paneId),
        command: {
          operation: error.request.command,
          args: error.request.args,
          cwd: error.request.cwd,
          status: error.exitStatus,
          stdout: error.stdout,
          stderr: error.stderr
        }
      })
    );
  }
}

async function runAutomatic(
  effects: HostEffects,
  execRoot: string,
  snapshot: SessionSnapshot,
  workspaceId: string
): Promise<string> {
  const agents = buildLiveAgents(snapshot, workspaceId);
  const panes = listPiPanes(agents);
  const watcher = await readWatcherEvidence(effects, execRoot, snapshot, workspaceId);
  const transcripts = await indexPiTranscripts(
    effects,
    panes.map((pane) => pane.sessionId)
  );
  const outcome = automaticSelection({ panes, watcher, transcripts, observedAt: effects.now() });
  if (outcome.kind === 'refused') throw new RefusalError(outcome.report);
  await deliverNudge(effects, execRoot, outcome.paneId);
  return outcome.paneId;
}

async function runExplicit(input: ExplicitRunInput): Promise<string> {
  const outcome = explicitSelection(
    buildLiveAgents(input.snapshot, input.workspaceId),
    input.paneId,
    input.effects.now()
  );
  if (outcome.kind === 'refused') throw new RefusalError(outcome.report);
  await deliverNudge(input.effects, input.execRoot, outcome.paneId);
  return outcome.paneId;
}

export function renderHelp(): string {
  return [
    OPERATOR_USAGE,
    '',
    'Bare nudge reads one fresh herdr api snapshot, then one watcher pane read from the single orch tab and its single layout pane.',
    'If the automatic gate refuses, the command performs no transport and prints every relevant pane with its acceptance or rejection reasons.',
    'Explicit mode skips watcher and transcript evidence but still requires an existing idle pi pane.',
    ...operatorGuidance()
  ].join('\n');
}

async function runSelectedMode(
  mode: Exclude<ReturnType<typeof parseCliMode>, { kind: 'help' | 'self-test' | 'usage-error' }>,
  effects: HostEffects,
  execRoot: string,
  workspaceId: string
): Promise<string> {
  const snapshot = await acquireSnapshot(effects, execRoot);
  return mode.kind === 'automatic'
    ? runAutomatic(effects, execRoot, snapshot, workspaceId)
    : runExplicit({ effects, execRoot, snapshot, workspaceId, paneId: mode.paneId });
}

function requireWorkspaceId(env: NodeJS.ProcessEnv): string {
  const workspaceId = (env.HERDR_WORKSPACE_ID ?? '').trim();
  if (workspaceId.length === 0)
    throw new Error('nudge requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane');
  return workspaceId;
}

function reportCliError(error: unknown, effects: HostEffects): number {
  if (error instanceof RefusalError) {
    effects.writeStderr(renderRefusal(error.report));
    return 1;
  }
  if (error instanceof CommandExecutionError || error instanceof OrchestratorRefusalError) {
    effects.writeStderr(`nudge: ${error.message}`);
    return 1;
  }
  throw error;
}

export interface RunCliOptions {
  argv?: readonly string[];
  execRoot?: string;
  effects?: HostEffects;
  env?: NodeJS.ProcessEnv;
}

export async function runCli(selfTest: () => Promise<void>, options: RunCliOptions = {}): Promise<number> {
  const argv = options.argv ?? process.argv.slice(2);
  const execRoot = options.execRoot ?? process.cwd();
  const effects = options.effects ?? createNodeEffects();
  const env = options.env ?? process.env;
  const mode = parseCliMode(argv);
  if (mode.kind === 'help') {
    effects.writeStdout(renderHelp());
    return 0;
  }
  if (mode.kind === 'self-test') {
    await selfTest();
    return 0;
  }
  if (mode.kind === 'usage-error') {
    effects.writeStderr(mode.message);
    return 2;
  }
  const workspaceId = requireWorkspaceId(env);
  try {
    const paneId = await runSelectedMode(mode, effects, execRoot, workspaceId);
    effects.writeStdout(paneId);
    return 0;
  } catch (error) {
    return reportCliError(error, effects);
  }
}
