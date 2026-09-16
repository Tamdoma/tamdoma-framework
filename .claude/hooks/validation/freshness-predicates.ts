import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
import { repoRoot, repoRelativePath, resolveRepoPathField } from '../infrastructure/paths';
import { validateYamlFrontmatter } from './validate-yaml-frontmatter';

export interface ResumeStateFrontmatter {
  prepared_at: string | Date;
  parked_handoff_role?: 'armed_gate' | 'empty';
  last_green_verdicts: ResumeGreenVerdict[];
  next_phase_handoff_path?: string;
  next_phase_handoff_digest?: string;
  archive?: { path: string; digest: string };
  [key: string]: unknown;
}

export interface ParkedResumeStateFrontmatter extends ResumeStateFrontmatter {
  next_phase_handoff_path: string;
  next_phase_handoff_digest: string;
}

export function asParkedResumeState(resumeState: ResumeStateFrontmatter): ParkedResumeStateFrontmatter | null {
  if (
    typeof resumeState.next_phase_handoff_path !== 'string' ||
    typeof resumeState.next_phase_handoff_digest !== 'string'
  ) {
    return null;
  }
  return resumeState as ParkedResumeStateFrontmatter;
}

export interface ResumeGreenVerdict {
  phase: string;
  verdict: string;
  verified_at: string | Date;
}

export interface WorkspaceStateFrontmatter {
  last_updated?: string | null;
  phase?: string | null;
  resume_state_path?: string | null;
  workflow_state?: string | null;
  [key: string]: unknown;
}

export interface FreshnessPredicateResult {
  ok: boolean;
  predicate: string;
  message: string;
}

export interface ResumeReadinessResult {
  ok: boolean;
  failed: FreshnessPredicateResult | null;
  resumeState: ResumeStateFrontmatter | null;
}

interface ParkedHandoff {
  id?: string;
  phase?: string;
  user_confirmation?: {
    proceed?: boolean;
  };
}

type TextReadResult =
  | { ok: true; content: string }
  | { ok: false; result: FreshnessPredicateResult };

type FrontmatterReadResult<T extends Record<string, unknown>> =
  | { ok: true; frontmatter: T }
  | { ok: false; result: FreshnessPredicateResult };

function ok(predicate: string): FreshnessPredicateResult {
  return { ok: true, predicate, message: `${predicate} passed` };
}

function fail(predicate: string, message: string): FreshnessPredicateResult {
  return { ok: false, predicate, message };
}

function parseTimestamp(value: string | Date): number {
  return value instanceof Date ? value.getTime() : Date.parse(value);
}

const RESUME_STATE_PATH_PATTERN = /^\.spec\/workspaces\/[a-zA-Z0-9._-]+\/orchestrator\/resume-state\.md$/;
const RESUME_STATE_ARCHIVE_PATH_PATTERN = /^\.spec\/workspaces\/[a-zA-Z0-9._-]+\/orchestrator\/resume-state-archive\.md$/;
const ARCHIVE_DIGEST_PATTERN = /^sha256:[a-fA-F0-9]{64}$/;

function workspaceResumeStatePath(workspaceState: WorkspaceStateFrontmatter): string | null {
  const resumeStatePath: unknown = workspaceState.resume_state_path;
  return typeof resumeStatePath === 'string' && RESUME_STATE_PATH_PATTERN.test(resumeStatePath)
    ? resumeStatePath
    : null;
}

export function resolveRepoRelativePath(inputPath: string): string {
  const normalized = inputPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (normalized.split('/')[0] === '.spec') {
    return resolveRepoPathField(normalized);
  }
  return path.join(repoRoot(), normalized);
}

export function sha256Digest(content: string): string {
  return `sha256:${crypto.createHash('sha256').update(content, 'utf8').digest('hex')}`;
}

function readTextFile(filePath: string, predicate: string): TextReadResult {
  try {
    return { ok: true, content: fs.readFileSync(filePath, 'utf8') };
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    return { ok: false, result: fail(predicate, `file could not be read: ${code || 'UNKNOWN'}`) };
  }
}

export function loadFrontmatterFile<T extends Record<string, unknown>>(
  filePath: string,
  predicate = 'frontmatter_file'
): FrontmatterReadResult<T> {
  const readResult = readTextFile(filePath, predicate);
  if (!readResult.ok) {
    return readResult;
  }

  const content = readResult.content;
  const frontmatter = extractFrontmatter(content);
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    return { ok: false, result: fail(predicate, 'frontmatter could not be parsed') };
  }
  return { ok: true, frontmatter: frontmatter as T };
}

export function predicateResumeStateArtifact(
  workspaceState: WorkspaceStateFrontmatter
): FreshnessPredicateResult {
  const resumeStatePath = workspaceResumeStatePath(workspaceState);
  if (!resumeStatePath) {
    return fail('resume_state_artifact', 'workspace state has no valid resume_state_path');
  }

  const artifactPath = resolveRepoRelativePath(resumeStatePath);
  if (!fs.existsSync(artifactPath)) {
    return fail('resume_state_artifact', `resume-state artifact missing at ${resumeStatePath}`);
  }

  const readResult = readTextFile(artifactPath, 'resume_state_artifact');
  if (!readResult.ok) {
    return readResult.result;
  }

  const content = readResult.content;
  const schemaResult = validateYamlFrontmatter(repoRelativePath(artifactPath), content);
  if (!schemaResult.allowed) {
    return fail('resume_state_artifact', `resume-state.md at ${resumeStatePath}: ${schemaResult.message}`);
  }

  return ok('resume_state_artifact');
}

export function predicatePreparedAtFresh(
  workspaceState: WorkspaceStateFrontmatter,
  resumeState: ResumeStateFrontmatter
): FreshnessPredicateResult {
  const workspaceLastUpdated = workspaceState.last_updated;
  if (!workspaceLastUpdated) {
    return ok('prepared_at_fresh');
  }

  const preparedAt = parseTimestamp(resumeState.prepared_at);
  const lastUpdated = Date.parse(workspaceLastUpdated);
  if (Number.isNaN(preparedAt) || Number.isNaN(lastUpdated)) {
    return fail('prepared_at_fresh', 'prepared_at or workspace last_updated is not a valid timestamp');
  }

  if (preparedAt < lastUpdated) {
    return fail('prepared_at_fresh', 'resume-state prepared_at is older than workspace last_updated');
  }

  return ok('prepared_at_fresh');
}

export function predicateLastGreenVerdictsConsistent(
  workspaceState: WorkspaceStateFrontmatter,
  resumeState: ResumeStateFrontmatter
): FreshnessPredicateResult {
  const workspaceLastUpdated = workspaceState.last_updated;
  if (!workspaceLastUpdated) {
    return ok('last_green_verdicts_consistent');
  }

  const lastUpdated = Date.parse(workspaceLastUpdated);
  if (Number.isNaN(lastUpdated)) {
    return fail('last_green_verdicts_consistent', 'workspace last_updated is not a valid timestamp');
  }

  for (const verdict of resumeState.last_green_verdicts) {
    const verifiedAt = parseTimestamp(verdict.verified_at);
    if (Number.isNaN(verifiedAt)) {
      return fail('last_green_verdicts_consistent', `last_green_verdicts verified_at is not a valid timestamp for phase ${verdict.phase}`);
    }

    if (verifiedAt > lastUpdated) {
      return fail('last_green_verdicts_consistent', `last_green_verdicts verified_at is newer than workspace last_updated for phase ${verdict.phase}`);
    }
  }

  return ok('last_green_verdicts_consistent');
}

export function predicateLastGreenVerdictsDoNotClaimParkedPhase(
  resumeState: ParkedResumeStateFrontmatter
): FreshnessPredicateResult {
  const handoffPath = resolveRepoRelativePath(resumeState.next_phase_handoff_path);
  const readResult = readTextFile(handoffPath, 'last_green_verdicts_consistent');
  if (!readResult.ok) {
    return readResult.result;
  }

  const handoff = parseParkedHandoff(readResult.content);
  if (!handoff) {
    return fail('last_green_verdicts_consistent', 'parked handoff JSON is malformed');
  }

  const parkedPhase: unknown = handoff.phase;
  if (typeof parkedPhase !== 'string' || parkedPhase.length === 0) {
    return ok('last_green_verdicts_consistent');
  }

  for (const verdict of resumeState.last_green_verdicts) {
    if (verdict.phase === parkedPhase) {
      return fail('last_green_verdicts_consistent', `last_green_verdicts must not claim parked phase ${parkedPhase} as green`);
    }
  }

  return ok('last_green_verdicts_consistent');
}

export function predicateArchiveDigest(resumeState: ResumeStateFrontmatter): FreshnessPredicateResult {
  const archive: unknown = resumeState.archive;
  if (archive === undefined) {
    return ok('archive_digest');
  }
  if (!archive || typeof archive !== 'object' || Array.isArray(archive)) {
    return fail('archive_digest', 'archive must be an object with path and digest');
  }

  const archivePath: unknown = (archive as { path?: unknown }).path;
  if (typeof archivePath !== 'string' || !RESUME_STATE_ARCHIVE_PATH_PATTERN.test(archivePath)) {
    return fail('archive_digest', 'archive.path is not a valid resume-state-archive path');
  }

  const archiveDigest: unknown = (archive as { digest?: unknown }).digest;
  if (typeof archiveDigest !== 'string' || !ARCHIVE_DIGEST_PATTERN.test(archiveDigest)) {
    return fail('archive_digest', 'archive.digest is not a valid sha256 digest');
  }

  const readResult = readTextFile(resolveRepoRelativePath(archivePath), 'archive_digest');
  if (!readResult.ok) {
    return readResult.result;
  }

  if (sha256Digest(readResult.content) !== archiveDigest) {
    return fail('archive_digest', 'archive digest does not match resume-state artifact');
  }
  return ok('archive_digest');
}

export function predicateParkedHandoffPath(resumeState: ParkedResumeStateFrontmatter): FreshnessPredicateResult {
  if (!fs.existsSync(resolveRepoRelativePath(resumeState.next_phase_handoff_path))) {
    return fail('parked_handoff_path', `parked handoff missing at ${resumeState.next_phase_handoff_path}`);
  }
  return ok('parked_handoff_path');
}

export function predicateParkedHandoffDigest(resumeState: ParkedResumeStateFrontmatter): FreshnessPredicateResult {
  const handoffPath = resolveRepoRelativePath(resumeState.next_phase_handoff_path);
  const readResult = readTextFile(handoffPath, 'parked_handoff_digest');
  if (!readResult.ok) {
    return readResult.result;
  }

  const digest = sha256Digest(readResult.content);
  if (digest !== resumeState.next_phase_handoff_digest) {
    return fail('parked_handoff_digest', 'parked handoff digest does not match resume-state artifact');
  }
  return ok('parked_handoff_digest');
}

function parseParkedHandoff(content: string): ParkedHandoff | null {
  try {
    return JSON.parse(content) as ParkedHandoff;
  } catch (e) {
    if (e instanceof SyntaxError) {
      return null;
    }
    throw e;
  }
}

export function predicateParkedHandoffRole(resumeState: ParkedResumeStateFrontmatter): FreshnessPredicateResult {
  const handoffPath = resolveRepoRelativePath(resumeState.next_phase_handoff_path);
  const readResult = readTextFile(handoffPath, 'parked_handoff_role');
  if (!readResult.ok) {
    return readResult.result;
  }

  const handoff = parseParkedHandoff(readResult.content);
  if (!handoff) {
    return fail('parked_handoff_role', 'parked handoff JSON is malformed');
  }

  if (handoff.user_confirmation?.proceed !== false) {
    return fail('parked_handoff_role', 'parked handoff user_confirmation.proceed must be false');
  }
  return ok('parked_handoff_role');
}

export function evaluateResumeReadiness(workspaceState: WorkspaceStateFrontmatter): ResumeReadinessResult {
  const artifactResult = predicateResumeStateArtifact(workspaceState);
  if (!artifactResult.ok) {
    return { ok: false, failed: artifactResult, resumeState: null };
  }

  const resumeStatePath = resolveRepoRelativePath(workspaceResumeStatePath(workspaceState)!);
  const resumeStateReadResult = loadFrontmatterFile<ResumeStateFrontmatter>(resumeStatePath, 'resume_state_artifact');
  if (!resumeStateReadResult.ok) {
    return { ok: false, failed: resumeStateReadResult.result, resumeState: null };
  }
  const resumeState = resumeStateReadResult.frontmatter;

  for (const check of [
    () => predicatePreparedAtFresh(workspaceState, resumeState),
    () => predicateLastGreenVerdictsConsistent(workspaceState, resumeState),
    () => predicateArchiveDigest(resumeState)
  ]) {
    const result = check();
    if (!result.ok) {
      return { ok: false, failed: result, resumeState };
    }
  }

  if (resumeState.parked_handoff_role !== 'empty') {
    const parkedResumeState = asParkedResumeState(resumeState);
    if (!parkedResumeState) {
      return {
        ok: false,
        failed: fail(
          'parked_handoff_shape',
          `resume-state.md declares parked_handoff_role "${resumeState.parked_handoff_role}" without next_phase_handoff_path/next_phase_handoff_digest`
        ),
        resumeState
      };
    }

    for (const check of [
      () => predicateParkedHandoffPath(parkedResumeState),
      () => predicateParkedHandoffDigest(parkedResumeState),
      () => predicateParkedHandoffRole(parkedResumeState),
      () => predicateLastGreenVerdictsDoNotClaimParkedPhase(parkedResumeState)
    ]) {
      const result = check();
      if (!result.ok) {
        return { ok: false, failed: result, resumeState };
      }
    }
  }

  return { ok: true, failed: null, resumeState };
}
