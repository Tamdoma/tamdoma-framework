#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import { ISSUE_PHASES } from '../lifecycle';
import { type AuthorizationScope, asAuthorizationScope } from './authorization-scope';
import {
  BoundaryParseError,
  asArray,
  asBoolean,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  parseJson,
  required
} from './command-boundaries';
import type { DriverRunStatusToken, JsonValue } from './driver-model';
import { DRIVER_RUN_STATUS_TOKENS } from './driver-model';

// What one issue's implementation is about to touch, recorded before the touching starts so a second
// issue can see it. The pair driver derives it from the phase plan at implementation synthesis and
// the pass that owns the worktree refreshes it from the real changed-file inventory once execution
// begins. It carries locators only: no plan prose, no diff content.

export const IMPLEMENTATION_FOOTPRINT_PROTOCOL = 'implementation-footprint/v1' as const;

export const IMPLEMENTATION_FOOTPRINT_DIRECTORY = 'issues/run/implementation-footprint';

// `plan` is the predicted footprint; `worktree-diff` is the observed one. The observed footprint
// replaces the predicted one rather than merging with it — a plan surface nobody edited is not a
// contention surface, and keeping it would hold a cluster the issue never took.
export const IMPLEMENTATION_FOOTPRINT_ORIGINS = ['plan', 'worktree-diff'] as const;

export type ImplementationFootprintOrigin = (typeof IMPLEMENTATION_FOOTPRINT_ORIGINS)[number];

export interface ImplementationFootprint {
  protocol: typeof IMPLEMENTATION_FOOTPRINT_PROTOCOL;
  targetKey: string;
  origin: ImplementationFootprintOrigin;
  // The plan fingerprint the prediction was taken against, so a rewritten plan re-derives and an
  // unchanged one does not. `parseArtifactState` already computes it for every iteration.
  planFingerprint: string;
  phase: IssuePhase;
  nextStep: DriverRunStatusToken;
  // Whether the target's own reducer parked it. A parked issue is waiting on an operator, not
  // editing files, so it holds nothing — and the run-status token alone cannot say so: a block-driven
  // park sits at `block.resolve`, which is also the token a recovery dispatch spends.
  parked: boolean;
  clusters: readonly string[];
  paths: readonly string[];
  // Surfaces the plan named only to say it will not touch them. Recorded as the plan's own statement
  // of its bounds, for the operator forming a parallelism verdict; the queue decision reads the paths
  // both footprints actually name and never a declaration about them.
  separations: readonly string[];
  // Set by the operator release verb. It survives every later refresh, because an operator who
  // released a footprint has answered a question no derivation can re-open.
  released?: 'operator-override';
  // The scope the override was granted with. A record written before the scope vocabulary carries
  // none and reads as `standing`, which is exactly what an unscoped override already meant; a
  // `phase` override expires when the footprint leaves `releasePhase`.
  releaseScope?: AuthorizationScope;
  releasePhase?: IssuePhase;
  recordedAt: string;
}

const FOOTPRINT_KEYS: readonly string[] = [
  'protocol',
  'targetKey',
  'origin',
  'planFingerprint',
  'phase',
  'nextStep',
  'parked',
  'clusters',
  'paths',
  'separations',
  'released',
  'releaseScope',
  'releasePhase',
  'recordedAt'
];

export const IMPLEMENTATION_FOOTPRINT_RELEASES = ['operator-override'] as const;

// The shipped-script root, dropped from a cluster name so the vocabulary reads the way the plan
// states it (`pair-orchestrator`, `lifecycle.run-status-blocks`) rather than repeating a prefix
// every shipped module shares.
const SCRIPTS_PREFIX = 'issues/.scripts/';

// Per-issue working state, not a contention surface: two issues both holding their own lifecycle
// state and their own managed worktree conflict over neither.
const EXCLUDED_PREFIXES: readonly string[] = ['issues/open/', 'issues/run/', 'issues/worktrees/'];

// Append-only registries: every issue that adds a surface adds a row, and two issues adding two rows
// meet in a merge that resolves them both. They stay in the footprint, because what an issue touches
// is observed honestly, but they never form a queue edge — serializing the board on them buys a
// conflict resolution that the merge already does.
export const REGISTRY_DOC_PATHS: readonly string[] = [
  'docs/reference-index.md',
  'skills/issue-master/scripts/README.md'
];

// v1 records written before the payload mirror was untracked can still name its generated paths.
// New derivations never create those paths, but the codec must continue to read records already on disk.
const LEGACY_PAYLOAD_PREFIX = 'skills/init-issues/payload/';

export function normalizeFootprintPath(rawPath: string): string {
  return rawPath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
}

export function footprintPathExcluded(repoPath: string): boolean {
  return EXCLUDED_PREFIXES.some((prefix) => repoPath === prefix.slice(0, -1) || repoPath.startsWith(prefix));
}

// The stable capability cluster a surface belongs to: the module directory that holds it, named
// against the repository's own declared boundaries. `dependency-cruiser.config.cjs` states those
// boundaries per directory (`lifecycle`, `pair-orchestrator`, `merge-drain`, `issue-master`, `nudge`,
// `reap`), and a nested directory the repository chose to create is its own finer boundary. Nothing
// here reads a file name apart from stripping it, so adding a sibling never renames a neighbour's
// cluster.
export function capabilityCluster(repoPath: string): string {
  const normalized = normalizeFootprintPath(repoPath);
  const separator = normalized.lastIndexOf('/');
  if (separator === -1) return 'repository-root';
  const directory = normalized.slice(0, separator);
  const trimmed = directory.startsWith(SCRIPTS_PREFIX) ? directory.slice(SCRIPTS_PREFIX.length) : directory;
  return trimmed.length === 0 ? 'repository-root' : trimmed.split('/').join('.');
}

export function footprintClusters(paths: readonly string[]): readonly string[] {
  return [...new Set(paths.map(capabilityCluster))].sort();
}

// `plan.md` has no exact-heading contract — `authoring-reference.md` states its structure as prose,
// and the three live issues carry their target surfaces under three different headings in three
// different row grammars. So sections are matched the way `artifact-budget.ts` already matches plan
// headings: case-insensitively, on substance. A `###` sub-heading inherits its parent `##` heading,
// which is what makes `## Scope` / `### Production surfaces` and `## Concrete Target Surfaces` the
// same answer.
const TARGET_HEADING_PATTERN = /target surface|scope|deliverable/i;

const SEPARATION_HEADING_PATTERN = /non-?goal|out of scope|preservation-only|preserved/i;

// A repo-relative path anywhere in a row, backticked or bare, table cell or bullet. Existence in the
// control root is what makes a match a path rather than a prose fragment that happens to hold a
// slash, so the derivation takes an existence predicate rather than guessing from shape alone.
const PATH_CANDIDATE_PATTERN = /(?:^|[\s`(<[,'"|])((?:[A-Za-z0-9_.@-]+\/)+[A-Za-z0-9_.@-]+)/g;

interface PlanSection {
  heading: string;
  body: string;
}

export function planSections(markdown: string): readonly PlanSection[] {
  const sections: PlanSection[] = [];
  let parent = '';
  let heading = '';
  let body: string[] = [];
  const flush = (): void => {
    if (heading !== '') sections.push({ heading, body: body.join('\n') });
    body = [];
  };
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith('## ')) {
      flush();
      parent = line.slice(3).trim();
      heading = parent;
    } else if (line.startsWith('### ')) {
      flush();
      heading = `${parent} ${line.slice(4).trim()}`;
    } else body.push(line);
  }
  flush();
  return sections;
}

function sectionPaths(body: string): readonly string[] {
  return [...body.matchAll(PATH_CANDIDATE_PATTERN)].flatMap((match) => {
    const candidate = normalizeFootprintPath(match[1].replace(/[.,;:]+$/, ''));
    return footprintPathExcluded(candidate) ? [] : [candidate];
  });
}

export interface FootprintSurfaces {
  paths: readonly string[];
  separations: readonly string[];
}

// Everything path-shaped the plan names, before anything is confirmed to exist. Separated from the
// existence filter so a caller with only asynchronous filesystem access resolves one candidate list
// instead of interleaving reads with parsing.
export function planFootprintCandidates(planMarkdown: string): FootprintSurfaces {
  const sections = planSections(planMarkdown);
  const declared = new Set(
    sections
      .filter(
        (section) => TARGET_HEADING_PATTERN.test(section.heading) && !SEPARATION_HEADING_PATTERN.test(section.heading)
      )
      .flatMap((section) => sectionPaths(section.body))
  );
  const separations = sections
    .filter((section) => SEPARATION_HEADING_PATTERN.test(section.heading))
    .flatMap((section) => sectionPaths(section.body))
    .filter((candidate) => !declared.has(candidate));
  return {
    paths: [...declared].sort(),
    separations: [...new Set(separations)].sort()
  };
}

// The predicted footprint plus the surfaces the plan declared it would not touch. A path named in
// both a target section and a separation section is a target: a plan that says it will edit a file
// and elsewhere calls it preserved has not proven separation for it.
export function derivePlanFootprint(request: {
  candidates: FootprintSurfaces;
  pathExists: (repoPath: string) => boolean;
}): FootprintSurfaces {
  return {
    paths: request.candidates.paths.filter(request.pathExists),
    separations: request.candidates.separations.filter(request.pathExists)
  };
}

// The observed footprint. Changed paths arrive from the worktree inventory the child registry and
// the recovery packets already define, so the driver never reads a diff of its own.
export function deriveDiffFootprint(changedPaths: readonly string[]): readonly string[] {
  return [
    ...new Set(
      changedPaths
        .map(normalizeFootprintPath)
        .filter((candidate) => candidate.length > 0 && !footprintPathExcluded(candidate))
    )
  ].sort();
}

export function implementationFootprint(request: {
  targetKey: string;
  origin: ImplementationFootprintOrigin;
  planFingerprint: string;
  phase: IssuePhase;
  nextStep: DriverRunStatusToken;
  parked: boolean;
  paths: readonly string[];
  separations: readonly string[];
  released?: 'operator-override';
  releaseScope?: AuthorizationScope;
  releasePhase?: IssuePhase;
  recordedAt: string;
}): ImplementationFootprint {
  return {
    protocol: IMPLEMENTATION_FOOTPRINT_PROTOCOL,
    targetKey: request.targetKey,
    origin: request.origin,
    planFingerprint: request.planFingerprint,
    phase: request.phase,
    nextStep: request.nextStep,
    parked: request.parked,
    clusters: footprintClusters(request.paths),
    paths: [...request.paths].sort(),
    separations: [...request.separations].sort(),
    ...(request.released === undefined ? {} : { released: request.released }),
    ...(request.releaseScope === undefined ? {} : { releaseScope: request.releaseScope }),
    ...(request.releasePhase === undefined ? {} : { releasePhase: request.releasePhase }),
    recordedAt: request.recordedAt
  };
}

function textList(record: ReturnType<typeof asObject>, key: string, source: string): readonly string[] {
  const field = `${source}.${key}`;
  return asArray(required(record, key, source), field).map((entry, index) => asString(entry, `${field}[${index}]`));
}

function sameTextList(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((entry, index) => entry === right[index]);
}

function legacyFootprintClusters(paths: readonly string[]): readonly string[] {
  return footprintClusters(
    paths.map((repoPath) =>
      repoPath.startsWith(LEGACY_PAYLOAD_PREFIX) ? repoPath.slice(LEGACY_PAYLOAD_PREFIX.length) : repoPath
    )
  );
}

export function parseImplementationFootprint(raw: string, source: string): ImplementationFootprint {
  const record = asObject(parseJson(raw, source), source);
  assertExactKeys(record, FOOTPRINT_KEYS, source);
  const text = (key: string): string => asString(required(record, key, source), `${source}.${key}`);
  if (text('protocol') !== IMPLEMENTATION_FOOTPRINT_PROTOCOL)
    throw new BoundaryParseError('JSON', `${source}.protocol`, `expected ${IMPLEMENTATION_FOOTPRINT_PROTOCOL}`);
  const paths = textList(record, 'paths', source);
  const clusters = textList(record, 'clusters', source);
  const derived = footprintClusters(paths);
  const legacyDerived = legacyFootprintClusters(paths);
  if (!sameTextList(clusters, derived) && !sameTextList(clusters, legacyDerived))
    throw new BoundaryParseError('JSON', `${source}.clusters`, 'do not match the clusters its own paths derive');
  return {
    protocol: IMPLEMENTATION_FOOTPRINT_PROTOCOL,
    targetKey: text('targetKey'),
    origin: assertOneOf(text('origin'), IMPLEMENTATION_FOOTPRINT_ORIGINS, `${source}.origin`),
    planFingerprint: text('planFingerprint'),
    phase: assertOneOf(text('phase'), ISSUE_PHASES, `${source}.phase`),
    nextStep: assertOneOf(text('nextStep'), DRIVER_RUN_STATUS_TOKENS, `${source}.nextStep`),
    // Records written before the park exemption carry no `parked` key. They read as unparked, which
    // is what they meant: the field states a fact the writer did not yet observe, not a new protocol.
    parked: record.parked === undefined ? false : asBoolean(record.parked, `${source}.parked`),
    clusters,
    paths,
    separations: textList(record, 'separations', source),
    ...(record.released === undefined
      ? {}
      : { released: assertOneOf(text('released'), IMPLEMENTATION_FOOTPRINT_RELEASES, `${source}.released`) }),
    ...(record.releaseScope === undefined
      ? {}
      : { releaseScope: asAuthorizationScope(text('releaseScope'), `${source}.releaseScope`) }),
    ...(record.releasePhase === undefined
      ? {}
      : { releasePhase: assertOneOf(text('releasePhase'), ISSUE_PHASES, `${source}.releasePhase`) }),
    recordedAt: text('recordedAt')
  };
}

// Fixed key order, so a re-render of a parsed record is byte-identical to the file it came from and
// an unchanged derivation rewrites nothing.
export function renderImplementationFootprint(footprint: ImplementationFootprint): string {
  const ordered = FOOTPRINT_KEYS.flatMap((key): readonly (readonly [string, JsonValue])[] => {
    const value = footprint[key as keyof ImplementationFootprint];
    return value === undefined ? [] : [[key, value as JsonValue]];
  });
  return `${JSON.stringify(Object.fromEntries(ordered), null, 2)}\n`;
}
