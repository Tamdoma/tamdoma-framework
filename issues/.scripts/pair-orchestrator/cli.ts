#!/usr/bin/env bun

import * as path from 'path';
import { normalizeRepoPath, readConfig, resolveControlRoot } from '../lifecycle';
import {
  nodeRecoveryEvidenceEffects,
  observeChangedFiles,
  parseTaskRecoverySemanticStep,
  parseTaskRecoveryTarget
} from '../task-recovery';
import { DEFAULT_USAGE_GROUP_FIELDS, type UsageGroupField, USAGE_GROUP_FIELDS } from './action-telemetry-model';
import { reportActionTelemetry } from './action-telemetry-store';
import { parseLaunchOwnerBinding, type LaunchOwnerBinding } from './adoption-lock-policy';
import type { ChildRegistryIdentity } from './child-registry';
import { CHILD_REGISTRY_STATUSES, CHILD_ROLES, childRegistryRecord, decideChildSpawn } from './child-registry';
import {
  clearChildRegistryRecords,
  readChildRegistryRecord,
  readChildRegistryStepRecords,
  writeChildRegistryRecord
} from './child-registry-store';
import { runCostReconcileCli } from './cost-reconciliation-cli';
import { renderHelp } from './cli-help';
import { assertOneOf, OrchestratorRefusalError, parseJson, selectSnapshotSession } from './command-boundaries';
import { SETTLE_DEBOUNCE_MS, WATCH_WORKER_VERB } from './driver-model';
import { createHerdrConnector } from './herdr-connector';
import { installFatalEvidenceHooksForVerb } from './host-death-log';
import { deriveDiffFootprint, implementationFootprint } from './implementation-footprint';
import { authorizationLedgerPath } from './authorization-scope';
import {
  BLOCK_CAP_USAGE,
  FOOTPRINT_USAGE,
  parseGrantScope,
  phaseForTarget,
  renderGrantedEvent,
  runFootprintRelease,
  runFootprintRevoke,
  runMergeCollisionsCli
} from './cli-grants';
import {
  clearImplementationFootprint,
  listImplementationFootprints,
  readImplementationFootprint,
  writeImplementationFootprint
} from './implementation-footprint-store';
import { resolveExecutionPolicy } from '../lifecycle/execution-policy';
import type { WatchHostOptions } from './iteration-context';
import { createNodeHostEffects, createNodeWatchSupervisorEffects } from './node-effects';
import { runWatchWorker } from './node-runtime';
import { type PairBindRequest, runPairBindAction, runParkUnparkAction } from './pair-binding';
import type { WatchWorkerOptions } from './reconciliation-contract';
import { createOperationalState } from './reconciliation-scheduler';
import { stepSemanticKey } from './step-tokens';
import { runAdoptReleaseAction, runWakeHost } from './wake-actions';
import { renderWipBoard } from './wip-board';
import { runWatchSupervisor } from './watch-supervisor';
import {
  createPendingWakeToken,
  liveSessionLockDirectory,
  publishBlockCapReleaseRequest,
  publishBlockCapRevokeRequest
} from './session-lock';
import { runQuestionCli } from './question-cli';

export function parsePauseFileArg(argv: readonly string[]): string {
  const i = argv.indexOf('--pause-file');
  if (i < 0 || argv[i + 1] === undefined || argv.length !== i + 2) throw new Error('Expected --pause-file <path>');
  return path.resolve(argv[i + 1]);
}

export function parsePaneArg(argv: readonly string[]): string {
  if (argv.length !== 2 || argv[0] !== '--pane' || argv[1].length === 0) throw new Error('Expected --pane <id>');
  return argv[1];
}

export function parsePairBindArgs(argv: readonly string[]): PairBindRequest {
  const usage = 'Expected --pane <id> [target] [--allow-live-driver]';
  const flags = argv.filter((argument) => argument === '--allow-live-driver').length;
  const args = argv.filter((argument) => argument !== '--allow-live-driver');
  if (flags > 1 || args.length < 2 || args.length > 3) throw new Error(usage);
  if (args[0] !== '--pane' || args[1].length === 0 || args[2] === '') throw new Error(usage);
  return { paneId: args[1], expectedTarget: args[2], allowLiveDriver: flags === 1 ? true : undefined };
}

export type LaunchOwnershipMode = 'operator-shell-owned' | 'session-owned';

export function parseLaunchOwnershipMode(argv: readonly string[]): {
  mode: LaunchOwnershipMode;
  remaining: readonly string[];
} {
  const sessionCount = argv.filter((value) => value === '--session-owner').length;
  const operatorCount = argv.filter((value) => value === '--operator-shell-owner').length;
  if (sessionCount > 1 || operatorCount > 1 || (sessionCount === 1 && operatorCount === 1)) {
    throw new Error('Expected at most one of --session-owner or --operator-shell-owner');
  }
  return {
    mode: sessionCount === 1 ? 'session-owned' : 'operator-shell-owned',
    remaining: argv.filter((value) => value !== '--session-owner' && value !== '--operator-shell-owner')
  };
}

export function parseWatchArgs(
  argv: readonly string[],
  workspaceId: string,
  paneId: string,
  launchOwner: LaunchOwnerBinding
): WatchHostOptions {
  const once = argv[0] === '--once';
  const pauseArgs = once ? argv.slice(1) : argv;
  return {
    execRoot: path.resolve(process.cwd()),
    workspaceId,
    paneId,
    launchOwner,
    once,
    pauseFilePath: parsePauseFileArg(pauseArgs)
  };
}

export function parseBooleanFlag(value: string, flag: string): boolean {
  if (value === 'yes') return true;
  if (value === 'no') return false;
  throw new Error(`Expected ${flag} <yes|no>`);
}

export function parseFlagValue(argv: readonly string[], flag: string): string {
  const index = argv.indexOf(flag);
  if (index < 0 || argv[index + 1] === undefined) throw new Error(`Expected ${flag} <value>`);
  return argv[index + 1];
}

export function parseWatchWorkerArgs(argv: readonly string[], workspaceId: string, paneId: string): WatchWorkerOptions {
  const once = argv[0] === '--once';
  if (argv.length !== (once ? 13 : 12)) throw new Error('Expected exact internal watch-worker arguments');
  const pauseIndex = argv.indexOf('--pause-file');
  if (pauseIndex < 0 || argv[pauseIndex + 1] === undefined) throw new Error('Expected --pause-file <path>');
  const base: WatchHostOptions = {
    execRoot: path.resolve(process.cwd()),
    workspaceId,
    paneId,
    launchOwner: parseLaunchOwnerBinding(
      parseJson(parseFlagValue(argv, '--pinned-owner-binding'), '--pinned-owner-binding'),
      '--pinned-owner-binding'
    ),
    once,
    pauseFilePath: path.resolve(argv[pauseIndex + 1])
  };
  return {
    ...base,
    diagnostics: {
      run: {
        runId: parseFlagValue(argv, '--diagnostics-run-id'),
        filePath: path.resolve(parseFlagValue(argv, '--diagnostics-path'))
      },
      available: parseBooleanFlag(parseFlagValue(argv, '--diagnostics-available'), '--diagnostics-available'),
      firstWorker: parseBooleanFlag(parseFlagValue(argv, '--first-worker'), '--first-worker')
    }
  };
}

export function parseUsageReportArgs(argv: readonly string[]): { groupBy: readonly UsageGroupField[]; since?: string } {
  const unknown = argv.filter((entry) => entry.startsWith('--') && !['--since', '--group-by'].includes(entry));
  if (unknown.length > 0) throw new Error(`Unexpected usage-report argument ${unknown[0]}`);
  const sinceIndex = argv.indexOf('--since');
  const groupIndex = argv.indexOf('--group-by');
  const asGroupField = (field: string): UsageGroupField => {
    const match = USAGE_GROUP_FIELDS.find((candidate) => candidate === field);
    if (match === undefined)
      throw new Error(`Expected --group-by fields among ${USAGE_GROUP_FIELDS.join(',')}, got ${field}`);
    return match;
  };
  const groupBy =
    groupIndex < 0
      ? DEFAULT_USAGE_GROUP_FIELDS
      : parseFlagValue(argv, '--group-by')
          .split(',')
          .map((field) => asGroupField(field.trim()));
  return {
    groupBy,
    ...(sinceIndex < 0 ? {} : { since: parseFlagValue(argv, '--since') })
  };
}

export function requireSocketPath(verb: string): string {
  const socketPath = process.env.HERDR_SOCKET_PATH;
  if (socketPath === undefined || socketPath.length === 0)
    throw new Error(`HERDR_SOCKET_PATH is required for pair-orchestrator ${verb}`);
  return socketPath;
}

export function requireWorkspaceId(): string {
  const workspaceId = (process.env.HERDR_WORKSPACE_ID ?? '').trim();
  if (workspaceId.length === 0)
    throw new Error('pair-orchestrator requires HERDR_WORKSPACE_ID; launch it from inside a Herdr pane');
  return workspaceId;
}

export function requirePaneId(): string {
  const paneId = (process.env.HERDR_PANE_ID ?? '').trim();
  if (paneId.length === 0)
    throw new Error('pair-orchestrator requires HERDR_PANE_ID; launch it from inside a Herdr pane');
  return paneId;
}

type CliHandler = (argv: readonly string[], execRoot: string) => Promise<number>;

async function runWatchCli(argv: readonly string[], execRoot: string): Promise<number> {
  const workspaceId = requireWorkspaceId();
  const paneId = requirePaneId();
  const parsed = parseLaunchOwnershipMode(argv);
  const launchOwner: LaunchOwnerBinding =
    parsed.mode === 'operator-shell-owned'
      ? { kind: 'operator-shell-owned' }
      : await resolvePairSessionOwner(execRoot, workspaceId, paneId);
  const options = parseWatchArgs(parsed.remaining, workspaceId, paneId, launchOwner);
  return runWatchSupervisor({ ...options, execRoot }, createNodeWatchSupervisorEffects());
}

async function resolvePairSessionOwner(
  execRoot: string,
  workspaceId: string,
  paneId: string
): Promise<LaunchOwnerBinding> {
  const effects = createNodeHostEffects(requireSocketPath('watch'), execRoot, workspaceId, paneId);
  const connector = createHerdrConnector(
    execRoot,
    effects,
    createOperationalState(),
    SETTLE_DEBOUNCE_MS,
    effects.herdrBinPath
  );
  return { kind: 'session-owned', sessionId: selectSnapshotSession(await connector.snapshot(), workspaceId, paneId) };
}

function runWatchWorkerCli(argv: readonly string[], execRoot: string): Promise<number> {
  const workspaceId = requireWorkspaceId();
  const paneId = requirePaneId();
  return runWatchWorker(
    { ...parseWatchWorkerArgs(argv, workspaceId, paneId), execRoot },
    createNodeHostEffects(requireSocketPath('watch'), execRoot, workspaceId, paneId)
  );
}

async function runWakeCli(argv: readonly string[], execRoot: string): Promise<number> {
  const workspaceId = requireWorkspaceId();
  const paneId = requirePaneId();
  const outcome = await runWakeHost(
    {
      execRoot,
      workspaceId,
      once: true,
      pauseFilePath: parsePauseFileArg(argv)
    },
    createNodeHostEffects(requireSocketPath('wake'), execRoot, workspaceId, paneId)
  );
  // Abandoned settle waits keep the event loop alive after the lock is released; a lingering wake
  // process is exactly the stale owner this outcome exists to prevent, so exit hard.
  if (outcome === 'stale-settle') process.exit(0);
  return 0;
}

async function runAdoptReleaseCli(argv: readonly string[], execRoot: string): Promise<number> {
  await runAdoptReleaseAction(
    execRoot,
    parsePaneArg(argv),
    createNodeHostEffects(requireSocketPath('adopt-release'), execRoot, requireWorkspaceId(), requirePaneId())
  );
  return 0;
}

async function runPairBindCli(argv: readonly string[], execRoot: string): Promise<number> {
  try {
    const result = await runPairBindAction(
      execRoot,
      parsePairBindArgs(argv),
      createNodeHostEffects(requireSocketPath('pair-bind'), execRoot, requireWorkspaceId(), requirePaneId())
    );
    console.log(JSON.stringify(result));
    return 0;
  } catch (error) {
    if (!(error instanceof OrchestratorRefusalError)) throw error;
    console.log(JSON.stringify({ refusal: error.reason, message: error.message, details: error.details }));
    return 1;
  }
}

async function runParkUnparkCli(argv: readonly string[], execRoot: string): Promise<number> {
  await runParkUnparkAction(
    execRoot,
    parsePaneArg(argv),
    createNodeHostEffects(requireSocketPath('park-unpark'), execRoot, requireWorkspaceId(), requirePaneId())
  );
  return 0;
}

export const CHILD_REGISTRY_USAGE =
  'Usage: pair-orchestrator.ts child-registry <decide|record> <issue <slug>|series <series> <leaf>> <semantic-step> --fingerprint <digest> --role <role> [--spawn-capability <available|absent>] [--status <live|completed|failed>] [--result <pointer>] OR pair-orchestrator.ts child-registry clear <issue <slug>|series <series> <leaf>>';

function optionalFlagValue(argv: readonly string[], flag: string): string | undefined {
  return argv.includes(flag) ? parseFlagValue(argv, flag) : undefined;
}

export function parseChildRegistryIdentity(argv: readonly string[]): ChildRegistryIdentity {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  return {
    targetKey,
    semanticStep: parseTaskRecoverySemanticStep(rest[0]),
    diffFingerprint: parseFlagValue(rest, '--fingerprint'),
    childRole: assertOneOf(parseFlagValue(rest, '--role'), CHILD_ROLES, '--role')
  };
}

// The pre-spawn answer for the bounded-child driver. It reads the registry and writes nothing:
// `decideChildSpawn` is pure, and the policy comes from the step rather than the caller so a driver
// cannot name a step and a budget that disagree.
function runChildRegistryDecide(argv: readonly string[], controlRoot: string): void {
  const identity = parseChildRegistryIdentity(argv);
  const semanticKey = stepSemanticKey(identity.semanticStep);
  if (semanticKey === undefined)
    throw new Error(`Semantic step ${identity.semanticStep} dispatches no configured prompt\n${CHILD_REGISTRY_USAGE}`);
  console.log(
    JSON.stringify(
      decideChildSpawn({
        policy: resolveExecutionPolicy(semanticKey),
        identity,
        existing: readChildRegistryRecord({ controlRoot, identity }),
        stepRecords: readChildRegistryStepRecords({
          controlRoot,
          targetKey: identity.targetKey,
          semanticStep: identity.semanticStep
        }),
        spawnCapability: assertOneOf(
          optionalFlagValue(argv, '--spawn-capability') ?? 'available',
          ['available', 'absent'] as const,
          '--spawn-capability'
        )
      })
    )
  );
}

// The registry write the contract names: `live` at launch, `completed` or `failed` at exit. One
// identity has one writer, so the first write owns `startedAt` and every later one restates it.
function runChildRegistryRecordVerb(argv: readonly string[], controlRoot: string): void {
  const identity = parseChildRegistryIdentity(argv);
  const existing = readChildRegistryRecord({ controlRoot, identity });
  const resultPointer = optionalFlagValue(argv, '--result');
  const now = new Date().toISOString();
  const record = childRegistryRecord({
    identity,
    status: assertOneOf(parseFlagValue(argv, '--status'), CHILD_REGISTRY_STATUSES, '--status'),
    ...(resultPointer === undefined ? {} : { resultPointer }),
    startedAt: existing?.startedAt ?? now,
    updatedAt: now
  });
  const filePath = writeChildRegistryRecord({ controlRoot, record });
  console.log(
    JSON.stringify({
      outcome: existing === undefined ? 'recorded' : 'updated',
      filePath: normalizeRepoPath(path.relative(controlRoot, filePath)),
      record
    })
  );
}

function runChildRegistryClear(argv: readonly string[], controlRoot: string): void {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  if (rest.length !== 0) throw new Error(`clear takes a target only\n${CHILD_REGISTRY_USAGE}`);
  console.log(JSON.stringify(clearChildRegistryRecords({ controlRoot, targetKey })));
}

function runChildRegistryCli(argv: readonly string[], execRoot: string): Promise<number> {
  return Promise.resolve().then(() => {
    const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
    const [verb, ...args] = argv;
    if (verb === 'decide') runChildRegistryDecide(args, controlRoot);
    else if (verb === 'record') runChildRegistryRecordVerb(args, controlRoot);
    else if (verb === 'clear') runChildRegistryClear(args, controlRoot);
    else throw new Error(CHILD_REGISTRY_USAGE);
    return 0;
  });
}

async function runBlockCapCli(argv: readonly string[], execRoot: string): Promise<number> {
  const [verb, ...args] = argv;
  if (verb !== 'release' && verb !== 'revoke') throw new Error(BLOCK_CAP_USAGE);
  const { targetKey, rest } = parseTaskRecoveryTarget(args);
  if (verb === 'revoke' && rest.length !== 0) throw new Error(BLOCK_CAP_USAGE);
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const effects = createNodeHostEffects(
    requireSocketPath(`block-cap ${verb}`),
    execRoot,
    requireWorkspaceId(),
    requirePaneId()
  );
  const lockDirectory = await liveSessionLockDirectory(effects);
  if (lockDirectory === null) {
    console.log(JSON.stringify({ outcome: 'absent', targetKey }));
    return 0;
  }
  const context = { lockDirectory, controlRoot, targetKey, effects };
  if (verb === 'revoke') await requestBlockCapRevocation(context);
  else await requestBlockCapRelease(context, rest);
  return 0;
}

type BlockCapRequestContext = {
  readonly lockDirectory: string;
  readonly controlRoot: string;
  readonly targetKey: string;
  readonly effects: ReturnType<typeof createNodeHostEffects>;
};

async function requestBlockCapRevocation(context: BlockCapRequestContext): Promise<void> {
  const { lockDirectory, controlRoot, targetKey, effects } = context;
  await publishBlockCapRevokeRequest(lockDirectory, { controlRoot, targetKey }, effects);
  await createPendingWakeToken(lockDirectory, effects);
  console.log(JSON.stringify({ outcome: 'revocation-requested', targetKey }));
}

async function requestBlockCapRelease(context: BlockCapRequestContext, rest: readonly string[]): Promise<void> {
  const { lockDirectory, controlRoot, targetKey, effects } = context;
  const scope = parseGrantScope(rest, BLOCK_CAP_USAGE);
  const phase = scope === 'phase' ? phaseForTarget(controlRoot, targetKey) : undefined;
  await publishBlockCapReleaseRequest(
    lockDirectory,
    { controlRoot, targetKey, scope, ...(phase === undefined ? {} : { phase }) },
    effects
  );
  await createPendingWakeToken(lockDirectory, effects);
  await effects.appendText(
    authorizationLedgerPath(controlRoot),
    renderGrantedEvent({
      primitive: 'block-cap-release',
      targetKey,
      scope,
      ...(phase === undefined ? {} : { phase }),
      recordedAt: effects.now()
    })
  );
  console.log(JSON.stringify({ outcome: 'released', targetKey, scope, ...(phase === undefined ? {} : { phase }) }));
}

// The observed footprint, taken from the same changed-file inventory the child registry and the
// recovery packets already define. Run by the pass that owns the worktree, so the driver never reads
// a diff of its own. It refuses a target the driver has not predicted yet: the prediction carries
// the lifecycle fields, and inventing them here would let a footprint claim clusters at a phase
// nobody had reached.
function runFootprintRefresh(argv: readonly string[], controlRoot: string, worktreePath: string): void {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  if (rest.length !== 0) throw new Error(`refresh takes a target only\n${FOOTPRINT_USAGE}`);
  const existing = readImplementationFootprint({ controlRoot, targetKey });
  if (existing === undefined)
    throw new Error(`No implementation footprint is recorded for ${targetKey}\n${FOOTPRINT_USAGE}`);
  const changed = observeChangedFiles({ worktreePath, effects: nodeRecoveryEvidenceEffects }).map(
    (digest) => digest.path
  );
  console.log(
    JSON.stringify(
      writeImplementationFootprint({
        controlRoot,
        footprint: implementationFootprint({
          ...existing,
          origin: 'worktree-diff',
          paths: deriveDiffFootprint(changed),
          recordedAt: new Date().toISOString()
        })
      })
    )
  );
}

function runFootprintClear(argv: readonly string[], controlRoot: string): void {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  if (rest.length !== 0) throw new Error(`clear takes a target only\n${FOOTPRINT_USAGE}`);
  console.log(JSON.stringify(clearImplementationFootprint({ controlRoot, targetKey })));
}

function runFootprintShow(argv: readonly string[], controlRoot: string): void {
  const { targetKey, rest } = parseTaskRecoveryTarget(argv);
  if (rest.length !== 0) throw new Error(`show takes a target only\n${FOOTPRINT_USAGE}`);
  const footprint = readImplementationFootprint({ controlRoot, targetKey });
  console.log(JSON.stringify(footprint === undefined ? { outcome: 'absent', targetKey } : footprint));
}

// One call for the whole board: a row per live footprint, naming who holds which clusters and which
// guarded passes are waiting behind whom. Per-target `show` still answers for one issue.
function runFootprintBoard(argv: readonly string[], controlRoot: string): void {
  if (argv.length !== 0)
    throw new Error(`board takes no target
${FOOTPRINT_USAGE}`);
  console.log(JSON.stringify({ outcome: 'board', rows: renderWipBoard(listImplementationFootprints(controlRoot)) }));
}

function runFootprintCli(argv: readonly string[], execRoot: string): Promise<number> {
  return Promise.resolve().then(() => {
    const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
    const [verb, ...args] = argv;
    if (verb === 'board') runFootprintBoard(args, controlRoot);
    else if (verb === 'refresh') runFootprintRefresh(args, controlRoot, execRoot);
    else if (verb === 'release') runFootprintRelease(args, controlRoot);
    else if (verb === 'revoke') runFootprintRevoke(args, controlRoot);
    else if (verb === 'clear') runFootprintClear(args, controlRoot);
    else if (verb === 'show') runFootprintShow(args, controlRoot);
    else throw new Error(FOOTPRINT_USAGE);
    return 0;
  });
}

async function runUsageReportCli(argv: readonly string[], execRoot: string): Promise<number> {
  console.log(JSON.stringify(await reportActionTelemetry({ execRoot, ...parseUsageReportArgs(argv) })));
  return 0;
}

const CLI_HANDLERS: Readonly<Record<string, CliHandler>> = {
  watch: runWatchCli,
  [WATCH_WORKER_VERB]: runWatchWorkerCli,
  wake: runWakeCli,
  'adopt-release': runAdoptReleaseCli,
  'pair-bind': runPairBindCli,
  'park-unpark': runParkUnparkCli,
  'usage-report': runUsageReportCli,
  'child-registry': runChildRegistryCli,
  'block-cap': runBlockCapCli,
  footprint: runFootprintCli,
  'merge-collisions': runMergeCollisionsCli,
  'cost-reconcile': runCostReconcileCli,
  question: runQuestionCli
};

export async function runCli(argv = process.argv.slice(2), execRoot = process.cwd()): Promise<number> {
  if (argv.length === 1 && argv[0] === '--help') {
    console.log(renderHelp());
    return 0;
  }
  if (argv.length === 1 && argv[0] === '--self-test') {
    const { runSelfTest } = await import('./self-test-entry');
    // A test that awaits a promise resolved only by unref'd or absent handles drains the event
    // loop and exits 0 mid-suite; the exit guard turns that silent truncation into a failure.
    let selfTestCompleted = false;
    process.on('exit', (code) => {
      if (!selfTestCompleted && code === 0) {
        console.error('pair-orchestrator --self-test: event loop drained before the suite completed');
        process.exitCode = 1;
      }
    });
    await runSelfTest();
    selfTestCompleted = true;
    return 0;
  }
  const handler = CLI_HANDLERS[argv[0]];
  installFatalEvidenceHooksForVerb(argv[0], path.resolve(execRoot));
  if (handler !== undefined) return handler(argv.slice(1), path.resolve(execRoot));
  throw new Error(
    'Usage: pair-orchestrator.ts watch [--once] --pause-file <path> | wake --pause-file <path> | adopt-release --pane <id> | pair-bind --pane <id> [target] [--allow-live-driver] | park-unpark --pane <id> | usage-report [--since <date>] [--group-by <fields>] | child-registry <decide|record|clear> <target> [semantic-step] [flags] | block-cap <release|revoke> <target> [--scope once|phase|standing] | footprint <refresh|release|revoke|clear|show> <target> | footprint board | merge-collisions <target> | cost-reconcile <target> | question open --pane <id> --question <id> | question close --pane <id> | --self-test | --help'
  );
}
