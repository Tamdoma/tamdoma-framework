import type { HostEffects, CommandRequest, CommandResult } from '../nudge/pane-host';
import { command } from '../nudge/pane-host';
import { launchAgent } from '../launch-agent-adapter';
import type { CreatedPair, PairRequest, PairResult, Slot, TargetLocator } from './model';
import { assertShellProcess, parseCreatedTab, parseSnapshot, parseSplitPane } from './parsers';
import {
  PairPostconditionError,
  PAIR_CONCURRENCY,
  assertNoExistingTabs,
  assertPairPostconditions,
  mapConcurrent,
  technicalName
} from './policy';

const COMMAND_TIMEOUT_MS = 120_000;
const SNAPSHOT_ATTEMPTS = 10;
const SNAPSHOT_POLL_MS = 1_000;

function processRequest(commandName: string, args: readonly string[], cwd: string): CommandRequest {
  return { command: commandName, args, cwd, timeoutMs: COMMAND_TIMEOUT_MS };
}

async function herdr(effects: HostEffects, cwd: string, args: readonly string[]): Promise<string> {
  return (await effects.execute(command(args, cwd))).stdout;
}

async function process(
  effects: HostEffects,
  cwd: string,
  executable: string,
  args: readonly string[]
): Promise<CommandResult> {
  return effects.execute(processRequest(executable, args, cwd));
}

function tabArtifact(workspaceId: string, tabId: string): string {
  return JSON.stringify({ kind: 'tab', workspace_id: workspaceId, tab_id: tabId });
}

function paneArtifact(workspaceId: string, tabId: string, paneId: string): string {
  return JSON.stringify({ kind: 'pane', workspace_id: workspaceId, tab_id: tabId, pane_id: paneId });
}

function agentArtifact(workspaceId: string, tabId: string, paneId: string, agentId: string): string {
  return JSON.stringify({
    kind: 'agent',
    workspace_id: workspaceId,
    tab_id: tabId,
    pane_id: paneId,
    agent_id: agentId
  });
}

async function recordArtifact(
  effects: HostEffects,
  request: PairRequest,
  target: TargetLocator,
  value: string
): Promise<void> {
  await process(effects, request.controlRoot, request.bunPath, [
    request.lifecyclePath,
    'record-artifact',
    ...target.args,
    value
  ]);
}

// Both values or neither: a pane launched on the bound model at the runtime's default effort is
// still a pane nobody staffed, so the effort travels with the model rather than being left to the
// runtime.
function nativeArgs(request: PairRequest, slot: Slot): readonly string[] {
  const launch = request.slots[slot].launch;
  return launch === undefined ? [] : [launch.modelFlag, launch.model, launch.effortFlag, launch.effort];
}

async function sleep(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, SNAPSHOT_POLL_MS));
}

async function renamedAgent(effects: HostEffects, request: PairRequest, paneId: string, name: string): Promise<string> {
  for (let attempt = 1; attempt <= SNAPSHOT_ATTEMPTS; attempt += 1) {
    const snapshot = parseSnapshot(await herdr(effects, request.controlRoot, ['api', 'snapshot']));
    const agents = snapshot.agents.filter((agent) => agent.paneId === paneId);
    if (agents.length === 1 && agents[0].name === name) return name;
    if (agents.length > 1 || attempt === SNAPSHOT_ATTEMPTS)
      throw new Error(`Agent rename read-back mismatch ${JSON.stringify({ paneId, name, agents })}`);
    await sleep();
  }
  throw new Error('Agent rename read-back loop exhausted');
}

async function launchAndRename(input: {
  effects: HostEffects;
  request: PairRequest;
  target: TargetLocator;
  paneId: string;
  slot: Slot;
  tabId: string;
}): Promise<string> {
  const { effects, request, target, paneId, slot, tabId } = input;
  const config = request.slots[slot];
  await launchAgent({
    bunPath: request.bunPath,
    launcherPath: request.launcherPath,
    paneId,
    runtime: config.runtime,
    nativeArgs: nativeArgs(request, slot),
    timeoutMs: COMMAND_TIMEOUT_MS,
    spawn: async (executable, args, timeoutMs) => {
      const result = await effects.execute({ command: executable, args, cwd: request.controlRoot, timeoutMs });
      return { status: result.exitStatus, stdout: result.stdout.trim(), stderr: result.stderr.trim() };
    }
  });
  const name = technicalName(target.slug, slot);
  await herdr(effects, request.controlRoot, ['agent', 'rename', paneId, name]);
  await renamedAgent(effects, request, paneId, name);
  await recordArtifact(effects, request, target, agentArtifact(request.workspaceId, tabId, paneId, name));
  return name;
}

async function verifyPair(input: {
  effects: HostEffects;
  request: PairRequest;
  target: TargetLocator;
  created: CreatedPair;
  leftName: string;
  rightName: string;
}): Promise<void> {
  for (let attempt = 1; attempt <= SNAPSHOT_ATTEMPTS; attempt += 1) {
    const snapshot = parseSnapshot(await herdr(input.effects, input.request.controlRoot, ['api', 'snapshot']));
    try {
      assertPairPostconditions({
        snapshot,
        slug: input.target.slug,
        workspaceId: input.request.workspaceId,
        controlRoot: input.request.controlRoot,
        tabId: input.created.tabId,
        leftPaneId: input.created.leftPaneId,
        rightPaneId: input.created.rightPaneId,
        leftRuntime: input.request.slots.a.runtime,
        rightRuntime: input.request.slots.b.runtime,
        leftName: input.leftName,
        rightName: input.rightName
      });
      return;
    } catch (error) {
      if (!(error instanceof PairPostconditionError) || attempt === SNAPSHOT_ATTEMPTS) throw error;
      await sleep();
    }
  }
}

async function createOne(effects: HostEffects, request: PairRequest, target: TargetLocator): Promise<CreatedPair> {
  const created = parseCreatedTab(
    await herdr(effects, request.controlRoot, [
      'tab',
      'create',
      '--workspace',
      request.workspaceId,
      '--cwd',
      request.controlRoot,
      '--label',
      target.slug,
      '--no-focus'
    ])
  );
  await recordArtifact(effects, request, target, tabArtifact(request.workspaceId, created.tabId));
  await recordArtifact(effects, request, target, paneArtifact(request.workspaceId, created.tabId, created.paneId));
  const rightPaneId = parseSplitPane(
    await herdr(effects, request.controlRoot, [
      'pane',
      'split',
      '--pane',
      created.paneId,
      '--direction',
      'right',
      '--ratio',
      '0.5',
      '--cwd',
      request.controlRoot,
      '--no-focus'
    ])
  );
  await recordArtifact(effects, request, target, paneArtifact(request.workspaceId, created.tabId, rightPaneId));
  for (const paneId of [created.paneId, rightPaneId])
    assertShellProcess(await herdr(effects, request.controlRoot, ['pane', 'process-info', '--pane', paneId]), paneId);
  const leftName = await launchAndRename({
    effects,
    request,
    target,
    paneId: created.paneId,
    slot: 'a',
    tabId: created.tabId
  });
  const rightName = await launchAndRename({
    effects,
    request,
    target,
    paneId: rightPaneId,
    slot: 'b',
    tabId: created.tabId
  });
  const pair = { slug: target.slug, tabId: created.tabId, leftPaneId: created.paneId, rightPaneId };
  await verifyPair({ effects, request, target, created: pair, leftName, rightName });
  return pair;
}

export async function createPairs(effects: HostEffects, request: PairRequest): Promise<readonly PairResult[]> {
  const snapshot = parseSnapshot(await herdr(effects, request.controlRoot, ['api', 'snapshot']));
  assertNoExistingTabs(request.targets, snapshot, request.workspaceId);
  return mapConcurrent(request.targets, PAIR_CONCURRENCY, async (target): Promise<PairResult> => {
    try {
      return { slug: target.slug, outcome: 'created', pair: await createOne(effects, request, target) };
    } catch (error) {
      return { slug: target.slug, outcome: 'failed', error: error instanceof Error ? error.message : String(error) };
    }
  });
}
