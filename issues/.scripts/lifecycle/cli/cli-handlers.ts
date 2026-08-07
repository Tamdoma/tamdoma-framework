#!/usr/bin/env bun

import * as path from 'path';
import { RUN_STATUS_SLOTS, isIssuePhase, normalizeRepoPath } from '../run-status-protocol';
import { issueDir, readConfig, seriesDir } from '../config-state-codec';
import type { RunStatusLocator } from '../repository-discovery';
import {
  readIssuePhase,
  readSeriesLeafPhase,
  resolveSeriesLeafArtifact,
  writeIssuePhase
} from '../repository-discovery';
import { asRunStatusToken, resolveSlug } from '../run-status-boundaries';
import {
  artifactRootRepoPath,
  asRunStatusMergeVerdict,
  asRunStatusRecordKey,
  asRunStatusRecordValue,
  asRunStatusSlot,
  readRunStatusByTargetRequest,
  resolveRunStatusTarget
} from '../run-status-store';
import { reconcileMergeTarget } from '../merge-status-reconciliation';
import {
  migrateAllRunStatuses,
  migrateRunStatus,
  reconcileRunStatusAfterPhaseTransition,
  writeRunStatusNextStep,
  writeRunStatusRecord
} from '../run-status-transitions';
import { commitCheckpoint, openRunStatusBlock, writeRunStatusMergeVerdict } from '../run-status-blocks';
import {
  advanceSeriesLeafForApproval,
  listActivePairTargets,
  resolveRunStatusBlock,
  transitionSeriesLeaf
} from '../lifecycle-repository';
import { STATUS_RECORD_USAGE } from './cli-usage';
import { parseArtifactRecord, parseArtifactTarget } from '../artifact-registry-codec';
import { recordArtifact, retireArtifact } from '../artifact-registry-store';
import type { ArtifactTarget } from '../artifact-registry-model';
import type { CliContext, CliOutcome, TransitionCliContext } from './cli-interface';
import {
  ARTIFACT_USAGE,
  STATUS_MIGRATE_USAGE,
  STATUS_READ_USAGE,
  STATUS_RECONCILE_MERGE_USAGE,
  STATUS_VERDICT_USAGE,
  STATUS_WRITE_USAGE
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
