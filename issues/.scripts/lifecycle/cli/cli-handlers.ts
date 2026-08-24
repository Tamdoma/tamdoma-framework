#!/usr/bin/env bun

import * as path from 'path';
import { RUN_STATUS_SLOTS, isIssuePhase, normalizeRepoPath } from '../run-status-protocol';
import { issueDir, readConfig, seriesDir } from '../config-state-codec';
import type { RunStatusLocator } from '../repository-discovery';
import {
  artifactRootRepoPath,
  pauseFlagPath,
  readIssuePhase,
  readSeriesLeafPhase,
  requireSeriesLeafArtifact,
  resolveControlRoot,
  writeIssuePhase
} from '../repository-discovery';
import { parseDependsOnJson } from '../issue-state-fields-codec';
import { writeIssueDependencies } from '../issue-state-fields-store';
import { asRunStatusToken, resolveSlug } from '../run-status-boundaries';
import { resolveBootstrapIdentity } from '../bootstrap-identity';
import {
  asRunStatusMergeVerdict,
  asRunStatusRecordKey,
  asRunStatusRecordValue,
  asRunStatusSlot,
  readRunStatusByTargetRequest,
  resolveRunStatusTarget
} from '../run-status-store';
import { reconcileMergeTarget } from '../merge-status-reconciliation';
import {
  assertPhaseTransitionKeepsRunStatusDrivable,
  migrateAllRunStatuses,
  migrateRunStatus,
  reconcileRunStatusAfterPhaseTransition
} from '../run-status-migration';
import { writeRunStatusNextStep, writeRunStatusRecord } from '../run-status-transitions';
import { commitCheckpoint, openRunStatusBlock, writeRunStatusMergeVerdict } from '../run-status-blocks';
import {
  listActivePairTargets,
  preflightReady,
  preflightRunStatusBlock,
  resolveManagedWorktree,
  resolveRunStatusBlock,
  transitionSeriesLeaf
} from '../lifecycle-repository';
import {
  parsePacketRestoreInput,
  restoreAndVerifyPacketWorktree,
  snapshotPacketWorktree,
  type PacketRestoreInput
} from '../packet-worktree';
import { STATUS_RECORD_USAGE } from './cli-usage';
import type { ContextPacketPhaseFolder } from '../context-packet-model';
import { clearGroundingManifests, recordGroundingManifest } from '../grounding-manifest';
import { parseArtifactRecord, parseArtifactTarget } from '../artifact-registry-codec';
import { recordArtifact, retireArtifact } from '../artifact-registry-store';
import type { ArtifactTarget } from '../artifact-registry-model';
import { artifactTargetKey } from '../artifact-registry-model';
import {
  appendTokenLedgerChildRow,
  reportAllTokenLedgers,
  reportTokenLedgerTarget,
  rollUpTokenLedger
} from '../token-ledger-store';
import { parseTokenLedgerChildRowParams } from '../token-ledger-codec';
import { reportExecutionPackets } from '../execution-packet-store';
import { checkArtifactBudgets } from '../artifact-budget-store';
import { mergeDecisionsForTarget } from '../decisions-merge-store';
import type { CliContext, CliOutcome, TransitionCliContext } from './cli-interface';
import {
  ARTIFACT_USAGE,
  BUDGET_CHECK_USAGE,
  DECISIONS_MERGE_USAGE,
  DEPENDENCY_SET_USAGE,
  GROUNDING_MANIFEST_USAGE,
  LEDGER_CHILD_ADD_USAGE,
  PACKET_RESTORE_AND_VERIFY_USAGE,
  PACKET_SNAPSHOT_USAGE,
  PACKETS_USAGE,
  PAUSE_FLAG_PATH_USAGE,
  STATUS_MIGRATE_USAGE,
  STATUS_READ_USAGE,
  STATUS_RECONCILE_MERGE_USAGE,
  STATUS_VERDICT_USAGE,
  STATUS_WRITE_USAGE,
  TOKEN_REPORT_USAGE,
  TOKEN_ROLLUP_USAGE
} from './cli-interface';

export { runPassContextCli } from './pass-context-cli';

export const OPEN_BLOCK_USAGE =
  'Usage: lifecycle.ts open-block <slug> <json> OR lifecycle.ts open-block issue <slug> <json> OR lifecycle.ts open-block series <series> <leaf> <json>';

export const RESOLVE_BLOCK_USAGE =
  'Usage: lifecycle.ts resolve-block <slug> <json> OR lifecycle.ts resolve-block issue <slug> <json> OR lifecycle.ts resolve-block series <series> <leaf> <json>';

export const PREFLIGHT_BLOCK_USAGE =
  'Usage: lifecycle.ts preflight-block <slug> OR lifecycle.ts preflight-block issue <slug> OR lifecycle.ts preflight-block series <series> <leaf>';

export const PREFLIGHT_READY_USAGE =
  'Usage: lifecycle.ts preflight-ready <slug> OR lifecycle.ts preflight-ready issue <slug> OR lifecycle.ts preflight-ready series <series> <leaf>';

export const PAIR_TARGETS_USAGE = 'Usage: lifecycle.ts pair-targets';

export const UNHANDLED_CLI_OUTCOME: CliOutcome = { handled: false, exitCode: 0 };

export function handledCliOutcome(exitCode = 0): CliOutcome {
  return { handled: true, exitCode };
}

export function parseRunStatusLocatorWithTail(
  args: string[],
  tailLength: number,
  usage: string
): { locator: RunStatusLocator; tail: string[] } {
  if (args[0] === 'issue' && args.length === tailLength + 2)
    return { locator: { target: 'issue', slug: args[1] }, tail: args.slice(2) };
  if (args[0] === 'series' && args.length === tailLength + 3)
    return { locator: { target: 'series', series: args[1], leaf: args[2] }, tail: args.slice(3) };
  if (args.length === tailLength + 1) return { locator: { target: 'shorthand', slug: args[0] }, tail: args.slice(1) };
  throw new Error(usage);
}

// The arity `parseRunStatusLocatorWithTail` accepts, asked rather than attempted, so a verb with an
// optional tail can choose the longer form without catching the parser's refusal.
export function hasRunStatusLocatorWithTail(args: string[], tailLength: number): boolean {
  if (args[0] === 'issue') return args.length === tailLength + 2;
  if (args[0] === 'series') return args.length === tailLength + 3;
  return args.length === tailLength + 1;
}

export function runPhaseCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'phase') return UNHANDLED_CLI_OUTCOME;
  if (args[1] === 'issue') {
    if (args.length !== 3) throw new Error('Usage: lifecycle.ts phase issue <slug>');
    context.log(JSON.stringify(readIssuePhase(context.execRoot, args[2])));
    return handledCliOutcome();
  }
  if (args[1] === 'series') {
    if (args.length !== 4) throw new Error('Usage: lifecycle.ts phase series <series> <leaf>');
    context.log(JSON.stringify(readSeriesLeafPhase(context.execRoot, args[2], args[3])));
    return handledCliOutcome();
  }
  throw new Error('Usage: lifecycle.ts phase issue <slug> OR lifecycle.ts phase series <series> <leaf>');
}

export function runPauseFlagPathCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'pause-flag-path') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 2) throw new Error(PAUSE_FLAG_PATH_USAGE);
  const controlRoot = resolveControlRoot(context.execRoot, readConfig(context.execRoot));
  context.log(pauseFlagPath(path.resolve(args[1]), controlRoot));
  return handledCliOutcome();
}

export function runResolveCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'resolve') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 2) throw new Error('Usage: lifecycle.ts resolve <slug>');
  context.log(JSON.stringify(resolveSlug(context.execRoot, args[1])));
  return handledCliOutcome();
}

export function runResolveBootstrapCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'resolve-bootstrap') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 2) throw new Error('Usage: lifecycle.ts resolve-bootstrap <slug>');
  const config = readConfig(context.execRoot);
  const controlRoot = resolveControlRoot(context.execRoot, config);
  context.log(
    JSON.stringify(resolveBootstrapIdentity(context.execRoot, controlRoot, readConfig(controlRoot), args[1]))
  );
  return handledCliOutcome();
}

export function runPairTargetsCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'pair-targets') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 1) throw new Error(PAIR_TARGETS_USAGE);
  context.log(JSON.stringify(listActivePairTargets(context.execRoot)));
  return handledCliOutcome();
}

function parseArtifactArguments(args: string[]): { target: ArtifactTarget; artifactJson: string } {
  if (args[1] === 'issue' && args.length === 4)
    return { target: parseArtifactTarget({ target: 'issue', slug: args[2] }), artifactJson: args[3] };
  if (args[1] === 'series' && args.length === 5)
    return {
      target: parseArtifactTarget({ target: 'series', series: args[2], leaf: args[3] }),
      artifactJson: args[4]
    };
  throw new Error(ARTIFACT_USAGE);
}

export function runArtifactCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'record-artifact' && args[0] !== 'retire-artifact') return UNHANDLED_CLI_OUTCOME;
  const { target, artifactJson } = parseArtifactArguments(args);
  const artifact = parseArtifactRecord(JSON.parse(artifactJson) as unknown, 'artifact-json');
  const operation = args[0] === 'record-artifact' ? recordArtifact : retireArtifact;
  context.log(JSON.stringify(operation({ execRoot: context.execRoot, target, artifact })));
  return handledCliOutcome();
}

function groundingManifestPhaseFolder(value: string): ContextPacketPhaseFolder {
  if (value !== 'planning' && value !== 'implementation') throw new Error(GROUNDING_MANIFEST_USAGE);
  return value;
}

// Read-only against lifecycle truth: it observes the phase brief and the configured grounding docs
// and writes one operational record under `issues/run/`.
export function runGroundingManifestCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'grounding-manifest') return UNHANDLED_CLI_OUTCOME;
  const subcommand = args[1];
  if (subcommand !== 'record' && subcommand !== 'clear') throw new Error(GROUNDING_MANIFEST_USAGE);
  const { locator, tail } = parseRunStatusLocatorWithTail(
    args.slice(2),
    subcommand === 'record' ? 1 : 0,
    GROUNDING_MANIFEST_USAGE
  );
  const target = resolveRunStatusTarget({ execRoot: context.execRoot, locator });
  const targetKey = artifactTargetKey(target.resolved);
  if (subcommand === 'clear') {
    context.log(JSON.stringify(clearGroundingManifests({ controlRoot: target.controlRoot, targetKey })));
    return handledCliOutcome();
  }
  const phaseFolder = groundingManifestPhaseFolder(tail[0]);
  const result = recordGroundingManifest({
    controlRoot: target.controlRoot,
    targetKey,
    phaseFolder,
    planRepoPath: `${normalizeRepoPath(path.dirname(target.repoPath))}/${phaseFolder}/plan.md`,
    now: () => new Date().toISOString()
  });
  context.log(
    JSON.stringify({
      outcome: result.outcome,
      path: normalizeRepoPath(path.relative(target.controlRoot, result.filePath)),
      manifest: result.manifest
    })
  );
  return handledCliOutcome();
}

// Report-don't-fail: an overflow is a repair step, not a refusal, so the verb exits 0 whether or not
// a declaration accompanies it. Only an unresolvable target or a usage error throws.
export function runBudgetCheckCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'budget-check') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, BUDGET_CHECK_USAGE);
  context.log(JSON.stringify(checkArtifactBudgets({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

// The script half of the synthesis: agreed decision-table rows become `## Decisions` entries with no
// model output at all. Read-only — it renders to stdout, and the judge is what places the section.
export function runDecisionsMergeCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'decisions-merge') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, DECISIONS_MERGE_USAGE);
  context.log(mergeDecisionsForTarget({ execRoot: context.execRoot, locator }).markdown);
  return handledCliOutcome();
}

export function runTokenReportCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'token-report') return UNHANDLED_CLI_OUTCOME;
  if (args.length === 2 && args[1] === '--all') {
    context.log(JSON.stringify(reportAllTokenLedgers(context.execRoot)));
    return handledCliOutcome();
  }
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, TOKEN_REPORT_USAGE);
  context.log(JSON.stringify(reportTokenLedgerTarget({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

// The lane's entry read: what the plan's execution contract actually is, answered by the codec
// rather than by the session's reading of the markdown.
export function runPacketsCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'packets') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, PACKETS_USAGE);
  context.log(JSON.stringify(reportExecutionPackets({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

// The W7 lane's own write surface: the supervising session records one implementer child per packet
// through this verb, so the ledger is never hand-edited YAML.
export function runLedgerChildAddCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'ledger-child-add') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [params]
  } = parseRunStatusLocatorWithTail(args.slice(1), 1, LEDGER_CHILD_ADD_USAGE);
  context.log(
    JSON.stringify(
      appendTokenLedgerChildRow({
        execRoot: context.execRoot,
        locator,
        row: parseTokenLedgerChildRowParams(params, 'ledger-child-add.params')
      })
    )
  );
  return handledCliOutcome();
}

export function runDependencySetCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'dependency-set') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 4 || args[1] !== 'issue') throw new Error(DEPENDENCY_SET_USAGE);
  const dependencies = parseDependsOnJson(args[3], 'dependency-set.dependencies');
  writeIssueDependencies(context.execRoot, args[2], dependencies);
  context.log(JSON.stringify({ slug: args[2], depends_on: dependencies }));
  return handledCliOutcome();
}

export function resolvePacketWorktreeRoot(context: CliContext, locator: RunStatusLocator): string {
  const target = resolveRunStatusTarget({ execRoot: context.execRoot, locator });
  const config = readConfig(target.controlRoot);
  const worktree = resolveManagedWorktree(target.controlRoot, config, target.slug);
  if (worktree === undefined) throw new Error(`Expected managed worktree ${target.slug} for ${target.repoPath}`);
  return path.join(target.controlRoot, worktree.path);
}

function parsePacketRestoreParams(params: string): PacketRestoreInput {
  try {
    return parsePacketRestoreInput(params, 'packet-restore-and-verify.params');
  } catch (error) {
    if (error instanceof SyntaxError)
      throw new SyntaxError(`Expected packet-restore-and-verify.params to parse as JSON: ${error.message}`, {
        cause: error
      });
    throw error;
  }
}

export function runPacketSnapshotCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'packet-snapshot') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, PACKET_SNAPSHOT_USAGE);
  context.log(JSON.stringify(snapshotPacketWorktree(resolvePacketWorktreeRoot(context, locator))));
  return handledCliOutcome();
}

export function runPacketRestoreAndVerifyCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'packet-restore-and-verify') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [params]
  } = parseRunStatusLocatorWithTail(args.slice(1), 1, PACKET_RESTORE_AND_VERIFY_USAGE);
  const input = parsePacketRestoreParams(params);
  const result = restoreAndVerifyPacketWorktree(
    resolvePacketWorktreeRoot(context, locator),
    input.baseline,
    input.attempt
  );
  context.log(JSON.stringify(result));
  return handledCliOutcome(result.outcome === 'mismatch' ? 1 : 0);
}

export function runTokenRollUpCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'token-rollup') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, TOKEN_ROLLUP_USAGE);
  context.log(JSON.stringify(rollUpTokenLedger({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

export function runStatusReadCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'status-read') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, STATUS_READ_USAGE);
  const result = readRunStatusByTargetRequest({ execRoot: context.execRoot, locator }, true);
  context.log(JSON.stringify(result));
  return handledCliOutcome('statusState' in result ? 0 : 1);
}

export function runStatusMigrateCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'status-migrate') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, STATUS_MIGRATE_USAGE);
  const result = migrateRunStatus(resolveRunStatusTarget({ execRoot: context.execRoot, locator }));
  context.log(JSON.stringify(result));
  return handledCliOutcome('outcome' in result ? 0 : 1);
}

export function runStatusMigrateAllCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'status-migrate-all') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 1) throw new Error('Usage: lifecycle.ts status-migrate-all');
  context.log(JSON.stringify(migrateAllRunStatuses(context.execRoot)));
  return handledCliOutcome();
}

// The override must name the merged commit exactly: reconciliation records only a commit it has proven
// contained in HEAD, so an abbreviation or ref name would record an identity the state file cannot be
// audited against later.
export function parseMergeCandidateOverride(tail: string[]): string {
  const [flag, commit] = tail;
  if (flag !== '--candidate' || !/^[0-9a-f]{40}$/.test(commit)) throw new Error(STATUS_RECONCILE_MERGE_USAGE);
  return commit;
}

export function runReconcileMergeCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'reconcile-merge') return UNHANDLED_CLI_OUTCOME;
  const rest = args.slice(1);
  const overridden = hasRunStatusLocatorWithTail(rest, 2);
  const { locator, tail } = parseRunStatusLocatorWithTail(rest, overridden ? 2 : 0, STATUS_RECONCILE_MERGE_USAGE);
  const target = resolveRunStatusTarget({ execRoot: context.execRoot, locator });
  const override = overridden ? parseMergeCandidateOverride(tail) : undefined;
  context.log(JSON.stringify(reconcileMergeTarget(target, override)));
  return handledCliOutcome();
}

export function runStatusWriteCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'status-write') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [nextStepRaw]
  } = parseRunStatusLocatorWithTail(args.slice(1), 1, STATUS_WRITE_USAGE);
  context.log(
    JSON.stringify(
      writeRunStatusNextStep({
        execRoot: context.execRoot,
        locator,
        nextStep: asRunStatusToken(nextStepRaw, 'next-step')
      })
    )
  );
  return handledCliOutcome();
}

export function runStatusRecordCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'status-record') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [recordKeyRaw, recordValueRaw, nextStepRaw]
  } = parseRunStatusLocatorWithTail(args.slice(1), 3, STATUS_RECORD_USAGE);
  const recordKey = asRunStatusRecordKey(recordKeyRaw, 'record-key');
  context.log(
    JSON.stringify(
      writeRunStatusRecord({
        execRoot: context.execRoot,
        locator,
        recordKey,
        recordValue: asRunStatusRecordValue(recordKey, recordValueRaw, 'record-value'),
        nextStep: asRunStatusToken(nextStepRaw, 'next-step')
      })
    )
  );
  return handledCliOutcome();
}

export function runStatusVerdictCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'status-verdict') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [slotRaw, verdictRaw]
  } = parseRunStatusLocatorWithTail(args.slice(1), 2, STATUS_VERDICT_USAGE);
  if (!(RUN_STATUS_SLOTS as readonly string[]).includes(slotRaw)) throw new Error(STATUS_VERDICT_USAGE);
  context.log(
    JSON.stringify(
      writeRunStatusMergeVerdict({
        execRoot: context.execRoot,
        locator,
        slot: asRunStatusSlot(slotRaw, 'slot'),
        verdict: asRunStatusMergeVerdict(verdictRaw, 'verdict')
      })
    )
  );
  return handledCliOutcome();
}

export function runOpenBlockCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'open-block') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [params]
  } = parseRunStatusLocatorWithTail(args.slice(1), 1, OPEN_BLOCK_USAGE);
  context.log(JSON.stringify(openRunStatusBlock({ execRoot: context.execRoot, locator, params })));
  return handledCliOutcome();
}

export function runResolveBlockCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'resolve-block') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [params]
  } = parseRunStatusLocatorWithTail(args.slice(1), 1, RESOLVE_BLOCK_USAGE);
  context.log(JSON.stringify(resolveRunStatusBlock({ execRoot: context.execRoot, locator, params })));
  return handledCliOutcome();
}

export function runPreflightBlockCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'preflight-block') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, PREFLIGHT_BLOCK_USAGE);
  context.log(JSON.stringify(preflightRunStatusBlock({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

// The I-ready dispatch gate (P6 D3): blocked answers exit 1 the way packet-restore-and-verify
// answers mismatch, so a driver can gate the dispatch on the exit code alone.
export function runPreflightReadyCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'preflight-ready') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, PREFLIGHT_READY_USAGE);
  const report = preflightReady({ execRoot: context.execRoot, locator });
  context.log(JSON.stringify(report));
  return handledCliOutcome(report.verdict === 'clear' ? 0 : 1);
}

export function firstHandledCliOutcome(...outcomes: CliOutcome[]): CliOutcome {
  return outcomes.find((outcome) => outcome.handled) ?? UNHANDLED_CLI_OUTCOME;
}

export function runStatusCli(args: string[], context: CliContext): CliOutcome {
  return firstHandledCliOutcome(
    runStatusReadCli(args, context),
    runStatusMigrateCli(args, context),
    runStatusMigrateAllCli(args, context),
    runReconcileMergeCli(args, context),
    runStatusWriteCli(args, context),
    runStatusRecordCli(args, context),
    runStatusVerdictCli(args, context),
    runOpenBlockCli(args, context),
    runResolveBlockCli(args, context),
    runPreflightBlockCli(args, context),
    runPreflightReadyCli(args, context)
  );
}

export function runIssueTransitionCli(args: string[], transition: TransitionCliContext): CliOutcome {
  const message = parseMessage(args, 'Usage: lifecycle.ts transition issue <slug> <to-phase> --message <message>');
  if (args.length !== 6 || args[1] !== 'issue' || !isIssuePhase(args[3]))
    throw new Error('Usage: lifecycle.ts transition issue <slug> <to-phase> --message <message>');
  assertPhaseTransitionKeepsRunStatusDrivable(transition.controlRoot, { target: 'issue', slug: args[2] }, args[3]);
  writeIssuePhase(transition.controlRoot, args[2], args[3]);
  reconcileRunStatusAfterPhaseTransition(transition.controlRoot, { target: 'issue', slug: args[2] });
  commitCheckpoint(transition.controlRoot, [normalizeRepoPath(issueDir(transition.controlConfig, args[2]))], message);
  transition.context.log(`issues lifecycle: transitioned issue ${args[2]} -> ${args[3]}`);
  return handledCliOutcome();
}

export function runSeriesTransitionCli(args: string[], transition: TransitionCliContext): CliOutcome {
  const message = parseMessage(
    args,
    'Usage: lifecycle.ts transition series <series> <leaf> <to-phase> --message <message>'
  );
  if (args.length !== 7 || args[1] !== 'series' || !isIssuePhase(args[4]))
    throw new Error('Usage: lifecycle.ts transition series <series> <leaf> <to-phase> --message <message>');
  requireSeriesLeafArtifact(transition.controlRoot, transition.controlConfig, args[2], args[3]);
  assertPhaseTransitionKeepsRunStatusDrivable(
    transition.controlRoot,
    { target: 'series', series: args[2], leaf: args[3] },
    args[4]
  );
  transitionSeriesLeaf(transition.controlRoot, transition.controlConfig, args[2], args[3], args[4]);
  reconcileRunStatusAfterPhaseTransition(transition.controlRoot, { target: 'series', series: args[2], leaf: args[3] });
  const seriesStateRepoPath = normalizeRepoPath(path.join(seriesDir(transition.controlConfig, args[2]), 'state.yaml'));
  const leafArtifactRepoPath = requireSeriesLeafArtifact(
    transition.controlRoot,
    transition.controlConfig,
    args[2],
    args[3]
  ).repoPath;
  commitCheckpoint(
    transition.controlRoot,
    [artifactRootRepoPath(transition.controlRoot, leafArtifactRepoPath), seriesStateRepoPath],
    message
  );
  transition.context.log(`issues lifecycle: transitioned series ${args[2]}:${args[3]} -> ${args[4]}`);
  return handledCliOutcome();
}

export function parseMessage(args: string[], usage: string): string {
  const messageIndex = args.indexOf('--message');
  if (messageIndex === -1 || messageIndex + 1 >= args.length || messageIndex + 2 !== args.length) {
    throw new Error(usage);
  }
  return args[messageIndex + 1];
}
