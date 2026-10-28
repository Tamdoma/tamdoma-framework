import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import {
  classifyBrowserMcpRecord,
  classifyStaticBrowserText,
  type BrowserMcpRecord,
} from './browser-policy';
import { normalizePath, repoRoot } from './paths';
import {
  loadReleaseTrees,
  ownedPaths,
  type Tree,
} from '../../skills/admin-factory-update/scripts/run-factory-update';

export interface DefaultBrowserPolicyViolation {
  filePath: string;
  lineNumber: number;
  lineContent: string;
  expectedReplacement: string;
}

export interface DefaultBrowserPolicyScanOptions {
  identity: 'source' | 'consumer';
  forceScanPaths?: readonly string[];
}

export interface DefaultBrowserPolicyScanResult {
  violations: DefaultBrowserPolicyViolation[];
  migrationFindings: DefaultBrowserPolicyViolation[];
  sanctioned: { filePath: string; doc: string }[];
  filesScanned: number;
  summary: string;
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
type JsonObject = { [key: string]: JsonValue };

const NEGATION_MARKERS = ['do not', 'never', 'migrate from', 'instead of', 'formerly', 'forbidden', 'reject', 'block', 'warn'];
const LINE_ONLY_CONTEXT_MARKERS = ['allowed command'];
const ALLOWLIST_PATHS = [
  '.claude/skills/_shared/subroutines/connectors/browser-automation.md',
  '.claude/skills/_shared/subroutines/invoke/browser-pack.md',
  '.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts',
  '.claude/skills/dev-build-astro/libraries/testing-setup.md',
  '.claude/hooks/infrastructure/pack-registry.ts',
  // Sanctioned Playwright entrypoints: the package.json test:e2e:satellite-*
  // allowance covers the satellite specs at runtime; mockup-bundle.spec.mjs is
  // the mockup-asset-bundle criterion-1 proof driven by record-mockup-bundle.ts.
  '.claude/workflow/scripts/e2e/satellite-live-replay.spec.mjs',
  '.claude/workflow/scripts/e2e/satellite-update-replay.spec.mjs',
  '.claude/workflow/scripts/e2e/mockup-bundle.spec.mjs',
  // mockup-video-playback.spec.mjs is the mockup-video-delivery criterion-8
  // proof driven by the U12 verification run over the recorded fixture.
  '.claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs',
  // playwright.config.ts is the launch surface those proofs run under
  // (browser-dies-with-run tags its launchOptions env); listing the specs
  // without their config left the lane unowned.
  '.claude/workflow/scripts/e2e/playwright.config.ts',
  // Documented exception (.claude/docs/browser-default.md#documented-exceptions):
  // the hero first-paint gate needs a pre-page init-script hook and animation
  // playback control that the connector op surface does not yet expose.
  '.claude/skills/dev-build-astro/scripts/verify-first-paint.js',
  // Documented exception (.claude/docs/browser-default.md#documented-exceptions):
  // the lighthouse-floor gate launches Chromium through the Lighthouse CLI with
  // a chrome binary path and headless flags the connector op surface does not
  // expose a lighthouse op for.
  '.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js',
  // Documented exception: the chain capture needs native rendered-font glyph
  // evidence that the connector does not expose; blepsis still owns navigation.
  '.claude/workflow/scripts/capture-chain-evidence.ts',
];

const SANCTIONED_EXCEPTIONS = new Map<string, string>([
  ['.claude/skills/dev-build-astro/scripts/verify-first-paint.js', '.claude/docs/browser-default.md#documented-exceptions'],
  ['.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js', '.claude/docs/browser-default.md#documented-exceptions'],
  ['.claude/workflow/scripts/capture-chain-evidence.ts', '.claude/docs/browser-default.md#chain-evidence-capture-font-gate'],
]);
const ALLOWLIST_PREFIXES = [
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

function listRepoRelativeFiles(rootDir: string, ...segments: string[]): string[] {
  return walkFiles(path.join(rootDir, ...segments)).map(fullPath => toRepoRelative(rootDir, fullPath));
}

interface RootListings {
  skills: string[];
  hooks: string[];
  workflow: string[];
  browserPacks: string[];
  workspaces: string[];
  scripts: string[];
  docs: string[];
}

function gatherSkillMarkdown(skills: string[]): string[] {
  return skills
    .filter(repoRelativePath => {
      if (!repoRelativePath.endsWith('.md')) return false;
      return path.basename(repoRelativePath) === 'SKILL.md' || repoRelativePath.includes('/subroutines/');
    });
}

function gatherHookTypescript(hooks: string[]): string[] {
  return hooks
    .filter(repoRelativePath => repoRelativePath.endsWith('.ts'));
}

function gatherWorkflowFiles(workflow: string[]): string[] {
  return workflow
    .filter(repoRelativePath => WORKFLOW_TEXT_EXTENSIONS.has(path.extname(repoRelativePath)));
}

function gatherSkillScripts(skills: string[]): string[] {
  return skills
    .filter(repoRelativePath => repoRelativePath.includes('/scripts/'));
}

function gatherPackManifests(browserPacks: string[]): string[] {
  return browserPacks
    .filter(repoRelativePath => repoRelativePath.endsWith('/pack.yaml') || repoRelativePath.endsWith('/pack.md'));
}

function gatherWorkspaceBlueprints(workspaces: string[]): string[] {
  return workspaces
    .filter(repoRelativePath => repoRelativePath.includes('/blueprints/'))
    .filter(repoRelativePath => WORKFLOW_TEXT_EXTENSIONS.has(path.extname(repoRelativePath)));
}

function gatherWorkspaceScripts(workspaces: string[]): string[] {
  return workspaces
    .filter(repoRelativePath => repoRelativePath.includes('/scripts/'))
    .filter(repoRelativePath => WORKFLOW_TEXT_EXTENSIONS.has(path.extname(repoRelativePath)));
}

function gatherFrameworkScripts(scripts: string[]): string[] {
  return scripts
    .filter(repoRelativePath => WORKFLOW_TEXT_EXTENSIONS.has(path.extname(repoRelativePath)));
}

function gatherFrameworkDocs(docs: string[]): string[] {
  return docs
    .filter(repoRelativePath => WORKFLOW_TEXT_EXTENSIONS.has(path.extname(repoRelativePath)));
}

function collectCandidateFiles(listings: RootListings): string[] {
  const files = [
    ...gatherSkillMarkdown(listings.skills),
    ...gatherHookTypescript(listings.hooks),
    ...gatherWorkflowFiles(listings.workflow),
    ...gatherSkillScripts(listings.skills),
    ...gatherPackManifests(listings.browserPacks),
    ...gatherWorkspaceBlueprints(listings.workspaces),
    ...gatherWorkspaceScripts(listings.workspaces),
    ...gatherFrameworkScripts(listings.scripts),
    ...gatherFrameworkDocs(listings.docs),
  ];
  return [...new Set(files)].sort();
}

function hasNegationContext(lines: readonly string[], index: number): boolean {
  const currentLine = lines[index].toLowerCase();
  if (LINE_ONLY_CONTEXT_MARKERS.some(marker => currentLine.includes(marker))) {
    return true;
  }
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

    for (const finding of classifyStaticBrowserText(line)) {
      violations.push(buildViolation(filePath, index + 1, line, finding.expectedReplacement));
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

function parseJsonObject(content: string, repoRelativePath: string): JsonObject {
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(content) as JsonValue;
  } catch (error) {
    throw new Error(`${repoRelativePath}: invalid JSON: ${(error as Error).message}`);
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`${repoRelativePath}: expected a JSON object`);
  }
  return parsed;
}

function readOptionalString(value: JsonValue | undefined, fieldPath: string): string {
  if (value === undefined) return '';
  if (typeof value !== 'string') {
    throw new Error(`${fieldPath}: expected a string`);
  }
  return value;
}

function readOptionalStringArray(value: JsonValue | undefined, fieldPath: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string')) {
    throw new Error(`${fieldPath}: expected an array of strings`);
  }
  return value as string[];
}

function readRecordMap(value: JsonValue | undefined, fieldPath: string): JsonObject {
  if (value === null || value === undefined || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${fieldPath}: expected a JSON object`);
  }
  return value;
}

function parseFrameworkMcpRegistry(content: string, repoRelativePath: string): BrowserMcpRecord[] {
  const root = parseJsonObject(content, repoRelativePath);
  const tools = readRecordMap(root.tools, `${repoRelativePath}.tools`);
  return Object.entries(tools).map(([name, value]) => {
    const record = readRecordMap(value, `${repoRelativePath}.tools.${name}`);
    return {
      name,
      description: readOptionalString(record.description, `${repoRelativePath}.tools.${name}.description`),
      command: '',
      args: [],
      url: readOptionalString(record.url, `${repoRelativePath}.tools.${name}.url`),
    };
  });
}

function parseRootMcpRegistry(content: string, repoRelativePath: string): BrowserMcpRecord[] {
  const root = parseJsonObject(content, repoRelativePath);
  const servers = readRecordMap(root.mcpServers, `${repoRelativePath}.mcpServers`);
  return Object.entries(servers).map(([name, value]) => {
    const record = readRecordMap(value, `${repoRelativePath}.mcpServers.${name}`);
    return {
      name,
      description: '',
      command: readOptionalString(record.command, `${repoRelativePath}.mcpServers.${name}.command`),
      args: readOptionalStringArray(record.args, `${repoRelativePath}.mcpServers.${name}.args`),
      url: readOptionalString(record.url, `${repoRelativePath}.mcpServers.${name}.url`),
    };
  });
}

function scanMcpRegistry(
  rootDir: string,
  repoRelativePath: string,
  parseRegistry: (content: string, repoRelativePath: string) => BrowserMcpRecord[]
): DefaultBrowserPolicyViolation[] {
  const fullPath = path.join(rootDir, repoRelativePath);
  if (!fs.existsSync(fullPath)) return [];

  const content = readNormalized(rootDir, repoRelativePath);
  return parseRegistry(content, repoRelativePath).flatMap(record => {
    if (classifyBrowserMcpRecord(record).status !== 'blocked') return [];
    const escapedName = record.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const lineNumber = findLineNumber(content, new RegExp(`"${escapedName}"`));
    const lineContent = content.split('\n')[lineNumber - 1] || `"${record.name}"`;
    return [buildViolation(
      repoRelativePath,
      lineNumber,
      lineContent,
      'Remove browser-shaped MCP registration and use connectors/browser-automation or browser_packs: instead.'
    )];
  });
}

function scanMcpTools(rootDir: string): DefaultBrowserPolicyViolation[] {
  return [
    ...scanMcpRegistry(rootDir, '.claude/mcp-tools.json', parseFrameworkMcpRegistry),
    ...scanMcpRegistry(rootDir, '.mcp.json', parseRootMcpRegistry),
  ];
}

export function detectScanIdentity(rootDir: string): 'source' | 'consumer' {
  if (fs.existsSync(path.join(rootDir, '.claude', 'installed-release'))) return 'consumer';
  try {
    execFileSync('git', ['remote', 'get-url', 'tamdomasource'], { cwd: rootDir, stdio: ['ignore', 'pipe', 'ignore'] });
    return 'consumer';
  } catch {
    return 'source';
  }
}

export function scanDefaultBrowserPolicy(
  rootDir: string = repoRoot(),
  options: DefaultBrowserPolicyScanOptions
): DefaultBrowserPolicyScanResult {
  const forceScanPaths = new Set((options.forceScanPaths || []).map(normalizePath));
  const listings: RootListings = {
    skills: listRepoRelativeFiles(rootDir, '.claude', 'skills'),
    hooks: listRepoRelativeFiles(rootDir, '.claude', 'hooks'),
    workflow: listRepoRelativeFiles(rootDir, '.claude', 'workflow'),
    browserPacks: listRepoRelativeFiles(rootDir, '.claude', 'browser-packs'),
    workspaces: listRepoRelativeFiles(rootDir, '.claude', 'workspaces'),
    scripts: listRepoRelativeFiles(rootDir, '.claude', 'scripts'),
    docs: listRepoRelativeFiles(rootDir, '.claude', 'docs'),
  };
  const files = [...new Set([...collectCandidateFiles(listings), ...forceScanPaths])].sort();
  const scannedFiles = files.filter(filePath => !shouldAllowlist(filePath, forceScanPaths));
  const sanctioned = files
    .filter(filePath => shouldAllowlist(filePath, forceScanPaths))
    .flatMap(filePath => {
      const doc = SANCTIONED_EXCEPTIONS.get(filePath);
      return doc === undefined ? [] : [{ filePath, doc }];
    });
  const violations = scannedFiles.flatMap(filePath => scanTextFile(filePath, readNormalized(rootDir, filePath)));
  const mcpViolations = scanMcpTools(rootDir);
  const allViolations = [...violations, ...mcpViolations];
  const registryFilesScanned = ['.claude/mcp-tools.json', '.mcp.json']
    .filter(repoRelativePath => fs.existsSync(path.join(rootDir, repoRelativePath))).length;
  const filesScanned = scannedFiles.length + registryFilesScanned;

  const owned = options.identity === 'consumer'
    ? ownedPaths({ ...loadReleaseTrees(rootDir), incoming: new Map() as Tree })
    : null;
  const blockingViolations = owned === null
    ? allViolations
    : allViolations.filter(v => owned.has(v.filePath));
  const migrationFindings = owned === null
    ? []
    : allViolations.filter(v => !owned.has(v.filePath));

  return {
    violations: blockingViolations,
    migrationFindings,
    sanctioned,
    filesScanned,
    summary: `default-browser-policy: ${blockingViolations.length} violations across ${filesScanned} files scanned, ${migrationFindings.length} migration findings; ${sanctioned.length} sanctioned exceptions${sanctioned.length === 0 ? '' : ` (${sanctioned.map(entry => entry.filePath).join(', ')})`}, see .claude/docs/browser-default.md#documented-exceptions`,
  };
}
