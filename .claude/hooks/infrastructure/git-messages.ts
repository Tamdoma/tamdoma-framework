/**
 * GIT COMMIT MESSAGES + BRANCH NAMING
 *
 * Builds conventional commit messages and branch names from
 * skill prefixes, phase data, and blueprint context.
 */

import * as fs from 'fs';
import { sanitizeBranchName } from './git-ops';
import { resolveInRepo } from './paths';

// ============================================================================
// Branch Type Resolution
// ============================================================================

/**
 * Map skill prefix to git branch type prefix.
 */
export function resolveBranchType(skillName: string): string {
  const lower = skillName.toLowerCase();

  // dev-fix-* => bugfix/
  if (lower.startsWith('dev-fix-')) return 'bugfix/';

  // dev-* (not dev-fix-*) => feature/
  if (lower.startsWith('dev-')) return 'feature/';

  // arch-*, design-*, write-* => feature/
  if (lower.startsWith('arch-') || lower.startsWith('design-') || lower.startsWith('write-')) return 'feature/';

  // improve-* => refactor/
  if (lower.startsWith('improve-')) return 'refactor/';

  // test-* => test/
  if (lower.startsWith('test-')) return 'test/';

  // admin-*, meta-* => chore/
  if (lower.startsWith('admin-') || lower.startsWith('meta-')) return 'chore/';

  // cast-* => chore/
  if (lower.startsWith('cast-')) return 'chore/';

  return 'feature/';
}

// ============================================================================
// Branch Naming
// ============================================================================

/**
 * Build a sanitized branch name from context.
 */
export function buildBranchName(opts: {
  mode: 'blueprint' | 'direct';
  blueprint?: string;
  skill?: string;
}): string {
  let raw: string;

  if (opts.mode === 'blueprint' && opts.blueprint) {
    // Blueprint mode: type/blueprint-name
    const typePrefix = opts.skill ? resolveBranchType(opts.skill) : 'feature/';
    raw = typePrefix + opts.blueprint;
  } else if (opts.skill) {
    // Direct mode: type/skill-name
    const typePrefix = resolveBranchType(opts.skill);
    raw = typePrefix + opts.skill;
  } else {
    raw = 'feature/auto-branch';
  }

  return sanitizeBranchName(raw);
}

// ============================================================================
// Commit Messages
// ============================================================================

/**
 * Build commit message for a completed phase.
 */
export function buildPhaseCommitMessage(opts: {
  phase: string;
  total: number;
  phaseIndex: number;
  blueprint: string;
  skill: string;
  deliverables?: string[];
  coAuthor?: string;
}): string {
  const type = resolveCommitType(opts.skill);
  const scope = opts.blueprint;
  const subject = `${opts.phase} complete (${opts.phaseIndex + 1}/${opts.total})`;

  let message = `${type}(${scope}): ${subject}`;

  // Body: list deliverables if any
  if (opts.deliverables && opts.deliverables.length > 0) {
    message += '\n\n';
    message += opts.deliverables.map(d => `- ${d}`).join('\n');
  }

  // Co-author trailer
  if (opts.coAuthor) {
    message += `\n\nCo-Authored-By: ${opts.coAuthor}`;
  }

  return message;
}

/**
 * Build commit message for a completed task (single skill).
 */
export function buildTaskCommitMessage(opts: {
  skill: string;
  summary?: string;
  deliverables?: string[];
  coAuthor?: string;
}): string {
  const type = resolveCommitType(opts.skill);
  const subject = opts.summary || opts.skill;

  let message = `${type}: ${subject}`;

  if (opts.deliverables && opts.deliverables.length > 0) {
    message += '\n\n';
    message += opts.deliverables.map(d => `- ${d}`).join('\n');
  }

  if (opts.coAuthor) {
    message += `\n\nCo-Authored-By: ${opts.coAuthor}`;
  }

  return message;
}

/**
 * Build merge commit message.
 */
export function buildMergeCommitMessage(opts: {
  branch: string;
  phasesCompleted?: number;
  totalCommits?: number;
}): string {
  let message = `merge: ${opts.branch}`;

  const details: string[] = [];
  if (opts.phasesCompleted) details.push(`${opts.phasesCompleted} phases`);
  if (opts.totalCommits) details.push(`${opts.totalCommits} commits`);

  if (details.length > 0) {
    message += ` (${details.join(', ')})`;
  }

  return message;
}

// ============================================================================
// Log Summary Extraction
// ============================================================================

/**
 * Extract a summary from a log file's content.
 * Returns the first non-frontmatter paragraph, truncated to 72 chars.
 */
export function extractLogSummary(logContent: string): string {
  // Strip YAML frontmatter
  let body = logContent;
  if (body.startsWith('---')) {
    const endIdx = body.indexOf('---', 3);
    if (endIdx !== -1) {
      body = body.slice(endIdx + 3);
    }
  }

  // Find first non-empty paragraph
  const lines = body.split('\n');
  let paragraph = '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (paragraph) break;
      continue;
    }
    // Skip markdown headers
    if (trimmed.startsWith('#')) continue;

    if (paragraph) paragraph += ' ';
    paragraph += trimmed;
  }

  // Truncate
  if (paragraph.length > 72) {
    paragraph = paragraph.slice(0, 69) + '...';
  }

  return paragraph || 'automated commit';
}

// ============================================================================
// Internal Helpers
// ============================================================================

/**
 * Map skill prefix to conventional commit type.
 */
function resolveCommitType(skillName: string): string {
  const lower = skillName.toLowerCase();

  if (lower.startsWith('dev-fix-')) return 'fix';
  if (lower.startsWith('dev-')) return 'feat';
  if (lower.startsWith('arch-') || lower.startsWith('design-')) return 'feat';
  if (lower.startsWith('write-')) return 'docs';
  if (lower.startsWith('improve-')) return 'refactor';
  if (lower.startsWith('test-')) return 'test';
  if (lower.startsWith('admin-') || lower.startsWith('meta-')) return 'chore';
  if (lower.startsWith('cast-')) return 'chore';

  return 'feat';
}
