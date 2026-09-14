/**
 * GIT COMMIT MESSAGES + BRANCH NAMING
 *
 * Builds conventional commit messages and branch names from
 * skill prefixes, phase data, and blueprint context.
 */

import { sanitizeBranchName } from './git-ops';

// ============================================================================
// Branch Type Resolution
// ============================================================================

type SkillPrefixKind = 'fix' | 'dev' | 'arch-design' | 'write' | 'test' | 'admin-meta' | 'cast' | 'unknown';

const PREFIX_RULES: ReadonlyArray<readonly [string, SkillPrefixKind]> = [
  ['dev-fix-', 'fix'],
  ['dev-', 'dev'],
  ['arch-', 'arch-design'],
  ['design-', 'arch-design'],
  ['write-', 'write'],
  ['test-', 'test'],
  ['admin-', 'admin-meta'],
  ['meta-', 'admin-meta'],
  ['cast-', 'cast'],
];

const BRANCH_TYPE_BY_KIND: Record<SkillPrefixKind, 'bugfix/' | 'feature/' | 'test/' | 'chore/'> = {
  fix: 'bugfix/',
  dev: 'feature/',
  'arch-design': 'feature/',
  write: 'feature/',
  test: 'test/',
  'admin-meta': 'chore/',
  cast: 'chore/',
  unknown: 'feature/',
};

const COMMIT_TYPE_BY_KIND: Record<SkillPrefixKind, 'fix' | 'feat' | 'docs' | 'test' | 'chore'> = {
  fix: 'fix',
  dev: 'feat',
  'arch-design': 'feat',
  write: 'docs',
  test: 'test',
  'admin-meta': 'chore',
  cast: 'chore',
  unknown: 'feat',
};

function classifySkillPrefix(skillName: string): SkillPrefixKind {
  const lower = skillName.toLowerCase();
  const match = PREFIX_RULES.find(([prefix]) => lower.startsWith(prefix));
  return match ? match[1] : 'unknown';
}

/**
 * Map skill prefix to git branch type prefix.
 */
export function resolveBranchType(skillName: string): 'bugfix/' | 'feature/' | 'test/' | 'chore/' {
  return BRANCH_TYPE_BY_KIND[classifySkillPrefix(skillName)];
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
    const typePrefix = opts.skill ? resolveBranchType(opts.skill) : 'feature/';
    raw = typePrefix + opts.blueprint;
  } else if (opts.skill) {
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
  let body = logContent;
  if (body.startsWith('---')) {
    const endIdx = body.indexOf('---', 3);
    if (endIdx !== -1) {
      body = body.slice(endIdx + 3);
    }
  }

  const lines = body.split('\n');
  let paragraph = '';
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (paragraph) break;
      continue;
    }
    if (trimmed.startsWith('#')) continue;

    if (paragraph) paragraph += ' ';
    paragraph += trimmed;
  }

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
function resolveCommitType(skillName: string): 'fix' | 'feat' | 'docs' | 'test' | 'chore' {
  return COMMIT_TYPE_BY_KIND[classifySkillPrefix(skillName)];
}
