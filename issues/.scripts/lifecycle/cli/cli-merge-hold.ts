import * as path from 'path';
import { asClosedString, normalizeRepoPath } from '../run-status-protocol';
import { ISSUE_MERGE_HOLDS } from '../lifecycle-model';
import { issueDir, readConfig, seriesDir } from '../config-state-codec';
import {
  artifactRootRepoPath,
  requireSeriesLeafArtifact,
  writeIssueMergeHold,
  writeSeriesLeafMergeHold
} from '../repository-discovery';
import { resolveRunStatusTarget } from '../run-status-store';
import { commitCheckpoint } from '../run-status-blocks';
import { MERGE_HOLD_USAGE, type CliContext, type CliOutcome } from './cli-interface';
import { UNHANDLED_CLI_OUTCOME, handledCliOutcome, parseRunStatusLocatorWithTail } from './cli-handlers';

export function runMergeHoldCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'merge-hold') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [mergeHoldRaw, messageFlag, reason]
  } = parseRunStatusLocatorWithTail(args.slice(1), 3, MERGE_HOLD_USAGE);
  if (messageFlag !== '--message') throw new Error(MERGE_HOLD_USAGE);
  const mergeHold = asClosedString(mergeHoldRaw, 'merge-hold.value', ISSUE_MERGE_HOLDS);
  const target = resolveRunStatusTarget({ execRoot: context.execRoot, locator });
  const controlConfig = readConfig(target.controlRoot);
  if (target.resolved.target === 'issue') {
    writeIssueMergeHold(target.controlRoot, target.resolved.slug, mergeHold);
    const stateRepoPath = normalizeRepoPath(
      path.join(issueDir(controlConfig, target.resolved.slug, target.controlRoot), 'state.yaml')
    );
    commitCheckpoint(target.controlRoot, [stateRepoPath], reason);
    context.log(`issues lifecycle: merge hold ${target.resolved.slug} -> ${mergeHold}`);
    return handledCliOutcome();
  }
  writeSeriesLeafMergeHold(target.controlRoot, target.resolved.series, target.resolved.leaf, mergeHold);
  const stateRepoPath = normalizeRepoPath(path.join(seriesDir(controlConfig, target.resolved.series), 'state.yaml'));
  const leafArtifactRepoPath = requireSeriesLeafArtifact(
    target.controlRoot,
    controlConfig,
    target.resolved.series,
    target.resolved.leaf
  ).repoPath;
  commitCheckpoint(
    target.controlRoot,
    [artifactRootRepoPath(target.controlRoot, leafArtifactRepoPath), stateRepoPath],
    reason
  );
  context.log(`issues lifecycle: merge hold ${target.resolved.series}:${target.resolved.leaf} -> ${mergeHold}`);
  return handledCliOutcome();
}
