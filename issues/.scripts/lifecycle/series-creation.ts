#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { normalizeRepoPath } from './run-status-protocol';
import { DEFAULT_ISSUE_POSTURE, issuePostureYamlFields } from './creation-gate-policy';
import { parseSeriesState, readConfig, seriesDir, seriesStateToYamlMap, writeYaml } from './config-state-codec';
import { assert } from './repository-discovery';
import { openingRunStatusToken, resolveIssuePhaseDepth, writeRunStatusNextStep } from './run-status-transitions';

// Series creation lives outside repository-discovery because it writes each leaf's opening
// run-status through writeRunStatusNextStep, which repository-discovery cannot import without a
// cycle: run-status-transitions and its stores all import repository-discovery. The materialization
// contract guarantees SERIES.md and every physical leaf root exist before this runs, so the leaf
// locators resolve. Without the opening run-status a materialized leaf is unadoptable — adoption
// refuses run-status-absent targets and the resolve bootstrap never fires for them.
export function createSeriesState(
  execRoot: string,
  series: string,
  leaves: string[],
  ...options: [created: string, seedPath?: string]
): void {
  const [created, seedPath] = options;
  const config = readConfig(execRoot);
  const seriesRoot = normalizeRepoPath(seriesDir(config, series));
  const stateFilePath = path.join(execRoot, seriesRoot, 'state.yaml');
  if (fs.existsSync(stateFilePath))
    throw new Error(
      `Refusing to overwrite existing series state ${normalizeRepoPath(path.relative(execRoot, stateFilePath))}`
    );
  fs.mkdirSync(path.dirname(stateFilePath), { recursive: true });
  writeYaml(
    stateFilePath,
    seriesStateToYamlMap({
      series,
      created,
      ...(seedPath === undefined ? {} : { seed_path: seedPath }),
      leaves: Object.fromEntries(
        leaves.map((leaf) => [leaf, { phase: 'P-draft', created, ...issuePostureYamlFields(DEFAULT_ISSUE_POSTURE) }])
      )
    })
  );
  const written = parseSeriesState(
    fs.readFileSync(stateFilePath, 'utf8'),
    normalizeRepoPath(path.relative(execRoot, stateFilePath))
  );
  assert(
    written.series === series &&
      written.seed_path === seedPath &&
      Object.keys(written.leaves).join('\n') === leaves.join('\n') &&
      Object.values(written.leaves).every(
        (leafState) =>
          leafState.inspector_2 === DEFAULT_ISSUE_POSTURE.inspector_2 &&
          leafState.merge_hold === DEFAULT_ISSUE_POSTURE.merge_hold
      ),
    `Series state write drifted for ${series}`
  );
  const nextStep = openingRunStatusToken(resolveIssuePhaseDepth(config, undefined));
  for (const leaf of leaves) {
    writeRunStatusNextStep({ execRoot, locator: { target: 'series', series, leaf }, nextStep });
  }
}
