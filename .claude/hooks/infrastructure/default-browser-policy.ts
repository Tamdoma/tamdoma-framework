import * as fs from 'fs';
import * as path from 'path';
import { normalizePath, repoRoot } from './paths';

export interface DefaultBrowserPolicyViolation {
  filePath: string;
  lineNumber: number;
  lineContent: string;
  expectedReplacement: string;
}

export interface DefaultBrowserPolicyScanOptions {
  forceScanPaths?: readonly string[];
}

export interface DefaultBrowserPolicyScanResult {
  violations: DefaultBrowserPolicyViolation[];
  filesScanned: number;
  summary: string;
}

const RAW_BROWSER_CORE_PATTERN = /node\s+.*browser-core(?:[\\/].*scripts[\\/].*browser-core\.mjs|\.mjs)/i;
const PUPPETEER_PATTERN = /require\(['"]puppeteer/i;
const PLAYWRIGHT_PATTERN = /import\s+.*playwright/i;
const RELAY_PATH_PATTERN = /\.claude\/services\/browser-automation/i;
const NEGATION_MARKERS = ['do not', 'never', 'migrate from', 'instead of', 'formerly'];
const ALLOWLIST_PATHS = [
  '.claude/skills/_shared/subroutines/connectors/browser-automation.md',
  '.claude/skills/_shared/subroutines/invoke/browser-pack.md',
  '.claude/hooks/infrastructure/pack-registry.ts',
];
const ALLOWLIST_PREFIXES = [
  '.claude/browser-core/',
  '.claude/docs/',
  '.claude/hooks/tests/fixtures/',
];
const WORKFLOW_TEXT_EXTENSIONS = new Set([
  '.md',
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.yaml',
  '.yml',
  '.sh',
  '.txt',
]);

function normalizeNewlines(content: string): string {
  return content.replace(/\r\n/g, '\n');
}

function readNormalized(rootDir: string, repoRelativePath: string): string {
  return normalizeNewlines(fs.readFileSync(path.join(rootDir, repoRelativePath), 'utf8'));
}

function walkFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];

  const files: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath));
      continue;
    }
    files.push(fullPath);
  }
  return files;
}

function toRepoRelative(rootDir: string, fullPath: string): string {
  return normalizePath(path.relative(rootDir, fullPath));
}

function shouldAllowlist(repoRelativePath: string, forceScanPaths: ReadonlySet<string>): boolean {
  if (forceScanPaths.has(repoRelativePath)) return false;
  if (ALLOWLIST_PATHS.includes(repoRelativePath)) return true;
  return ALLOWLIST_PREFIXES.some(prefix => repoRelativePath.startsWith(prefix));
}

function gatherSkillMarkdown(rootDir: string): string[] {
  const skillsRoot = path.join(rootDir, '.claude', 'skills');
  return walkFiles(skillsRoot)
    .map(fullPath => toRepoRelative(rootDir, fullPath))
    .filter(repoRelativePath => {
      if (!repoRelativePath.endsWith('.md')) return false;
      return path.basename(repoRelativePath) === 'SKILL.md' || repoRelativePath.includes('/subroutines/');
    });
}

function gatherHookTypescript(rootDir: string): string[] {
  const hooksRoot = path.join(rootDir, '.claude', 'hooks');
  return walkFiles(hooksRoot)
    .map(fullPath => toRepoRelative(rootDir, fullPath))
    .filter(repoRelativePath => repoRelativePath.endsWith('.ts'));
}

function gatherWorkflowFiles(rootDir: string): string[] {
  const workflowRoot = path.join(rootDir, '.claude', 'workflow');
  return walkFiles(workflowRoot)
    .map(fullPath => toRepoRelative(rootDir, fullPath))
    .filter(repoRelativePath => WORKFLOW_TEXT_EXTENSIONS.has(path.extname(repoRelativePath)));
}

function gatherSkillScripts(rootDir: string): string[] {
  const skillsRoot = path.join(rootDir, '.claude', 'skills');
  return walkFiles(skillsRoot)
    .map(fullPath => toRepoRelative(rootDir, fullPath))
    .filter(repoRelativePath => repoRelativePath.includes('/scripts/'));
}

function gatherPackManifests(rootDir: string): string[] {
  const packsRoot = path.join(rootDir, '.claude', 'browser-packs');
  return walkFiles(packsRoot)
    .map(fullPath => toRepoRelative(rootDir, fullPath))
    .filter(repoRelativePath => repoRelativePath.endsWith('/pack.yaml'));
}

function collectCandidateFiles(rootDir: string): string[] {
  const files = [
    ...gatherSkillMarkdown(rootDir),
    ...gatherHookTypescript(rootDir),
    ...gatherWorkflowFiles(rootDir),
    ...gatherSkillScripts(rootDir),
    ...gatherPackManifests(rootDir),
  ];
  return [...new Set(files)].sort();
}

function hasNegationContext(lines: readonly string[], index: number): boolean {
  const start = Math.max(0, index - 1);
  const end = Math.min(lines.length - 1, index + 1);
  for (let i = start; i <= end; i++) {
    const lowered = lines[i].toLowerCase();
    if (NEGATION_MARKERS.some(marker => lowered.includes(marker))) {
      return true;
    }
  }
  return false;
}

function buildViolation(
  filePath: string,
  lineNumber: number,
  lineContent: string,
  expectedReplacement: string
): DefaultBrowserPolicyViolation {
  return {
    filePath,
    lineNumber,
    lineContent: lineContent.trim(),
    expectedReplacement,
  };
}

function scanTextFile(filePath: string, content: string): DefaultBrowserPolicyViolation[] {
  const violations: DefaultBrowserPolicyViolation[] = [];
  const lines = content.split('\n');
  let fencedLabel: string | null = null;

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const fenceMatch = line.match(/^```([A-Za-z0-9_-]+)?/);
    if (fenceMatch) {
      if (fencedLabel === null) {
        fencedLabel = (fenceMatch[1] || '').toLowerCase();
      } else {
        fencedLabel = null;
      }
      continue;
    }

    if (fencedLabel === 'historical' || fencedLabel === 'deprecated') {
      continue;
    }
    if (hasNegationContext(lines, index)) {
      continue;
    }

    if (RAW_BROWSER_CORE_PATTERN.test(line)) {
      violations.push(
        buildViolation(
          filePath,
          index + 1,
          line,
          'Use connectors/browser-automation or browser_packs: instead of direct browser-core invocation.'
        )
      );
    }
    if (PUPPETEER_PATTERN.test(line) || PLAYWRIGHT_PATTERN.test(line)) {
      violations.push(
        buildViolation(
          filePath,
          index + 1,
          line,
          'Move browser-engine code into .claude/browser-core/ or route browser work through connectors/browser-automation.'
        )
      );
    }
    if (RELAY_PATH_PATTERN.test(line)) {
      violations.push(
        buildViolation(
          filePath,
          index + 1,
          line,
          'Use connectors/browser-automation instead of the relay-era .claude/services/browser-automation path.'
        )
      );
    }
  }

  return violations;
}

function findLineNumber(content: string, pattern: RegExp): number {
  const lines = content.split('\n');
  for (let index = 0; index < lines.length; index++) {
    if (pattern.test(lines[index])) {
      return index + 1;
    }
  }
  return 1;
}

function scanMcpTools(rootDir: string): DefaultBrowserPolicyViolation[] {
  const repoRelativePath = '.claude/mcp-tools.json';
  const fullPath = path.join(rootDir, repoRelativePath);
  if (!fs.existsSync(fullPath)) return [];

  const content = readNormalized(rootDir, repoRelativePath);
  const parsed = JSON.parse(content) as {
    tools?: Record<string, { description?: string }>;
  };
  const tools = parsed.tools || {};
  const violations: DefaultBrowserPolicyViolation[] = [];

  for (const [key, value] of Object.entries(tools)) {
    const loweredKey = key.toLowerCase();
    const loweredDescription = (value.description || '').toLowerCase();
    const keyMatch =
      loweredKey.startsWith('browser-') ||
      loweredKey.startsWith('chrome-') ||
      loweredKey.includes('-browser-');
    const descriptionMatch =
      loweredDescription.includes('browser automation') ||
      loweredDescription.includes('chrome automation');

    if (!keyMatch && !descriptionMatch) continue;

    const lineNumber = keyMatch
      ? findLineNumber(content, new RegExp(`"${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`))
      : findLineNumber(content, /"description":/);
    const lineContent = content.split('\n')[lineNumber - 1] || `"${key}"`;

    violations.push(
      buildViolation(
        repoRelativePath,
        lineNumber,
        lineContent,
        'Remove browser-shaped MCP registration and use connectors/browser-automation or browser_packs: instead.'
      )
    );
  }

  return violations;
}

export function scanDefaultBrowserPolicy(
  rootDir: string = repoRoot(),
  options: DefaultBrowserPolicyScanOptions = {}
): DefaultBrowserPolicyScanResult {
  const forceScanPaths = new Set((options.forceScanPaths || []).map(normalizePath));
  const files = [...new Set([...collectCandidateFiles(rootDir), ...forceScanPaths])].sort();
  const scannedFiles = files.filter(filePath => !shouldAllowlist(filePath, forceScanPaths));
  const violations = scannedFiles.flatMap(filePath => scanTextFile(filePath, readNormalized(rootDir, filePath)));
  const mcpViolations = scanMcpTools(rootDir);
  const allViolations = [...violations, ...mcpViolations];

  return {
    violations: allViolations,
    filesScanned: scannedFiles.length + (fs.existsSync(path.join(rootDir, '.claude', 'mcp-tools.json')) ? 1 : 0),
    summary: `default-browser-policy: ${allViolations.length} violations across ${scannedFiles.length + (fs.existsSync(path.join(rootDir, '.claude', 'mcp-tools.json')) ? 1 : 0)} files scanned`,
  };
}
