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
 *   output paths. A worker caller (non-empty agent_id) is admitted inside any
 *   live covering window; a main caller is admitted only when every covering
 *   window's dispatch skill is registry-inline.
 */

import { emit } from '../infrastructure/hook-logger';
import * as fs from 'fs';
import * as path from 'path';
import {
  formatInvalidSelection,
  getCurrentPhaseActor,
  type PhaseActorResult,
  type PhaseActorResolution
} from '../infrastructure/phase-actor';
import { getSkillByExactName, isInlineSkill, type SkillInfo } from '../infrastructure/skill-registry';
import { activeWorkspace, businessDir, normalizeRepoRelative, repoRoot, rootSpecDir, specPath, workspaceSpecRelative } from '../infrastructure/paths';
import { evaluateResumeReadiness, loadFrontmatterFile, type FreshnessPredicateResult, type WorkspaceStateFrontmatter } from './freshness-predicates';
import { escapeRegex } from './validate-spec-path';
import { declaredOutputWindowKeysForPath, listDeclaredOutputWindowHandoffPaths, handoffWritePaths, resolveDispatchByWindowKey, terminationBlockForPath } from '../infrastructure/hook-state';
import { decideBusinessWrite, type BusinessPhasePermission } from './business-write-gate';
import { parseHandoffFile } from '../infrastructure/handoff';
import { canonicalScopePath, declaringWorkerCandidates, sessionFolders, underDir } from '../infrastructure/worker-scope';
import type { WorkerRuleCandidate } from '../infrastructure/worker-scope';
import type { ParsedHandoff } from '../types';

// Untyped require: active-set sits under skills/_shared/scripts, outside
// the hooks tsconfig, same as the context-build require in
// validate-handoff-schema.ts.
const { readRetiredPathSet } = require('../../skills/_shared/scripts/active-set') as {
  readRetiredPathSet: (args?: { statePath?: string }) => Set<string>;
};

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

export interface WriteCaller {
  agentId: string | null;
  sessionId?: string | null;
  scratchpadDir?: string | null;
  transcriptPath?: string | null;
  cwd?: string | null;
}

interface ToolInput {
  file_path?: string;
  path?: string;
  operation?: string;
  target_exists?: boolean;
  content?: string | null;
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
  | { status: 'blocked'; type: string; message: string; phaseInfo: BusinessPhasePermission; filePath: string; operation: string };

function getBusinessOperation(toolName: string, toolInput: ToolInput): 'Write' | 'Edit' | null {
  const raw: unknown = toolInput.operation !== undefined ? toolInput.operation : toolName;
  if (raw === 'Write' || raw === 'Edit') {
    return raw;
  }
  return null;
}
function getBusinessContent(toolInput: ToolInput): string | null {
  if (typeof toolInput.content === 'string') {
    return toolInput.content;
  }
  const keys: string[] = ['text', 'file_content', 'new_content'];
  for (const k of keys) {
    if (typeof toolInput[k] === 'string') {
      return toolInput[k] as string;
    }
  }
  return null;
}
function getBusinessExists(toolInput: ToolInput): boolean | undefined {
  if (typeof toolInput.target_exists === 'boolean') {
    return toolInput.target_exists;
  }
  return undefined;
}
function resolveBusinessPathAccess(filePath: string, operation: 'Write' | 'Edit', targetExists: boolean | undefined, content: string | null, agentId: string | null): BusinessPathAccess {
  const decision = decideBusinessWrite({ filePath: filePath, operation: operation, targetExists: targetExists, content: content, agentId: agentId });
  if (decision.allowed) {
    if (decision.reason === 'not-business') {
      return { status: 'not-business-path' };
    }
    return { status: 'allowed' };
  }
  return { status: 'blocked', type: decision.type, message: decision.message, phaseInfo: decision.phase, filePath: filePath, operation: operation };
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
  if (access.status === 'blocked') {
    if (access.type === 'extension-selection-invalid' && access.phaseInfo.status === 'invalid-selection') {
      const r = access.phaseInfo.resolution;
      emit('BLOCK', 'extension-selection-invalid', access.message, {
        path: filePath,
        blueprint: r.blueprint,
        failures: r.failures,
      });
    } else {
      emit('BLOCK', 'user-phase-write', access.message, {
        path: filePath,
        operation: access.operation,
      });
    }
    return {
      status: 'resolved',
      result: {
        allowed: false,
        type: access.type,
        message: access.message
      }
    };
  }
  const fallback: string = '[tamdoma][BLOCK][user-phase-write] blocked path=' + filePath;
  return {
    status: 'resolved',
    result: {
      allowed: false,
      type: 'user-phase-write',
      message: fallback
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
  return decideSkillOutputPath(normalizeRepoRelative(filePath), activeWorkspace());
}

// ============================================================================
// Formatting
// ============================================================================

function formatBlockMessage(filePath: string, outputType: string, caller: WriteCaller): string {
  const windows = listDeclaredOutputWindowHandoffPaths();
  const meta: Record<string, unknown> = {
    path: filePath,
    type: outputType,
    declared_output_windows: windows,
    caller: caller.agentId || 'main',
    owning_route: 'none'
  };
  emit('BLOCK', 'orchestrator-write', 'Cannot write to skill output path; use Skill tool', meta);
  return `[tamdoma][BLOCK][orchestrator-write] Cannot write to skill output path; use Skill tool path=${filePath} type=${outputType} windows=${windows.length ? windows.join(',') : 'none'} caller=${caller.agentId || 'main'} owning_route=none`;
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

// Design paths a handoff writes live in hook-state (handoffWritePaths): batch
// work items carry output_path (create) and path (repair); deliverable_dir
// is deliberately excluded there.
function formatRetiredDispatchBlock(handoffPath: string | null, retiredPath: string): string {
  emit('BLOCK', 'retired-dispatch', 'Dispatch writes a retired design; selection retired it', {
    handoff_path: handoffPath,
    retired_path: retiredPath
  });
  return `[tamdoma][BLOCK][retired-dispatch] Dispatch writes retired design path=${retiredPath}: the selection retired this design; dispatch the selected artifact instead`;
}

// ============================================================================
// Main Validator
// ============================================================================

// LENS_MOCKUP_CONTENT_TYPES keys minus text-serializable types, plus staged
// asset types outside that map (.svg and .ico stay in: a worker references
// them, it never emits them; same for staged extras like .heic or .avif).
const WORKER_BINARY_EXTS: ReadonlySet<string> = new Set([
  '.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico',
  '.mp4', '.webm', '.woff', '.woff2', '.ttf',
  '.heic', '.heif', '.tif', '.tiff', '.avif', '.bmp', '.pdf'
]);

function isOrchestratorOwnedPath(normalizedPath: string): boolean {
  return matchesSpecPath(normalizedPath, '.spec/orchestrator/', { workspaceAware: true }) ||
    matchesSpecPath(normalizedPath, '.spec/patches/') ||
    matchesSpecPath(normalizedPath, '.spec/config.md', { exact: true }) ||
    matchesSpecPath(normalizedPath, '.spec/schema.md', { exact: true });
}

// ---------------------------------------------------------------------------
// Worker write-key rule (research-worker-commands)
//
// A Write or Edit by a declaring skill's bound worker lands only inside a
// declared write key's handoff value, exactly on the dispatch's
// outputs.log_path, or inside the worker's own session folders; every other
// target refuses. The rule reads the dispatch's handoff and never consults
// output windows or their expiry. An unbound caller under several open fork
// dispatches must pass every declaring candidate's rule. It is a refusal-only
// gate: a passing write still flows through every later path branch.
// ---------------------------------------------------------------------------

function writeKeyGrants(candidate: WorkerRuleCandidate): string[] {
  const handoffPath: string | undefined = candidate.dispatch.handoff_path;
  if (typeof handoffPath !== 'string' || handoffPath === '') return [];
  const parsed = parseHandoffFile(handoffPath);
  if (parsed === null) return [];
  const inputs: Record<string, unknown> = (parsed.handoff.inputs ?? {}) as Record<string, unknown>;
  const grants: string[] = [];
  for (const key of candidate.contract.write_keys) {
    const value: unknown = inputs[key];
    if (typeof value === 'string' && value !== '') grants.push(value);
  }
  return grants;
}

function workerWriteRefusal(filePath: string, caller: WriteCaller): OrchestratorWorkResult | null {
  if (caller.agentId === null || caller.agentId === '' || caller.sessionId === null || caller.sessionId === undefined || caller.sessionId === '') {
    return null;
  }
  let candidates: WorkerRuleCandidate[];
  try {
    candidates = declaringWorkerCandidates(caller.sessionId, caller.agentId);
  } catch (error) {
    const detail: string = error instanceof Error ? error.message : String(error);
    const message: string = '[tamdoma][BLOCK][worker-write-lookup-failed] Write refused: running-skill lookup failed: ' + detail + ' path=' + filePath;
    emit('BLOCK', 'worker-write-lookup-failed', 'Write refused: running-skill lookup failed', { path: filePath, error: detail, caller: caller.agentId });
    return { allowed: false, type: 'worker-write-scope', message };
  }
  if (candidates.length === 0) return null;

  const target: string = canonicalScopePath(filePath);
  const folders: string[] = sessionFolders(caller.sessionId, caller.transcriptPath ?? null, caller.scratchpadDir ?? null);
  if (folders.some((folder) => underDir(canonicalScopePath(folder), target))) return null;
  const skills: string = candidates.map((candidate) => candidate.dispatch.skill).join(',');

  for (const candidate of candidates) {
    if (target === canonicalScopePath(candidate.dispatch.log_path)) continue;
    const granted: boolean = writeKeyGrants(candidate).some((value) => underDir(canonicalScopePath(value), target));
    if (granted) continue;
    const message: string = '[tamdoma][BLOCK][worker-write-scope] Declaring worker write is outside the worker_contract write keys, the dispatch log_path and the session folders skills=' + skills + ' path=' + filePath;
    emit('BLOCK', 'worker-write-scope', 'Declaring worker write is outside the declared write keys', { path: filePath, caller: caller.agentId, skills });
    return { allowed: false, type: 'worker-write-scope', message };
  }
  return null;
}

function validateWritePath(filePath: string, caller: WriteCaller, operation: 'Write' | 'Edit', targetExists: boolean | undefined, content: string | null, toolName: string): OrchestratorWorkResult {
  const workerRefusal = workerWriteRefusal(filePath, caller);
  if (workerRefusal !== null) {
    return workerRefusal;
  }
  const normalizedPath = normalizeRepoRelative(filePath);
  if (isOrchestratorOwnedPath(normalizedPath)) {
    return { allowed: true };
  }
  const businessVerdict = applyBusinessPathAccess(filePath, resolveBusinessPathAccess(filePath, operation, targetExists, content, caller.agentId));
  if (businessVerdict.status === 'resolved') {
    return businessVerdict.result;
  }
  const skillCheck = isSkillOutputPath(filePath);
  if (skillCheck.blocked) {
    const coveringKeys = declaredOutputWindowKeysForPath(normalizedPath);
    const workerAdmitted = typeof caller.agentId === 'string' && caller.agentId !== '' && coveringKeys.length > 0;
    const mainAdmitted = (caller.agentId === null || caller.agentId === '') && coveringKeys.length > 0 &&
      coveringKeys.every((key) => {
        const dispatch = resolveDispatchByWindowKey(key);
        return dispatch !== null && isInlineSkill(dispatch.skill);
      });
    if (workerAdmitted || mainAdmitted) {
      const retired = readRetiredPathSet({});
      const terminationBlock = terminationBlockForPath(normalizeRepoRelative(filePath), retired);
      if (terminationBlock !== null) {
        const message = `[tamdoma][BLOCK][unconfirmed-termination] Cannot write: ${terminationBlock}; confirm termination first path=${filePath}`;
        emit('BLOCK', 'unconfirmed-termination', 'Write collides with an unconfirmed excluded worker output', {
          path: filePath,
          refusal: terminationBlock,
          caller: caller.agentId
        });
        return { allowed: false, type: 'unconfirmed-termination', message };
      }
      const extension = path.posix.extname(normalizeRepoRelative(filePath)).toLowerCase();
      if (WORKER_BINARY_EXTS.has(extension)) {
        const message = '[tamdoma][BLOCK][worker-binary-write] Workers deliver paths, not binary bytes; stage the file through mockup prep path=' + filePath;
        emit('BLOCK', 'worker-binary-write', 'Worker tried to write a binary bundle asset under a declared output window', {
          path: filePath,
          extension: extension,
          caller: caller.agentId
        });
        return { allowed: false, type: 'worker-binary-write', message };
      }
      return { allowed: true };
    }
    return {
      allowed: false,
      type: skillCheck.type,
      message: formatBlockMessage(filePath, skillCheck.type!, caller)
    };
  }

  return { allowed: true };
}

function validateOrchestratorWork(toolName: string, toolInput: ToolInput, caller: WriteCaller = { agentId: null, scratchpadDir: null, cwd: null }): OrchestratorWorkResult {
  const operation = getBusinessOperation(toolName, toolInput);
  if (operation === null) {
    return { allowed: true };
  }
  const filePath: string = (toolInput.file_path as string) || (toolInput.path as string) || '';
  if (filePath === '') {
    return { allowed: true };
  }
  const content = getBusinessContent(toolInput);
  const targetExists = getBusinessExists(toolInput);
  return validateWritePath(filePath, caller, operation, targetExists, content, toolName);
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
    return { allowed: true };
  }

  return {
    allowed: false,
    type: 'resume-dispatch',
    message: formatResumeDispatchBlock(readiness.failed!.predicate, readiness.failed!.message)
  };
}

function validateRetiredDispatch(handoffPath: string | null, handoff: ParsedHandoff | null): OrchestratorWorkResult {
  if (!handoff) {
    return { allowed: true };
  }
  const retiredPaths = readRetiredPathSet({});
  if (retiredPaths.size === 0) {
    return { allowed: true };
  }
  const hit = handoffWritePaths(handoff)
    .map((written) => ({ raw: written, normalized: normalizeRepoRelative(written) }))
    .find((written) => retiredPaths.has(written.normalized));
  if (!hit) {
    return { allowed: true };
  }
  return {
    allowed: false,
    type: 'retired-dispatch',
    message: formatRetiredDispatchBlock(handoffPath, hit.raw)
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

export { validateOrchestratorWork, validateResumeDispatch, validateRetiredDispatch, isSkillOutputPath };
