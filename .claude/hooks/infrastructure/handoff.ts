/**
 * HANDOFF HELPERS
 *
 * Shared utilities for resolving and reading Tamdoma handoff JSON files.
 *
 * Framework convention:
 * - Paths starting with "/" are repo-root relative (e.g., "/.spec/..."),
 *   even on Windows where Node treats "/" as OS-absolute.
 * - UTF-8 BOM is stripped before JSON.parse (common on Windows).
 */

import * as fs from 'fs';
import * as path from 'path';
import { repoRoot, resolveRepoPathField } from './paths';
import type { ParsedHandoff } from '../types';

function stripBom(content: string): string {
  return typeof content === 'string' ? content.replace(/^\uFEFF/, '') : content;
}

function normalizePathLike(inputPath: string | null | undefined): string {
  return String(inputPath || '').trim().replace(/^["']|["']$/g, '');
}

/**
 * Resolve a repo-root-relative or absolute path to a full OS path.
 */
export function resolveRepoPath(inputPath: string): string | null {
  const p0 = normalizePathLike(inputPath);
  if (!p0) return null;

  const p = p0.replace(/\\/g, '/');

  if (/^\/?\.spec(?:\/|$)/.test(p)) {
    return resolveRepoPathField(p0);
  }

  if (p.startsWith('/')) {
    return path.join(repoRoot(), p.replace(/^\//, ''));
  }

  if (path.isAbsolute(p0)) {
    // Boundary check: absolute paths must resolve within repo root
    try {
      const resolved = fs.realpathSync(p0);
      const root = fs.realpathSync(repoRoot());
      if (!resolved.startsWith(root + path.sep) && resolved !== root) return null;
      return resolved;
    } catch {
      return null; // Path doesn't exist or can't be resolved
    }
  }

  return path.join(repoRoot(), p0);
}

function readJsonFile(fullPath: string): unknown {
  const content = stripBom(fs.readFileSync(fullPath, 'utf8'));
  return JSON.parse(content);
}

/**
 * Parse handoff JSON from a path-like value.
 */
export function parseHandoffFile(inputPath: string): { handoff: ParsedHandoff; fullPath: string } | null {
  try {
    const fullPath = resolveRepoPath(inputPath);
    if (!fullPath || !fs.existsSync(fullPath)) return null;
    return { handoff: readJsonFile(fullPath) as ParsedHandoff, fullPath };
  } catch {
    return null;
  }
}

/**
 * Extract a handoff JSON path from freeform text (Agent prompt).
 */
export function extractHandoffPathFromText(text: string | null | undefined): string | null {
  if (!text) return null;

  const match = String(text).match(
    /([\\/]?\.spec[\\/](?:workspaces[\\/][^\\/]+[\\/])?orchestrator[\\/]handoffs[\\/][^\s"'`]+\.json)/i
  );
  if (!match) return null;

  return match[1].replace(/\\/g, '/').replace(/[),.;]+$/g, '');
}
