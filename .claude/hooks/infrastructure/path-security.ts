import { normalizePath as normalizeRepoPath, workspaceSpecRelative } from './paths';

function getWorkspaceSpecPrefixes(): string[] {
  const relativePath = workspaceSpecRelative();
  return relativePath !== '.spec' ? [`/${relativePath}/`, `${relativePath}/`] : [];
}

export function normalizeRepoRelativePath(value: string): string {
  return normalizeRepoPath(value).replace(/^\/+/, '').replace(/\/+$/, '');
}

export function validatePathSecurity(inputPath: unknown, key: string): string | null {
  if (typeof inputPath !== 'string') {
    return `Invalid path for input ${key}: expected string, got ${typeof inputPath}`;
  }

  if (inputPath.trim() === '') {
    return `Invalid path for input ${key}: path cannot be empty`;
  }

  if (inputPath.includes('..')) {
    return `Invalid path for input ${key}: path traversal (..) not allowed`;
  }

  if (/^[A-Za-z]:[/\\]/.test(inputPath)) {
    return `Invalid path for input ${key}: absolute Windows paths not allowed`;
  }

  if (/^[/\\]{2}/.test(inputPath)) {
    return `Invalid path for input ${key}: UNC paths not allowed`;
  }

  const sensitivePatterns: RegExp[] = [
    /^\.git([/\\]|$)/i,
    /[/\\]\.git([/\\]|$)/i,
    /^\.env/i,
    /credentials/i,
    /secrets?[/\\]/i
  ];
  for (const pattern of sensitivePatterns) {
    if (pattern.test(inputPath)) {
      return `Invalid path for input ${key}: access to sensitive paths not allowed`;
    }
  }

  const validPrefixes: string[] = [
    '/.spec/', '.spec/',
    '/.claude/', '.claude/',
    '/.temp/', '.temp/',
    './',
    ...getWorkspaceSpecPrefixes()
  ];
  const isValidPrefix: boolean = validPrefixes.some(prefix => inputPath.startsWith(prefix));
  const isRelative: boolean = inputPath === '.' || /^[a-zA-Z0-9_]/.test(inputPath);

  if (!isValidPrefix && !isRelative) {
    return `Invalid path for input ${key}: must be repo-relative (start with /.spec/, .spec/, /.claude/, .claude/, /.temp/, .temp/, or relative path)`;
  }

  return null;
}

export function validateOutputPathPolicy(outputPath: string, key: string): string | null {
  const allowedOutputPrefixes: string[] = [
    '/.spec/', '.spec/',
    '/.temp/', '.temp/',
    ...getWorkspaceSpecPrefixes()
  ];
  const hasAllowedPrefix: boolean = allowedOutputPrefixes.some(prefix => outputPath.startsWith(prefix));

  if (!hasAllowedPrefix) {
    return `Invalid output path for ${key}: outputs must target /.spec/ or /.temp/ directories, got: ${outputPath}`;
  }

  return null;
}
