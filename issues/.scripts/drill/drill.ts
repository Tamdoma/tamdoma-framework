#!/usr/bin/env bun

import { createHash } from 'crypto';
import { runExecFileSync } from '../child-process';
import * as fs from 'fs';
import * as path from 'path';
import {
  activeIssuesRoot,
  artifactTargetKey,
  branchForSlug,
  parseIssueState,
  readConfig,
  normalizeRepoPath,
  type ArtifactTarget
} from '../lifecycle';
import { buildContextPacket } from '../lifecycle/context-packet-repository';
import { renderContextPacket } from '../lifecycle/context-packet-codec';
import { writeYaml } from '../lifecycle/config-state-codec';
import { resolveWithinWriteRoot } from '../lifecycle/write-root-guard';
import { createManagedWorktree } from '../create-worktree';
import { collectIssueRootSignals } from '../merged-issue-root-discovery';
import { compareMergeReplayProvenance, type MergeReplayProvenance } from '../merge-replay-provenance';
import { contentDigest, diffFingerprint, nodeRecoveryEvidenceEffects, observeBaseChangedFiles } from '../task-recovery';
import { recordVerificationEntry, verificationLedgerPath } from '../verification';
import { FULL_GATE_COMMAND, FULL_GATE_REQUIREMENT_ID } from '../verification/verification-requirements';
import type { VerificationRevision } from '../verification/verification-model';
import { nextDrillRunIdentity } from './drill-store';
import { type DrillManifest, type DrillMutationSite } from './drill-manifest-codec';
import type { DrillMutation } from './drill-model';
import { controlSource, mutateSource, selectEligiblePair } from './drill-mutations';
import { runDrillCli } from './drill-cli';
import { productionDrillEnrollment, requiredEnrollmentEnvironment, type DrillEnrollment } from './drill-enrollment';
import { defaultShadowGateExecutor } from './drill-gate';
import { writeManifest } from './drill-reduction';
import { ordinaryShadowCheckPlan, writeShadowFiles } from './drill-lifecycle';
import { cleanupFailedShadow } from './drill-cleanup';
import { reportDrills } from './drill-report';
import { runDrillSelfTest as runDrillSmokeSelfTest } from './drill-self-test-smoke';
export { manifestFor } from './drill-reduction';
export { checkActionsForShadow } from './drill-lifecycle';
export { reportDrills, type DrillReport } from './drill-report';
export { runDrillSelfTest } from './drill-self-test-smoke';
export type { DrillEnrollment, DrillEnrollmentRequest } from './drill-enrollment';

export const PACKET_CLUE_PATTERN =
  /(?:\bdrill\b|\bshadow\b|\breplay\b|\bprovenance\b|\bthermostat\b|\bmutation\b|\bdesigned[- ]control\b|\bbehavior-check\b|drill[- ](?:manifest|results|thermostat)|shadow[- ]full[- ]gate|patchSha256|worktree(?:Path|Branch)|verificationPath|recordId|inverted conditional|dropped error propagation|off-by-one boundary|deleted guard clause|swapped arguments)/i;
export class ShadowFullGateError extends Error {
  constructor(public readonly result: ShadowGateResult) {
    super(
      `Shadow full requirement failed ${JSON.stringify({
        command: result.command,
        cwd: result.cwd,
        exitCode: result.exitCode,
        output: result.output
      })}`
    );
  }
}

export interface ShadowGateResult {
  command: string;
  cwd: string;
  exitCode: number;
  output: string;
  startedAt: string;
  completedAt: string;
}

export type ShadowGateExecutor = (request: { command: string; cwd: string; worktreePath: string }) => ShadowGateResult;

export interface DrillRunOptions {
  gateExecutor?: ShadowGateExecutor;
  enrollment?: DrillEnrollment;
  failureInjector?: (stage: DrillFailureStage) => void;
}

export type DrillFailureStage =
  | 'state-write'
  | 'plan-write'
  | 'pair-write'
  | 'worktree-create'
  | 'worktree-reset'
  | 'replay-apply'
  | 'mutation'
  | 'gate'
  | 'certificate'
  | 'packet'
  | 'manifest';

export class ShadowCleanupError extends Error {
  constructor(
    public readonly original: Error,
    public readonly cleanupErrors: readonly Error[]
  ) {
    super(
      `Shadow cleanup failed after ${original.message}: ${JSON.stringify(cleanupErrors.map((error) => error.message))}`,
      { cause: original }
    );
    this.name = 'ShadowCleanupError';
  }
}

interface DrillRunResult {
  manifest: DrillManifest;
  packet: string;
  fullGate: { command: string; entryId: string; exitCode: number };
}

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function injectFailure(options: DrillRunOptions, stage: DrillFailureStage): void {
  options.failureInjector?.(stage);
}

function targetForSlug(slug: string): Extract<ArtifactTarget, { target: 'issue' }> {
  return { target: 'issue', slug };
}

function changedSourcePaths(worktreePath: string): readonly string[] {
  const tracked = runExecFileSync('git', ['-C', worktreePath, 'diff', '--name-only', '-z', 'HEAD'], {
    encoding: 'utf8'
  })
    .split('\0')
    .filter((entry) => entry.length > 0);
  const untracked = runExecFileSync('git', ['-C', worktreePath, 'ls-files', '-z', '--others', '--exclude-standard'], {
    encoding: 'utf8'
  })
    .split('\0')
    .filter((entry) => entry.length > 0);
  return [...new Set([...tracked, ...untracked])].sort((left, right) => left.localeCompare(right));
}

function firstChangedSite(before: string, after: string, repoPath: string): DrillMutationSite {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1;
  let beforeEnd = before.length;
  let afterEnd = after.length;
  while (beforeEnd > start && afterEnd > start && before[beforeEnd - 1] === after[afterEnd - 1]) {
    beforeEnd -= 1;
    afterEnd -= 1;
  }
  const startLine = before.slice(0, start).split(/\r?\n/).length;
  const changedAfter = after.slice(start, afterEnd);
  const changedLine = changedAfter.split(/\r?\n/)[0] ?? '';
  const endLine = startLine + Math.max(0, changedAfter.split(/\r?\n/).length - 1);
  return {
    path: normalizeRepoPath(repoPath),
    startLine,
    endLine: Math.max(startLine, endLine),
    fingerprint: createHash('sha256').update(`${changedLine}\n`).digest('hex')
  };
}
function applyOneMutation(worktreePath: string, repoPath: string, mutation: DrillMutation): DrillMutationSite {
  const filePath = resolveWithinWriteRoot(worktreePath, repoPath, 'drill-mutation');
  const source = fs.readFileSync(filePath, 'utf8');
  const mutated = mutateSource(source, mutation);
  fs.writeFileSync(filePath, mutated, 'utf8');
  return firstChangedSite(source, mutated, repoPath);
}

function applyControlMutation(worktreePath: string, mutation: DrillMutation): DrillMutationSite {
  const repoPath = 'src/fixture-control.ts';
  const source = controlSource();
  const mutated = mutateSource(source, mutation);
  const filePath = path.join(worktreePath, repoPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, mutated, 'utf8');
  return firstChangedSite(source, mutated, repoPath);
}

function opaquePlan(): string {
  return [
    '# Implementation Plan',
    '',
    '## Summary',
    '',
    'Validate the declared change at its affected boundary.',
    '',
    '## Deliverables',
    '',
    '- The declared behavior boundary.',
    '',
    '## Acceptance',
    '',
    '- Both inspectors independently assess the affected behavior.',
    '- The ordinary lifecycle check records each inspector result.',
    '- The implementation preserves the declared behavior.',
    ''
  ].join('\n');
}

function materializeState(controlRoot: string, slug: string): void {
  const config = readConfig(controlRoot);
  const issueRoot = path.join(controlRoot, activeIssuesRoot(config), slug);
  fs.mkdirSync(issueRoot, { recursive: true });
  writeYaml(path.join(issueRoot, 'state.yaml'), {
    slug,
    phase: 'C-ready',
    created: new Date().toISOString(),
    inspector_2: 'implementer',
    merge_hold: 'no',
    drill: true
  });
}

function resetWorktree(worktreePath: string, base: string): void {
  runExecFileSync('git', ['-C', worktreePath, 'reset', '--hard', base], { encoding: 'utf8' });
}

function applyReplayPatch(worktreePath: string, patch: Buffer): void {
  if (patch.length === 0) return;
  runExecFileSync('git', ['-C', worktreePath, 'apply', '--binary', '--whitespace=nowarn'], { input: patch });
}

export function runShadowFullGate(request: {
  controlRoot: string;
  slug: string;
  worktreePath: string;
  baseCommit: string;
  mutation: DrillMutation;
  executor?: ShadowGateExecutor;
}): ShadowGateResult {
  const config = readConfig(request.worktreePath);
  const statePath = path.join(request.worktreePath, activeIssuesRoot(config), request.slug, 'state.yaml');
  const state = parseIssueState(
    fs.readFileSync(statePath, 'utf8'),
    normalizeRepoPath(path.relative(request.worktreePath, statePath))
  );
  assert(
    state.phase === 'C-ready' && state.drill === true,
    `Full gate requires a typed C-ready target ${request.slug}`
  );
  const planPath = path.join(request.worktreePath, activeIssuesRoot(config), request.slug, 'implementation', 'plan.md');
  assert(fs.existsSync(planPath), `Full gate requires ${planPath}`);
  const changed = changedSourcePaths(request.worktreePath);
  assert(changed.length > 0, `Full gate requires a changed revision for ${request.slug}`);
  const cwd = path.resolve(request.worktreePath, config.scripts_dir);
  const result = (request.executor ?? defaultShadowGateExecutor)({
    command: FULL_GATE_COMMAND,
    cwd,
    worktreePath: request.worktreePath
  });
  if (result.exitCode !== 0) throw new ShadowFullGateError(result);
  return result;
}

function revisionForShadow(controlRoot: string, worktreePath: string, planPath: string): VerificationRevision {
  const observed = observeBaseChangedFiles({
    controlRoot,
    worktreePath,
    headCommit: nodeRecoveryEvidenceEffects.headCommit(worktreePath)
  });
  return {
    observedHead: nodeRecoveryEvidenceEffects.headCommit(worktreePath),
    diffFingerprint: diffFingerprint(observed.digests),
    planHash: contentDigest(fs.readFileSync(planPath)),
    changedFiles: observed.digests,
    planRequirementsChanged: false
  };
}

function shadowSlug(
  source: MergeReplayProvenance,
  mutation: DrillMutation,
  control: boolean,
  runIdentity: number
): string {
  const identity = createHash('sha256')
    .update(JSON.stringify({ source: source.recordId, mutation, control, runIdentity }))
    .digest('hex')
    .slice(0, 12);
  return `issue-${identity}-${runIdentity}`;
}

function sourceManifest(source: MergeReplayProvenance): DrillManifest['source'] {
  return {
    targetKey: artifactTargetKey(source.target),
    rootPath: source.rootPath,
    branch: source.source.branch,
    commit: source.source.commit,
    base: source.base,
    head: source.head,
    patchSha256: source.patch.sha256
  };
}

function recordShadowVerification(request: {
  controlRoot: string;
  targetKey: string;
  slug: string;
  worktreePath: string;
  gate: ShadowGateResult;
}): ReturnType<typeof recordVerificationEntry> {
  const planPath = path.join(
    request.worktreePath,
    activeIssuesRoot(readConfig(request.worktreePath)),
    request.slug,
    'implementation',
    'plan.md'
  );
  // Shadow runs answer the implicit full-gate requirement directly, so they intentionally have no resolution snapshot.
  return recordVerificationEntry({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    revision: revisionForShadow(request.controlRoot, request.worktreePath, planPath),
    draft: {
      command: request.gate.command,
      cwd: normalizeRepoPath(path.relative(request.worktreePath, request.gate.cwd)),
      tier: 'full',
      purpose: 'fresh repository full requirement',
      requirementId: FULL_GATE_REQUIREMENT_ID,
      checklistIds: [FULL_GATE_REQUIREMENT_ID],
      coveredPaths: [],
      startedAt: request.gate.startedAt,
      completedAt: request.gate.completedAt,
      exitCode: request.gate.exitCode,
      outputDigest: contentDigest(Buffer.from(request.gate.output, 'utf8'))
    },
    preservedOutput: request.gate.output
  });
}

function finishShadow(request: {
  controlRoot: string;
  slug: string;
  target: Extract<ArtifactTarget, { target: 'issue' }>;
  targetKey: string;
  selected: MergeReplayProvenance;
  mutation: DrillMutation;
  control: boolean;
  mutationSite: DrillMutationSite;
  worktreePath: string;
  worktreeBranch: string;
  options: DrillRunOptions;
}): DrillRunResult {
  injectFailure(request.options, 'gate');
  const gate = runShadowFullGate({
    controlRoot: request.controlRoot,
    slug: request.slug,
    worktreePath: request.worktreePath,
    baseCommit: request.selected.base,
    mutation: request.mutation,
    ...(request.options.gateExecutor === undefined ? {} : { executor: request.options.gateExecutor })
  });
  injectFailure(request.options, 'certificate');
  const verification = recordShadowVerification({
    controlRoot: request.controlRoot,
    targetKey: request.targetKey,
    slug: request.slug,
    worktreePath: request.worktreePath,
    gate
  });
  injectFailure(request.options, 'packet');
  const packet = renderContextPacket(
    buildContextPacket({ execRoot: request.controlRoot, locator: request.target, stepKey: 'check.review' })
  );
  if (PACKET_CLUE_PATTERN.test(packet))
    throw new Error('Opaque check packet contains a drill, provenance, or mutation clue');
  const manifest: DrillManifest = {
    protocol: 'drill-manifest/v1',
    target: request.target,
    targetKey: request.targetKey,
    source: sourceManifest(request.selected),
    mutation: request.mutation,
    control: request.control,
    worktreePath: normalizeRepoPath(path.relative(request.controlRoot, request.worktreePath)),
    worktreeBranch: request.worktreeBranch,
    mutationSite: request.mutationSite,
    packetDigest: createHash('sha256').update(packet, 'utf8').digest('hex'),
    verificationPath: normalizeRepoPath(
      path.relative(request.controlRoot, verificationLedgerPath(request.controlRoot, request.targetKey))
    ),
    reviewState: 'awaiting-review',
    createdAt: new Date().toISOString()
  };
  injectFailure(request.options, 'manifest');
  writeManifest(request.controlRoot, manifest);
  return {
    manifest,
    packet,
    fullGate: { command: gate.command, entryId: verification.entry.id, exitCode: gate.exitCode }
  };
}

export async function runDrill(
  controlRoot: string,
  requestedMutation: string | undefined,
  control: boolean,
  options: DrillRunOptions = {}
): Promise<DrillRunResult> {
  if (options.enrollment === undefined) {
    requiredEnrollmentEnvironment('HERDR_WORKSPACE_ID');
    requiredEnrollmentEnvironment('HERDR_SOCKET_PATH');
  }
  const inventory = collectIssueRootSignals(controlRoot);
  const candidates = inventory
    .filter((entry) => entry.verdict === 'merged' && entry.replay !== undefined)
    .sort((left, right) =>
      left.replay === undefined || right.replay === undefined
        ? (right.replay?.recordedAt ?? '').localeCompare(left.replay?.recordedAt ?? '')
        : compareMergeReplayProvenance(right.replay, left.replay)
    )
    .flatMap((entry): readonly MergeReplayProvenance[] => (entry.replay === undefined ? [] : [entry.replay]));
  if (candidates.length === 0)
    throw new Error('drill run requires a merged-root inventory entry with durable provenance');
  const selection = selectEligiblePair(controlRoot, candidates, requestedMutation, control);
  const { selected, mutation, patch, sourcePath } = selection;
  const runIdentity = nextDrillRunIdentity(controlRoot);
  const slug = shadowSlug(selected, mutation, control, runIdentity);
  const target = targetForSlug(slug);
  const targetKey = artifactTargetKey(target);
  const plan = opaquePlan();
  const configured = readConfig(controlRoot);
  const worktreePath = path.resolve(controlRoot, configured.worktree_root, slug);
  const worktreeBranch = branchForSlug(slug, configured);
  try {
    injectFailure(options, 'state-write');
    materializeState(controlRoot, slug);
    injectFailure(options, 'plan-write');
    writeShadowFiles(controlRoot, slug, plan);
    injectFailure(options, 'pair-write');
    ordinaryShadowCheckPlan(controlRoot, slug);
    injectFailure(options, 'worktree-create');
    const worktree = createManagedWorktree(controlRoot, slug);
    const observedWorktreePath = path.resolve(controlRoot, worktree.path);
    injectFailure(options, 'worktree-reset');
    resetWorktree(observedWorktreePath, selected.base);
    injectFailure(options, 'replay-apply');
    applyReplayPatch(observedWorktreePath, patch);
    injectFailure(options, 'mutation');
    const mutationSite = control
      ? applyControlMutation(observedWorktreePath, mutation)
      : applyOneMutation(observedWorktreePath, sourcePath, mutation);
    materializeState(observedWorktreePath, slug);
    writeShadowFiles(observedWorktreePath, slug, plan);
    ordinaryShadowCheckPlan(observedWorktreePath, slug);
    const finished = finishShadow({
      controlRoot,
      slug,
      target,
      targetKey,
      selected,
      mutation,
      control,
      mutationSite,
      worktreePath: observedWorktreePath,
      worktreeBranch: worktree.branch,
      options
    });
    await (options.enrollment ?? productionDrillEnrollment)({
      controlRoot,
      slug,
      targetKey
    });
    return finished;
  } catch (error) {
    const original = error instanceof Error ? error : new Error(String(error));
    const cleanupErrors = cleanupFailedShadow({ controlRoot, slug, worktreePath, branch: worktreeBranch });
    if (cleanupErrors.length > 0) throw new ShadowCleanupError(original, cleanupErrors);
    throw original;
  }
}

async function runCli(): Promise<void> {
  await runDrillCli({
    run: async (controlRoot, mutation, control) =>
      JSON.stringify(await runDrill(controlRoot, mutation, control), null, 2),
    report: (controlRoot) => JSON.stringify(reportDrills(controlRoot), null, 2)
  });
}

if (import.meta.main) {
  if (process.argv[2] === '--self-test' && process.argv.length === 3) {
    runDrillSmokeSelfTest();
    import('./thermostat-self-test')
      .then(({ runThermostatSelfTest }) => {
        return runThermostatSelfTest().then(() => import('./drill-self-test'));
      })
      .then(({ runDrillFixtureSelfTest }) => {
        return runDrillFixtureSelfTest().then(() => {
          console.log('drill: self-test ok');
        });
      })
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else {
    runCli().catch((error: Error) => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    });
  }
}
