import type { IssuesOrchestrator, ModelRole } from '../lifecycle';
import { MODEL_ROLE_DEFAULT_EFFORT } from '../lifecycle';
import type {
  PairSlotConfig,
  PairSlotLaunch,
  PairSlots,
  PairSnapshot,
  Slot,
  SnapshotAgent,
  TargetLocator
} from './model';

export class PairPostconditionError extends Error {}

export const PAIR_CONCURRENCY = 4;

export function requiredEnvironment(value: string | undefined, name: string): string {
  if (value === undefined || value.trim().length === 0) throw new Error(`Expected ${name}`);
  return value.trim();
}

export function assertControlRoot(execRoot: string, controlRoot: string): void {
  if (execRoot !== controlRoot) throw new Error(`create-pairs must run from the lifecycle control root ${controlRoot}`);
}

// The role a pane launches on. Operator ruling 2026-08-21: the pane host is ALWAYS the implementer
// seat — judge and consultant models bind only at subagent spawn, never on the host. Launching on
// the judge binding was observed re-poisoning pi panes to the judge model on every recovery that
// replayed the recorded launch staffing (four live instances on one lane in one day).
const LAUNCH_MODEL_ROLE: ModelRole = 'implementer';

// `assertLaunchableRuntimes` pairs a declared binding with both launch flags at config parse.
// `create-pairs` also requires the binding itself, because launching on an undeclared runtime default
// is the creation leak this boundary exists to prevent.
function launchStaffing(runtime: PairSlotConfig['runtime'], orchestrator: IssuesOrchestrator): PairSlotLaunch {
  const binding = orchestrator.model_roles?.[runtime]?.[LAUNCH_MODEL_ROLE];
  const grammar = orchestrator.grammar?.[runtime];
  if (binding === undefined) throw new Error(`Expected orchestrator.model_roles.${runtime}.${LAUNCH_MODEL_ROLE}`);
  if (grammar?.model_flag === undefined) throw new Error(`Expected orchestrator.grammar.${runtime}.model_flag`);
  if (grammar.effort_flag === undefined) throw new Error(`Expected orchestrator.grammar.${runtime}.effort_flag`);
  return {
    model: binding.model,
    effort: binding.effort ?? MODEL_ROLE_DEFAULT_EFFORT[LAUNCH_MODEL_ROLE],
    modelFlag: grammar.model_flag,
    effortFlag: grammar.effort_flag
  };
}

function slotConfig(runtime: PairSlotConfig['runtime'], orchestrator: IssuesOrchestrator): PairSlotConfig {
  return { runtime, launch: launchStaffing(runtime, orchestrator) };
}

export function requiredSlots(orchestrator: IssuesOrchestrator | undefined): PairSlots {
  if (orchestrator?.slots === undefined) throw new Error('Expected orchestrator.slots.a and orchestrator.slots.b');
  return {
    a: slotConfig(orchestrator.slots.a.runtime, orchestrator),
    b: slotConfig(orchestrator.slots.b.runtime, orchestrator)
  };
}

function comparablePath(value: string): string {
  return value
    .replace(/[\\/]+$/u, '')
    .replaceAll('\\', '/')
    .toLowerCase();
}

export function parseCreatePairsArgs(argv: readonly string[]): readonly string[] | 'self-test' {
  if (argv.length === 1 && argv[0] === '--self-test') return 'self-test';
  if (argv.length === 0 || argv.some((slug) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug))) {
    throw new Error('Usage: bun issues/.scripts/create-pairs.ts <full-slug>... | --self-test');
  }
  if (new Set(argv).size !== argv.length) throw new Error('Pair slugs must be unique');
  return argv;
}

function stableDigest(value: string): string {
  let hash = 2_166_136_261;
  for (const character of value) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16_777_619);
  }
  return (hash >>> 0).toString(36).padStart(7, '0').slice(-7);
}

export function technicalName(slug: string, slot: Slot): string {
  const suffix = `-${slot}-${stableDigest(`${slug}:${slot}`)}`;
  return `${slug.slice(0, 32 - suffix.length)}${suffix}`;
}

export function assertNoExistingTabs(
  targets: readonly TargetLocator[],
  snapshot: PairSnapshot,
  workspaceId: string
): void {
  for (const target of targets) {
    const tab = snapshot.tabs.find(
      (candidate) => candidate.workspaceId === workspaceId && candidate.label === target.slug
    );
    if (tab !== undefined) {
      throw new Error(
        `Refusing ${target.slug}: existing tab ${tab.tabId}; inspect record-backed residue with issues/.scripts/reap.ts`
      );
    }
  }
}

function expectedAgent(request: {
  snapshot: PairSnapshot;
  paneId: string;
  tabId: string;
  workspaceId: string;
  controlRoot: string;
  runtime: string;
  name: string;
}): SnapshotAgent {
  const matches = request.snapshot.agents.filter((agent) => agent.paneId === request.paneId);
  if (matches.length !== 1)
    throw new PairPostconditionError(`Agent snapshot mismatch ${JSON.stringify({ ...request, matches })}`);
  const [agent] = matches;
  if (
    agent.runtime !== request.runtime ||
    agent.name !== request.name ||
    agent.tabId !== request.tabId ||
    agent.workspaceId !== request.workspaceId ||
    comparablePath(agent.cwd) !== comparablePath(request.controlRoot) ||
    (agent.status !== 'idle' && agent.status !== 'done')
  ) {
    throw new PairPostconditionError(`Agent snapshot mismatch ${JSON.stringify({ ...request, matches })}`);
  }
  return agent;
}

export function assertPairPostconditions(request: {
  snapshot: PairSnapshot;
  slug: string;
  workspaceId: string;
  controlRoot: string;
  tabId: string;
  leftPaneId: string;
  rightPaneId: string;
  leftRuntime: string;
  rightRuntime: string;
  leftName: string;
  rightName: string;
}): readonly SnapshotAgent[] {
  const tab = request.snapshot.tabs.filter(
    (item) => item.tabId === request.tabId && item.workspaceId === request.workspaceId && item.label === request.slug
  );
  const panes = request.snapshot.panes.filter((item) => item.tabId === request.tabId);
  const layout = request.snapshot.layouts.find((item) => item.tabId === request.tabId);
  if (
    tab.length !== 1 ||
    panes.length !== 2 ||
    layout === undefined ||
    layout.workspaceId !== request.workspaceId ||
    layout.panes.length !== 2
  )
    throw new PairPostconditionError(`Pair topology mismatch ${JSON.stringify(request)}`);
  if (
    panes.some(
      (pane) =>
        pane.workspaceId !== request.workspaceId || comparablePath(pane.cwd) !== comparablePath(request.controlRoot)
    )
  )
    throw new PairPostconditionError(`Pair cwd/workspace mismatch ${JSON.stringify(panes)}`);
  const ordered = [...layout.panes].sort((left, right) => left.x - right.x);
  if (
    ordered[0].paneId !== request.leftPaneId ||
    ordered[1].paneId !== request.rightPaneId ||
    ordered[0].y !== ordered[1].y
  )
    throw new PairPostconditionError(`Pair layout mismatch ${JSON.stringify(layout)}`);
  return [
    expectedAgent({ ...request, paneId: request.leftPaneId, runtime: request.leftRuntime, name: request.leftName }),
    expectedAgent({ ...request, paneId: request.rightPaneId, runtime: request.rightRuntime, name: request.rightName })
  ];
}

export async function mapConcurrent<T, R>(
  values: readonly T[],
  limit: number,
  operation: (value: T) => Promise<R>
): Promise<readonly R[]> {
  const results: R[] = [];
  let next = 0;
  async function worker(): Promise<void> {
    while (next < values.length) {
      const index = next;
      next += 1;
      results[index] = await operation(values[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, values.length) }, worker));
  return results;
}
