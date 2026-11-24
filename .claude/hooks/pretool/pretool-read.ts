#!/usr/bin/env bun
/**
 * PRE-READ HOOK (PreToolUse) — Read | Grep | Glob
 *
 * 0. Worker file-read scope: a forked worker under a running skill dispatch
 *    (agent_id and session_id present, at least one running dispatch) reads
 *    only the repo root, the mapped .spec root, lexical .claude/node_modules
 *    descendants, and its own session folders; every other target refuses.
 * 1. Warns when orchestrator reads artifact deliverables instead of logs
 * 2. R4: Gates large artifact reads by file size
 *
 * Pattern to encourage:
 * - Agent returns -> Orchestrator reads LOG (lightweight summary)
 * - If review needed -> Spawn QA skill to verify artifact
 *
 * Pattern to discourage:
 * - Agent returns -> Orchestrator reads full artifact (context pollution)
 *
 * Configuration:
 * - TAMDOMA_MAX_ARTIFACT_READ_BYTES: Threshold for large artifact warning (default: 12000)
 * - TAMDOMA_BLOCK_ARTIFACT_READ: Set to '1' to block large artifact reads
 * - TAMDOMA_ALLOW_ARTIFACT_READ: Set to '1' to bypass all checks (escape hatch)
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { repoRoot, rootSpecDir, resolveInRepo } from '../infrastructure/paths';
import { businessReadDecision, shouldEmitNotice } from '../infrastructure/hook-state';
import { blockLine, emit, readHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';
import { resolveBusinessRealPath } from '../validation/business-write-gate';
import type { BusinessRealPathResult } from '../validation/business-write-gate';
import type { HookStdinData } from '../types';

// R4: File size thresholds for artifact reads
const MAX_ARTIFACT_BYTES: number = Number(process.env.TAMDOMA_MAX_ARTIFACT_READ_BYTES ?? 12000);
const BLOCK_LARGE_READS: boolean = process.env.TAMDOMA_BLOCK_ARTIFACT_READ === '1';
const ALLOW_ALL_READS: boolean = process.env.TAMDOMA_ALLOW_ARTIFACT_READ === '1';

/** Shape of the Read tool_input fields this hook consumes. */
interface ReadToolInput {
  file_path?: string;
  path?: string;
}

/**
 * Check if path is a deliverable (artifact) path
 */
function isDeliverablePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return /\.spec\/[^/]+\/deliverables\//i.test(normalized);
}

// ---------------------------------------------------------------------------
// Worker file-read scope (worker-file-read-scope)
// ---------------------------------------------------------------------------

interface ScopeCandidate {
  /** The value the refusal names. */
  raw: string;
  /** The home-expanded candidate before repo/spec mapping. */
  resolved: string;
}

function expandHome(p: string): string {
  if (p === '~') return os.homedir();
  if (p.startsWith('~/') || p.startsWith('~' + path.sep)) return path.join(os.homedir(), p.slice(2));
  return p;
}

// Directory identity is byte-exact after separator normalization: case-insensitive
// folding would read a case-variant sibling directory as inside the root on
// case-sensitive filesystems (review-B F1).
function underDir(dir: string, target: string): boolean {
  const d: string = dir.replace(/\\/g, '/').replace(/\/+$/, '');
  const t: string = target.replace(/\\/g, '/');
  return t === d || t.startsWith(d + '/');
}

/**
 * Map a target to the absolute path the scope check judges: the leading
 * `/.spec/` and `.spec/` spellings resolve under rootSpecDir() (honoring
 * TAMDOMA_TEST_SPEC_ROOT), other relative spellings resolve under repoRoot(),
 * and absolute paths stay absolute — the same mapping business-write-gate's
 * toAbsolute and this hook's pseudo-path fallback already use.
 */
function toScopeAbsolute(raw: string): string {
  const withSlashes: string = raw.replace(/\\/g, '/');
  if (path.isAbsolute(raw)) {
    if (withSlashes === '/.spec' || withSlashes.startsWith('/.spec/')) {
      const rest: string = withSlashes === '/.spec' ? '' : withSlashes.slice('/.spec/'.length);
      return rest === '' ? rootSpecDir() : path.join(rootSpecDir(), rest);
    }
    return raw;
  }
  const normalized: string = withSlashes.replace(/^\.\//, '');
  if (normalized === '.spec') return rootSpecDir();
  if (normalized.startsWith('.spec/')) return path.join(rootSpecDir(), normalized.slice(6));
  return path.join(repoRoot(), normalized);
}

/** realpath of the nearest existing ancestor with the missing tail re-appended. */
function canonicalTail(abs: string): string {
  let cur: string = abs;
  const missing: string[] = [];
  while (!fs.existsSync(cur)) {
    missing.unshift(path.basename(cur));
    const parent: string = path.dirname(cur);
    if (parent === cur) return abs;
    cur = parent;
  }
  const real: string = fs.realpathSync(cur);
  return missing.length ? path.join(real, ...missing) : real;
}

/**
 * The file targets this call reads: Read's file_path, Grep/Glob's path (the
 * payload cwd when absent), and a Glob pattern that is absolute, ~ or carries
 * a `..` segment, resolved relative to the same base the tool would use.
 */
function scopeTargets(data: HookStdinData): ScopeCandidate[] {
  const input: Record<string, unknown> = data.toolInput;
  const base: string = typeof input.path === 'string' && input.path !== ''
    ? input.path
    : (data.cwd ?? process.cwd());
  if (data.toolName === 'Read') {
    const filePath: string = typeof input.file_path === 'string' && input.file_path !== ''
      ? input.file_path
      : (typeof input.path === 'string' && input.path !== '' ? input.path : '');
    return filePath === '' ? [] : [{ raw: filePath, resolved: expandHome(filePath) }];
  }
  const candidates: ScopeCandidate[] = [{ raw: base, resolved: expandHome(base) }];
  if (data.toolName === 'Glob') {
    const pattern: string = typeof input.pattern === 'string' ? input.pattern : '';
    const flagged: boolean = pattern !== ''
      && (path.isAbsolute(pattern) || pattern.startsWith('~') || pattern.split(/[\\/]+/).includes('..'));
    if (flagged) {
      const resolved: string = path.isAbsolute(pattern) || pattern.startsWith('~')
        ? expandHome(pattern)
        : path.join(expandHome(base), pattern);
      candidates.push({ raw: pattern, resolved });
    }
  }
  return candidates;
}

/**
 * Allowed when the target lands inside the caller's own session folder
 * (<dirname(transcript_path)>/<session_id>/), the scratch session folder
 * (parent of scratchpad_dir when its basename is `scratchpad`, else
 * scratchpad_dir itself), a lexical descendant of <root>/.claude or
 * <root>/node_modules (even when symlinked), or canonically inside repoRoot()
 * or rootSpecDir(). An absent scratchpad_dir means no scratch allowance.
 */
function scopeAllows(resolved: string, data: HookStdinData): boolean {
  const abs: string = toScopeAbsolute(resolved);
  const raw: Record<string, unknown> = data.raw;
  const transcript: string | null = typeof raw.transcript_path === 'string' && raw.transcript_path !== ''
    ? raw.transcript_path
    : null;
  if (transcript !== null && data.sessionId !== null) {
    if (underDir(path.join(path.dirname(transcript), data.sessionId), abs)) return true;
  }
  const scratchpad: string | null = typeof raw.scratchpad_dir === 'string' && raw.scratchpad_dir !== ''
    ? expandHome(raw.scratchpad_dir)
    : null;
  if (scratchpad !== null) {
    const sessionFolder: string = path.basename(scratchpad) === 'scratchpad' ? path.dirname(scratchpad) : scratchpad;
    if (underDir(sessionFolder, abs)) return true;
  }
  const root: string = repoRoot();
  const spec: string = rootSpecDir();
  if (!underDir(root, abs) && !underDir(spec, abs)) return false;
  if (underDir(path.join(root, '.claude'), abs) || underDir(path.join(root, 'node_modules'), abs)) return true;
  try {
    const real: string = canonicalTail(abs);
    return underDir(root, real) || underDir(spec, real);
  } catch {
    return false;
  }
}

/** The first target outside the worker scope, or null when every target is inside. */
function scopeRefusedTarget(data: HookStdinData): string | null {
  for (const candidate of scopeTargets(data)) {
    if (!scopeAllows(candidate.resolved, data)) return candidate.raw;
  }
  return null;
}

function refuseScope(code: string, message: string, session: string | null, attempt: string | null, file: string | null): never {
  exitBlock({ rule: 'file-read-scope', code, skill: null, session, attempt, file, diagnostic: blockLine(code, message) }, message);
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }

  const { toolName, toolInput } = hookData;
  const attempt: string | null = typeof hookData.raw.tool_use_id === 'string' ? hookData.raw.tool_use_id : null;

  if (toolName !== 'Read' && toolName !== 'Grep' && toolName !== 'Glob') {
    exitAllow();
  }

  // Worker file-read scope: a forked worker under a running skill dispatch
  // refuses every file target outside the allowed set. Runs before the
  // empty-path exit so a Grep/Glob with no path still checks the cwd.
  if (hookData.agentId !== null && hookData.sessionId !== null) {
    let running: number = 0;
    try {
      const { runningDispatches } = await import('../infrastructure/running-dispatches');
      running = (await runningDispatches(hookData.sessionId, hookData.agentId)).length;
    } catch (error) {
      const message: string = `[tamdoma][BLOCK][agent-lookup-failed] File read refused: running-skill lookup failed: ${error instanceof Error ? error.message : String(error)}`;
      refuseScope('agent-lookup-failed', message, hookData.sessionId, attempt, null);
    }
    if (running > 0) {
      const refused: string | null = scopeRefusedTarget(hookData);
      if (refused !== null) {
        const message: string = `[tamdoma][BLOCK][file-read-scope-outside] Worker file read is outside the allowed scope path=${refused}`;
        refuseScope('file-read-scope-outside', message, hookData.sessionId, attempt, refused);
      }
    }
  }

  if (toolName !== 'Read') {
    exitAllow();
  }

  const readInput = toolInput as ReadToolInput;
  const filePath: string = readInput.file_path || readInput.path || '';

  if (!filePath) {
    exitAllow();
  }

  // D10: a subagent reads only the business files a live source_paths window declares.
  if (hookData.agentId !== null) {
    const businessPath: BusinessRealPathResult = resolveBusinessRealPath(filePath);
    // Prevents a batch worker from writing client copy from a business-folder
    // file outside its units' source_paths, so the copy draws only on the
    // sources the manifest named. Accepts main-session reads, and subagent
    // reads while no live window declares read_business_paths.
    if (businessPath.status !== 'outside-root' && businessReadDecision(businessPath.normalized) === 'undeclared') {
      // The path rides in the message because kv() truncates meta values at 80 chars.
      const message: string = 'Subagent business read is outside the declared source_paths path=' + filePath;
      emit('BLOCK', 'business-read-undeclared', message);
      exitBlock({
        rule: 'business-read-guard',
        code: 'business-read-undeclared',
        skill: null,
        session: hookData.sessionId,
        attempt,
        file: filePath,
        diagnostic: blockLine('business-read-undeclared', message)
      });
    }
  }

  try {
    // Check if this is a deliverable path
    if (!isDeliverablePath(filePath)) {
      exitAllow();
    }

    // R4: Escape hatch - allow all reads if env var set
    if (ALLOW_ALL_READS) {
      exitAllow();
    }

    // R4: Check file size for large artifact gating
    // B1: Handle repo-relative pseudo-paths (/.spec/... or .spec/...) on Windows
    let fileSize: number = 0;
    try {
      let statPath: string = filePath;
      try {
        fs.statSync(filePath);
      } catch {
        // Try resolving repo-relative pseudo-path
        if (/^[\\/]?\.spec\//.test(filePath)) {
          statPath = resolveInRepo(filePath.replace(/^[\\/]+/, ''));
        }
      }
      const stats = fs.statSync(statPath);
      fileSize = stats.size;
    } catch {
      // File doesn't exist or can't be accessed - let Read tool handle the error
      exitAllow();
    }

    // R4: Gate large artifact reads
    if (fileSize > MAX_ARTIFACT_BYTES) {
      emit('WARN', 'artifact-size', `Large deliverable (${fileSize} bytes); prefer log/QA`, { path: filePath, size: fileSize });
      // Prevents the orchestrator from pulling a whole large deliverable into
      // its context instead of the run's log or a QA skill, when the operator
      // set TAMDOMA_BLOCK_ARTIFACT_READ=1. Accepts a deliverable at or under
      // the byte threshold, and any read under TAMDOMA_ALLOW_ARTIFACT_READ=1.
      if (BLOCK_LARGE_READS) {
        const message: string = `Blocked large artifact read (${fileSize} > ${MAX_ARTIFACT_BYTES} bytes)`;
        const meta: Record<string, unknown> = { path: filePath };
        emit('BLOCK', 'artifact-size', message, meta);
        exitBlock({
          rule: 'artifact-read-guard',
          code: 'artifact-size',
          skill: null,
          session: hookData.sessionId,
          attempt,
          file: filePath,
          diagnostic: blockLine('artifact-size', message, meta)
        });
      }
    }

    // R2: Rate-limit artifact read warnings (30s interval)
    if (shouldEmitNotice('artifact-read', 30000)) {
      emit('WARN', 'artifact-read', 'Reading deliverable directly; prefer logs or QA skill', { path: filePath });
    }

    // Advisory only - allow (unless BLOCK_LARGE_READS triggered above)
    exitAllow();

  } catch {
    // On any error, fail silently and allow the operation
    exitAllow();
  }
}

main();
