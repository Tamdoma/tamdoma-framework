import { createHash } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import * as yaml from 'js-yaml';
import {
  readProcessOutput,
  sshExec,
  type SshExecOptions,
  type SshExecOutcome,
  type SshParams,
  type SshTransportFailureReason,
  unwrapRemoteExit
} from '../_internal/ssh';
import type { IntegrationCommandResult, IntegrationContext } from '../_internal/types';

export type ExportTier = 'core' | 'extended' | 'full';
export type StructuredDataExtractionState = 'enabled' | 'not_captured';

export interface CrawlFileEntry {
  name: string;
  type: 'export-tab' | 'bulk-export' | 'report' | 'unknown';
  source: string;
  rows: number;
}

export interface RunProvenance {
  run_id: string;
  site: string;
  crawl_start: string;
  crawl_end: string;
  sf_version: string;
  config_profile: string | null;
  config_sha256: string | null;
  export_tier: ExportTier;
  auth_config: string | null;
  crawl_list: string | null;
}

export interface CrawlManifest {
  run_id: string;
  site: string;
  site_slug: string;
  crawl_start: string;
  crawl_end: string;
  vps_host_alias: string;
  sf_version: string;
  config_profile: string | null;
  config_sha256: string | null;
  export_tier: ExportTier;
  auth_config: string | null;
  crawl_list: string | null;
  structured_data_extraction: StructuredDataExtractionState;
  export_format: 'csv';
  files: CrawlFileEntry[];
  status: 'complete' | 'failed';
  failure_reason?: string;
  url_count: number;
  error_count: number;
}

export interface CrawlResult {
  manifestPath: string;
  crawlDir: string;
  rawDir: string;
  remotePath: string;
  localRelativePath: string;
  exportTier: ExportTier;
  skippedCrawl: boolean;
  runId: string;
  crawlStart: string;
  crawlEnd: string;
  manifest: CrawlManifest;
}

interface ScpDownloadOptions extends SshParams {
  remotePath: string;
  localPath: string;
  timeoutMs?: number;
}

interface ScpUploadOptions extends SshParams {
  localPath: string;
  remotePath: string;
  timeoutMs?: number;
}

interface SeoSpiderSettings {
  sshHostEnv: string;
  sshUserEnv: string;
  sfCliPath: string;
  sfConfigDir: string;
  defaultOutputDir: string;
  defaultExportTier: ExportTier;
  approvedProfiles: Record<string, string>;
}

interface CrawlExecutionOptions {
  ctx: IntegrationContext;
  url: string;
  skipCrawl?: string | false;
  exportTier?: ExportTier;
  config?: string;
  authConfig?: string;
  listPath?: string;
}

interface BuildCommandOptions {
  settings: SeoSpiderSettings;
  sshUser: string;
  url: string;
  remoteCrawlDir: string;
  exportTier: ExportTier;
  configName?: string;
  configPath?: string;
  authConfigName?: string;
  listRemotePath?: string;
}

interface DoctorStep {
  name: string;
  ok: boolean;
  kind: 'ok' | 'local-failure' | 'remote-failure' | 'transport-failure' | 'timeout';
  detail: string;
  required: boolean;
}

interface RuntimeHooks {
  commandExists: (command: string) => boolean;
  sshExec: (options: SshExecOptions) => Promise<SshExecOutcome>;
  scpDownload: (options: ScpDownloadOptions) => Promise<void>;
  scpUpload: (options: ScpUploadOptions) => Promise<void>;
  rename: (src: string, dest: string) => Promise<void>;
  now: () => Date;
}

const DEFAULT_TIMEOUT_MS = 30_000;
const RETRYABLE_SCP_ATTEMPTS = 2;
const MIN_REMOTE_FREE_KB = 2_000_000;
const SEO_WORKSPACE_NAME = 'seo';
const SSH_USER_PLACEHOLDER = '<ssh-user>';

const EXPORT_TIER_FLAGS: Record<ExportTier, { exportTabs: string[]; bulkExport: string[]; saveReport: string[] }> = {
  core: {
    exportTabs: ['Internal:All', 'Response Codes:Client Error (4xx)'],
    bulkExport: [],
    saveReport: ['Crawl Overview']
  },
  extended: {
    exportTabs: [
      'Internal:All',
      'Response Codes:Client Error (4xx)',
      'Response Codes:Server Error (5xx)',
      'Page Titles:All',
      'Meta Description:All',
      'H1:All',
      'Canonicals:All',
      'Directives:All',
      'Images:Missing Alt Text'
    ],
    bulkExport: ['Links:All Inlinks'],
    saveReport: ['Crawl Overview']
  },
  full: {
    exportTabs: [
      'Internal:All',
      'Response Codes:Client Error (4xx)',
      'Response Codes:Server Error (5xx)',
      'Page Titles:All',
      'Meta Description:All',
      'H1:All',
      'H2:All',
      'Canonicals:All',
      'Directives:All',
      'Images:Missing Alt Text',
      'Structured Data:All',
      'Sitemaps:All',
      'Security:All',
      'URL:All',
      'Hreflang:All',
      'Content:All',
      'Images:All',
      'JavaScript:All',
      'Pagination:All',
      'Security:Missing HSTS Header',
      'Security:Missing X-Content-Type-Options Header',
      'Security:Missing X-Frame-Options Header',
      'Security:Missing Content-Security-Policy Header',
      'Security:Missing Secure Referrer-Policy Header'
    ],
    bulkExport: ['Links:All Inlinks', 'Links:All Outlinks', 'Response Codes:Redirection (3xx) Inlinks', 'Structured Data:Contains Structured Data'],
    saveReport: ['Crawl Overview', 'Redirects:All Redirects', 'Redirects:Redirect Chains', 'Structured Data:Validation Errors & Warnings']
  }
};

const runtimeState: { override: Partial<RuntimeHooks> | null } = {
  override: null
};

function quoteForPowerShell(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function buildPowerShellCommand(script: string): string {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  return `powershell.exe -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -EncodedCommand ${encoded}`;
}

function toRemoteWindowsPath(value: string): string {
  return value.trim().replace(/\//g, '\\');
}

function toScpRemotePath(value: string): string {
  return toRemoteWindowsPath(value).replace(/\\/g, '/');
}

function joinRemoteWindowsPath(root: string, ...segments: string[]): string {
  return path.win32.join(toRemoteWindowsPath(root), ...segments.map((segment) => segment.replace(/[\\/]+/g, '\\')));
}

function isExplicitWindowsPath(value: string): boolean {
  return /^[a-zA-Z]:/.test(value) || value.includes('\\') || value.includes('/');
}

function buildCliAvailabilityScript(sfCliPath: string): string {
  if (isExplicitWindowsPath(sfCliPath)) {
    return [
      `$cliPath = ${quoteForPowerShell(toRemoteWindowsPath(sfCliPath))}`,
      `if (Test-Path -LiteralPath $cliPath -PathType Leaf) { [Console]::Out.Write($cliPath); exit 0 }`,
      'exit 1'
    ].join('\n');
  }

  return [
    `$command = Get-Command -Name ${quoteForPowerShell(sfCliPath)} -ErrorAction SilentlyContinue`,
    'if ($null -eq $command) { exit 1 }',
    '[Console]::Out.Write($command.Source)'
  ].join('\n');
}

export function resolveRemoteSfConfigDir(sfConfigDir: string, sshUser: string): string {
  const trimmed = sfConfigDir.trim();
  if (trimmed.includes(SSH_USER_PLACEHOLDER)) {
    return trimmed.replaceAll(SSH_USER_PLACEHOLDER, sshUser.trim());
  }
  return trimmed;
}

function getString(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing required seo-spider config field: ${label}`);
  }
  return value.trim();
}

function normalizeExportTier(value: unknown, fallback: ExportTier): ExportTier {
  if (value === 'core' || value === 'extended' || value === 'full') {
    return value;
  }
  return fallback;
}

function basenameWithoutExtension(fileName: string): string {
  const parsed = path.parse(fileName);
  return parsed.name.replace(/_/g, ' ').trim();
}

function classifyFileEntry(fileName: string): { type: CrawlFileEntry['type']; source: string } {
  const normalized = fileName.toLowerCase();
  if (normalized.endsWith('.csv')) {
    return { type: 'export-tab', source: basenameWithoutExtension(fileName) };
  }
  if (normalized.endsWith('.crawl') || normalized.endsWith('.srp')) {
    return { type: 'report', source: basenameWithoutExtension(fileName) };
  }
  return { type: 'unknown', source: basenameWithoutExtension(fileName) };
}

function formatTimestamp(date: Date): string {
  return date.toISOString().replace(/:/g, '-').replace(/\.\d{3}Z$/, 'Z');
}

function parseOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

function commandExists(command: string): boolean {
  return typeof Bun.which === 'function' ? Bun.which(command) !== null : true;
}

function getRuntime(): RuntimeHooks {
  return {
    commandExists: runtimeState.override?.commandExists ?? commandExists,
    sshExec: runtimeState.override?.sshExec ?? sshExec,
    scpDownload: runtimeState.override?.scpDownload ?? scpDownload,
    scpUpload: runtimeState.override?.scpUpload ?? scpUpload,
    rename: runtimeState.override?.rename ?? fsp.rename,
    now: runtimeState.override?.now ?? (() => new Date())
  };
}

function ensureUrlArg(value: unknown, command: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${command} requires --url <target>`);
  }
  return value.trim();
}

export function newRunId(): string {
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(4)), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');
  return `${formatTimestamp(getRuntime().now())}-${suffix}`;
}

export function parseRunProvenance(json: string): RunProvenance {
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch (error) {
    throw new Error(`Could not parse provenance JSON: ${(error as Error).message}`);
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    throw new Error('Could not parse provenance: expected a JSON object');
  }

  const record = raw as Record<string, unknown>;
  const requiredString = (key: string): string => {
    const value = record[key];
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`Could not parse provenance: missing or invalid ${key}`);
    }
    return value;
  };
  const nullableString = (key: string): string | null => {
    const value = record[key];
    if (value === null) {
      return null;
    }
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`Could not parse provenance: missing or invalid ${key}`);
    }
    return value;
  };
  const crawlList = (): string | null => {
    const value = record.crawl_list;
    if (value === undefined || value === null) {
      return null;
    }
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error('Could not parse provenance: missing or invalid crawl_list');
    }
    return value;
  };
  const runId = requiredString('run_id');
  const exportTier = record.export_tier;
  if (exportTier !== 'core' && exportTier !== 'extended' && exportTier !== 'full') {
    throw new Error('Could not parse provenance: missing or invalid export_tier');
  }

  return {
    run_id: runId,
    site: requiredString('site'),
    crawl_start: requiredString('crawl_start'),
    crawl_end: requiredString('crawl_end'),
    sf_version: requiredString('sf_version'),
    config_profile: nullableString('config_profile'),
    config_sha256: nullableString('config_sha256'),
    export_tier: exportTier,
    auth_config: nullableString('auth_config'),
    crawl_list: crawlList()
  };
}

function walkUpFind(startDir: string): string | null {
  let current = path.resolve(startDir);
  const root = path.parse(current).root;

  while (true) {
    const candidate = path.join(current, '.claude', 'workflow', 'orchestrator.md');
    if (fs.existsSync(candidate)) {
      return current;
    }
    if (current === root) {
      return null;
    }
    current = path.dirname(current);
  }
}

export function repoRoot(): string {
  const fromEnv = process.env.CLAUDE_PROJECT_DIR?.trim();
  if (fromEnv) {
    return path.resolve(fromEnv);
  }

  const fromCwd = walkUpFind(process.cwd());
  if (fromCwd) {
    return fromCwd;
  }

  const fromDirname = walkUpFind(__dirname);
  if (fromDirname) {
    return fromDirname;
  }

  throw new Error('Could not resolve repository root for seo-spider integration');
}

function normalizeRelativeDir(value: unknown, label: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing required workspace manifest field: ${label}`);
  }
  return value.trim().replace(/\\/g, '/').replace(/^\/+/, '').replace(/\/+$/, '');
}

function loadWorkspaceArtifactRoot(workspaceName: string): string {
  const manifestPath = path.join(repoRoot(), '.claude', 'workspaces', workspaceName, 'manifest.yaml');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Missing workspace manifest for seo-spider integration: ${manifestPath}`);
  }

  const raw = fs.readFileSync(manifestPath, 'utf8');
  const parsed = yaml.load(raw) as { default_artifact_root?: unknown } | null;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`Invalid workspace manifest for seo-spider integration: ${manifestPath}`);
  }

  return normalizeRelativeDir(parsed.default_artifact_root, 'default_artifact_root');
}

export function getSeoWorkspaceArtifactRoot(): string {
  const relativeRoot = loadWorkspaceArtifactRoot(SEO_WORKSPACE_NAME);
  return path.join(repoRoot(), ...relativeRoot.split('/'));
}

export function getSeoSiteArtifactRoot(siteSlug: string): string {
  return path.join(getSeoWorkspaceArtifactRoot(), siteSlug);
}

export function siteSlugFromUrl(url: string): string {
  const normalized = url.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '');
  const withoutQuery = normalized.split(/[?#]/, 1)[0] ?? normalized;
  const slug = withoutQuery.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (!slug) {
    throw new Error(`Could not derive site slug from url: ${url}`);
  }
  return slug;
}

function normalizeApprovedProfiles(value: unknown): Record<string, string> {
  if (value === undefined || value === null) {
    return {};
  }
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Invalid seo-spider config field: settings.approved_profiles (expected a profile-name to sha256-digest map)');
  }
  const approved: Record<string, string> = {};
  for (const [name, digest] of Object.entries(value as Record<string, unknown>)) {
    const profileName = name.trim();
    const normalizedDigest = typeof digest === 'string' ? digest.trim().toLowerCase() : '';
    if (!profileName || !/^[0-9a-f]{64}$/.test(normalizedDigest)) {
      throw new Error(`Invalid seo-spider config field: settings.approved_profiles.${name} (expected a 64-hex sha256 digest)`);
    }
    approved[profileName] = normalizedDigest;
  }
  return approved;
}

export function getSeoSpiderSettings(settings: Record<string, unknown>): SeoSpiderSettings {
  return {
    sshHostEnv: getString(settings.ssh_host_env, 'settings.ssh_host_env'),
    sshUserEnv: getString(settings.ssh_user_env, 'settings.ssh_user_env'),
    sfCliPath: getString(settings.sf_cli_path, 'settings.sf_cli_path'),
    sfConfigDir: getString(settings.sf_config_dir, 'settings.sf_config_dir'),
    defaultOutputDir: getString(settings.default_output_dir, 'settings.default_output_dir'),
    defaultExportTier: normalizeExportTier(settings.default_export_tier, 'extended'),
    approvedProfiles: normalizeApprovedProfiles(settings.approved_profiles)
  };
}

export function sshParamsFromContext(ctx: Pick<IntegrationContext, 'settings' | 'envValues'>): SshParams {
  const settings = getSeoSpiderSettings(ctx.settings);
  const host = ctx.envValues[settings.sshHostEnv]?.trim();
  const user = ctx.envValues[settings.sshUserEnv]?.trim();
  const keyPath = ctx.envValues['SEO_SPIDER_SSH_KEY_PATH']?.trim();
  if (!host) {
    throw new Error(`Missing required seo-spider env var: ${settings.sshHostEnv}`);
  }
  if (!user) {
    throw new Error(`Missing required seo-spider env var: ${settings.sshUserEnv}`);
  }
  if (!keyPath) {
    throw new Error('Missing required seo-spider env var: SEO_SPIDER_SSH_KEY_PATH');
  }
  return { host, user, keyPath };
}

export async function scpUpload(options: ScpUploadOptions): Promise<void> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= RETRYABLE_SCP_ATTEMPTS; attempt += 1) {
    const proc = Bun.spawn(
      [
        'scp',
        '-i',
        options.keyPath,
        '-r',
        '-o',
        'BatchMode=yes',
        '-o',
        'ConnectTimeout=10',
        options.localPath,
        `${options.user}@${options.host}:${options.remotePath}`
      ],
      {
        cwd: repoRoot(),
        stdout: 'pipe',
        stderr: 'pipe'
      }
    );

    const timer = setTimeout(() => {
      proc.kill();
    }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

    try {
      const [stdout, stderr, exitCode] = await Promise.all([
        readProcessOutput(proc.stdout),
        readProcessOutput(proc.stderr),
        proc.exited
      ]);
      if (exitCode === 0) {
        return;
      }
      lastError = new Error(
        `SCP upload failed (attempt ${attempt}/${RETRYABLE_SCP_ATTEMPTS}) with exit code ${exitCode}: ${stderr || stdout || 'no output'}`
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error('SCP upload failed without an error message');
}

export async function scpDownload(options: ScpDownloadOptions): Promise<void> {
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= RETRYABLE_SCP_ATTEMPTS; attempt += 1) {
    const proc = Bun.spawn(
      [
        'scp',
        '-i',
        options.keyPath,
        '-r',
        '-o',
        'BatchMode=yes',
        '-o',
        'ConnectTimeout=10',
        `${options.user}@${options.host}:${options.remotePath}`,
        options.localPath
      ],
      {
        cwd: repoRoot(),
        stdout: 'pipe',
        stderr: 'pipe'
      }
    );

    const timer = setTimeout(() => {
      proc.kill();
    }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

    try {
      const [stdout, stderr, exitCode] = await Promise.all([
        readProcessOutput(proc.stdout),
        readProcessOutput(proc.stderr),
        proc.exited
      ]);
      if (exitCode === 0) {
        return;
      }
      lastError = new Error(
        `SCP download failed (attempt ${attempt}/${RETRYABLE_SCP_ATTEMPTS}) with exit code ${exitCode}: ${stderr || stdout || 'no output'}`
      );
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError ?? new Error('SCP download failed without an error message');
}

export function setSeoSpiderRuntimeForTests(runtime: Partial<RuntimeHooks> | null): void {
  runtimeState.override = runtime;
}

export function resolveExportTier(ctx: Pick<IntegrationContext, 'args' | 'settings'>): ExportTier {
  const settings = getSeoSpiderSettings(ctx.settings);
  return normalizeExportTier(ctx.args['export-tier'], settings.defaultExportTier);
}

export function buildScreamingFrogCommand(options: BuildCommandOptions): string {
  const tier = EXPORT_TIER_FLAGS[options.exportTier];
  const configDir = toRemoteWindowsPath(resolveRemoteSfConfigDir(options.settings.sfConfigDir, options.sshUser));
  const commandParts: string[] = [
    `& ${quoteForPowerShell(toRemoteWindowsPath(options.settings.sfCliPath))}`,
    ...(options.listRemotePath
      ? ['--crawl-list', quoteForPowerShell(options.listRemotePath)]
      : ['--crawl', quoteForPowerShell(options.url)]),
    '--headless',
    '--save-crawl',
    '--output-folder',
    quoteForPowerShell(toRemoteWindowsPath(options.remoteCrawlDir))
  ];

  if (options.configName) {
    const configFile = options.configPath ?? path.win32.join(configDir, `${options.configName}.seospiderconfig`);
    commandParts.push('--config', quoteForPowerShell(configFile));
  }
  if (options.authConfigName) {
    commandParts.push(
      '--auth-config',
      quoteForPowerShell(path.win32.join(configDir, `${options.authConfigName}.seospiderauthconfig`))
    );
  }
  if (tier.exportTabs.length > 0) {
    commandParts.push('--export-tabs', quoteForPowerShell(tier.exportTabs.join(',')));
  }
  if (tier.bulkExport.length > 0) {
    commandParts.push('--bulk-export', quoteForPowerShell(tier.bulkExport.join(',')));
  }
  if (tier.saveReport.length > 0) {
    commandParts.push('--save-report', quoteForPowerShell(tier.saveReport.join(',')));
  }

  return commandParts.join(' ');
}

export function parseInternalAllCsv(csv: string): { header: string[]; rows: string[][] } {
  const source = csv.charCodeAt(0) === 0xfeff ? csv.slice(1) : csv;
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let inQuotes = false;
  let index = 0;
  while (index < source.length) {
    const char = source[index]!;
    if (inQuotes) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          field += '"';
          index += 2;
          continue;
        }
        inQuotes = false;
        index += 1;
        continue;
      }
      field += char;
      index += 1;
      continue;
    }
    if (char === '"') {
      inQuotes = true;
      index += 1;
      continue;
    }
    if (char === ',') {
      record.push(field);
      field = '';
      index += 1;
      continue;
    }
    if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') {
        index += 1;
      }
      record.push(field);
      field = '';
      if (record.length > 1 || record[0] !== '') {
        records.push(record);
      }
      record = [];
      index += 1;
      continue;
    }
    field += char;
    index += 1;
  }
  if (field !== '' || record.length > 0) {
    record.push(field);
    if (record.length > 1 || record[0] !== '') {
      records.push(record);
    }
  }
  if (records.length === 0) {
    return { header: [], rows: [] };
  }
  return { header: records[0]!, rows: records.slice(1) };
}

export async function countCsvRows(filePath: string): Promise<number> {
  const handle = await fsp.open(filePath, 'r');
  try {
    let leftover = '';
    let lineCount = 0;
    const buffer = Buffer.allocUnsafe(16 * 1024);

    while (true) {
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, null);
      if (bytesRead === 0) {
        break;
      }
      const chunk = leftover + buffer.toString('utf8', 0, bytesRead);
      const lines = chunk.split(/\r?\n/);
      leftover = lines.pop() ?? '';
      lineCount += lines.filter((line) => line.length > 0).length;
    }

    if (leftover.length > 0) {
      lineCount += 1;
    }

    return Math.max(0, lineCount - 1);
  } finally {
    await handle.close();
  }
}

export async function collectManifestFiles(rawDir: string): Promise<CrawlFileEntry[]> {
  const entries = await fsp.readdir(rawDir, { withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile()).sort((left, right) => left.name.localeCompare(right.name));
  const results: CrawlFileEntry[] = [];

  for (const entry of files) {
    const fullPath = path.join(rawDir, entry.name);
    const { type, source } = classifyFileEntry(entry.name);
    const rows = entry.name.toLowerCase().endsWith('.csv') ? await countCsvRows(fullPath) : 0;
    results.push({
      name: entry.name,
      type,
      source,
      rows
    });
  }

  return results;
}

function parseAvailableKilobytes(output: string): number | null {
  const available = Number.parseInt(output.trim(), 10);
  return Number.isFinite(available) ? available : null;
}

function formatKilobytesAsGiB(kilobytes: number): string {
  return `${(kilobytes / 1024 / 1024).toFixed(2)} GiB`;
}

async function deriveCrawlOutcome(rawDir: string): Promise<{ status: 'complete' | 'failed'; failureReason?: string }> {
  const csvPath = path.join(rawDir, 'internal_all.csv');
  if (!fs.existsSync(csvPath)) {
    return { status: 'failed', failureReason: 'internal_all.csv is missing' };
  }
  if ((await fsp.stat(csvPath)).size === 0) {
    return { status: 'failed', failureReason: 'internal_all.csv is a zero-byte file' };
  }
  const { header, rows } = parseInternalAllCsv(await fsp.readFile(csvPath, 'utf8'));
  if (rows.length === 0) {
    return { status: 'failed', failureReason: 'internal_all.csv has no rows' };
  }
  const statusIndex = header.findIndex((name) => name.trim() === 'Status Code');
  if (statusIndex === -1) {
    return { status: 'failed', failureReason: 'internal_all.csv has no Status Code column' };
  }
  const reached = rows.some((row) => {
    const field = (row[statusIndex] ?? '').trim();
    return /^\d+$/.test(field) && Number.parseInt(field, 10) >= 100;
  });
  if (!reached) {
    return {
      status: 'failed',
      failureReason: `no row reached a URL (all ${rows.length} rows lack an HTTP status)`
    };
  }
  return { status: 'complete' };
}

async function summarizeCrawl(rawDir: string): Promise<{ files: CrawlFileEntry[]; urlCount: number; errorCount: number; status: 'complete' | 'failed'; failureReason?: string }> {
  const files = await collectManifestFiles(rawDir);
  const urlCount = files.find((file) => file.name.toLowerCase() === 'internal_all.csv')?.rows ?? 0;
  const errorCount = files
    .filter((file) => file.name.toLowerCase() === 'response_codes_client_error_(4xx).csv' || file.name.toLowerCase() === 'response_codes_server_error_(5xx).csv')
    .reduce((total, file) => total + file.rows, 0);
  const outcome = await deriveCrawlOutcome(rawDir);
  return { files, urlCount, errorCount, status: outcome.status, failureReason: outcome.failureReason };
}

export async function writeManifest(options: {
  dir: string;
  provenance: RunProvenance;
  vpsHostAlias: string;
  structuredDataExtraction: StructuredDataExtractionState;
}): Promise<CrawlManifest> {
  const rawDir = path.join(options.dir, 'raw');
  const summary = await summarizeCrawl(rawDir);
  const manifest: CrawlManifest = {
    run_id: options.provenance.run_id,
    site: options.provenance.site,
    site_slug: siteSlugFromUrl(options.provenance.site),
    crawl_start: options.provenance.crawl_start,
    crawl_end: options.provenance.crawl_end,
    vps_host_alias: options.vpsHostAlias,
    sf_version: options.provenance.sf_version,
    config_profile: options.provenance.config_profile,
    config_sha256: options.provenance.config_sha256,
    export_tier: options.provenance.export_tier,
    auth_config: options.provenance.auth_config,
    crawl_list: options.provenance.crawl_list,
    structured_data_extraction: options.structuredDataExtraction,
    export_format: 'csv',
    files: summary.files,
    status: summary.status,
    ...(summary.failureReason !== undefined ? { failure_reason: summary.failureReason } : {}),
    url_count: summary.urlCount,
    error_count: summary.errorCount
  };
  const targetPath = path.join(options.dir, 'manifest.json');
  await fsp.writeFile(targetPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

export async function writeLatestPointer(options: {
  artifactRoot: string;
  crawlRelPath: string;
  timestamp: string;
}): Promise<void> {
  const latestPath = path.join(options.artifactRoot, 'latest.json');
  const payload = {
    path: options.crawlRelPath,
    timestamp: options.timestamp
  };
  await fsp.writeFile(latestPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

function buildCrawlRunScript(options: {
  remoteRunRoot: string;
  remoteCrawlDir: string;
  remoteProfileDir: string;
  runId: string;
  url: string;
  crawlCommand: string;
  sfCliPath: string;
  configPath?: string;
  configName?: string;
  authConfigName?: string;
  exportTier: ExportTier;
  listFileName?: string;
}): string {
  const lines: string[] = [
    `New-Item -ItemType Directory -Force -Path ${quoteForPowerShell(options.remoteCrawlDir)} | Out-Null`,
    `New-Item -ItemType Directory -Force -Path ${quoteForPowerShell(options.remoteProfileDir)} | Out-Null`,
    `$runRoot = ${quoteForPowerShell(toRemoteWindowsPath(options.remoteRunRoot))}`,
    `$runId = ${quoteForPowerShell(options.runId)}`,
    `$site = ${quoteForPowerShell(options.url)}`,
    `$crawlStart = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH-mm-ss') + 'Z'`,
    options.crawlCommand,
    '$exit = $LASTEXITCODE',
    'if ($exit -eq 0) {',
    `  $crawlEnd = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH-mm-ss') + 'Z'`,
    `  $sfVersion = (Get-Item -LiteralPath ${quoteForPowerShell(toRemoteWindowsPath(options.sfCliPath))}).VersionInfo.ProductVersion`,
    `  $configFile = ${options.configPath ? quoteForPowerShell(options.configPath) : '$null'}`,
    '  $configSha = $null',
    '  if ($null -ne $configFile) { $configSha = (Get-FileHash -Algorithm SHA256 -LiteralPath $configFile).Hash }',
    '  $provenance = [ordered]@{',
    '    run_id = $runId',
    '    site = $site',
    '    crawl_start = $crawlStart',
    '    crawl_end = $crawlEnd',
    '    sf_version = $sfVersion',
    `    config_profile = ${options.configName ? quoteForPowerShell(options.configName) : '$null'}`,
    '    config_sha256 = $configSha',
    `    export_tier = ${quoteForPowerShell(options.exportTier)}`,
    `    auth_config = ${options.authConfigName ? quoteForPowerShell(options.authConfigName) : '$null'}`,
    `    crawl_list = ${options.listFileName ? quoteForPowerShell(options.listFileName) : '$null'}`,
    '  }',
    '  [IO.File]::WriteAllText("$runRoot\\provenance.json", ($provenance | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding $false))',
    '}',
    'exit $exit'
  ];
  return lines.join('\n');
}

async function stripProjectFiles(crawlDir: string): Promise<void> {
  const entries = await fsp.readdir(crawlDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(crawlDir, entry.name);
    if (entry.isDirectory()) {
      await stripProjectFiles(fullPath);
    } else {
      const normalized = entry.name.toLowerCase();
      if (normalized.endsWith('.seospider') || normalized.endsWith('.dbseospider')) {
        await fsp.unlink(fullPath);
      }
    }
  }
}

async function publishStagedRun(options: {
  runtime: RuntimeHooks;
  stagedDir: string;
  runDir: string;
  runId: string;
}): Promise<void> {
  const stagedCrawlDir = path.join(options.stagedDir, 'crawl');
  const rawDir = path.join(options.runDir, 'raw');
  const backupDir = path.join(path.dirname(options.stagedDir), `prev-raw-${options.runId}`);
  await fsp.mkdir(options.runDir, { recursive: true });
  await stripProjectFiles(stagedCrawlDir);
  const hadRaw = fs.existsSync(rawDir);
  if (hadRaw) {
    await fsp.rename(rawDir, backupDir);
  }
  try {
    await options.runtime.rename(stagedCrawlDir, rawDir);
  } catch (error) {
    if (hadRaw) {
      await fsp.rename(backupDir, rawDir);
    }
    throw error;
  }
  await fsp.copyFile(path.join(options.stagedDir, 'provenance.json'), path.join(options.runDir, 'provenance.json'));
}

async function uploadToRunFolder(options: {
  runtime: RuntimeHooks;
  sshParams: SshParams;
  remoteRunRoot: string;
  remoteRunRootScp: string;
  remoteSubfolder: string;
  localPath: string;
}): Promise<void> {
  const mkdirResult = unwrapRemoteExit(
    await options.runtime.sshExec({
      ...options.sshParams,
      command: buildPowerShellCommand(
        `New-Item -ItemType Directory -Force -Path ${quoteForPowerShell(`${options.remoteRunRoot}\\${options.remoteSubfolder}`)} | Out-Null`
      )
    })
  );
  if (mkdirResult.exitCode !== 0) {
    throw new Error(
      `Could not create remote run folder for the ${options.remoteSubfolder} upload: ${mkdirResult.stderr || mkdirResult.stdout || 'no output'}`
    );
  }
  await options.runtime.scpUpload({
    ...options.sshParams,
    localPath: options.localPath,
    remotePath: `${options.remoteRunRootScp}/${options.remoteSubfolder}`
  });
}

async function runRemoteCrawl(options: {
  runtime: RuntimeHooks;
  sshParams: SshParams;
  settings: SeoSpiderSettings;
  url: string;
  runId: string;
  remoteRunRoot: string;
  remoteRunRootScp: string;
  scratchParent: string;
  exportTier: ExportTier;
  configName?: string;
  configPath?: string;
  authConfigName?: string;
  listFileName?: string;
}): Promise<{ stagedDir: string; provenance: RunProvenance }> {
  const remoteCrawlDir = joinRemoteWindowsPath(options.remoteRunRoot, 'crawl');
  const listRemotePath = options.listFileName
    ? joinRemoteWindowsPath(options.remoteRunRoot, 'list', options.listFileName)
    : undefined;
  const remoteConfigDir = toRemoteWindowsPath(
    resolveRemoteSfConfigDir(options.settings.sfConfigDir, options.sshParams.user)
  );
  const crawlCommand = buildScreamingFrogCommand({
    settings: options.settings,
    sshUser: options.sshParams.user,
    url: options.url,
    remoteCrawlDir,
    exportTier: options.exportTier,
    configName: options.configName,
    configPath: options.configPath,
    authConfigName: options.authConfigName,
    listRemotePath
  });
  const script = buildCrawlRunScript({
    remoteRunRoot: options.remoteRunRoot,
    remoteCrawlDir,
    remoteProfileDir: joinRemoteWindowsPath(options.remoteRunRoot, 'profile'),
    runId: options.runId,
    url: options.url,
    crawlCommand,
    sfCliPath: options.settings.sfCliPath,
    configPath: options.configPath ?? (options.configName
      ? path.win32.join(remoteConfigDir, `${options.configName}.seospiderconfig`)
      : undefined),
    configName: options.configName,
    authConfigName: options.authConfigName,
    exportTier: options.exportTier,
    listFileName: options.listFileName
  });

  const crawlResult = unwrapRemoteExit(
    await options.runtime.sshExec({
      ...options.sshParams,
      command: buildPowerShellCommand(script),
      timeoutMs: 60 * 60 * 1000,
      stream: true
    })
  );
  if (crawlResult.exitCode !== 0) {
    throw new Error(`Remote crawl failed for ${options.url}: ${crawlResult.stderr || crawlResult.stdout || 'no output'}`);
  }

  const stagedDir = path.join(options.scratchParent, options.runId);
  await fsp.mkdir(stagedDir, { recursive: true });
  await options.runtime.scpDownload({
    ...options.sshParams,
    remotePath: `${options.remoteRunRootScp}/crawl`,
    localPath: stagedDir,
    timeoutMs: 10 * 60 * 1000
  });
  await options.runtime.scpDownload({
    ...options.sshParams,
    remotePath: `${options.remoteRunRootScp}/provenance.json`,
    localPath: stagedDir,
    timeoutMs: 10 * 60 * 1000
  });
  const provenance = parseRunProvenance(await fsp.readFile(path.join(stagedDir, 'provenance.json'), 'utf8'));
  return { stagedDir, provenance };
}

async function stageSkippedRun(options: {
  runtime: RuntimeHooks;
  sshParams: SshParams;
  runId: string;
  remoteRunRootScp: string;
  remoteProvenancePath: string;
  scratchParent: string;
  runDir: string;
}): Promise<{ stagedDir: string; provenance: RunProvenance }> {
  const present = unwrapRemoteExit(
    await options.runtime.sshExec({
      ...options.sshParams,
      command: buildPowerShellCommand(
        `if (Test-Path -LiteralPath ${quoteForPowerShell(options.remoteProvenancePath)} -PathType Leaf) { [Console]::Out.Write('True') } else { [Console]::Out.Write('False') }`
      )
    })
  );
  if (present.exitCode !== 0 || present.stdout.trim() !== 'True') {
    throw new Error(
      `Remote provenance for run ${options.runId} was not found at ${options.remoteProvenancePath}; the named run cannot be reused.`
    );
  }

  const stagedDir = path.join(options.scratchParent, `.staging-${options.runId}`);
  await fsp.mkdir(stagedDir, { recursive: true });
  await options.runtime.scpDownload({
    ...options.sshParams,
    remotePath: `${options.remoteRunRootScp}/crawl`,
    localPath: stagedDir,
    timeoutMs: 10 * 60 * 1000
  });
  await options.runtime.scpDownload({
    ...options.sshParams,
    remotePath: `${options.remoteRunRootScp}/provenance.json`,
    localPath: stagedDir,
    timeoutMs: 10 * 60 * 1000
  });
  const provenance = parseRunProvenance(await fsp.readFile(path.join(stagedDir, 'provenance.json'), 'utf8'));

  const localProvenancePath = path.join(options.runDir, 'provenance.json');
  if (fs.existsSync(localProvenancePath)) {
    const localProvenance = parseRunProvenance(await fsp.readFile(localProvenancePath, 'utf8'));
    const differingField = (Object.keys(provenance) as Array<keyof RunProvenance>).find(
      (key) => provenance[key] !== localProvenance[key]
    );
    if (differingField !== undefined) {
      throw new Error(
        `Remote provenance for run ${options.runId} differs from the local copy in field '${differingField}': local ${localProvenancePath}, remote ${options.remoteProvenancePath}.`
      );
    }
  }

  return { stagedDir, provenance };
}

function approvedProfileFile(profileName: string): string {
  return path.join(repoRoot(), 'integrations', 'seo-spider', 'profiles', `${profileName}.seospiderconfig`);
}

function sha256File(filePath: string): string {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function computeStructuredDataExtraction(options: {
  provenance: RunProvenance;
  runDir: string;
  settings: SeoSpiderSettings;
}): StructuredDataExtractionState {
  const digest = options.provenance.config_sha256?.trim().toLowerCase();
  if (!digest || !Object.values(options.settings.approvedProfiles).includes(digest)) {
    return 'not_captured';
  }
  const rawDir = path.join(options.runDir, 'raw');
  if (
    !fs.existsSync(path.join(rawDir, 'structured_data_all.csv')) ||
    !fs.existsSync(path.join(rawDir, 'structured_data_error_report.csv'))
  ) {
    return 'not_captured';
  }
  return 'enabled';
}

export async function executeCrawlAndFetch(options: CrawlExecutionOptions): Promise<CrawlResult> {
  const runtime = getRuntime();
  const url = ensureUrlArg(options.url, 'pull');
  const settings = getSeoSpiderSettings(options.ctx.settings);
  const sshParams = sshParamsFromContext(options.ctx);
  const exportTier = options.exportTier ?? resolveExportTier(options.ctx);
  const siteSlug = siteSlugFromUrl(url);
  const workspaceArtifactRoot = loadWorkspaceArtifactRoot(SEO_WORKSPACE_NAME);
  const localArtifactRoot = getSeoSiteArtifactRoot(siteSlug);
  const localCrawlsRoot = path.join(localArtifactRoot, 'crawls');
  await fsp.mkdir(localCrawlsRoot, { recursive: true });
  const remoteSiteRoot = joinRemoteWindowsPath(settings.defaultOutputDir, siteSlug);
  const skipRunId = typeof options.skipCrawl === 'string' && options.skipCrawl.trim() !== '' ? options.skipCrawl.trim() : null;
  const runId = skipRunId ?? newRunId();
  const remoteRunRoot = joinRemoteWindowsPath(remoteSiteRoot, runId);
  const remoteRunRootScp = toScpRemotePath(remoteRunRoot);

  const configName = parseOptionalString(options.config);
  const approvedDigest = configName ? settings.approvedProfiles[configName] : undefined;
  let approvedLocalPath: string | null = null;
  let remoteConfigPath: string | undefined;
  if (configName && approvedDigest !== undefined) {
    const localProfilePath = approvedProfileFile(configName);
    if (!fs.existsSync(localProfilePath)) {
      throw new Error(
        `Approved profile "${configName}" has no committed profile file: expected ${localProfilePath}`
      );
    }
    const computedDigest = sha256File(localProfilePath);
    if (computedDigest !== approvedDigest) {
      throw new Error(
        `Approved profile "${configName}" digest mismatch: config.yaml records ${approvedDigest} but ${localProfilePath} hashes to ${computedDigest}. The pull is stopped before any SSH call; update the committed file or the approved digest together.`
      );
    }
    approvedLocalPath = localProfilePath;
    remoteConfigPath = joinRemoteWindowsPath(remoteRunRoot, 'profile', `${configName}.seospiderconfig`);
  }

  const runDir = path.join(localCrawlsRoot, runId);
  const scratchRoot = path.join(repoRoot(), '.temp', 'integrations', 'seo-spider');
  await fsp.mkdir(scratchRoot, { recursive: true });
  const scratchParent = await fsp.mkdtemp(path.join(scratchRoot, 'pull-'));

  try {
    let stagedRun: { stagedDir: string; provenance: RunProvenance };
    if (skipRunId === null) {
      if (approvedLocalPath !== null && remoteConfigPath !== undefined) {
        await uploadToRunFolder({
          runtime,
          sshParams,
          remoteRunRoot,
          remoteRunRootScp,
          remoteSubfolder: 'profile',
          localPath: approvedLocalPath
        });
      }
      if (options.listPath !== undefined) {
        await uploadToRunFolder({
          runtime,
          sshParams,
          remoteRunRoot,
          remoteRunRootScp,
          remoteSubfolder: 'list',
          localPath: options.listPath
        });
      }
      stagedRun = await runRemoteCrawl({
        runtime,
        sshParams,
        settings,
        url,
        runId,
        remoteRunRoot,
        remoteRunRootScp,
        scratchParent,
        exportTier,
        configName,
        configPath: remoteConfigPath,
        authConfigName: parseOptionalString(options.authConfig),
        listFileName: options.listPath !== undefined ? path.basename(options.listPath) : undefined
      });
    } else {
      stagedRun = await stageSkippedRun({
        runtime,
        sshParams,
        runId,
        remoteRunRootScp,
        remoteProvenancePath: `${remoteRunRoot}\\provenance.json`,
        scratchParent,
        runDir
      });
    }

    const stagedProvenancePath = path.join(stagedRun.stagedDir, 'provenance.json');
    const stagedProvenance = JSON.parse(await fsp.readFile(stagedProvenancePath, 'utf8')) as Record<string, unknown>;
    if (!('crawl_list' in stagedProvenance)) {
      await fsp.writeFile(
        stagedProvenancePath,
        `${JSON.stringify({ ...stagedProvenance, crawl_list: null })}\n`,
        'utf8'
      );
    }

    await publishStagedRun({ runtime, stagedDir: stagedRun.stagedDir, runDir, runId });

    const provenance = stagedRun.provenance;
    const structuredDataExtraction = computeStructuredDataExtraction({ provenance, runDir, settings });
    const manifest = await writeManifest({
      dir: runDir,
      provenance,
      vpsHostAlias: sshParams.host,
      structuredDataExtraction
    });
    const crawlRelPath = path.posix.join('crawls', runId);
    if (provenance.crawl_list === null && manifest.status === 'complete') {
      await writeLatestPointer({
        artifactRoot: localArtifactRoot,
        crawlRelPath,
        timestamp: provenance.crawl_end
      });
    }

    return {
      manifestPath: path.join(runDir, 'manifest.json'),
      crawlDir: runDir,
      rawDir: path.join(runDir, 'raw'),
      remotePath: remoteRunRootScp,
      localRelativePath: path.posix.join(workspaceArtifactRoot, siteSlug, crawlRelPath),
      exportTier: provenance.export_tier,
      skippedCrawl: skipRunId !== null,
      runId,
      crawlStart: provenance.crawl_start,
      crawlEnd: provenance.crawl_end,
      manifest
    };
  } finally {
    await fsp.rm(scratchParent, { recursive: true, force: true });
  }
}

export async function loadLatestManifest(siteSlug: string): Promise<{ latestPath: string; manifestPath: string; manifest: CrawlManifest } | null> {
  const latestPath = path.join(getSeoSiteArtifactRoot(siteSlug), 'latest.json');
  if (!fs.existsSync(latestPath)) {
    return null;
  }

  const latestRaw = await fsp.readFile(latestPath, 'utf8');
  const latest = JSON.parse(latestRaw) as { path?: string };
  if (typeof latest.path !== 'string' || latest.path.trim() === '') {
    return null;
  }

  const manifestPath = path.join(getSeoSiteArtifactRoot(siteSlug), latest.path, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    return null;
  }

  const manifestRaw = await fsp.readFile(manifestPath, 'utf8');
  return {
    latestPath,
    manifestPath,
    manifest: JSON.parse(manifestRaw) as CrawlManifest
  };
}

export async function listRemoteConfigProfiles(ctx: IntegrationContext): Promise<string[]> {
  const runtime = getRuntime();
  const settings = getSeoSpiderSettings(ctx.settings);
  const sshParams = sshParamsFromContext(ctx);
  const configDir = resolveRemoteSfConfigDir(settings.sfConfigDir, sshParams.user);
  const result = unwrapRemoteExit(
    await runtime.sshExec({
      ...sshParams,
      command: buildPowerShellCommand(
        [
          `$configDir = ${quoteForPowerShell(toRemoteWindowsPath(configDir))}`,
          'if (-not (Test-Path -LiteralPath $configDir -PathType Container)) { exit 0 }',
          "Get-ChildItem -LiteralPath $configDir -File -Filter '*.seospiderconfig' | Sort-Object Name | ForEach-Object { [Console]::Out.WriteLine($_.Name) }"
        ].join('\n')
      )
    })
  );
  if (result.exitCode !== 0) {
    throw new Error(`Could not list remote Screaming Frog config profiles: ${result.stderr || result.stdout || 'no output'}`);
  }
  return result.stdout
    .split(/\r?\n/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

function localDoctorStep(args: { name: string; ok: boolean; detail: string; required: boolean }): DoctorStep {
  return {
    ...args,
    kind: args.ok ? 'ok' : 'local-failure'
  };
}

function transportDetail(stepName: string, reason: SshTransportFailureReason): string {
  return `SSH handshake failed while checking ${stepName} (${reason}); ${stepName} state was not determined. See integrations/seo-spider/docs/ssh-troubleshooting.md.`;
}

function timeoutDetail(stepName: string, elapsedMs: number): string {
  return `SSH ${stepName} check timed out after ${elapsedMs}ms. See integrations/seo-spider/docs/ssh-troubleshooting.md.`;
}

function buildRemoteStep(args: {
  name: string;
  required: boolean;
  outcome: SshExecOutcome;
  onRemoteExit: (result: { stdout: string; stderr: string; exitCode: number }) => { ok: boolean; detail: string };
  onTransportError: (reason: SshTransportFailureReason) => string;
  onTimeout: (elapsedMs: number) => string;
}): DoctorStep {
  switch (args.outcome.kind) {
    case 'remote-exit': {
      const result = args.onRemoteExit(args.outcome);
      return {
        name: args.name,
        ok: result.ok,
        kind: result.ok ? 'ok' : 'remote-failure',
        detail: result.detail,
        required: args.required
      };
    }
    case 'transport-error':
      return {
        name: args.name,
        ok: false,
        kind: 'transport-failure',
        detail: args.onTransportError(args.outcome.reason),
        required: args.required
      };
    case 'timeout':
      return {
        name: args.name,
        ok: false,
        kind: 'timeout',
        detail: args.onTimeout(args.outcome.elapsedMs),
        required: args.required
      };
  }
}

export async function runDoctorChecks(ctx: IntegrationContext): Promise<IntegrationCommandResult> {
  const runtime = getRuntime();
  const settings = getSeoSpiderSettings(ctx.settings);
  const steps: DoctorStep[] = [];

  const addAndMaybeStop = (step: DoctorStep): IntegrationCommandResult | null => {
    steps.push(step);
    if (step.required && !step.ok) {
      const nextDoc =
        step.kind === 'transport-failure' || step.kind === 'timeout'
          ? 'integrations/seo-spider/docs/ssh-troubleshooting.md'
          : 'integrations/seo-spider/docs/vps-setup.md';
      return {
        ok: false,
        action: 'doctor',
        integration: ctx.integration,
        profile: ctx.profile,
        steps,
        nextDoc
      };
    }
    return null;
  };

  const sshHost = ctx.envValues[settings.sshHostEnv]?.trim() ?? '';
  const sshUser = ctx.envValues[settings.sshUserEnv]?.trim() ?? '';
  const sshKeyPath = ctx.envValues['SEO_SPIDER_SSH_KEY_PATH']?.trim() ?? '';
  const missingEnvVars = [settings.sshHostEnv, settings.sshUserEnv, 'SEO_SPIDER_SSH_KEY_PATH'].filter((envName) => {
    const value = ctx.envValues[envName];
    return typeof value !== 'string' || value.trim() === '';
  });

  const envStep = addAndMaybeStop(localDoctorStep({
    name: 'env',
    ok: missingEnvVars.length === 0,
    detail:
      missingEnvVars.length === 0
        ? 'Required seo-spider env vars are present.'
        : `Set these env vars in .env before retrying: ${missingEnvVars.join(', ')}`,
    required: true
  }));
  if (envStep) {
    return envStep;
  }

  const keyExists = fs.existsSync(sshKeyPath);
  const keyStep = addAndMaybeStop(localDoctorStep({
    name: 'ssh-key',
    ok: keyExists,
    detail: keyExists
      ? `SSH key found at ${sshKeyPath}.`
      : `SSH key file not found at ${sshKeyPath}. Generate or point SEO_SPIDER_SSH_KEY_PATH at your private key.`,
    required: true
  }));
  if (keyStep) {
    return keyStep;
  }

  const sshBinaryExists = runtime.commandExists('ssh');
  const sshBinaryStep = addAndMaybeStop(localDoctorStep({
    name: 'ssh-binary',
    ok: sshBinaryExists,
    detail: sshBinaryExists
      ? 'Local ssh client is available.'
      : 'Local ssh command was not found. On Windows install OpenSSH Client, then reopen the shell.',
    required: true
  }));
  if (sshBinaryStep) {
    return sshBinaryStep;
  }

  const scpBinaryExists = runtime.commandExists('scp');
  const scpBinaryStep = addAndMaybeStop(localDoctorStep({
    name: 'scp-binary',
    ok: scpBinaryExists,
    detail: scpBinaryExists
      ? 'Local scp client is available.'
      : 'Local scp command was not found. On Windows install OpenSSH Client, then reopen the shell.',
    required: true
  }));
  if (scpBinaryStep) {
    return scpBinaryStep;
  }

  const sshParams: SshParams = { host: sshHost, user: sshUser, keyPath: sshKeyPath };
  const configDir = resolveRemoteSfConfigDir(settings.sfConfigDir, sshParams.user);
  const connectivity = await runtime.sshExec({
    ...sshParams,
    command: buildPowerShellCommand("[Console]::Out.Write('connected')")
  });
  const connectivityStep = addAndMaybeStop(buildRemoteStep({
    name: 'connectivity',
    required: true,
    outcome: connectivity,
    onRemoteExit: (result) => ({
      ok: result.exitCode === 0 && result.stdout.trim() === 'connected',
      detail:
        result.exitCode === 0 && result.stdout.trim() === 'connected'
          ? `SSH connectivity to ${sshUser}@${sshHost} succeeded.`
          : `SSH connectivity failed: ${result.stderr || result.stdout || 'no output'}`
    }),
    onTransportError: (reason) =>
      `SSH connectivity check could not complete the handshake (${reason}). The target host may be rate-limiting connections, briefly unreachable, or refusing new sessions. See integrations/seo-spider/docs/ssh-troubleshooting.md.`,
    onTimeout: (elapsedMs) => timeoutDetail('connectivity', elapsedMs)
  }));
  if (connectivityStep) {
    return connectivityStep;
  }

  const cliCheck = await runtime.sshExec({
    ...sshParams,
    command: buildPowerShellCommand(buildCliAvailabilityScript(settings.sfCliPath))
  });
  const cliStep = addAndMaybeStop(buildRemoteStep({
    name: 'sf-cli',
    required: true,
    outcome: cliCheck,
    onRemoteExit: (result) => ({
      ok: result.exitCode === 0,
      detail:
        result.exitCode === 0
          ? `Screaming Frog CLI is available as ${settings.sfCliPath}.`
          : `Screaming Frog CLI not found on VPS. Install it and ensure ${settings.sfCliPath} is on PATH.`
    }),
    onTransportError: (reason) => transportDetail('Screaming Frog CLI', reason),
    onTimeout: (elapsedMs) => timeoutDetail('Screaming Frog CLI', elapsedMs)
  }));
  if (cliStep) {
    return cliStep;
  }

  const licenceCheck = await runtime.sshExec({
    ...sshParams,
    command: buildPowerShellCommand(
      [
        `$licencePath = ${quoteForPowerShell(path.win32.join(toRemoteWindowsPath(configDir), 'licence.txt'))}`,
        "if (Test-Path -LiteralPath $licencePath -PathType Leaf) { [Console]::Out.Write('present'); exit 0 }",
        'exit 1'
      ].join('\n')
    )
  });
  const licenceStep = addAndMaybeStop(buildRemoteStep({
    name: 'licence',
    required: true,
    outcome: licenceCheck,
    onRemoteExit: (result) => ({
      ok: result.exitCode === 0 && result.stdout.trim() === 'present',
      detail:
        result.exitCode === 0 && result.stdout.trim() === 'present'
          ? 'Licence file is present.'
          : `Licence file missing under ${configDir}. Add licence.txt on the VPS before retrying.`
    }),
    onTransportError: (reason) => transportDetail('licence', reason),
    onTimeout: (elapsedMs) => timeoutDetail('licence', elapsedMs)
  }));
  if (licenceStep) {
    return licenceStep;
  }

  const eulaCheck = await runtime.sshExec({
    ...sshParams,
    command: buildPowerShellCommand(
      [
        `$configPath = ${quoteForPowerShell(path.win32.join(toRemoteWindowsPath(configDir), 'spider.config'))}`,
        'if (-not (Test-Path -LiteralPath $configPath -PathType Leaf)) { exit 1 }',
        "$accepted = Select-String -LiteralPath $configPath -Pattern '^eula\\.accepted=\\d+$'",
        "if ($null -eq $accepted) { exit 1 }",
        "[Console]::Out.Write('accepted')"
      ].join('\n')
    )
  });
  const eulaStep = addAndMaybeStop(buildRemoteStep({
    name: 'eula',
    required: true,
    outcome: eulaCheck,
    onRemoteExit: (result) => ({
      ok: result.exitCode === 0 && result.stdout.trim() === 'accepted',
      detail:
        result.exitCode === 0 && result.stdout.trim() === 'accepted'
          ? 'Screaming Frog EULA is accepted.'
          : `EULA acceptance missing in ${configDir}\\spider.config. Set eula.accepted=11 in spider.config on the VPS. See docs/vps-setup.md.`
    }),
    onTransportError: (reason) => transportDetail('eula', reason),
    onTimeout: (elapsedMs) => timeoutDetail('eula', elapsedMs)
  }));
  if (eulaStep) {
    return eulaStep;
  }

  const versionResult = await runtime.sshExec({
    ...sshParams,
    command: buildPowerShellCommand(
      `[Console]::Out.Write((Get-Item -LiteralPath ${quoteForPowerShell(toRemoteWindowsPath(settings.sfCliPath))}).VersionInfo.ProductVersion)`
    )
  });
  const versionStep = addAndMaybeStop(buildRemoteStep({
    name: 'version',
    required: false,
    outcome: versionResult,
    onRemoteExit: (result) => {
      const version = result.stdout.trim();
      return {
        ok: result.exitCode === 0 && version !== '',
        detail:
          result.exitCode === 0 && version !== ''
            ? `Screaming Frog version detected: ${version}.`
            : 'Could not detect Screaming Frog version (file version read failed). Crawls will still work.'
      };
    },
    onTransportError: (reason) => transportDetail('Screaming Frog version', reason),
    onTimeout: (elapsedMs) => timeoutDetail('Screaming Frog version', elapsedMs)
  }));
  if (versionStep) {
    return versionStep;
  }

  const diskResult = await runtime.sshExec({
    ...sshParams,
    command: buildPowerShellCommand(
      [
        `$outputRoot = ${quoteForPowerShell(toRemoteWindowsPath(settings.defaultOutputDir))}`,
        '$driveRoot = [System.IO.Path]::GetPathRoot($outputRoot)',
        'if ([string]::IsNullOrWhiteSpace($driveRoot)) { exit 1 }',
        '$driveName = $driveRoot.Substring(0, 1)',
        '$drive = Get-PSDrive -PSProvider FileSystem -Name $driveName -ErrorAction SilentlyContinue',
        'if ($null -eq $drive) { exit 1 }',
        '$freeKilobytes = [int64][math]::Floor($drive.Free / 1KB)',
        '[Console]::Out.Write($freeKilobytes)'
      ].join('\n')
    )
  });
  const diskStep = addAndMaybeStop(buildRemoteStep({
    name: 'disk-space',
    required: true,
    outcome: diskResult,
    onRemoteExit: (result) => {
      const availableKilobytes = parseAvailableKilobytes(result.stdout);
      return {
        ok: result.exitCode === 0 && availableKilobytes !== null && availableKilobytes >= MIN_REMOTE_FREE_KB,
        detail:
          result.exitCode !== 0
            ? `Could not inspect disk space for ${settings.defaultOutputDir}: ${result.stderr || result.stdout || 'no output'}`
            : availableKilobytes === null
              ? `Could not parse available disk space from: ${result.stdout.trim()}`
              : availableKilobytes < MIN_REMOTE_FREE_KB
                ? `Remote output directory has only ${formatKilobytesAsGiB(availableKilobytes)} free. At least ${formatKilobytesAsGiB(MIN_REMOTE_FREE_KB)} is required.`
                : `Remote output drive for ${settings.defaultOutputDir} has ${formatKilobytesAsGiB(availableKilobytes)} free.`
      };
    },
    onTransportError: (reason) => transportDetail('disk space', reason),
    onTimeout: (elapsedMs) => timeoutDetail('disk space', elapsedMs)
  }));
  if (diskStep) {
    return diskStep;
  }

  return {
    ok: true,
    action: 'doctor',
    integration: ctx.integration,
    profile: ctx.profile,
    steps
  };
}
