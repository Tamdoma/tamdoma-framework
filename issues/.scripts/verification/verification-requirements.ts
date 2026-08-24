#!/usr/bin/env bun

import type { VerificationEntry, VerificationRequirement, VerificationTier } from './verification-model';
import { assertVerificationCoverage, verificationEntryIdentity } from './verification-model';

// What this issue owes, stated once and small. Obligations used to be derived from stored history —
// which only grows and can go wholly stale at once — so the reproduction list inherited both
// properties and nothing bounded it. A requirement set inverts that: obligations are
// `requirements - fresh passing certificates`, bounded by the requirement count no matter how many
// runs the ledger has seen. Pure: no filesystem, no process, no clock.

export const VERIFICATION_REQUIREMENT_ID_PREFIX = 'R-';

// The one verb that accepts a store written under an older protocol. Named here so the boundary
// refusal and the CLI cannot drift apart on what a reader is told to run.
export const VERIFICATION_RESET_VERB = 'verification.ts reset';

const REQUIREMENT_ID_PATTERN = /^R-(\d{2,})$/;

// The full gate is not registered by anyone: it is the one requirement every issue owes, so it is
// constructed here and cannot be retired, renamed, or forgotten by a pass that never called
// `require`. Its id is reserved below every assignable id.
export const FULL_GATE_REQUIREMENT_ID = 'R-00';

// The shipped repository-wide gate. The string is what `status` tells a consumer to run while the
// requirement is open at critical scope; it is never parsed, and a certificate matches this
// requirement by tier rather than by command, because exactly one full-tier requirement exists. A
// host whose gate command differs therefore satisfies the same requirement by recording its own
// full-tier run — which is the merge gate's unchanged meaning, one fresh passing full-tier result.
export const FULL_GATE_COMMAND = 'bun run quality';

export const FULL_GATE_CWD = 'issues/.scripts';

export const FULL_GATE_REQUIREMENT: VerificationRequirement = {
  id: FULL_GATE_REQUIREMENT_ID,
  command: FULL_GATE_COMMAND,
  cwd: FULL_GATE_CWD,
  tier: 'full',
  source: 'full-gate',
  coveredPaths: []
};

export function isFullGateRequirement(requirement: VerificationRequirement): boolean {
  return requirement.source === 'full-gate';
}

// The operator's tiered gate (directive 2026-08-23): what R-00 tells a consumer to run is decided by
// the surfaces the revision touched, so an isolated change stops owing the whole repository suite.
// An ordinary change owes the diff-scoped gate; a change touching a protected surface adds the
// architecture verdict on top of it; a change touching the payload surface or the lifecycle package
// owes the full gate, because payload parity only runs there. Coverage is moved off the universal
// critical path, never lost: the full gate still runs nightly and before a lifecycle package
// release, a full-tier record of the stronger command always satisfies R-00, and every registered
// plan or risk requirement is untouched by the scope.
export const GATE_SCOPES = ['ordinary', 'protected', 'critical'] as const;

export type GateScope = (typeof GATE_SCOPES)[number];

// The protected surfaces: lifecycle reducer, run-status, verification, merge, the Herdr adapter,
// and the shared script modules — everything under the framework's script tree plus the Herdr
// plugin. Stated against the standard layout; a host that relocated its scripts directory
// classifies those surfaces as ordinary and owes its own declaration.
export const PROTECTED_GATE_PATHS: readonly string[] = ['issues/.scripts/', 'herdr/'];

// The payload surface and the lifecycle package: the shipped skills tree (including the payload
// mirror of the scripts), the gate's own definition, and the dependency manifest every command
// resolves against. A directory entry ends with `/` and claims its subtree; a file entry matches
// exactly.
export const CRITICAL_GATE_PATHS: readonly string[] = [
  'skills/',
  'issues/.scripts/quality.ts',
  'issues/.scripts/quality/',
  'issues/.scripts/package.json'
];

export const ORDINARY_GATE_COMMAND = 'bun run quality:maintainer:diff';

export const PROTECTED_GATE_COMMAND = 'bun run quality:protected';

const GATE_COMMANDS: Readonly<Record<GateScope, string>> = {
  ordinary: ORDINARY_GATE_COMMAND,
  protected: PROTECTED_GATE_COMMAND,
  critical: FULL_GATE_COMMAND
};

function touchesDeclaredSurface(declared: readonly string[], changedPath: string): boolean {
  return declared.some((prefix) => (prefix.endsWith('/') ? changedPath.startsWith(prefix) : changedPath === prefix));
}

export function gateScopeFor(changedPaths: readonly string[]): GateScope {
  if (changedPaths.some((changedPath) => touchesDeclaredSurface(CRITICAL_GATE_PATHS, changedPath))) return 'critical';
  if (changedPaths.some((changedPath) => touchesDeclaredSurface(PROTECTED_GATE_PATHS, changedPath))) return 'protected';
  return 'ordinary';
}

// R-00 at the scope this revision owes. Identity, tier, and source never vary — a certificate
// answers the requirement by tier, so a scope change between record and read costs nothing a
// revision write would not already have staled.
export function fullGateRequirementFor(changedPaths: readonly string[]): VerificationRequirement {
  return { ...FULL_GATE_REQUIREMENT, command: GATE_COMMANDS[gateScopeFor(changedPaths)] };
}

// Commands whose execution contains the full gate as a step. `quality:maintainer` delegates to the
// maintainer-gate runner whose chain runs `quality` first, so a passing maintainer run is a passing
// gate run and forcing a separate full suite after it bought wall-clock and nothing else. A run of
// one of these is recorded at the tier it actually reached — `full` — rather than matched sideways,
// which keeps the merge gate, the repeat guard, and the codec's full-tier invariant all reading the
// one unchanged fact. The list is closed and the requirements self-test reads `package.json` to prove
// each entry still starts with the gate command, so a script edit that stops containing it fails the
// suite instead of quietly keeping the exemption.
export const FULL_GATE_CONTAINING_COMMANDS: readonly string[] = ['bun run quality:maintainer'];

export function containsFullGate(command: string): boolean {
  return command === FULL_GATE_COMMAND || FULL_GATE_CONTAINING_COMMANDS.includes(command);
}

// A covered path that names a directory near the repository root claims a surface no single command
// exercises, and `affected`-tier invalidation collapses into "any edit stales everything" — the
// mechanism that made proportional invalidation nominal. A prefix naming a file, or a directory at
// least three segments deep, is narrow enough for the delta to mean something. Flagged, never
// refused: a plan that genuinely covers a whole tree should say so and be seen doing it.
const PROPORTIONAL_COVERAGE_SEGMENTS = 3;

const NAMES_FILE = /[^./]\.[^./]+$/;

export function directoryScaleCoveredPaths(coveredPaths: readonly string[]): readonly string[] {
  return coveredPaths.filter((coveredPath) => {
    const segments = coveredPath.split('/').filter((segment) => segment.length !== 0);
    const last = segments.at(-1);
    return last !== undefined && !NAMES_FILE.test(last) && segments.length < PROPORTIONAL_COVERAGE_SEGMENTS;
  });
}

// The requirement set a consumer reasons about: the implicit gate at the revision's scope first,
// then whatever the plan registered. Stored requirements never carry a `full-gate` source, so the
// implicit one can never be shadowed.
export function verificationRequirements(
  stored: readonly VerificationRequirement[],
  changedPaths: readonly string[]
): readonly VerificationRequirement[] {
  return [fullGateRequirementFor(changedPaths), ...stored];
}

export function nextVerificationRequirementId(stored: readonly VerificationRequirement[]): string {
  const highest = stored.reduce((carry, requirement) => {
    const match = REQUIREMENT_ID_PATTERN.exec(requirement.id);
    return match === null ? carry : Math.max(carry, Number(match[1]));
  }, 0);
  return `${VERIFICATION_REQUIREMENT_ID_PREFIX}${String(highest + 1).padStart(2, '0')}`;
}

export function assertVerificationRequirementId(id: string): string {
  if (!REQUIREMENT_ID_PATTERN.test(id))
    throw new Error(`Verification requirement id ${JSON.stringify(id)} is malformed`);
  return id;
}

export interface VerificationRequirementDraft {
  command: string;
  cwd: string;
  tier: VerificationTier;
  source: 'plan' | 'risk';
  coveredPaths: readonly string[];
  riskCritical?: boolean;
}

// Registration is idempotent on the identity a certificate is keyed by, so re-registering one
// plan command never opens a second obligation for the same run.
export function registerVerificationRequirement(request: {
  stored: readonly VerificationRequirement[];
  draft: VerificationRequirementDraft;
}): { requirements: readonly VerificationRequirement[]; requirement: VerificationRequirement } {
  assertVerificationCoverage(request.draft);
  const identity = verificationEntryIdentity(request.draft);
  const prior = request.stored.find((candidate) => verificationEntryIdentity(candidate) === identity);
  const requirement: VerificationRequirement = {
    id: prior === undefined ? nextVerificationRequirementId(request.stored) : prior.id,
    ...request.draft
  };
  return {
    requirements:
      prior === undefined
        ? [...request.stored, requirement]
        : request.stored.map((candidate) => (candidate.id === requirement.id ? requirement : candidate)),
    requirement
  };
}

// Requirements are never auto-deleted: a dropped plan requirement stops being owed only when
// somebody says so by name, and the retirement is recorded in the audit sidecar.
export function retireVerificationRequirement(request: { stored: readonly VerificationRequirement[]; id: string }): {
  requirements: readonly VerificationRequirement[];
  requirement: VerificationRequirement;
} {
  if (request.id === FULL_GATE_REQUIREMENT_ID)
    throw new Error(`The full-gate requirement ${FULL_GATE_REQUIREMENT_ID} is implicit and cannot be retired`);
  const requirement = request.stored.find((candidate) => candidate.id === request.id);
  if (requirement === undefined)
    throw new Error(
      `Verification requirement ${JSON.stringify(request.id)} is not registered; registered ids are ${JSON.stringify(request.stored.map((candidate) => candidate.id))}`
    );
  return { requirements: request.stored.filter((candidate) => candidate.id !== request.id), requirement };
}

export type VerificationRequirementMatch =
  | { kind: 'matched'; requirement: VerificationRequirement }
  | { kind: 'unmatched' }
  | { kind: 'ambiguous'; requirementIds: readonly string[] };

// Which requirement a run answers. A stated id wins; a full-tier run answers the full gate, because
// there is exactly one; otherwise an exact command match resolves it, and two requirements sharing
// one command string are an error rather than a guess. Tier is deliberately not part of the match:
// the requirement states the tier it asks for, the certificate states the tier that ran, and a
// reviewer who thinks the weaker run did not cover the requirement challenges its coverage. No
// normalization anywhere: a command string is compared byte for byte or not at all.
export function matchVerificationRequirement(request: {
  requirements: readonly VerificationRequirement[];
  command: string;
  tier: VerificationTier;
  statedId?: string;
}): VerificationRequirementMatch {
  if (request.tier === 'full') {
    if (request.statedId !== undefined && request.statedId !== FULL_GATE_REQUIREMENT_ID)
      throw new Error(
        `A full-tier verification run answers ${FULL_GATE_REQUIREMENT_ID}, not ${JSON.stringify(request.statedId)}`
      );
    return { kind: 'matched', requirement: FULL_GATE_REQUIREMENT };
  }
  if (request.statedId === FULL_GATE_REQUIREMENT_ID)
    throw new Error(`The full-gate requirement ${FULL_GATE_REQUIREMENT_ID} requires a full-tier verification run`);
  if (request.statedId !== undefined) {
    const stated = request.requirements.find((candidate) => candidate.id === request.statedId);
    if (stated === undefined)
      throw new Error(
        `Verification requirement ${JSON.stringify(request.statedId)} is not registered; registered ids are ${JSON.stringify(request.requirements.map((candidate) => candidate.id))}`
      );
    return { kind: 'matched', requirement: stated };
  }
  const byCommand = request.requirements.filter(
    (candidate) => candidate.source !== 'full-gate' && candidate.command === request.command
  );
  if (byCommand.length === 1) return { kind: 'matched', requirement: byCommand[0] };
  if (byCommand.length === 0) return { kind: 'unmatched' };
  return { kind: 'ambiguous', requirementIds: byCommand.map((candidate) => candidate.id) };
}

// The certificate standing for one requirement, or none. Certificates are keyed by their own
// identity and superseded in place, so at most one can name a requirement per identity; the newest
// completion wins when a requirement was answered by two different commands over its life.
export function certificateFor(request: {
  certificates: readonly VerificationEntry[];
  requirementId: string;
}): VerificationEntry | undefined {
  return request.certificates
    .filter((certificate) => certificate.requirementId === request.requirementId)
    .reduce<VerificationEntry | undefined>(
      (latest, certificate) =>
        latest === undefined || latest.completedAt <= certificate.completedAt ? certificate : latest,
      undefined
    );
}
