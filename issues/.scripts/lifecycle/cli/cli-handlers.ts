#!/usr/bin/env bun

import * as path from 'path';
import { RUN_STATUS_SLOTS, isIssuePhase, normalizeRepoPath } from '../run-status-protocol';
import { issueDir, readConfig, seriesDir } from '../config-state-codec';
import type { RunStatusLocator } from '../repository-discovery';
import {
  artifactRootRepoPath,
  readIssuePhase,
  readSeriesLeafPhase,
  resolveSeriesLeafArtifact,
  writeIssuePhase
} from '../repository-discovery';
import { asRunStatusToken, resolveSlug } from '../run-status-boundaries';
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
  advanceSeriesLeafForApproval,
  listActivePairTargets,
  resolveRunStatusBlock,
  transitionSeriesLeaf
} from '../lifecycle-repository';
import { STATUS_RECORD_USAGE } from './cli-usage';
import { renderBoundedContextPacket } from '../context-packet-codec';
import type { ContextPacketPhaseFolder } from '../context-packet-model';
import type { ContextPacketRequest } from '../context-packet-repository';
import {
  asContextPacketStepKey,
  buildContextPacket,
  buildDeltaVerifierPacketForTarget,
  buildQaPacketForTarget,
  nextContextPacketStepKey
} from '../context-packet-repository';
import { renderDeltaVerifierDecision } from '../delta-verifier-packet';
import { renderQaPacket } from '../qa-packet';
import { clearGroundingManifests, recordGroundingManifest } from '../grounding-manifest';
import { parseArtifactRecord, parseArtifactTarget } from '../artifact-registry-codec';
import { recordArtifact, retireArtifact } from '../artifact-registry-store';
import type { ArtifactTarget } from '../artifact-registry-model';
import { artifactTargetKey } from '../artifact-registry-model';
import { reportAllTokenLedgers, reportTokenLedgerTarget, rollUpTokenLedger } from '../token-ledger-store';
import { checkArtifactBudgets } from '../artifact-budget-store';
import type { CliContext, CliOutcome, TransitionCliContext } from './cli-interface';
import {
  ARTIFACT_USAGE,
  BUDGET_CHECK_USAGE,
  DELTA_VERIFIER_PACKET_USAGE,
  GROUNDING_MANIFEST_USAGE,
  PASS_CONTEXT_USAGE,
  QA_PACKET_USAGE,
  STATUS_MIGRATE_USAGE,
  STATUS_READ_USAGE,
  STATUS_RECONCILE_MERGE_USAGE,
  STATUS_VERDICT_USAGE,
  STATUS_WRITE_USAGE,
  TOKEN_REPORT_USAGE,
  TOKEN_ROLLUP_USAGE
} from './cli-interface';

export const OPEN_BLOCK_USAGE =
  'Usage: lifecycle.ts open-block <slug> <json> OR lifecycle.ts open-block issue <slug> <json> OR lifecycle.ts open-block series <series> <leaf> <json>';

export const RESOLVE_BLOCK_USAGE =
  'Usage: lifecycle.ts resolve-block <slug> <json> OR lifecycle.ts resolve-block issue <slug> <json> OR lifecycle.ts resolve-block series <series> <leaf> <json>';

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
function hasRunStatusLocatorWithTail(args: string[], tailLength: number): boolean {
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

export function runResolveCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'resolve') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 2) throw new Error('Usage: lifecycle.ts resolve <slug>');
  context.log(JSON.stringify(resolveSlug(context.execRoot, args[1])));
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

// Read-only by construction: it resolves the target, reads artifacts and run status, and renders.
// Nothing on this path writes lifecycle state.
export function runPassContextCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'pass-context') return UNHANDLED_CLI_OUTCOME;
  // The step key is optional so one call is the whole bootstrap: omitted, it is the run status' own
  // successor.
  const request = passContextRequest(args.slice(1), context.execRoot);
  context.log(renderBoundedContextPacket(buildContextPacket(request)));
  return handledCliOutcome();
}

function passContextRequest(args: string[], execRoot: string): ContextPacketRequest {
  if (hasRunStatusLocatorWithTail(args, 1)) {
    const { locator, tail } = parseRunStatusLocatorWithTail(args, 1, PASS_CONTEXT_USAGE);
    return { execRoot, locator, stepKey: asContextPacketStepKey(tail[0], 'step-key') };
  }
  const { locator } = parseRunStatusLocatorWithTail(args, 0, PASS_CONTEXT_USAGE);
  return { execRoot, locator, stepKey: nextContextPacketStepKey({ execRoot, locator }) };
}

// The bounded-QA child's brief: the same generator the pass packet uses, reduced to what a reviewer
// of a finished diff may act on, so `implement-issue` hands one document instead of assembling the
// field list by hand.
export function runQaPacketCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'qa-packet') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, QA_PACKET_USAGE);
  context.log(renderQaPacket(buildQaPacketForTarget({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

// The repair pass's risk gate. It prints a brief only when a trigger fires; every other outcome is
// `parent-performs`, which is the ordinary C-fix and is not an error.
export function runDeltaVerifierPacketCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'delta-verifier-packet') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, DELTA_VERIFIER_PACKET_USAGE);
  context.log(renderDeltaVerifierDecision(buildDeltaVerifierPacketForTarget({ execRoot: context.execRoot, locator })));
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

export function runReconcileMergeCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'reconcile-merge') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, STATUS_RECONCILE_MERGE_USAGE);
  context.log(JSON.stringify(reconcileMergeTarget(resolveRunStatusTarget({ execRoot: context.execRoot, locator }))));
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
    runResolveBlockCli(args, context)
  );
}

export function runAdvanceCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'advance') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 4 || !isIssuePhase(args[3]))
    throw new Error('Usage: lifecycle.ts advance <series> <leaf> <to-phase>');
  advanceSeriesLeafForApproval(context.execRoot, readConfig(context.execRoot), args[1], args[2], args[3]);
  reconcileRunStatusAfterPhaseTransition(context.execRoot, { target: 'series', series: args[1], leaf: args[2] });
  context.log(`issues lifecycle: approved advance ${args[1]}:${args[2]} -> ${args[3]}`);
  return handledCliOutcome();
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
  assertPhaseTransitionKeepsRunStatusDrivable(
    transition.controlRoot,
    { target: 'series', series: args[2], leaf: args[3] },
    args[4]
  );
  transitionSeriesLeaf(transition.controlRoot, transition.controlConfig, args[2], args[3], args[4]);
  reconcileRunStatusAfterPhaseTransition(transition.controlRoot, { target: 'series', series: args[2], leaf: args[3] });
  const seriesStateRepoPath = normalizeRepoPath(path.join(seriesDir(transition.controlConfig, args[2]), 'state.yaml'));
  const leafArtifactRepoPath = resolveSeriesLeafArtifact(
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
