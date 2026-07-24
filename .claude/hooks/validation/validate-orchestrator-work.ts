/**
 * ORCHESTRATOR WORK VALIDATOR
 *
 * Detects when orchestrator (main Claude instance) attempts to write to
 * paths that should only be written by Agent subagents (skill outputs).
 *
 * BLOCKING enforcement - returns exit 1 for violations.
 *
 * ALLOWED (orchestrator state files):
 * - /.spec/orchestrator/* - State tracking
 * - /.spec/patches/* - Durable framework patches
 * - /.spec/config.md - Project configuration
 *
 * BLOCKED (skill output paths):
 * - /.spec/{category}/deliverables/{...} - Root-scoped artifact content
 * - /.spec/workspaces/{workspace}/deliverables/{category}/{...} - Workspace artifact content
 * - /.spec/{category}/logs/{...} - Root-scoped skill execution logs
 * - /.spec/workspaces/{workspace}/logs/{category}/{...} - Workspace skill execution logs
 * - /.spec/{category}/qa/{...} - Root-scoped QA evidence
 * - /.spec/workspaces/{workspace}/qa/{category}/{...} - Workspace QA evidence
 * - /.spec/workspaces/{workspace}/browser-automation/{...} - Workspace browser automation runtime outputs
 *
 * Resume dispatch boundary:
 * - When workspace runtime state is `awaiting_operator_resume`, Agent dispatch
 *   is blocked until the single Workspace Resume State artifact is fresh.
 *
 * Declared-output window:
 * - A validated Agent handoff may temporarily authorize only its declared
 *   output paths. This is path-scoped authority, never caller identity.
 */

import { emit } from '../infrastructure/hook-logger';
import * as fs from 'fs';
import {
  formatInvalidSelection,
  getCurrentPhaseActor,
  type PhaseActorResult,
  type PhaseActorResolution
} from '../infrastructure/phase-actor';
import { getSkillByExactName, type SkillInfo } from '../infrastructure/skill-registry';
import { activeWorkspace, businessDir, repoRoot, rootSpecDir, specPath, workspaceSpecRelative } from '../infrastructure/paths';
import { evaluateResumeReadiness, loadFrontmatterFile, resolveRepoRelativePath, sha256Digest, type FreshnessPredicateResult, type WorkspaceStateFrontmatter } from './freshness-predicates';
import { escapeRegex } from './validate-spec-path';
import { matchDeclaredOutputWindow } from '../infrastructure/hook-state';

// ============================================================================
// Types
// ============================================================================

interface SkillCheckResult {
  blocked: boolean;
  type?: string;
  message?: string;
}

interface OrchestratorWorkResult {
  allowed: boolean;
  message?: string;
  type?: string;
}

interface ToolInput {
  file_path?: string;
  path?: string;
  [key: string]: unknown;
}

export interface CanonicalLogPath {
  category: string;
  skillName: string;
}

// ============================================================================
// Path Utilities
// ============================================================================

function currentWorkspaceRuntimePrefix(): string | null {
  const workspace = activeWorkspace();
  return workspace ? `${workspaceSpecRelative()}/` : null;
}

/**
 * Normalize file path for comparison.
 * Produces repo-relative root form (`.spec/...`) or workspace-runtime form
 * (`.spec/workspaces/<name>/...`) for paths under the repo.
 */
function normalizePath(filePath: string): string {
  let normalized = filePath.replace(/\\/g, '/').replace(/^\.\//, '');
  const specRoot = rootSpecDir().replace(/\\/g, '/').replace(/\/+$/, '');
  const root = repoRoot().replace(/\\/g, '/').replace(/\/+$/, '');
  if (normalized.toLowerCase() === specRoot.toLowerCase()) {
    return '.spec';
  }
  if (normalized.toLowerCase().startsWith(`${specRoot.toLowerCase()}/`)) {
    return `.spec/${normalized.slice(specRoot.length + 1)}`;
  }
  if (normalized.toLowerCase().startsWith(`${root.toLowerCase()}/`)) {
    normalized = normalized.slice(root.length + 1);
  }
  return normalized.replace(/^\/+/, '');
}

function matchesSpecPath(normalizedPath: string, relativePath: string, opts?: { workspaceAware?: boolean; exact?: boolean }): boolean {
  const candidates = [relativePath];
  if (opts?.workspaceAware && relativePath.startsWith('.spec/')) {
    const workspacePrefix = currentWorkspaceRuntimePrefix();
    if (workspacePrefix) {
      candidates.push(`${workspacePrefix}${relativePath.slice('.spec/'.length)}`);
    }
  }

  return candidates.some((candidate) => {
    if (opts?.exact) {
      return normalizedPath === candidate;
    }
    return normalizedPath.startsWith(candidate);
  });
}

// ============================================================================
// Classification
// ============================================================================

type BusinessPathAccess =
  | { status: 'not-business-path' }
  | { status: 'allowed' }
  | { status: 'invalid-selection'; resolution: Extract<PhaseActorResolution, { status: 'invalid-selection' }> }
  | { status: 'user-owned'; phase: PhaseActorResult };

function resolveBusinessPathAccess(normalizedPath: string): BusinessPathAccess {
  const businessRoot = normalizePath(businessDir());
  if (normalizedPath !== businessRoot && !normalizedPath.startsWith(`${businessRoot}/`)) {
    return { status: 'not-business-path' };
  }
  const resolution = getCurrentPhaseActor();
  if (resolution.status === 'invalid-selection') {
    return { status: 'invalid-selection', resolution };
  }
  if (resolution.status === 'unavailable' || resolution.value?.actor !== 'user') {
    return { status: 'allowed' };
  }
  return { status: 'user-owned', phase: resolution.value };
}

type BusinessPathVerdict =
  | { status: 'continue' }
  | { status: 'resolved'; result: OrchestratorWorkResult };

function applyBusinessPathAccess(filePath: string, access: BusinessPathAccess): BusinessPathVerdict {
  if (access.status === 'not-business-path') {
    return { status: 'continue' };
  }
  if (access.status === 'allowed') {
    return { status: 'resolved', result: { allowed: true } };
  }
  if (access.status === 'invalid-selection') {
    const message = formatInvalidSelection(access.resolution);
    emit('BLOCK', 'extension-selection-invalid', message, {
      path: filePath,
      blueprint: access.resolution.blueprint,
      failures: access.resolution.failures,
    });
    return {
      status: 'resolved',
      result: {
        allowed: false,
        type: 'extension-selection-invalid',
        message: `[tamdoma][BLOCK][extension-selection-invalid] ${message} path=${filePath}`
      }
    };
  }
  emit('BLOCK', 'user-phase-write', 'Cannot write to /.spec/shared/business/ during user phase; user must populate these files', {
    path: filePath,
    phase: access.phase.phase,
    actor: access.phase.actor,
  });
  return {
    status: 'resolved',
    result: {
      allowed: false,
      type: 'user-phase-write',
      message: `[tamdoma][BLOCK][user-phase-write] Phase "${access.phase.phase}" requires user action. Cannot write to user-owned business data during this phase. path=${filePath}`
    }
  };
}

export function parseCanonicalLogPath(normalizedPath: string, workspace: string | null): CanonicalLogPath | null {
  const rootMatch = normalizedPath.match(/^\.spec\/([^/]+)\/logs\/([^/]+)\/.+$/i);
  if (rootMatch) {
    return { category: rootMatch[1], skillName: rootMatch[2] };
  }

  if (!workspace) return null;
  const workspaceMatch = normalizedPath.match(
    new RegExp(`^\\.spec/workspaces/${escapeRegex(workspace)}/logs/([^/]+)/([^/]+)/.+$`, 'i')
  );
  return workspaceMatch
    ? { category: workspaceMatch[1], skillName: workspaceMatch[2] }
    : null;
}

export function decideSkillOutputPath(
  normalized: string,
  workspace: string | null,
  exactSkillLookup: (name: string) => Pick<SkillInfo, 'category' | 'outputType'> | null = getSkillByExactName
): SkillCheckResult {

  function workspaceOutputPattern(subdir: string): RegExp[] {
    const patterns = [new RegExp(`^\\.spec/[^/]+/${subdir}/`, 'i')];
    if (workspace) {
      patterns.push(new RegExp(`^\\.spec/workspaces/${escapeRegex(workspace)}/${subdir}/[^/]+/`, 'i'));
      patterns.push(new RegExp(`^\\.spec/workspaces/${escapeRegex(workspace)}/[^/]+/${subdir}/`, 'i'));
    }
    return patterns;
  }

  const outputMatchers: Array<{ patterns: RegExp[]; type: string; message: string }> = [
    {
      patterns: workspaceOutputPattern('deliverables'),
      type: 'artifact',
      message: 'Writing to deliverables/ - only Agent subagents should write artifacts'
    },
    {
      patterns: workspaceOutputPattern('qa'),
      type: 'qa',
      message: 'Writing to qa/ - only Agent subagents should write QA logs'
    },
    {
      patterns: workspace ? [new RegExp(`^\\.spec/workspaces/${escapeRegex(workspace)}/browser-automation/`, 'i')] : [],
      type: 'browser-automation',
      message: 'Writing to browser-automation/ - only Agent subagents should write browser automation runtime outputs'
    }
  ];

  const logPatterns = workspaceOutputPattern('logs');
  if (logPatterns.some((pattern) => pattern.test(normalized))) {
    const contractPath = parseCanonicalLogPath(normalized, workspace);
    if (contractPath) {
      const owner = exactSkillLookup(contractPath.skillName);
      // This grants structural contract authority only; hook input carries no caller identity.
      if (owner?.category === contractPath.category && owner.outputType !== null) {
        return { blocked: false };
      }
    }
    return {
      blocked: true,
      type: 'log',
      message: 'Writing to logs/ requires an exact skill-name, category-matched registered output contract'
    };
  }

  for (const { patterns, type, message } of outputMatchers) {
    if (patterns.some((pattern) => pattern.test(normalized))) {
      return { blocked: true, type, message };
    }
  }

  return { blocked: false };
}

function isSkillOutputPath(filePath: string): SkillCheckResult {
  return decideSkillOutputPath(normalizePath(filePath), activeWorkspace());
}

// ============================================================================
// Formatting
// ============================================================================

function formatBlockMessage(filePath: string, outputType: string): string {
  const meta: Record<string, unknown> = {
    path: filePath,
    type: outputType,
    declared_output_window: 'none-matched'
  };
  emit('BLOCK', 'orchestrator-write', 'Cannot write to skill output path; use Agent tool', meta);
  return `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Agent tool path=${filePath} type=${outputType}`;
}

type WorkspaceStateLoadResult =
  | { ok: true; workspaceState: WorkspaceStateFrontmatter | null }
  | { ok: false; failed: FreshnessPredicateResult };

function loadWorkspaceStateFrontmatter(): WorkspaceStateLoadResult {
  const statePath = specPath('orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return { ok: true, workspaceState: null };
  }

  const readResult = loadFrontmatterFile<WorkspaceStateFrontmatter>(statePath, 'workspace_state_artifact');
  if (!readResult.ok) {
    return { ok: false, failed: readResult.result };
  }

  return { ok: true, workspaceState: readResult.frontmatter };
}

function formatResumeDispatchBlock(predicate: string, message: string): string {
  emit('BLOCK', 'resume-dispatch', 'Workspace Resume State is not fresh enough for Agent dispatch', {
    predicate,
    message
  });
  return `[tamdoma][BLOCK][resume-dispatch] Workspace Resume State is not fresh enough for Agent dispatch predicate=${predicate} reason=${message}`;
}

// ============================================================================
// Main Validator
// ============================================================================

function isOrchestratorOwnedPath(normalizedPath: string): boolean {
  return matchesSpecPath(normalizedPath, '.spec/orchestrator/', { workspaceAware: true }) ||
    matchesSpecPath(normalizedPath, '.spec/patches/') ||
    matchesSpecPath(normalizedPath, '.spec/config.md', { exact: true }) ||
    matchesSpecPath(normalizedPath, '.spec/schema.md', { exact: true });
}

function validateWritePath(filePath: string): OrchestratorWorkResult {
  const normalizedPath = normalizePath(filePath);
  if (isOrchestratorOwnedPath(normalizedPath)) {
    return { allowed: true };
  }

  const businessVerdict = applyBusinessPathAccess(filePath, resolveBusinessPathAccess(normalizedPath));
  if (businessVerdict.status === 'resolved') {
    return businessVerdict.result;
  }

  const skillCheck = isSkillOutputPath(filePath);
  if (skillCheck.blocked) {
    if (matchDeclaredOutputWindow(normalizePath(filePath))) {
      return { allowed: true };
    }
    return {
      allowed: false,
      type: skillCheck.type,
      message: formatBlockMessage(filePath, skillCheck.type!)
    };
  }

  return { allowed: true };
}

function validateOrchestratorWork(toolName: string, toolInput: ToolInput): OrchestratorWorkResult {
  if (toolName !== 'Write') {
    return { allowed: true };
  }
  const filePath: string = toolInput.file_path || toolInput.path || '';
  return filePath ? validateWritePath(filePath) : { allowed: true };
}

function matchesParkedReentryHandoff(handoffPath: string, parkedHandoffPath: string, parkedHandoffDigest: string): boolean {
  const candidatePath = resolveRepoRelativePath(handoffPath).replace(/\\/g, '/');
  const parkedPath = resolveRepoRelativePath(parkedHandoffPath).replace(/\\/g, '/');
  if (candidatePath === parkedPath) {
    return true;
  }

  try {
    return sha256Digest(fs.readFileSync(candidatePath, 'utf8')) === parkedHandoffDigest;
  } catch {
    return false;
  }
}

function validateResumeDispatch(handoffPath: string | null, skillName: string | null = null): OrchestratorWorkResult {
  const workspace = activeWorkspace();
  if (!workspace) {
    return { allowed: true };
  }

  const workspaceStateResult = loadWorkspaceStateFrontmatter();
  if (!workspaceStateResult.ok) {
    return {
      allowed: false,
      type: 'resume-dispatch',
      message: formatResumeDispatchBlock(workspaceStateResult.failed.predicate, workspaceStateResult.failed.message)
    };
  }

  const workspaceState = workspaceStateResult.workspaceState;
  if (!workspaceState || workspaceState.workflow_state !== 'awaiting_operator_resume') {
    return { allowed: true };
  }

  if (skillName === 'admin-create-resume-state') {
    return { allowed: true };
  }

  const readiness = evaluateResumeReadiness(workspaceState);
  if (readiness.ok) {
    if (readiness.resumeState?.parked_handoff_role === 'reentry_reference' && handoffPath) {
      // Secondary assertion only: classifyExistingAdmission owns the authoritative duplicate-handoff-id refusal.
      // Path-before-digest reflects pre-validation ownership rewrites; it is a known limitation, not an ordering guarantee.
      if (matchesParkedReentryHandoff(
        handoffPath,
        readiness.resumeState.next_phase_handoff_path,
        readiness.resumeState.next_phase_handoff_digest
      )) {
        return {
          allowed: false,
          type: 'resume-dispatch',
          message: formatResumeDispatchBlock('reentry_redispatch', 'reentry_reference parked handoff must not be re-dispatched')
        };
      }
    }
    return { allowed: true };
  }

  return {
    allowed: false,
    type: 'resume-dispatch',
    message: formatResumeDispatchBlock(readiness.failed!.predicate, readiness.failed!.message)
  };
}

// ============================================================================
// CLI Entry Point
// ============================================================================

if (require.main === module) {
  const testPaths: string[] = [
    '.spec/orchestrator/state.md',
    '.spec/patches/local.patch',
    '.spec/config.md',
    '.spec/architecture/deliverables/ia/test.md',
    '.spec/writing/logs/content/2025-01-17-homepage.md',
    '.spec/development/qa/review.md',
    'src/pages/index.astro',
  ];

  console.log('Orchestrator Work Validation Test');
  console.log('==================================\n');

  for (const testPath of testPaths) {
    const result: OrchestratorWorkResult = validateOrchestratorWork('Write', { file_path: testPath });
    console.log(`Path: ${testPath}`);
    console.log(`Allowed: ${result.allowed}`);
    if (!result.allowed) {
      console.log(result.message);
    }
    console.log('---\n');
  }
}

export { validateOrchestratorWork, validateResumeDispatch, isSkillOutputPath, normalizePath };
