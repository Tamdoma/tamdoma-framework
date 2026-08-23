#!/usr/bin/env bun

// The bounce cap's filing surface (O1): after `REVIEW_BOUNCE_CAP` completed broad-review rounds, a
// non-blocking finding stops holding the merge and is filed as a portable seed report instead. The
// verb is mechanical — the reviewer supplies the classified finding, the verb enforces the cap, the
// seed shape (`seed-issue/SKILL.md` `## Report Structure`), and the source-issue attribution — and it
// writes the state-free report only: no folder, no `state.yaml`, no commit, exactly like hand-filed
// intake.

import * as fs from 'fs';
import * as path from 'path';
import { artifactTargetKey } from '../artifact-registry-model';
import { activeIssuesRoot, readConfig } from '../config-state-codec';
import { ISSUE_SLUG_PATTERN } from '../issue-state-fields-codec';
import type { RunStatusTarget } from '../repository-discovery';
import { asString, assertExactKeys, loadYamlMap, normalizeRepoPath } from '../run-status-protocol';
import { resolveRunStatusTarget } from '../run-status-store';
import type { CliContext, CliOutcome } from './cli-interface';
import { SEED_DEFERRED_USAGE } from './cli-interface';
import { handledCliOutcome, parseRunStatusLocatorWithTail, UNHANDLED_CLI_OUTCOME } from './cli-handlers';

// The O1 cap: completed broad-review rounds after which non-blocking findings defer instead of
// bouncing. Blocking classes (data loss/corruption, breaks-main, security) never defer; that
// classification is the reviewer's judgment under `check-issue/SKILL.md` `## Bounce Cap`.
export const REVIEW_BOUNCE_CAP = 2;

export interface DeferredSeedParams {
  seed_slug: string;
  observed: string;
  expected: string;
  // The reviewer's one-sentence non-blocking classification (D4), recorded in the seed's urgency.
  justification: string;
  where?: string;
  reproduction?: string;
  urgency?: string;
}

const DEFERRED_SEED_KEYS = ['seed_slug', 'observed', 'expected', 'justification', 'where', 'reproduction', 'urgency'];

export function parseDeferredSeedParams(params: string, field: string): DeferredSeedParams {
  const record = loadYamlMap(params, field);
  assertExactKeys(record, DEFERRED_SEED_KEYS, field);
  const seedSlug = asString(record.seed_slug, `${field}.seed_slug`);
  if (!ISSUE_SLUG_PATTERN.test(seedSlug))
    throw new Error(`Expected ${field}.seed_slug to be a kebab-case issue slug, got ${seedSlug}`);
  return {
    seed_slug: seedSlug,
    observed: asString(record.observed, `${field}.observed`),
    expected: asString(record.expected, `${field}.expected`),
    justification: asString(record.justification, `${field}.justification`),
    ...(record.where === undefined ? {} : { where: asString(record.where, `${field}.where`) }),
    ...(record.reproduction === undefined
      ? {}
      : { reproduction: asString(record.reproduction, `${field}.reproduction`) }),
    ...(record.urgency === undefined ? {} : { urgency: asString(record.urgency, `${field}.urgency`) })
  };
}

function assertDeferredSeedAllowed(target: RunStatusTarget, seedSlug: string): void {
  const rounds = target.resolved.review_rounds ?? 0;
  const refusal = { target: artifactTargetKey(target.resolved), phase: target.phase, reviewRounds: rounds, seedSlug };
  if (target.phase !== 'C-ready' && target.phase !== 'C-fix')
    throw new Error(`Deferred seed filing requires a check-phase source issue ${JSON.stringify(refusal)}`);
  if (rounds < REVIEW_BOUNCE_CAP)
    throw new Error(
      `Deferred seed filing requires the bounce cap (${REVIEW_BOUNCE_CAP} completed broad-review rounds) ${JSON.stringify(refusal)}`
    );
  if (seedSlug === target.slug)
    throw new Error(`Deferred seed slug must differ from the source issue ${JSON.stringify(refusal)}`);
}

export function renderDeferredSeed(params: DeferredSeedParams, sourceKey: string, reviewRounds: number): string {
  return [
    '# Seeded Issue',
    '',
    '## Observed Behavior',
    '',
    params.observed,
    '',
    '## Expected Behavior',
    '',
    params.expected,
    '',
    '## Where It Happened',
    '',
    params.where ?? `The check review of ${sourceKey}.`,
    '',
    `Deferred non-blocking finding from ${sourceKey} at broad-review round ${reviewRounds} (bounce cap).`,
    '',
    '## Reproduction Context',
    '',
    params.reproduction ??
      `The source issue's implementation/plan.md review addendum carries the full finding and its evidence.`,
    '',
    '## Urgency',
    '',
    `Non-blocking per the reviewing slot: ${params.justification}`,
    '',
    params.urgency ?? `Deferred by the bounce cap; does not block the source issue's merge.`,
    ''
  ].join('\n');
}

export function runSeedDeferredCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'seed-deferred') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [params]
  } = parseRunStatusLocatorWithTail(args.slice(1), 1, SEED_DEFERRED_USAGE);
  const request = parseDeferredSeedParams(params, 'seed-deferred.params');
  const target = resolveRunStatusTarget({ execRoot: context.execRoot, locator });
  assertDeferredSeedAllowed(target, request.seed_slug);
  const openRoot = activeIssuesRoot(readConfig(target.controlRoot));
  const seedRepoPath = normalizeRepoPath(path.join(openRoot, `${request.seed_slug}.md`));
  const collisions = [seedRepoPath, normalizeRepoPath(path.join(openRoot, request.seed_slug))];
  const occupied = collisions.find((repoPath) => fs.existsSync(path.join(target.controlRoot, repoPath)));
  if (occupied !== undefined)
    throw new Error(`Refusing to overwrite existing open-issue entry ${JSON.stringify({ occupied })}`);
  const sourceKey = artifactTargetKey(target.resolved);
  const reviewRounds = target.resolved.review_rounds ?? 0;
  fs.writeFileSync(
    path.join(target.controlRoot, seedRepoPath),
    renderDeferredSeed(request, sourceKey, reviewRounds),
    'utf8'
  );
  context.log(JSON.stringify({ seedPath: seedRepoPath, source: sourceKey, reviewRounds }));
  return handledCliOutcome();
}
