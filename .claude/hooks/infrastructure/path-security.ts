import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError } from './frontmatter-utils';
import { activeWorkspace, normalizePath as normalizeRepoPath, workspaceSpecRelative } from './paths';

export const BATCH_SCRATCH_ROOT = '.temp/batch-scratch';

function getWorkspaceSpecPrefixes(): string[] {
  const relativePath = workspaceSpecRelative();
  return relativePath !== '.spec' ? [`/${relativePath}/`, `${relativePath}/`] : [];
}

export function normalizeRepoRelativePath(value: string): string {
  return normalizeRepoPath(value).replace(/^\/+/, '').replace(/\/+$/, '');
}

function workspaceAtResolutionRoot(resolutionRoot?: string): string | null {
  if (!resolutionRoot) {
    return activeWorkspace();
  }

  const statePath = path.join(resolutionRoot, '.spec', 'orchestrator', 'state.md');
  if (!fs.existsSync(statePath)) {
    return null;
  }

  const frontmatter = extractFrontmatter(fs.readFileSync(statePath, 'utf8'));
  if (!frontmatter || isFrontmatterError(frontmatter)) {
    return null;
  }

  return typeof frontmatter.workspace === 'string' && frontmatter.workspace
    ? frontmatter.workspace
    : null;
}

export function isActiveNamedWorkspaceArtifactPath(value: string, resolutionRoot?: string): boolean {
  const workspace = workspaceAtResolutionRoot(resolutionRoot);
  if (!workspace || workspace === 'global') {
    return false;
  }

  const normalizedPath = normalizeRepoRelativePath(value);
  const normalizedWorkspace = normalizeRepoRelativePath(workspace);
  return normalizedPath === normalizedWorkspace || normalizedPath.startsWith(`${normalizedWorkspace}/`);
}

export function validatePathSecurity(inputPath: unknown, key: string): string | null {
  if (typeof inputPath !== 'string') {
    return `Invalid path for input ${key}: expected string, got ${typeof inputPath}`;
  }

  if (inputPath.trim() === '') {
    return `Invalid path for input ${key}: path cannot be empty`;
  }

  if (/^[A-Za-z]:[/\\]/.test(inputPath)) {
    return `Invalid path for input ${key}: absolute Windows paths not allowed`;
  }

  if (/^[/\\]{2}/.test(inputPath)) {
    return `Invalid path for input ${key}: UNC paths not allowed`;
  }

  // Trim the same edges repeated resolver normalization would remove.
  const edgeDecoration = /[\s"']/;
  let start = 0;
  let end = inputPath.length;
  while (start < end && edgeDecoration.test(inputPath[start])) {
    start++;
  }
  while (end > start && edgeDecoration.test(inputPath[end - 1])) {
    end--;
  }
  const segments = inputPath.slice(start, end).toLowerCase().split(/[/\\]/);
  const lastSegment = segments.length - 1;
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (segment === '..') {
      return `Invalid path for input ${key}: path traversal (..) not allowed`;
    }
    if (
      segment === '.git' ||
      segment === '.env' ||
      segment === '.envrc' ||
      segment === '.env.local' ||
      /^\.env\..*\.local$/.test(segment) ||
      (i < lastSegment && (segment === 'secret' || segment === 'secrets'))
    ) {
      return `Invalid path for input ${key}: access to sensitive paths not allowed`;
    }
  }

  const validPrefixes = [
    '/.spec/', '.spec/',
    '/.claude/', '.claude/',
    '/.temp/', '.temp/',
    './',
    ...getWorkspaceSpecPrefixes()
  ];
  const isValidPrefix = validPrefixes.some(prefix => inputPath.startsWith(prefix))
    || isActiveNamedWorkspaceArtifactPath(inputPath);
  const isRelative = inputPath === '.' || /^[a-zA-Z0-9_]/.test(inputPath);

  if (!isValidPrefix && !isRelative) {
    return `Invalid path for input ${key}: must be repo-relative (start with /.spec/, .spec/, /.claude/, .claude/, /.temp/, .temp/, or relative path)`;
  }

  return null;
}

export function validateOutputPathPolicy(outputPath: string, key: string): string | null {
  const allowedOutputPrefixes = [
    '/.spec/', '.spec/',
    '/.temp/', '.temp/',
    ...getWorkspaceSpecPrefixes()
  ];
  const hasAllowedPrefix = allowedOutputPrefixes.some(prefix => outputPath.startsWith(prefix));
  const isDeliverableKey = key === 'outputs.deliverable_dir';

  if (!hasAllowedPrefix && !(isDeliverableKey && isActiveNamedWorkspaceArtifactPath(outputPath))) {
    return `Invalid output path for ${key}: all outputs must target /.spec/ or /.temp/ directories; only outputs.deliverable_dir may instead target the active named workspace artifact root derived from /.spec/orchestrator/state.md, got: ${outputPath}`;
  }

  return null;
}

export function normalizeBatchScratchDir(value: string): string | null {
  const key: string = 'outputs.scratch_dir';
  if (validatePathSecurity(value, key) || validateOutputPathPolicy(value, key)) {
    return null;
  }

  const normalized: string = path.posix.normalize(normalizeRepoRelativePath(value));
  return normalized.startsWith(`${BATCH_SCRATCH_ROOT}/`) ? normalized : null;
}
