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

export interface CrawlManifest {
  site: string;
  site_slug: string;
  crawl_start: string;
  crawl_end: string;
  vps_host_alias: string;
  sf_version: string;
  config_profile: string;
  export_tier: ExportTier;
  structured_data_extraction: StructuredDataExtractionState;
  export_format: 'csv';
  files: CrawlFileEntry[];
  status: 'complete';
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
  crawlStart: string;
  crawlEnd: string;
  manifest: CrawlManifest;
}

interface ScpDownloadOptions extends SshParams {
  remotePath: string;
  localPath: string;
  timeoutMs?: number;
}

interface SeoSpiderAppConfig {
  sshHostEnv: string;
  sshUserEnv: string;
  sfCliPath: string;
  sfConfigDir: string;
  defaultOutputDir: string;
  defaultExportTier: ExportTier;
}

interface CrawlExecutionOptions {
  ctx: IntegrationContext;
  url: string;
  skipCrawl?: boolean;
  exportTier?: ExportTier;
  config?: string;
  authConfig?: string;
}

interface BuildCommandOptions {
  appConfig: SeoSpiderAppConfig;
  sshUser: string;
  url: string;
  remoteSiteRoot: string;
  exportTier: ExportTier;
  configName?: string;
  authConfigName?: string;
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
      'Hreflang:All'
    ],
    bulkExport: ['Links:All Inlinks', 'Links:All Outlinks', 'Response Codes:Redirection (3xx) Inlinks'],
    saveReport: ['Crawl Overview', 'Redirects:All Redirects', 'Redirects:Redirect Chains']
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

function buildPowerShellInvocation(commandPath: string, args: string[]): string {
  return [`& ${quoteForPowerShell(toRemoteWindowsPath(commandPath))}`, ...args.map((arg) => quoteForPowerShell(arg))].join(' ');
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
  if (normalized.endsWith('.crawl') || normalized.endsWith('.seospider') || normalized.endsWith('.srp')) {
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
    now: runtimeState.override?.now ?? (() => new Date())
  };
}

function ensureUrlArg(value: unknown, command: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${command} requires --url <target>`);
  }
  return value.trim();
}

async function moveIntoRaw(downloadedDir: string): Promise<string> {
  const rawDir = path.join(downloadedDir, 'raw');
  await fsp.mkdir(rawDir, { recursive: true });
  const entries = await fsp.readdir(downloadedDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'raw') {
      continue;
    }
    await fsp.rename(path.join(downloadedDir, entry.name), path.join(rawDir, entry.name));
  }
  return rawDir;
}

async function readSfVersion(runtime: RuntimeHooks, sshParams: SshParams, sfCliPath: string): Promise<string> {
  const result = unwrapRemoteExit(
    await runtime.sshExec({
      ...sshParams,
      command: buildPowerShellCommand(buildPowerShellInvocation(sfCliPath, ['--version']))
    })
  );
  if (result.exitCode !== 0) {
    return 'unknown';
  }
  return (result.stdout || result.stderr || '').trim() || 'unknown';
}

async function findLatestRemoteCrawlDir(runtime: RuntimeHooks, sshParams: SshParams, remoteSiteRoot: string): Promise<string> {
  const result = unwrapRemoteExit(
    await runtime.sshExec({
      ...sshParams,
      command: buildPowerShellCommand(
        [
          `$siteRoot = ${quoteForPowerShell(toRemoteWindowsPath(remoteSiteRoot))}`,
          'if (-not (Test-Path -LiteralPath $siteRoot -PathType Container)) { exit 10 }',
          '$latest = Get-ChildItem -LiteralPath $siteRoot -Directory | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1',
          'if ($null -eq $latest) { exit 10 }',
          '[Console]::Out.Write($latest.FullName)'
        ].join('\n')
      )
    })
  );
  if (result.exitCode !== 0 || !result.stdout.trim()) {
    throw new Error(`No crawl directory found under remote output root: ${remoteSiteRoot}`);
  }
  return toScpRemotePath(result.stdout.trim().replace(/[\\/]+$/, ''));
}

export function buildSeoSpiderExchangePayload(): Record<string, unknown> {
  return {};
}

export function resolveSeoSpiderArtifactId(): string {
  return 'seo-spider';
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

export function getSeoSpiderAppConfig(appConfig: Record<string, unknown>): SeoSpiderAppConfig {
  return {
    sshHostEnv: getString(appConfig.ssh_host_env, 'app.ssh_host_env'),
    sshUserEnv: getString(appConfig.ssh_user_env, 'app.ssh_user_env'),
    sfCliPath: getString(appConfig.sf_cli_path, 'app.sf_cli_path'),
    sfConfigDir: getString(appConfig.sf_config_dir, 'app.sf_config_dir'),
    defaultOutputDir: getString(appConfig.default_output_dir, 'app.default_output_dir'),
    defaultExportTier: normalizeExportTier(appConfig.default_export_tier, 'extended')
  };
}

export function sshParamsFromContext(ctx: Pick<IntegrationContext, 'appConfig' | 'envValues'>): SshParams {
  const appConfig = getSeoSpiderAppConfig(ctx.appConfig);
  const host = ctx.envValues[appConfig.sshHostEnv]?.trim();
  const user = ctx.envValues[appConfig.sshUserEnv]?.trim();
  const keyPath = ctx.envValues['SEO_SPIDER_SSH_KEY_PATH']?.trim();
  if (!host) {
    throw new Error(`Missing required seo-spider env var: ${appConfig.sshHostEnv}`);
  }
  if (!user) {
    throw new Error(`Missing required seo-spider env var: ${appConfig.sshUserEnv}`);
  }
  if (!keyPath) {
    throw new Error('Missing required seo-spider env var: SEO_SPIDER_SSH_KEY_PATH');
  }
  return { host, user, keyPath };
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

export function resolveExportTier(ctx: Pick<IntegrationContext, 'args' | 'appConfig'>): ExportTier {
  const appConfig = getSeoSpiderAppConfig(ctx.appConfig);
  return normalizeExportTier(ctx.args['export-tier'], appConfig.defaultExportTier);
}

export function buildScreamingFrogCommand(options: BuildCommandOptions): string {
  const tier = EXPORT_TIER_FLAGS[options.exportTier];
  const configDir = toRemoteWindowsPath(resolveRemoteSfConfigDir(options.appConfig.sfConfigDir, options.sshUser));
  const commandParts: string[] = [
    `& ${quoteForPowerShell(toRemoteWindowsPath(options.appConfig.sfCliPath))}`,
    '--crawl',
    quoteForPowerShell(options.url),
    '--headless',
    '--save-crawl',
    '--output-folder',
    quoteForPowerShell(toRemoteWindowsPath(options.remoteSiteRoot)),
    '--timestamped-output'
  ];

  if (options.configName) {
    commandParts.push('--config', quoteForPowerShell(path.win32.join(configDir, `${options.configName}.seospiderconfig`)));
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

async function summarizeCrawl(rawDir: string): Promise<{ files: CrawlFileEntry[]; urlCount: number; errorCount: number }> {
  const files = await collectManifestFiles(rawDir);
  const urlCount = files.find((file) => file.name.toLowerCase() === 'internal_all.csv')?.rows ?? 0;
  const errorCount = files
    .filter((file) => file.name.toLowerCase() === 'response_codes_client_error_(4xx).csv' || file.name.toLowerCase() === 'response_codes_server_error_(5xx).csv')
    .reduce((total, file) => total + file.rows, 0);
  return { files, urlCount, errorCount };
}

export async function writeManifest(options: {
  dir: string;
  site: string;
  siteSlug: string;
  crawlStart: string;
  crawlEnd: string;
  vpsHostAlias: string;
  sfVersion: string;
  configProfile: string;
  exportTier: ExportTier;
  structuredDataExtraction: StructuredDataExtractionState;
}): Promise<CrawlManifest> {
  const rawDir = path.join(options.dir, 'raw');
  const summary = await summarizeCrawl(rawDir);
  const manifest: CrawlManifest = {
    site: options.site,
    site_slug: options.siteSlug,
    crawl_start: options.crawlStart,
    crawl_end: options.crawlEnd,
    vps_host_alias: options.vpsHostAlias,
    sf_version: options.sfVersion,
    config_profile: options.configProfile,
    export_tier: options.exportTier,
    structured_data_extraction: options.structuredDataExtraction,
    export_format: 'csv',
    files: summary.files,
    status: 'complete',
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

export async function executeCrawlAndFetch(options: CrawlExecutionOptions): Promise<CrawlResult> {
  const runtime = getRuntime();
  const url = ensureUrlArg(options.url, 'pull');
  const appConfig = getSeoSpiderAppConfig(options.ctx.appConfig);
  const sshParams = sshParamsFromContext(options.ctx);
  const exportTier = options.exportTier ?? resolveExportTier(options.ctx);
  const siteSlug = siteSlugFromUrl(url);
  const workspaceArtifactRoot = loadWorkspaceArtifactRoot(SEO_WORKSPACE_NAME);
  const localArtifactRoot = getSeoSiteArtifactRoot(siteSlug);
  const localCrawlsRoot = path.join(localArtifactRoot, 'crawls');
  await fsp.mkdir(localCrawlsRoot, { recursive: true });
  const remoteSiteRoot = joinRemoteWindowsPath(appConfig.defaultOutputDir, siteSlug);
  const crawlStart = formatTimestamp(runtime.now());

  if (!options.skipCrawl) {
    const crawlCommand = buildScreamingFrogCommand({
      appConfig,
      sshUser: sshParams.user,
      url,
      remoteSiteRoot,
      exportTier,
      configName: parseOptionalString(options.config),
      authConfigName: parseOptionalString(options.authConfig)
    });

    const crawlResult = unwrapRemoteExit(
      await runtime.sshExec({
        ...sshParams,
        command: buildPowerShellCommand(
          [
            `$siteRoot = ${quoteForPowerShell(remoteSiteRoot)}`,
            'New-Item -ItemType Directory -Force -Path $siteRoot | Out-Null',
            crawlCommand
          ].join('\n')
        ),
        timeoutMs: 60 * 60 * 1000,
        stream: true
      })
    );

    if (crawlResult.exitCode !== 0) {
      throw new Error(`Remote crawl failed for ${url}: ${crawlResult.stderr || crawlResult.stdout || 'no output'}`);
    }
  }

  const remoteDir = await findLatestRemoteCrawlDir(runtime, sshParams, remoteSiteRoot);
  await runtime.scpDownload({
    ...sshParams,
    remotePath: remoteDir,
    localPath: localCrawlsRoot,
    timeoutMs: 10 * 60 * 1000
  });

  const crawlDirName = path.win32.basename(remoteDir.replace(/\//g, '\\'));
  const crawlDir = path.join(localCrawlsRoot, crawlDirName);
  if (!fs.existsSync(crawlDir)) {
    throw new Error(`Downloaded crawl directory is missing locally: ${crawlDir}`);
  }

  await moveIntoRaw(crawlDir);
  const crawlEnd = formatTimestamp(runtime.now());
  const sfVersion = await readSfVersion(runtime, sshParams, appConfig.sfCliPath);
  const structuredDataExtraction: StructuredDataExtractionState = 'not_captured';
  const manifest = await writeManifest({
    dir: crawlDir,
    site: url,
    siteSlug,
    crawlStart,
    crawlEnd,
    vpsHostAlias: sshParams.host,
    sfVersion,
    configProfile: parseOptionalString(options.config) ?? 'default',
    exportTier,
    structuredDataExtraction
  });
  const crawlRelPath = path.posix.join('crawls', crawlDirName);
  await writeLatestPointer({
    artifactRoot: localArtifactRoot,
    crawlRelPath,
    timestamp: crawlEnd
  });

  return {
    manifestPath: path.join(crawlDir, 'manifest.json'),
    crawlDir,
    rawDir: path.join(crawlDir, 'raw'),
    remotePath: remoteDir,
    localRelativePath: path.posix.join(workspaceArtifactRoot, siteSlug, crawlRelPath),
    exportTier,
    skippedCrawl: options.skipCrawl === true,
    crawlStart,
    crawlEnd,
    manifest
  };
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
  const appConfig = getSeoSpiderAppConfig(ctx.appConfig);
  const sshParams = sshParamsFromContext(ctx);
  const configDir = resolveRemoteSfConfigDir(appConfig.sfConfigDir, sshParams.user);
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
  const appConfig = getSeoSpiderAppConfig(ctx.appConfig);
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

  const sshHost = ctx.envValues[appConfig.sshHostEnv]?.trim() ?? '';
  const sshUser = ctx.envValues[appConfig.sshUserEnv]?.trim() ?? '';
  const sshKeyPath = ctx.envValues['SEO_SPIDER_SSH_KEY_PATH']?.trim() ?? '';
  const missingEnvVars = [appConfig.sshHostEnv, appConfig.sshUserEnv, 'SEO_SPIDER_SSH_KEY_PATH'].filter((envName) => {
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
  const configDir = resolveRemoteSfConfigDir(appConfig.sfConfigDir, sshParams.user);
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
    command: buildPowerShellCommand(buildCliAvailabilityScript(appConfig.sfCliPath))
  });
  const cliStep = addAndMaybeStop(buildRemoteStep({
    name: 'sf-cli',
    required: true,
    outcome: cliCheck,
    onRemoteExit: (result) => ({
      ok: result.exitCode === 0,
      detail:
        result.exitCode === 0
          ? `Screaming Frog CLI is available as ${appConfig.sfCliPath}.`
          : `Screaming Frog CLI not found on VPS. Install it and ensure ${appConfig.sfCliPath} is on PATH.`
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
    command: buildPowerShellCommand(buildPowerShellInvocation(appConfig.sfCliPath, ['--version']))
  });
  const versionStep = addAndMaybeStop(buildRemoteStep({
    name: 'version',
    required: false,
    outcome: versionResult,
    onRemoteExit: (result) => ({
      ok: result.exitCode === 0,
      detail:
        result.exitCode === 0
          ? `Screaming Frog version detected: ${(result.stdout || result.stderr).trim()}.`
          : 'Could not detect Screaming Frog version (--version not supported by this build). Crawls will still work.'
    }),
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
        `$outputRoot = ${quoteForPowerShell(toRemoteWindowsPath(appConfig.defaultOutputDir))}`,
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
            ? `Could not inspect disk space for ${appConfig.defaultOutputDir}: ${result.stderr || result.stdout || 'no output'}`
            : availableKilobytes === null
              ? `Could not parse available disk space from: ${result.stdout.trim()}`
              : availableKilobytes < MIN_REMOTE_FREE_KB
                ? `Remote output directory has only ${formatKilobytesAsGiB(availableKilobytes)} free. At least ${formatKilobytesAsGiB(MIN_REMOTE_FREE_KB)} is required.`
                : `Remote output drive for ${appConfig.defaultOutputDir} has ${formatKilobytesAsGiB(availableKilobytes)} free.`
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
