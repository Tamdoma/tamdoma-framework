/**
 * WORKER SCOPE (shared)
 *
 * One home for the file-target scope helpers the read, Bash and write hooks
 * share: home expansion, lexical containment, the repo/spec-root mapping of
 * a target spelling, symlink-following canonicalization, and the bound
 * worker's declaring-candidate resolution.
 *
 * The read-scope block below moved verbatim out of pretool-read.ts
 * (worker-file-read-scope); pretool-read.ts imports it, its behaviour does
 * not change. The candidate resolution mirrors running-dispatches.ts: a
 * caller agent id bound to a dispatch uses that dispatch; an unbound caller
 * id uses the session's open unclaimed fork dispatches. It is synchronous
 * because validateWritePath is synchronous; running-dispatches stays the
 * async facade for its existing callers.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { repoRoot, rootSpecDir, resolveRepoPathField } from './paths';
import { readHookState } from './hook-state-core';
import type { HookStateData, SkillDispatch } from './hook-state-core';
import { resolveDispatchByAgent } from './hook-state-tracking';
import { isInlineSkill, getSkillWorkerContract } from './skill-registry';
import type { HookStdinData } from '../types';

// ---------------------------------------------------------------------------
// Worker file-read scope (worker-file-read-scope)
// ---------------------------------------------------------------------------

export interface ScopeCandidate {
  /** The value the refusal names. */
  raw: string;
  /** The home-expanded candidate before repo/spec mapping. */
  resolved: string;
}

export function expandHome(p: string): string {
  if (p === '~') return os.homedir();
  if (p.startsWith('~/') || p.startsWith('~' + path.sep)) return path.join(os.homedir(), p.slice(2));
  return p;
}

// Directory identity is byte-exact after separator normalization: case-insensitive
// folding would read a case-variant sibling directory as inside the root on
// case-sensitive filesystems (review-B F1).
export function underDir(dir: string, target: string): boolean {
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
export function toScopeAbsolute(raw: string): string {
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
export function canonicalTail(abs: string): string {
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
export function scopeTargets(data: HookStdinData): ScopeCandidate[] {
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
 * The worker's own session folders: the fork session folder
 * (<dirname(transcript_path)>/<session_id>/) when both fields are present,
 * and the scratch session folder (parent of scratchpad_dir when its basename
 * is `scratchpad`, else scratchpad_dir itself). An absent field means no
 * folder of that kind.
 */
export function sessionFolders(sessionId: string | null, transcriptPath: string | null, scratchpadDir: string | null): string[] {
  const folders: string[] = [];
  if (transcriptPath !== null && transcriptPath !== '' && sessionId !== null) {
    folders.push(path.join(path.dirname(transcriptPath), sessionId));
  }
  if (scratchpadDir !== null && scratchpadDir !== '') {
    const scratchpad: string = expandHome(scratchpadDir);
    folders.push(path.basename(scratchpad) === 'scratchpad' ? path.dirname(scratchpad) : scratchpad);
  }
  return folders;
}

/**
 * Allowed when the target lands inside the caller's own session folder
 * (<dirname(transcript_path)>/<session_id>/), the scratch session folder
 * (parent of scratchpad_dir when its basename is `scratchpad`, else
 * scratchpad_dir itself), a lexical descendant of <root>/.claude or
 * <root>/node_modules (even when symlinked), or canonically inside repoRoot()
 * or rootSpecDir(). An absent scratchpad_dir means no scratch allowance.
 */
export function scopeAllows(resolved: string, data: HookStdinData): boolean {
  const abs: string = toScopeAbsolute(resolved);
  const raw: Record<string, unknown> = data.raw;
  const transcript: string | null = typeof raw.transcript_path === 'string' && raw.transcript_path !== ''
    ? raw.transcript_path
    : null;
  const scratchpad: string | null = typeof raw.scratchpad_dir === 'string' && raw.scratchpad_dir !== ''
    ? raw.scratchpad_dir
    : null;
  for (const folder of sessionFolders(data.sessionId, transcript, scratchpad)) {
    if (underDir(folder, abs)) return true;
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
export function scopeRefusedTarget(data: HookStdinData): string | null {
  for (const candidate of scopeTargets(data)) {
    if (!scopeAllows(candidate.resolved, data)) return candidate.raw;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Declaring-candidate resolution and canonical write paths
// ---------------------------------------------------------------------------

export interface WorkerRuleCandidate {
  dispatch: SkillDispatch;
  contract: { commands: string[]; write_keys: string[] };
}

/**
 * The running dispatches this caller is held to: the dispatch its agent id
 * is bound to, else the session's open unclaimed fork dispatches. Synchronous
 * mirror of running-dispatches.ts; throws when the underlying lookup throws
 * so callers fail closed and loud.
 */
export function runningWorkerDispatches(sessionId: string, agentId: string): SkillDispatch[] {
  const state: HookStateData = readHookState(true);
  const bound: SkillDispatch | null = resolveDispatchByAgent(sessionId, agentId, state);
  if (bound !== null) return [bound];
  return Object.values(state.skill_dispatches ?? {}).filter((dispatch: SkillDispatch) =>
    dispatch.session_id === sessionId
    && dispatch.completed_at === undefined
    && dispatch.agent_id === undefined
    && !isInlineSkill(dispatch.skill));
}

/**
 * The candidates whose skill declares a worker_contract, narrowed from
 * runningWorkerDispatches. An empty list means the caller's dispatches
 * declare nothing and the command/write rules do not apply.
 */
export function declaringWorkerCandidates(sessionId: string, agentId: string): WorkerRuleCandidate[] {
  const candidates: WorkerRuleCandidate[] = [];
  for (const dispatch of runningWorkerDispatches(sessionId, agentId)) {
    const contract = getSkillWorkerContract(dispatch.skill);
    if (contract !== null) candidates.push({ dispatch, contract });
  }
  return candidates;
}

/**
 * Canonical form one write target or handoff path value is judged by: home
 * expansion, then the rooted-form resolution (`/x` repo-rooted per
 * resolveRepoPathField, `/.spec/` and `.spec/` under the spec root) through
 * toScopeAbsolute, then the symlink-following tail. Both sides of a
 * comparison resolve through this one mapping so a rooted spelling and its
 * absolute twin compare equal.
 */
export function canonicalScopePath(raw: string): string {
  return canonicalTail(toScopeAbsolute(resolveRepoPathField(expandHome(raw))));
}
