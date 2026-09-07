#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { IssuePhaseRead, IssuesConfig, SeriesLeafPhaseRead } from './lifecycle-model';
import { activeIssuesRoot, isMarkerSlug, issueDir, markerSlugToLeaf } from './config-state-codec';
import type { SlugCandidate } from './repository-discovery';
import { discoverSeriesStates, readIssuePhase, readSeriesLeafPhase } from './repository-discovery';
import { loadYamlMap, normalizeRepoPath } from './run-status-protocol';

export interface SlugIdentityCandidates {
  inputSlug: string;
  lookupSlug: string;
  standaloneStatePath: string;
  seriesRootMatch: boolean;
  lifecycle: readonly SlugCandidate[];
}

export type BootstrapIdentity =
  | { kind: 'lifecycle'; ref: IssuePhaseRead | SeriesLeafPhaseRead }
  | { kind: 'seed-only'; slug: string; seedPath: string };

export function discoverSlugIdentityCandidates(
  controlRoot: string,
  config: IssuesConfig,
  inputSlug: string
): SlugIdentityCandidates {
  const lookupSlug = isMarkerSlug(inputSlug) ? markerSlugToLeaf(inputSlug) : inputSlug;
  const standaloneStatePath = path.join(controlRoot, issueDir(config, lookupSlug, controlRoot), 'state.yaml');
  const seriesStates = discoverSeriesStates(controlRoot, config);
  const standaloneIsIssueShaped =
    fs.existsSync(standaloneStatePath) &&
    typeof loadYamlMap(
      fs.readFileSync(standaloneStatePath, 'utf8'),
      normalizeRepoPath(path.relative(controlRoot, standaloneStatePath))
    ).slug === 'string';
  return {
    inputSlug,
    lookupSlug,
    standaloneStatePath,
    seriesRootMatch: seriesStates.some((seriesState) => seriesState.series === lookupSlug),
    lifecycle: [
      ...(standaloneIsIssueShaped ? [{ target: 'issue', slug: lookupSlug } as const] : []),
      ...seriesStates
        .filter((seriesState) => seriesState.leaves[lookupSlug] !== undefined)
        .map((seriesState) => ({ target: 'series', series: seriesState.series, leaf: lookupSlug }) as const)
    ]
  };
}

export function renderSlugIdentityRefusal(
  controlRoot: string,
  config: IssuesConfig,
  candidates: SlugIdentityCandidates,
  count: number
): string {
  const inputNote = candidates.inputSlug === candidates.lookupSlug ? '' : ` (input ${candidates.inputSlug})`;
  if (count === 0) {
    // A series root is a consult container piloted by its own tab, never a pair lane: the generic
    // no-binding message names its state.yaml as a missing reference, which exists, so the driver's
    // reaped bench keeps releasing and re-refusing forever. The distinct message classifies as its
    // own terminal refusal instead.
    if (candidates.seriesRootMatch) {
      return `Series root ${candidates.lookupSlug}${inputNote} is a consult container, not a pair target`;
    }
    return `Expected ${candidates.lookupSlug}${inputNote} at ${normalizeRepoPath(path.relative(controlRoot, candidates.standaloneStatePath))} or as a leaf in a series state under ${normalizeRepoPath(activeIssuesRoot(config))}`;
  }
  const retryCommands = candidates.lifecycle
    .map((candidate) =>
      candidate.target === 'issue'
        ? `phase issue ${candidate.slug}`
        : `phase series ${candidate.series} ${candidate.leaf}`
    )
    .join(', ');
  return `Expected exactly one candidate for ${candidates.lookupSlug}${inputNote}, got ${count}; retry with ${retryCommands}`;
}

export function resolveLifecycleCandidate(
  execRoot: string,
  candidates: SlugIdentityCandidates
): IssuePhaseRead | SeriesLeafPhaseRead {
  const candidate = candidates.lifecycle[0];
  return candidate.target === 'issue'
    ? readIssuePhase(execRoot, candidate.slug)
    : readSeriesLeafPhase(execRoot, candidate.series, candidate.leaf);
}

export function resolveBootstrapIdentity(
  execRoot: string,
  controlRoot: string,
  config: IssuesConfig,
  inputSlug: string
): BootstrapIdentity {
  const candidates = discoverSlugIdentityCandidates(controlRoot, config, inputSlug);
  const seedPath = path.join(activeIssuesRoot(config), `${candidates.lookupSlug}.md`);
  const seedExists = fs.existsSync(path.join(controlRoot, seedPath));
  // A materialized series root with this slug proves the seed was consumed even when the import
  // pass skipped the `Archived:` stamp: counting the seed live here would classify the identity as
  // seed-only and re-dispatch the consumed import forever, so the series root outranks the missing
  // stamp and the identity falls through to the terminal series-root refusal instead.
  const seedUnconsumed =
    seedExists &&
    !candidates.seriesRootMatch &&
    !fs.readFileSync(path.join(controlRoot, seedPath), 'utf8').startsWith('Archived:');
  const count = candidates.lifecycle.length + (seedUnconsumed ? 1 : 0);
  if (count !== 1) throw new Error(renderSlugIdentityRefusal(controlRoot, config, candidates, count));
  return candidates.lifecycle.length === 1
    ? { kind: 'lifecycle', ref: resolveLifecycleCandidate(execRoot, candidates) }
    : { kind: 'seed-only', slug: candidates.lookupSlug, seedPath: normalizeRepoPath(seedPath) };
}
