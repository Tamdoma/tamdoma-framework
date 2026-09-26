/**
 * FORK PRIVATE-SCRATCH VALIDATOR
 *
 * Same-session forks only; cross-session scratch during the session-lease
 * takeover window and Bash writes are not covered. The rule applies to every
 * subagent; parent-named shared scratch outputs and a later subagent editing
 * an earlier subagent's scratch file are refused by design.
 *
 * A fork Write/Edit under scratchpad_dir but outside <scratchpad_dir>/<agent_id>/
 * is blocked. Targets outside scratchpad_dir, callers without agentId or
 * scratchpadDir, and main-session writes are allowed; repo paths are not judged.
 */

import * as fs from 'fs';
import * as path from 'path';
import { emit } from '../infrastructure/hook-logger';
import type { WriteCaller } from './validate-orchestrator-work';

interface ForkScratchResult {
  allowed: boolean;
  message?: string;
}

function canonicalize(target: string): string {
  try {
    return fs.realpathSync(target);
  } catch {
    return path.resolve(target);
  }
}

function resolveTarget(filePath: string, cwd: string): string {
  const resolved = path.resolve(cwd, filePath);
  let ancestor = resolved;
  const missing: string[] = [];
  while (!fs.existsSync(ancestor)) {
    const parent = path.dirname(ancestor);
    if (parent === ancestor) return resolved;
    missing.unshift(path.basename(ancestor));
    ancestor = parent;
  }
  const realAncestor = canonicalize(ancestor);
  return missing.length ? path.join(realAncestor, ...missing) : realAncestor;
}

function isInside(target: string, dir: string): boolean {
  return target === dir || target.startsWith(dir + path.sep);
}

export function validateForkScratch(filePath: string, caller: WriteCaller): ForkScratchResult {
  if (!caller.agentId || !caller.scratchpadDir) {
    return { allowed: true };
  }
  const scratchRoot = canonicalize(caller.scratchpadDir);
  const target = resolveTarget(filePath, caller.cwd ?? process.cwd());
  if (!isInside(target, scratchRoot)) {
    return { allowed: true };
  }
  const ownDir = path.join(scratchRoot, caller.agentId);
  if (isInside(target, ownDir)) {
    return { allowed: true };
  }
  const meta: Record<string, unknown> = {
    path: filePath,
    ownDir,
    caller: caller.agentId
  };
  emit('BLOCK', 'fork-scratch', `Write scratch files under your own directory ${ownDir}`, meta);
  return {
    allowed: false,
    message: `[tamdoma][BLOCK][fork-scratch] Write scratch files under your own directory ${ownDir} path=${filePath} ownDir=${ownDir} caller=${caller.agentId}`
  };
}
