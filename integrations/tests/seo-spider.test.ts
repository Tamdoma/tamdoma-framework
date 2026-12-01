import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { parseCsv } from '../../.claude/skills/_shared/libraries/parse-csv';
import { sshExec, TransportError, type SshExecOutcome } from '../_internal/ssh';
import type { IntegrationCommandResult, IntegrationContext } from '../_internal/types';
import seoSpider from '../seo-spider/index';
import doctor from '../seo-spider/commands/doctor';
import project from '../seo-spider/commands/project';
import pull from '../seo-spider/commands/pull';
import resolve from '../seo-spider/commands/resolve';
import { getSeoSiteArtifactRoot, setSeoSpiderRuntimeForTests, type CrawlManifest } from '../seo-spider/shared';

const tempDirs: string[] = [];
const repoRoot = process.cwd();
const fixtureRoot = path.join(repoRoot, 'integrations', 'tests', 'fixtures', 'seo-spider');

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-seo-spider-'));
  tempDirs.push(dir);
  return dir;
}

function makeContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'seo-spider',
    profile: 'local',
    args: {},
    artifactDir: path.join(repoRoot, '.temp', 'integrations', 'seo-spider'),
    apiKey: 'C:/keys/id_ed25519',
    apiKeyEnv: 'SEO_SPIDER_SSH_KEY_PATH',
    envValues: {
      SEO_SPIDER_SSH_HOST: 'seo-vps',
      SEO_SPIDER_SSH_USER: 'crawlbot',
      SEO_SPIDER_SSH_KEY_PATH: 'C:/keys/id_ed25519'
    },
    settings: {
      ssh_host_env: 'SEO_SPIDER_SSH_HOST',
      ssh_user_env: 'SEO_SPIDER_SSH_USER',
      sf_cli_path: 'C:/Program Files (x86)/Screaming Frog SEO Spider/ScreamingFrogSEOSpiderCli.exe',
      sf_config_dir: 'C:/Users/<ssh-user>/.ScreamingFrogSEOSpider',
      default_output_dir: 'C:/data/crawls',
      default_export_tier: 'extended'
    },
    missingCredentialEnv: null,
    config: {
      integration: 'seo-spider',
      status: 'active',
      profiles: {
        local: {
          credentials: { api_key_env: 'SEO_SPIDER_SSH_KEY_PATH' },
          env_file: '.env'
        }
      },
      commands: ['doctor', 'project', 'pull', 'resolve'],
      settings: {
        ssh_host_env: 'SEO_SPIDER_SSH_HOST',
        ssh_user_env: 'SEO_SPIDER_SSH_USER',
        sf_cli_path: 'C:/Program Files (x86)/Screaming Frog SEO Spider/ScreamingFrogSEOSpiderCli.exe',
        sf_config_dir: 'C:/Users/<ssh-user>/.ScreamingFrogSEOSpider',
        default_output_dir: 'C:/data/crawls',
        default_export_tier: 'extended'
      }
    },
    ...overrides
  };
}

function copyFixtureBundle(targetDir: string, extraFiles: string[] = []): void {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const fileName of [
    'internal_all.csv',
    'response_codes_client_error_(4xx).csv',
    'response_codes_server_error_(5xx).csv',
    ...extraFiles
  ]) {
    fs.copyFileSync(path.join(fixtureRoot, fileName), path.join(targetDir, fileName));
  }
}

const APPROVED_PROFILE = 'technical-audit-v1';
const APPROVED_DIGEST = '1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511';
const committedProfilePath = path.join(
  repoRoot,
  'integrations',
  'seo-spider',
  'profiles',
  `${APPROVED_PROFILE}.seospiderconfig`
);

// The pull path resolves the seo workspace artifact root under repoRoot(),
// which follows CLAUDE_PROJECT_DIR. Pin it to a temp project root so a pull
// never creates seo/ inside the checkout: parallel lanes snapshot
// git status --ignored and read the transient dir as checkout drift.
const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'seo-spider-root-'));
const previousProjectDir = process.env.CLAUDE_PROJECT_DIR;
for (const rel of [
  '.claude/workspaces/seo/manifest.yaml',
  `integrations/seo-spider/profiles/${APPROVED_PROFILE}.seospiderconfig`
]) {
  fs.mkdirSync(path.dirname(path.join(projectRoot, rel)), { recursive: true });
  fs.copyFileSync(path.join(repoRoot, rel), path.join(projectRoot, rel));
}
process.env.CLAUDE_PROJECT_DIR = projectRoot;
afterAll(() => {
  if (previousProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
  else process.env.CLAUDE_PROJECT_DIR = previousProjectDir;
  fs.rmSync(projectRoot, { recursive: true, force: true });
});
const scratchRoot = path.join(projectRoot, '.temp', 'integrations', 'seo-spider');

// Both pull paths stage under scratchRoot inside one private parent per pull;
// after any pull outcome nothing of it may remain.
function scratchResidue(): string[] {
  if (!fs.existsSync(scratchRoot)) {
    return [];
  }
  const residue: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir)) {
      const full = path.join(dir, entry);
      residue.push(path.relative(scratchRoot, full));
      if (fs.statSync(full).isDirectory()) {
        walk(full);
      }
    }
  };
  walk(scratchRoot);
  return residue;
}

// Project files must never reach the published seo/ tree; prior ones already
// under a run's raw/ stay untouched on refused pulls.
function findProjectFiles(root: string): string[] {
  if (!fs.existsSync(root)) {
    return [];
  }
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (fs.statSync(full).isDirectory()) {
        walk(full);
      } else if (entry.toLowerCase().endsWith('.seospider') || entry.toLowerCase().endsWith('.dbseospider')) {
        found.push(path.relative(root, full));
      }
    }
  };
  walk(root);
  return found;
}

const sdControlledRoot = path.join(fixtureRoot, 'sd-controlled');

function copySdControlledBundle(targetDir: string): void {
  for (const fileName of ['structured_data_all.csv', 'structured_data_error_report.csv']) {
    fs.copyFileSync(path.join(sdControlledRoot, fileName), path.join(targetDir, fileName));
  }
}

function approvedSettings(): Record<string, unknown> {
  return {
    ...makeContext().settings,
    approved_profiles: { [APPROVED_PROFILE]: APPROVED_DIGEST }
  };
}

function remoteExit(stdout: string, stderr: string, exitCode: number): SshExecOutcome {
  return { kind: 'remote-exit', stdout, stderr, exitCode };
}

function decodePs(command: string): string {
  const match = command.match(/-EncodedCommand\s+(\S+)/);
  return match ? Buffer.from(match[1], 'base64').toString('utf16le') : command;
}

function makeProvenance(runId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    run_id: runId,
    site: 'https://example.com',
    crawl_start: '2026-04-04T12-00-00Z',
    crawl_end: '2026-04-04T12-10-00Z',
    sf_version: '24.3',
    config_profile: null,
    config_sha256: null,
    export_tier: 'full',
    auth_config: null,
    ...overrides
  };
}

// Synthetic files the fake remote crawl/ folder can carry; rel may name nested
// paths so cases can plant project files and evidence folders anywhere in it.
interface RemoteCrawlEntry {
  rel: string;
  content: string;
}

function writeRemoteCrawlEntries(crawlDir: string, entries: RemoteCrawlEntry[]): void {
  for (const entry of entries) {
    const target = path.join(crawlDir, ...entry.rel.split('/'));
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, entry.content, 'utf8');
  }
}

// internal_all.csv replacement modes: the committed failing buffaloexterminators
// export byte-verbatim, deletion (missing export), a zero-byte file, only the
// failing fixture's header line, or that fixture without its Status Code column.
type InternalAllMode = 'failing-fixture' | 'missing' | 'zero-byte' | 'header-only' | 'no-status-code';

const failingExportPath = path.join(fixtureRoot, 'buffaloexterminators-failed-2026-11-30', 'internal_all.csv');
const failingExportContents: string = fs.readFileSync(failingExportPath, 'utf8');
const [failingExportHeader, ...failingExportRows]: string[][] = parseCsv(failingExportContents);
const failingExportStatusCodeColumn: number = failingExportHeader.indexOf('Status Code');
const expectedRecordedStatus: CrawlManifest['status'] = failingExportRows.some(
  (row: string[]): boolean => Number(row[failingExportStatusCodeColumn]) >= 100
) ? 'complete' : 'failed';

function writeInternalAllReplacement(crawlDir: string, mode: InternalAllMode): void {
  const target = path.join(crawlDir, 'internal_all.csv');
  if (mode === 'missing') {
    fs.rmSync(target, { force: true });
    return;
  }
  if (mode === 'zero-byte') {
    fs.writeFileSync(target, '', 'utf8');
    return;
  }
  const fixtureLines = fs.readFileSync(failingExportPath, 'utf8').split(/\r?\n/);
  if (mode === 'failing-fixture') {
    fs.copyFileSync(failingExportPath, target);
    return;
  }
  if (mode === 'header-only') {
    fs.writeFileSync(target, `${fixtureLines[0]}\n`, 'utf8');
    return;
  }
  // no-status-code: the failing fixture is quoted one comma per field, so a
  // naive comma split re-derives the column positions; a shape change breaks
  // the test input instead of silently passing. The Status Code index comes
  // from the header line only: data rows hold values, not column names.
  const dataLines = fixtureLines.filter((line) => line !== '');
  const headerCells = dataLines[0].split(',');
  const statusCodeIndex = headerCells.findIndex(
    (cell) => cell.replace(/^\uFEFF/, '').replace(/^"|"$/g, '') === 'Status Code'
  );
  if (statusCodeIndex === -1) {
    throw new Error('failing fixture has no Status Code column to drop');
  }
  const dropStatusCodeColumn = (line: string): string => {
    const cells = line.split(',');
    cells.splice(statusCodeIndex, 1);
    return cells.join(',');
  };
  fs.writeFileSync(
    target,
    `${dataLines.map(dropStatusCodeColumn).join('\n')}\n`,
    'utf8'
  );
}

function fakeRunDownload(
  remotePath: string,
  localPath: string,
  overrides: Record<string, unknown> = {},
  extraFiles: string[] = [],
  entries: RemoteCrawlEntry[] = [],
  internalAll?: InternalAllMode
): void {
  const normalized = remotePath.replace(/\\/g, '/');
  if (normalized.endsWith('/crawl')) {
    const crawlDir = path.join(localPath, 'crawl');
    copyFixtureBundle(crawlDir, extraFiles);
    if (internalAll !== undefined) {
      writeInternalAllReplacement(crawlDir, internalAll);
    }
    writeRemoteCrawlEntries(crawlDir, entries);
    return;
  }
  if (normalized.endsWith('/provenance.json')) {
    const runId = path.basename(localPath).replace(/^\.staging-/, '');
    fs.writeFileSync(path.join(localPath, 'provenance.json'), JSON.stringify(makeProvenance(runId, overrides)), 'utf8');
    return;
  }
  throw new Error(`Unexpected scp path: ${remotePath}`);
}

// Every failed-pull case seeds a decoy latest.json first so byte-identical
// non-movement is observable instead of asserting nothing was created.
function seedDecoyLatest(): { latestPath: string; latestBytes: string } {
  const siteRoot = getSeoSiteArtifactRoot('example-com');
  fs.mkdirSync(siteRoot, { recursive: true });
  const latestPath = path.join(siteRoot, 'latest.json');
  const latestBytes = JSON.stringify({ path: 'crawls/decoy-run', timestamp: '2026-01-01T00-00-00Z' });
  fs.writeFileSync(latestPath, latestBytes, 'utf8');
  return { latestPath, latestBytes };
}

interface FailedPullExpectation {
  result: IntegrationCommandResult;
  latestPath: string;
  latestBytes: string;
}

function readRunManifest(manifestPath: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
}

function expectFailedPull(
  expectation: FailedPullExpectation,
  expectedStatus: CrawlManifest['status'] = 'failed'
): Record<string, unknown> {
  const crawl = expectation.result.crawl as { runId: string; manifestPath: string; failure_reason: string };
  expect(expectation.result.ok).toBe(false);
  expect(typeof crawl.manifestPath).toBe('string');
  expect(fs.existsSync(crawl.manifestPath)).toBe(true);
  const manifest = readRunManifest(crawl.manifestPath);
  expect(manifest.status).toBe(expectedStatus);
  expect(typeof manifest.failure_reason).toBe('string');
  expect((manifest.failure_reason as string).trim()).not.toBe('');
  expect(crawl.failure_reason).toBe(manifest.failure_reason);
  expect(fs.readFileSync(expectation.latestPath, 'utf8')).toBe(expectation.latestBytes);
  const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', crawl.runId);
  expect(fs.existsSync(runDir)).toBe(true);
  expect(fs.existsSync(path.join(runDir, 'raw'))).toBe(true);
  return manifest;
}

beforeEach(() => {
  fs.rmSync(getSeoSiteArtifactRoot('example-com'), { recursive: true, force: true });
  fs.rmSync(scratchRoot, { recursive: true, force: true });
});

afterEach(() => {
  setSeoSpiderRuntimeForTests(null);
  fs.rmSync(getSeoSiteArtifactRoot('example-com'), { recursive: true, force: true });
  fs.rmSync(scratchRoot, { recursive: true, force: true });
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('seo-spider module shape', () => {
  // Migrated deliberately with the single-shape contract: seo-spider declares no
  // auth block, so the runner never exchanges a session for it, credentials are
  // enforced at profile resolution for every non-doctor command, and the module
  // carries no degradedCommands, exchange-payload, or artifact-id stubs.
  test('exports exactly the declared commands with resolve write-guarded and no auth stubs', () => {
    expect(Object.keys(seoSpider.commands).sort()).toEqual(['doctor', 'project', 'pull', 'resolve']);
    expect(seoSpider.writeCommands).toEqual(['resolve']);
    expect(seoSpider.artifactScopedCommands).toBeUndefined();
    expect(seoSpider.buildExchangePayload).toBeUndefined();
    expect(seoSpider.resolveArtifactId).toBeUndefined();
  });
});

describe('seo-spider doctor', () => {
  test('stops at the first unresolved required check', async () => {
    const result = await doctor(
      makeContext({
        envValues: {
          SEO_SPIDER_SSH_HOST: '',
          SEO_SPIDER_SSH_USER: '',
          SEO_SPIDER_SSH_KEY_PATH: ''
        }
      })
    );

    expect(result.ok).toBe(false);
    expect((result.steps as Array<{ name: string }>).map((step) => step.name)).toEqual(['env']);
  });

  test('reports all checks passing when the runtime succeeds', async () => {
    const remoteResults = [
      remoteExit('connected', '', 0),
      remoteExit('C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe', '', 0),
      remoteExit('present', '', 0),
      remoteExit('accepted', '', 0),
      remoteExit('23.4', '', 0),
      remoteExit('4000000', '', 0)
    ];
    const commands: string[] = [];

    setSeoSpiderRuntimeForTests({
      commandExists: (command) => command === 'ssh' || command === 'scp',
      sshExec: async ({ command }) => {
        commands.push(command);
        const result = remoteResults.shift();
        if (!result) {
          throw new Error(`Unexpected doctor command: ${command}`);
        }
        return result;
      }
    });

    const keyPath = makeTempDir();
    const keyFile = path.join(keyPath, 'id_ed25519');
    fs.writeFileSync(keyFile, 'private-key', 'utf8');

    const result = await doctor(
      makeContext({
        apiKey: keyFile,
        envValues: {
          SEO_SPIDER_SSH_HOST: 'seo-vps',
          SEO_SPIDER_SSH_USER: 'crawlbot',
          SEO_SPIDER_SSH_KEY_PATH: keyFile
        }
      })
    );

    expect(result.ok).toBe(true);
    expect((result.steps as Array<{ name: string }>).map((step) => step.name)).toEqual([
      'env',
      'ssh-key',
      'ssh-binary',
      'scp-binary',
      'connectivity',
      'sf-cli',
      'licence',
      'eula',
      'version',
      'disk-space'
    ]);
    expect(commands.every((command) => command.includes('-EncodedCommand'))).toBe(true);
  });

  test('reports an ok remote step when retry recovered below the runtime mock', async () => {
    const keyPath = makeTempDir();
    const keyFile = path.join(keyPath, 'id_ed25519');
    fs.writeFileSync(keyFile, 'private-key', 'utf8');

    const remoteResults = [
      remoteExit('connected', '', 0),
      remoteExit('C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe', '', 0),
      remoteExit('present', '', 0),
      remoteExit('accepted', '', 0),
      remoteExit('23.4', '', 0),
      remoteExit('4000000', '', 0)
    ];

    setSeoSpiderRuntimeForTests({
      commandExists: (command) => command === 'ssh' || command === 'scp',
      sshExec: async () => {
        const result = remoteResults.shift();
        if (!result) {
          throw new Error('Unexpected extra doctor command');
        }
        return result;
      }
    });

    const result = await doctor(
      makeContext({
        apiKey: keyFile,
        envValues: {
          SEO_SPIDER_SSH_HOST: 'seo-vps',
          SEO_SPIDER_SSH_USER: 'crawlbot',
          SEO_SPIDER_SSH_KEY_PATH: keyFile
        }
      })
    );

    const sfCliStep = (result.steps as Array<{ name: string; ok: boolean; kind: string; detail: string }>).find(
      (step) => step.name === 'sf-cli'
    );
    expect(result.ok).toBe(true);
    expect(sfCliStep?.ok).toBe(true);
    expect(sfCliStep?.kind).toBe('ok');
    expect(sfCliStep?.detail).toBe(
      'Screaming Frog CLI is available as C:/Program Files (x86)/Screaming Frog SEO Spider/ScreamingFrogSEOSpiderCli.exe.'
    );
    expect(result.nextDoc).toBeUndefined();
  });

  test('routes persistent SSH transport failures to SSH troubleshooting', async () => {
    const keyPath = makeTempDir();
    const keyFile = path.join(keyPath, 'id_ed25519');
    fs.writeFileSync(keyFile, 'private-key', 'utf8');
    const remoteResults: SshExecOutcome[] = [
      remoteExit('connected', '', 0),
      {
        kind: 'transport-error',
        stdout: '',
        stderr: 'kex_exchange_identification: read: Connection reset by peer',
        exitCode: 255,
        reason: 'kex_reset',
        attempts: 3
      }
    ];

    setSeoSpiderRuntimeForTests({
      commandExists: (command) => command === 'ssh' || command === 'scp',
      sshExec: async () => {
        const result = remoteResults.shift();
        if (!result) {
          throw new Error('Unexpected extra doctor command');
        }
        return result;
      }
    });

    const result = await doctor(
      makeContext({
        apiKey: keyFile,
        envValues: {
          SEO_SPIDER_SSH_HOST: 'seo-vps',
          SEO_SPIDER_SSH_USER: 'crawlbot',
          SEO_SPIDER_SSH_KEY_PATH: keyFile
        }
      })
    );

    const sfCliStep = (result.steps as Array<{ name: string; ok: boolean; kind: string; detail: string }>).at(-1);
    expect(result.ok).toBe(false);
    expect(result.nextDoc).toBe('integrations/seo-spider/docs/ssh-troubleshooting.md');
    expect(sfCliStep?.name).toBe('sf-cli');
    expect(sfCliStep?.ok).toBe(false);
    expect(sfCliStep?.kind).toBe('transport-failure');
    expect(sfCliStep?.detail).toContain('SSH');
    expect(sfCliStep?.detail).toContain('kex_reset');
    expect(sfCliStep?.detail).not.toContain('not found on VPS');
  });

  test('keeps legitimate remote failures on VPS setup guidance', async () => {
    const keyPath = makeTempDir();
    const keyFile = path.join(keyPath, 'id_ed25519');
    fs.writeFileSync(keyFile, 'private-key', 'utf8');
    const remoteResults = [remoteExit('connected', '', 0), remoteExit('', 'missing cli', 2)];
    let sshCallCount = 0;

    setSeoSpiderRuntimeForTests({
      commandExists: (command) => command === 'ssh' || command === 'scp',
      sshExec: async () => {
        sshCallCount += 1;
        const result = remoteResults.shift();
        if (!result) {
          throw new Error('Unexpected extra doctor command');
        }
        return result;
      }
    });

    const result = await doctor(
      makeContext({
        apiKey: keyFile,
        envValues: {
          SEO_SPIDER_SSH_HOST: 'seo-vps',
          SEO_SPIDER_SSH_USER: 'crawlbot',
          SEO_SPIDER_SSH_KEY_PATH: keyFile
        }
      })
    );

    const sfCliStep = (result.steps as Array<{ name: string; ok: boolean; kind: string; detail: string }>).at(-1);
    expect(sshCallCount).toBe(2);
    expect(result.ok).toBe(false);
    expect(result.nextDoc).toBe('integrations/seo-spider/docs/vps-setup.md');
    expect(sfCliStep?.name).toBe('sf-cli');
    expect(sfCliStep?.ok).toBe(false);
    expect(sfCliStep?.kind).toBe('remote-failure');
    expect(sfCliStep?.detail).toBe(
      'Screaming Frog CLI not found on VPS. Install it and ensure C:/Program Files (x86)/Screaming Frog SEO Spider/ScreamingFrogSEOSpiderCli.exe is on PATH.'
    );
  });

  test('reads the Screaming Frog version from the CLI file product version', async () => {
    const keyPath = makeTempDir();
    const keyFile = path.join(keyPath, 'id_ed25519');
    fs.writeFileSync(keyFile, 'private-key', 'utf8');

    const remoteResults = [
      remoteExit('connected', '', 0),
      remoteExit('C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe', '', 0),
      remoteExit('present', '', 0),
      remoteExit('accepted', '', 0),
      remoteExit('24.3', '', 0),
      remoteExit('4000000', '', 0)
    ];
    const decoded: string[] = [];

    setSeoSpiderRuntimeForTests({
      commandExists: (command) => command === 'ssh' || command === 'scp',
      sshExec: async ({ command }) => {
        decoded.push(decodePs(command));
        const result = remoteResults.shift();
        if (!result) {
          throw new Error(`Unexpected doctor command: ${command}`);
        }
        return result;
      }
    });

    const result = await doctor(
      makeContext({
        apiKey: keyFile,
        envValues: {
          SEO_SPIDER_SSH_HOST: 'seo-vps',
          SEO_SPIDER_SSH_USER: 'crawlbot',
          SEO_SPIDER_SSH_KEY_PATH: keyFile
        }
      })
    );

    const versionStep = (result.steps as Array<{ name: string; ok: boolean; detail: string }>).find(
      (step) => step.name === 'version'
    );
    expect(result.ok).toBe(true);
    expect(decoded[4]).toContain('VersionInfo.ProductVersion');
    expect(decoded[4]).not.toContain('--version');
    expect(versionStep?.ok).toBe(true);
    expect(versionStep?.detail).toContain('24.3');
  });

  test('fails doctor when remote disk space is below the supported threshold', async () => {
    const keyPath = makeTempDir();
    const keyFile = path.join(keyPath, 'id_ed25519');
    fs.writeFileSync(keyFile, 'private-key', 'utf8');

    const remoteResults = [
      remoteExit('connected', '', 0),
      remoteExit('C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe', '', 0),
      remoteExit('present', '', 0),
      remoteExit('accepted', '', 0),
      remoteExit('23.4', '', 0),
      remoteExit('500000', '', 0)
    ];

    setSeoSpiderRuntimeForTests({
      commandExists: (command) => command === 'ssh' || command === 'scp',
      sshExec: async () => {
        const result = remoteResults.shift();
        if (!result) {
          throw new Error('Unexpected extra doctor command');
        }
        return result;
      }
    });

    const result = await doctor(
      makeContext({
        apiKey: keyFile,
        envValues: {
          SEO_SPIDER_SSH_HOST: 'seo-vps',
          SEO_SPIDER_SSH_USER: 'crawlbot',
          SEO_SPIDER_SSH_KEY_PATH: keyFile
        }
      })
    );

    expect(result.ok).toBe(false);
    expect((result.steps as Array<{ name: string; detail: string }>).at(-1)?.name).toBe('disk-space');
    expect((result.steps as Array<{ name: string; detail: string }>).at(-1)?.detail).toContain('At least');
  });
});

describe('seo-spider project', () => {
  test('reports last crawl metadata and remote profiles for one site', async () => {
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const crawlDir = path.join(siteRoot, 'crawls', '2026-04-04T12-00-00Z');
    const rawDir = path.join(crawlDir, 'raw');
    fs.mkdirSync(rawDir, { recursive: true });
    fs.writeFileSync(path.join(siteRoot, 'latest.json'), JSON.stringify({ path: 'crawls/2026-04-04T12-00-00Z' }), 'utf8');
    fs.writeFileSync(
      path.join(crawlDir, 'manifest.json'),
      JSON.stringify({
        site: 'https://example.com',
        site_slug: 'example-com',
        crawl_start: '2026-04-04T12-00-00Z',
        crawl_end: '2026-04-04T12-10-00Z',
        vps_host_alias: 'seo-vps',
        sf_version: '23.4',
        config_profile: 'default',
        export_tier: 'extended',
        structured_data_extraction: 'not_captured',
        export_format: 'csv',
        files: [],
        status: 'complete',
        url_count: 3,
        error_count: 2
      }),
      'utf8'
    );

    setSeoSpiderRuntimeForTests({
      sshExec: async ({ command }) => {
        expect(command).toContain('-EncodedCommand');
        return remoteExit('default.seospiderconfig\nlogin.seospiderconfig\n', '', 0);
      }
    });

    const result = await project(
      makeContext({
        args: {
          url: 'https://example.com'
        }
      })
    );

    expect(result.ok).toBe(true);
    expect((result.lastCrawl as { urlCount: number }).urlCount).toBe(3);
    expect(result.remoteProfiles).toEqual(['default.seospiderconfig', 'login.seospiderconfig']);
  });

  test('preserves project domain-failure behavior for remote profile listing', async () => {
    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('', 'config access denied', 7)
    });

    await expect(
      project(
        makeContext({
          args: {
            url: 'https://example.com'
          }
        })
      )
    ).rejects.toThrow('Could not list remote Screaming Frog config profiles: config access denied');
  });

  test('throws structured transport errors for project remote profile transport failures', async () => {
    setSeoSpiderRuntimeForTests({
      sshExec: async () => ({
        kind: 'transport-error',
        stdout: '',
        stderr: 'kex_exchange_identification: read: Connection reset by peer',
        exitCode: 255,
        reason: 'kex_reset',
        attempts: 3
      })
    });

    try {
      await project(
        makeContext({
          args: {
            url: 'https://example.com'
          }
        })
      );
      throw new Error('Expected project to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(TransportError);
      expect((error as TransportError).reason).toBe('kex_reset');
      expect((error as TransportError).attempts).toBe(3);
      expect((error as TransportError).exitCode).toBe(255);
    }
  });
});

describe('seo-spider pull and resolve', () => {
  test('pull crawls into an integration-named run folder and downloads exactly that run', async () => {
    const decoded: string[] = [];
    const scpCalls: Array<{ remotePath: string; localPath: string }> = [];
    const streamFlags: Array<boolean | undefined> = [];

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async ({ command, stream }) => {
        streamFlags.push(stream);
        decoded.push(decodePs(command));
        return remoteExit('', '', 0);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        scpCalls.push({ remotePath, localPath });
        fakeRunDownload(remotePath, localPath);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com'
        }
      })
    );

    const crawl = result.crawl as { runId: string; path: string; manifestPath: string };
    expect(result.ok).toBe(true);
    expect(crawl.runId).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{8}$/);
    expect(crawl.runId.startsWith('2026-04-04T12-00-00Z-')).toBe(true);
    expect(streamFlags).toEqual([true]);
    expect(decoded).toHaveLength(1);
    expect(scpCalls.map((call) => call.remotePath)).toEqual([
      `C:/data/crawls/example-com/${crawl.runId}/crawl`,
      `C:/data/crawls/example-com/${crawl.runId}/provenance.json`
    ]);

    const script = decoded[0];
    expect(script).toContain(`\\${crawl.runId}\\crawl`);
    expect(script).toContain(`\\${crawl.runId}\\profile`);
    expect(script.indexOf('New-Item')).toBeLessThan(script.indexOf('--crawl'));
    expect(script).toContain('--output-folder');
    expect(script).not.toContain('--timestamped-output');
    expect(script).toContain('VersionInfo.ProductVersion');
    expect(script).toContain('Get-FileHash');
    expect(script).toContain('$runRoot\\provenance.json');
    expect(script).not.toContain('LastWriteTimeUtc');
    expect(script).not.toContain('--version');

    const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', crawl.runId);
    expect(fs.existsSync(path.join(runDir, 'raw', 'internal_all.csv'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'provenance.json'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'raw', 'provenance.json'))).toBe(false);

    const provenance = JSON.parse(fs.readFileSync(path.join(runDir, 'provenance.json'), 'utf8'));
    expect(provenance.run_id).toBe(crawl.runId);

    const manifest = JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8'));
    for (const field of [
      'run_id',
      'site',
      'crawl_start',
      'crawl_end',
      'sf_version',
      'config_profile',
      'config_sha256',
      'export_tier',
      'auth_config',
      'crawl_list'
    ]) {
      expect(manifest[field]).toEqual(provenance[field]);
    }
    expect(manifest.site_slug).toBe('example-com');
    expect(manifest.vps_host_alias).toBe('seo-vps');
    expect(manifest.files.every((file: { name: string }) => file.name !== 'provenance.json')).toBe(true);

    const latest = JSON.parse(
      fs.readFileSync(path.join(getSeoSiteArtifactRoot('example-com'), 'latest.json'), 'utf8')
    );
    expect(latest.path).toBe(`crawls/${crawl.runId}`);
    expect(latest.timestamp).toBe(provenance.crawl_end);
    expect(crawl.path).toBe(`seo/example-com/crawls/${crawl.runId}`);
  });

  test('pull writes manifest fields from provenance including profile, digest and auth', async () => {
    const digest = 'a'.repeat(64);

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T15:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {
          config_profile: 'technical-audit-v1',
          config_sha256: digest,
          auth_config: 'members',
          export_tier: 'extended'
        });
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          config: 'technical-audit-v1',
          'auth-config': 'members'
        }
      })
    );

    const crawl = result.crawl as { manifestPath: string };
    const manifest = JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8'));
    const provenance = JSON.parse(
      fs.readFileSync(path.join(path.dirname(crawl.manifestPath), 'provenance.json'), 'utf8')
    );
    expect(manifest.config_profile).toBe('technical-audit-v1');
    expect(manifest.config_sha256).toBe(digest);
    expect(manifest.auth_config).toBe('members');
    expect(manifest.export_tier).toBe('extended');
    expect(manifest.run_id).toBe(provenance.run_id);
  });

  test('preserves pull domain-failure behavior for legitimate remote crawl exits', async () => {
    setSeoSpiderRuntimeForTests({
      sshExec: async ({ stream }) => {
        expect(stream).toBe(true);
        return remoteExit('', 'crawl failed', 2);
      }
    });

    await expect(
      pull(
        makeContext({
          args: {
            url: 'https://example.com'
          }
        })
      )
    ).rejects.toThrow('Remote crawl failed for https://example.com: crawl failed');
  });

  test('throws structured transport errors for pull crawl transport failures', async () => {
    setSeoSpiderRuntimeForTests({
      sshExec: async () => ({
        kind: 'transport-error',
        stdout: '',
        stderr: 'kex_exchange_identification: read: Connection reset by peer',
        exitCode: 255,
        reason: 'kex_reset',
        attempts: 3
      })
    });

    try {
      await pull(
        makeContext({
          args: {
            url: 'https://example.com'
          }
        })
      );
      throw new Error('Expected pull to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(TransportError);
      expect((error as TransportError).reason).toBe('kex_reset');
      expect((error as TransportError).attempts).toBe(3);
      expect((error as TransportError).exitCode).toBe(255);
    }
  });

  test('pull --skip-crawl <run-id> downloads the named run and writes the manifest from its provenance', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const decoded: string[] = [];
    const scpCalls: Array<{ remotePath: string; localPath: string }> = [];

    setSeoSpiderRuntimeForTests({
      sshExec: async ({ command }) => {
        decoded.push(decodePs(command));
        return remoteExit('True', '', 0);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        scpCalls.push({ remotePath, localPath });
        fakeRunDownload(remotePath, localPath);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': runId,
          config: 'not-the-original'
        }
      })
    );

    expect(result.ok).toBe(true);
    expect((result.crawl as { skippedCrawl: boolean }).skippedCrawl).toBe(true);
    expect(decoded).toHaveLength(1);
    expect(decoded[0]).toContain('Test-Path');
    expect(decoded[0]).toContain(`${runId}\\provenance.json`);
    expect(decoded[0]).not.toContain('--crawl');
    expect(scpCalls.map((call) => call.remotePath)).toEqual([
      `C:/data/crawls/example-com/${runId}/crawl`,
      `C:/data/crawls/example-com/${runId}/provenance.json`
    ]);

    const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', runId);
    const manifest = JSON.parse(fs.readFileSync(path.join(runDir, 'manifest.json'), 'utf8'));
    expect(manifest.run_id).toBe(runId);
    expect(manifest.config_profile).toBeNull();
    expect(manifest.site).toBe('https://example.com');
    expect(fs.existsSync(path.join(runDir, 'raw', 'internal_all.csv'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'provenance.json'))).toBe(true);

    const latest = JSON.parse(
      fs.readFileSync(path.join(getSeoSiteArtifactRoot('example-com'), 'latest.json'), 'utf8')
    );
    expect(latest.path).toBe(`crawls/${runId}`);
  });

  test('pull --skip-crawl fails naming the run id and remote path when the remote provenance is missing', async () => {
    const scpCalls: string[] = [];

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('False', '', 0),
      scpDownload: async ({ remotePath }) => {
        scpCalls.push(remotePath);
      }
    });

    let message = '';
    try {
      await pull(
        makeContext({
          args: {
            url: 'https://example.com',
            'skip-crawl': '2026-01-01T00-00-00Z-deadbeef'
          }
        })
      );
      throw new Error('Expected pull to throw');
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain('2026-01-01T00-00-00Z-deadbeef');
    expect(message).toContain('provenance.json');
    expect(scpCalls).toEqual([]);
  });

  test('pull --skip-crawl without a run id fails before any SSH call', async () => {
    const sshCalls: string[] = [];

    setSeoSpiderRuntimeForTests({
      sshExec: async ({ command }) => {
        sshCalls.push(command);
        return remoteExit('', '', 0);
      }
    });

    await expect(
      pull(
        makeContext({
          args: {
            url: 'https://example.com',
            'skip-crawl': true
          }
        })
      )
    ).rejects.toThrow('--skip-crawl requires a run id: --skip-crawl <run-id>');
    expect(sshCalls).toEqual([]);
  });

  test('pull --skip-crawl refuses a run whose local provenance differs and changes nothing', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', runId);
    fs.mkdirSync(path.join(runDir, 'raw'), { recursive: true });
    fs.writeFileSync(path.join(runDir, 'raw', 'old.seospider'), 'prior project file', 'utf8');
    fs.writeFileSync(
      path.join(runDir, 'provenance.json'),
      JSON.stringify(makeProvenance(runId, { config_profile: 'different-profile' })),
      'utf8'
    );
    fs.writeFileSync(path.join(runDir, 'sentinel.txt'), 'keep me', 'utf8');

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, [], [
          { rel: 'crawl.seospider', content: 'project' },
          { rel: 'crawl.dbseospider', content: 'db' }
        ]);
      }
    });

    let message = '';
    try {
      await pull(
        makeContext({
          args: {
            url: 'https://example.com',
            'skip-crawl': runId
          }
        })
      );
      throw new Error('Expected pull to throw');
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain(runDir);
    expect(message).toMatch(/C:.data.crawls.example-com/);
    expect(message).toContain('provenance.json');
    expect(fs.existsSync(path.join(runDir, 'raw'))).toBe(true);
    expect(fs.readFileSync(path.join(runDir, 'raw', 'old.seospider'), 'utf8')).toBe('prior project file');
    expect(fs.existsSync(path.join(runDir, 'raw', 'crawl.seospider'))).toBe(false);
    expect(fs.existsSync(path.join(runDir, 'raw', 'crawl.dbseospider'))).toBe(false);
    expect(fs.readFileSync(path.join(runDir, 'provenance.json'), 'utf8')).toContain('different-profile');
    expect(fs.existsSync(path.join(runDir, 'sentinel.txt'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'manifest.json'))).toBe(false);
    expect(
      fs.readdirSync(path.join(getSeoSiteArtifactRoot('example-com'), 'crawls')).filter((entry) => entry.startsWith('.staging'))
    ).toEqual([]);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull --skip-crawl with matching provenance replaces only raw, provenance and manifest', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', runId);
    fs.mkdirSync(path.join(runDir, 'raw'), { recursive: true });
    fs.writeFileSync(path.join(runDir, 'raw', 'stale.csv'), 'old', 'utf8');
    fs.writeFileSync(path.join(runDir, 'provenance.json'), JSON.stringify(makeProvenance(runId)), 'utf8');
    fs.writeFileSync(path.join(runDir, 'schema-values.json'), '{}', 'utf8');

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': runId
        }
      })
    );

    expect(result.ok).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'raw', 'stale.csv'))).toBe(false);
    expect(fs.existsSync(path.join(runDir, 'raw', 'internal_all.csv'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'schema-values.json'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'manifest.json'))).toBe(true);
  });

  test('pull --skip-crawl installs a run that has no local provenance', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', runId);
    fs.mkdirSync(runDir, { recursive: true });
    fs.writeFileSync(path.join(runDir, 'schema-values.json'), '{}', 'utf8');

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': runId
        }
      })
    );

    expect(result.ok).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'provenance.json'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'manifest.json'))).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'schema-values.json'))).toBe(true);
  });

  test('pull strips downloaded project files and keeps every other remote file', async () => {
    const remoteEntries: RemoteCrawlEntry[] = [
      { rel: 'page_titles_all.csv', content: 'Address,Title 1\nhttps://example.com/,Home\n' },
      { rel: 'page_source/shot.html', content: '<html>evidence</html>\n' },
      { rel: 'page_source/deep.seospider', content: 'nested project' },
      { rel: 'crawl.seospider', content: 'top project' },
      { rel: 'crawl.dbseospider', content: 'top db' },
      { rel: 'session.crawl', content: 'report bytes' },
      { rel: 'legacy.srp', content: 'legacy report bytes' }
    ];

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, [], remoteEntries);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com'
        }
      })
    );

    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const crawl = result.crawl as { runId: string; manifestPath: string };
    const runDir = path.join(siteRoot, 'crawls', crawl.runId);

    expect(result.ok).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8')) as {
      files: Array<{ name: string; type: string }>;
    };
    expect(manifest.files.find((file) => file.name === 'session.crawl')?.type).toBe('report');
    expect(manifest.files.find((file) => file.name === 'legacy.srp')?.type).toBe('report');
    expect(fs.readFileSync(path.join(runDir, 'raw', 'page_source', 'shot.html'), 'utf8')).toBe('<html>evidence</html>\n');
    expect(manifest.files.map((file) => file.name)).not.toContain('crawl.seospider');
    expect(manifest.files.map((file) => file.name)).not.toContain('crawl.dbseospider');

    expect(findProjectFiles(siteRoot)).toEqual([]);
    expect(fs.existsSync(path.join(runDir, 'raw', 'page_source', 'deep.seospider'))).toBe(false);
    expect(fs.readFileSync(path.join(runDir, 'raw', 'internal_all.csv'), 'utf8')).toBe(
      fs.readFileSync(path.join(fixtureRoot, 'internal_all.csv'), 'utf8')
    );
    expect(fs.readdirSync(path.join(runDir, 'raw')).sort()).toEqual([
      'internal_all.csv',
      'page_source',
      'page_titles_all.csv',
      'response_codes_client_error_(4xx).csv',
      'response_codes_server_error_(5xx).csv',
      'session.crawl',
      'legacy.srp'
    ].sort());

    const provenance = JSON.parse(fs.readFileSync(path.join(runDir, 'provenance.json'), 'utf8'));
    expect(provenance.run_id).toBe(crawl.runId);
    const latest = JSON.parse(fs.readFileSync(path.join(siteRoot, 'latest.json'), 'utf8'));
    expect(latest.path).toBe(`crawls/${crawl.runId}`);
    expect(latest.timestamp).toBe(provenance.crawl_end);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull --skip-crawl strips downloaded project files and keeps every other remote file', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const remoteEntries: RemoteCrawlEntry[] = [
      { rel: 'page_source/shot.html', content: '<html>evidence</html>\n' },
      { rel: 'page_source/deep.seospider', content: 'nested project' },
      { rel: 'crawl.seospider', content: 'top project' },
      { rel: 'crawl.dbseospider', content: 'top db' }
    ];

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, [], remoteEntries);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': runId
        }
      })
    );

    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const runDir = path.join(siteRoot, 'crawls', runId);

    expect(result.ok).toBe(true);
    expect(fs.existsSync(path.join(runDir, 'raw', 'page_source', 'shot.html'))).toBe(true);
    expect(findProjectFiles(siteRoot)).toEqual([]);
    expect(fs.existsSync(path.join(runDir, 'raw', 'page_source', 'deep.seospider'))).toBe(false);
    expect(fs.existsSync(path.join(runDir, 'provenance.json'))).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(path.join(runDir, 'manifest.json'), 'utf8')) as {
      files: Array<{ name: string }>;
      run_id: string;
    };
    expect(manifest.run_id).toBe(runId);
    expect(manifest.files.some((file) => file.name.endsWith('.seospider') || file.name.endsWith('.dbseospider'))).toBe(false);

    const latest = JSON.parse(fs.readFileSync(path.join(siteRoot, 'latest.json'), 'utf8'));
    expect(latest.path).toBe(`crawls/${runId}`);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull --skip-crawl keeps the prior run untouched and leaves no scratch when the download fails mid-transfer', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const runDir = path.join(siteRoot, 'crawls', runId);
    fs.mkdirSync(path.join(runDir, 'raw'), { recursive: true });
    fs.writeFileSync(path.join(runDir, 'raw', 'prior.csv'), 'prior raw row', 'utf8');
    fs.writeFileSync(path.join(runDir, 'raw', 'old.seospider'), 'prior project file', 'utf8');
    fs.writeFileSync(path.join(runDir, 'provenance.json'), JSON.stringify(makeProvenance(runId)), 'utf8');

    let downloads = 0;
    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        downloads += 1;
        if (downloads === 1) {
          fakeRunDownload(remotePath, localPath, {}, [], [
            { rel: 'crawl.seospider', content: 'top project' },
            { rel: 'crawl.dbseospider', content: 'top db' }
          ]);
          return;
        }
        throw new Error('scp connection reset');
      }
    });

    await expect(
      pull(
        makeContext({
          args: {
            url: 'https://example.com',
            'skip-crawl': runId
          }
        })
      )
    ).rejects.toThrow('scp connection reset');

    expect(fs.readFileSync(path.join(runDir, 'raw', 'prior.csv'), 'utf8')).toBe('prior raw row');
    expect(fs.readFileSync(path.join(runDir, 'raw', 'old.seospider'), 'utf8')).toBe('prior project file');
    expect(fs.readFileSync(path.join(runDir, 'provenance.json'), 'utf8')).toContain(runId);
    expect(fs.existsSync(path.join(runDir, 'raw', 'crawl.seospider'))).toBe(false);
    expect(fs.existsSync(path.join(runDir, 'manifest.json'))).toBe(false);
    expect(
      fs.readdirSync(path.join(siteRoot, 'crawls')).filter((entry) => entry.startsWith('.staging'))
    ).toEqual([]);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull leaves no run folder and no scratch when the provenance download fails after the crawl bytes arrive', async () => {
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const crawlsRoot = path.join(siteRoot, 'crawls');

    let downloads = 0;
    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        downloads += 1;
        if (downloads === 1) {
          fakeRunDownload(remotePath, localPath, {}, [], [
            { rel: 'crawl.seospider', content: 'top project' },
            { rel: 'crawl.dbseospider', content: 'top db' }
          ]);
          return;
        }
        throw new Error('scp provenance lost');
      }
    });

    await expect(
      pull(
        makeContext({
          args: {
            url: 'https://example.com'
          }
        })
      )
    ).rejects.toThrow('scp provenance lost');

    expect(findProjectFiles(siteRoot)).toEqual([]);
    const runFoldersHoldingRaw = fs.existsSync(crawlsRoot)
      ? fs.readdirSync(crawlsRoot).filter((entry) => fs.existsSync(path.join(crawlsRoot, entry, 'raw')))
      : [];
    expect(runFoldersHoldingRaw).toEqual([]);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull --skip-crawl keeps the prior raw when the staged move into raw fails', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const runDir = path.join(siteRoot, 'crawls', runId);
    fs.mkdirSync(path.join(runDir, 'raw'), { recursive: true });
    fs.writeFileSync(path.join(runDir, 'raw', 'prior.csv'), 'prior raw row', 'utf8');
    fs.writeFileSync(path.join(runDir, 'provenance.json'), JSON.stringify(makeProvenance(runId)), 'utf8');

    let injected = false;
    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath);
      },
      // Fail the first staged->raw publish move once: simulates the EXDEV a
      // cross-device rename raises. The pull must refuse and keep prior raw/.
      rename: async (src: string, dest: string) => {
        if (!injected && path.basename(dest) === 'raw') {
          injected = true;
          const error = new Error(`rename ${src} -> ${dest}: EXDEV: cross-device link not permitted`);
          (error as NodeJS.ErrnoException).code = 'EXDEV';
          throw error;
        }
        return fsp.rename(src, dest);
      }
    });

    await expect(
      pull(
        makeContext({
          args: {
            url: 'https://example.com',
            'skip-crawl': runId
          }
        })
      )
    ).rejects.toThrow();

    expect(fs.readFileSync(path.join(runDir, 'raw', 'prior.csv'), 'utf8')).toBe('prior raw row');
    expect(fs.readFileSync(path.join(runDir, 'provenance.json'), 'utf8')).toContain(runId);
    expect(fs.existsSync(path.join(runDir, 'manifest.json'))).toBe(false);
    expect(scratchResidue()).toEqual([]);
    expect(injected).toBe(true);
  });

  test('pull leaves no scratch when a reuse pull succeeds', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': runId
        }
      })
    );

    expect(result.ok).toBe(true);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull over the recorded DNS-failed crawl export writes a failed manifest, keeps latest.json and reports ok false', async () => {
    const { latestPath, latestBytes } = seedDecoyLatest();

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, [], [], 'failing-fixture');
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com'
        }
      })
    );

    expectFailedPull({ result, latestPath, latestBytes }, expectedRecordedStatus);
    const crawl = result.crawl as { runId: string; manifestPath: string };
    expect(crawl.manifestPath).toContain(crawl.runId);
    expect(failingExportRows).toHaveLength(1);
    expect(failingExportRows[0][failingExportStatusCodeColumn]).toBe('0');
    expect(failingExportRows[0][failingExportHeader.indexOf('Status')]).toBe('Name Not Resolved');
    const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', crawl.runId);
    expect(fs.readFileSync(path.join(runDir, 'raw', 'internal_all.csv'), 'utf8')).toBe(failingExportContents);
    expect(scratchResidue()).toEqual([]);
  });

  test.each([
    ['missing', 'missing'],
    ['zero-byte', 'zero-byte'],
    ['header-only', 'no rows'],
    ['no-status-code', 'Status Code']
  ] as Array<[InternalAllMode, string]>)(
    'pull over an export whose internal_all.csv is %s writes a failed manifest naming why',
    async (mode, reasonToken) => {
      const { latestPath, latestBytes } = seedDecoyLatest();

      setSeoSpiderRuntimeForTests({
        now: () => new Date('2026-04-04T12:00:00Z'),
        sshExec: async () => remoteExit('', '', 0),
        scpDownload: async ({ remotePath, localPath }) => {
          fakeRunDownload(remotePath, localPath, {}, [], [], mode);
        }
      });

      const result = await pull(
        makeContext({
          args: {
            url: 'https://example.com'
          }
        })
      );

      const manifest = expectFailedPull({ result, latestPath, latestBytes });
      expect(String(manifest.failure_reason).toLowerCase()).toContain(reasonToken.toLowerCase());
    }
  );

  test('pull --list over the failing export writes a failed manifest and reports ok false', async () => {
    const { latestPath, latestBytes } = seedDecoyLatest();
    const listDir = makeTempDir();
    const listPath = path.join(listDir, 'urls.txt');
    fs.writeFileSync(listPath, 'https://example.com/a\n', 'utf8');

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpUpload: async () => {},
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, { crawl_list: 'urls.txt' }, [], [], 'failing-fixture');
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          list: listPath
        }
      })
    );

    const manifest = expectFailedPull({ result, latestPath, latestBytes }, expectedRecordedStatus);
    expect(manifest.crawl_list).toBe('urls.txt');
  });

  test('pull --skip-crawl over the failing export writes a failed manifest, keeps latest.json and reports ok false', async () => {
    const { latestPath, latestBytes } = seedDecoyLatest();
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, [], [], 'failing-fixture');
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': runId
        }
      })
    );

    expectFailedPull({ result, latestPath, latestBytes }, expectedRecordedStatus);
  });

  test('pull over an export holding one row with an HTTP status writes a complete manifest, reports ok true and moves latest.json', async () => {
    const { latestPath, latestBytes } = seedDecoyLatest();

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, [], [
          {
            rel: 'internal_all.csv',
            content: 'Address,Status Code\nhttps://example.com/,0\nhttps://example.com/reached,200\n'
          }
        ]);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com'
        }
      })
    );

    const crawl = result.crawl as { runId: string; manifestPath: string };
    expect(result.ok).toBe(true);
    const manifest = readRunManifest(crawl.manifestPath);
    expect(manifest.status).toBe('complete');
    expect(manifest.failure_reason).toBeUndefined();
    const latest = JSON.parse(fs.readFileSync(latestPath, 'utf8'));
    expect(latest.path).toBe(`crawls/${crawl.runId}`);
    expect(fs.readFileSync(latestPath, 'utf8')).not.toBe(latestBytes);
  });

  test('resolve reports ok false over the failing export and ok true over a reached export', async () => {
    const { latestPath, latestBytes } = seedDecoyLatest();

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T13:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, [], [], 'failing-fixture');
      }
    });

    const failed = await resolve(
      makeContext({
        args: {
          url: 'https://example.com',
          'agent-acknowledged-write': 'true'
        }
      })
    );
    expect(failed.ok).toBe(false);
    const failedCrawl = failed.crawl as { manifestPath: string; failure_reason: string };
    const failedManifest = readRunManifest(failedCrawl.manifestPath);
    expect(failedManifest.status).toBe(expectedRecordedStatus);
    expect(typeof failedManifest.failure_reason).toBe('string');
    expect((failedManifest.failure_reason as string).trim()).not.toBe('');
    expect(failedCrawl.failure_reason).toBe(failedManifest.failure_reason);
    expect(fs.readFileSync(latestPath, 'utf8')).toBe(latestBytes);

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T14:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath);
      }
    });

    const reached = await resolve(
      makeContext({
        args: {
          url: 'https://example.com',
          'agent-acknowledged-write': 'true'
        }
      })
    );
    expect(reached.ok).toBe(true);
    const reachedManifest = readRunManifest((reached.crawl as { manifestPath: string }).manifestPath);
    expect(reachedManifest.status).toBe('complete');
  });

  test('resolve always runs a crawl even when skip-crawl is requested', async () => {
    const decoded: string[] = [];

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T13:00:00Z'),
      sshExec: async ({ command }) => {
        decoded.push(decodePs(command));
        return remoteExit('', '', 0);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath);
      }
    });

    const result = await resolve(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': '2026-01-01T00-00-00Z-deadbeef',
          'agent-acknowledged-write': 'true'
        }
      })
    );

    expect(result.ok).toBe(true);
    expect(decoded).toHaveLength(1);
    expect(decoded[0]).toContain('--crawl');
    expect(decoded[0]).not.toContain('Test-Path');
    const crawl = result.crawl as { runId: string; manifestPath: string };
    expect(crawl.runId).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z-[0-9a-f]{8}$/);
    expect(crawl.runId).not.toBe('2026-01-01T00-00-00Z-deadbeef');
    expect(
      JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8')).structured_data_extraction
    ).toBe('not_captured');
  });

  test('pull --config <approved> uploads the committed profile bytes into the run profile folder', async () => {
    const decoded: string[] = [];
    const scpUploads: Array<{ localPath: string; remotePath: string }> = [];

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async ({ command }) => {
        decoded.push(decodePs(command));
        return remoteExit('', '', 0);
      },
      scpUpload: async ({ localPath, remotePath }) => {
        scpUploads.push({ localPath, remotePath });
      },
      scpDownload: async ({ remotePath, localPath }) => {
        const normalized = remotePath.replace(/\\/g, '/');
        if (normalized.endsWith('/crawl')) {
          copyFixtureBundle(path.join(localPath, 'crawl'));
          copySdControlledBundle(path.join(localPath, 'crawl'));
          return;
        }
        fakeRunDownload(remotePath, localPath, {
          config_profile: APPROVED_PROFILE,
          config_sha256: APPROVED_DIGEST.toUpperCase()
        });
      }
    });

    const result = await pull(
      makeContext({
        args: { url: 'https://example.com', config: APPROVED_PROFILE, 'export-tier': 'full' },
        settings: approvedSettings()
      })
    );

    const crawl = result.crawl as { runId: string; manifestPath: string };
    expect(result.ok).toBe(true);

    // localPath lives under the pinned project root, so the contract is the
    // basename plus byte-for-byte committed profile content.
    expect(scpUploads.map((upload) => upload.remotePath)).toEqual([
      `C:/data/crawls/example-com/${crawl.runId}/profile`
    ]);
    expect(path.basename(scpUploads[0].localPath)).toBe(path.basename(committedProfilePath));
    expect(fs.readFileSync(scpUploads[0].localPath, 'utf8')).toBe(fs.readFileSync(committedProfilePath, 'utf8'));

    expect(decoded[0]).toContain('New-Item');
    expect(decoded[0]).toContain(crawl.runId);
    expect(decoded[0]).not.toContain('--crawl');
    // Regression: scp writes <dest> as a file when the remote profile dir does not
    // exist (live pull 2026-10-13T22-02-22Z-c3310400 failed this way), so the
    // script must create <run>\profile before the upload lands.
    expect(decoded[0]).toContain(`New-Item -ItemType Directory -Force -Path 'C:\\data\\crawls\\example-com\\${crawl.runId}\\profile'`);
    expect(decoded.findIndex((script) => script.includes(`${crawl.runId}\\profile`))).toBeLessThan(decoded.length - 1);

    const crawlScript = decoded[decoded.length - 1];
    expect(crawlScript).toContain(
      `--config 'C:\\data\\crawls\\example-com\\${crawl.runId}\\profile\\technical-audit-v1.seospiderconfig'`
    );
    expect(crawlScript).not.toContain('.ScreamingFrogSEOSpider\\technical-audit-v1.seospiderconfig');
    expect(crawlScript).toContain('Structured Data:Validation Errors & Warnings');

    const manifest = JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8'));
    expect(manifest.structured_data_extraction).toBe('enabled');
  });

  test('pull --config <approved> stops before any SSH call when the committed file digest differs', async () => {
    const wrongDigest = '0'.repeat(64);
    const sshCalls: string[] = [];
    const scpUploads: string[] = [];

    setSeoSpiderRuntimeForTests({
      sshExec: async ({ command }) => {
        sshCalls.push(command);
        return remoteExit('', '', 0);
      },
      scpUpload: async ({ remotePath }) => {
        scpUploads.push(remotePath);
      }
    });

    let message = '';
    try {
      await pull(
        makeContext({
          args: { url: 'https://example.com', config: APPROVED_PROFILE },
          settings: {
            ...makeContext().settings,
            approved_profiles: { [APPROVED_PROFILE]: wrongDigest }
          }
        })
      );
      throw new Error('Expected pull to throw');
    } catch (error) {
      message = (error as Error).message;
    }

    expect(message).toContain(wrongDigest);
    expect(message).toContain(APPROVED_DIGEST);
    expect(sshCalls).toEqual([]);
    expect(scpUploads).toEqual([]);
  });

  test('pull --config <approved> stops before any SSH call when the profile file is missing', async () => {
    const sshCalls: string[] = [];

    setSeoSpiderRuntimeForTests({
      sshExec: async ({ command }) => {
        sshCalls.push(command);
        return remoteExit('', '', 0);
      },
      scpUpload: async () => {},
      scpDownload: async () => {}
    });

    await expect(
      pull(
        makeContext({
          args: { url: 'https://example.com', config: 'no-such-profile' },
          settings: {
            ...makeContext().settings,
            approved_profiles: { 'no-such-profile': 'a'.repeat(64) }
          }
        })
      )
    ).rejects.toThrow(/no-such-profile/);
    expect(sshCalls).toEqual([]);
  });

  test('pull --config <unapproved> keeps the remote config-dir profile and marks extraction not_captured', async () => {
    const decoded: string[] = [];
    const scpUploads: string[] = [];

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async ({ command }) => {
        decoded.push(decodePs(command));
        return remoteExit('', '', 0);
      },
      scpUpload: async ({ remotePath }) => {
        scpUploads.push(remotePath);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        const normalized = remotePath.replace(/\\/g, '/');
        if (normalized.endsWith('/crawl')) {
          copyFixtureBundle(path.join(localPath, 'crawl'));
          copySdControlledBundle(path.join(localPath, 'crawl'));
          return;
        }
        fakeRunDownload(remotePath, localPath, {
          config_profile: 'custom',
          config_sha256: 'b'.repeat(64)
        });
      }
    });

    const result = await pull(
      makeContext({
        args: { url: 'https://example.com', config: 'custom' },
        settings: approvedSettings()
      })
    );

    const crawl = result.crawl as { runId: string; manifestPath: string };
    expect(scpUploads).toEqual([]);
    const crawlScript = decoded[decoded.length - 1];
    expect(crawlScript).toContain('.ScreamingFrogSEOSpider\\custom.seospiderconfig');
    const manifest = JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8'));
    expect(manifest.structured_data_extraction).toBe('not_captured');
  });

  test('pull with the approved profile marks extraction not_captured when a structured-data file is absent', async () => {
    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpUpload: async () => {},
      scpDownload: async ({ remotePath, localPath }) => {
        const normalized = remotePath.replace(/\\/g, '/');
        if (normalized.endsWith('/crawl')) {
          copyFixtureBundle(path.join(localPath, 'crawl'), ['structured_data_all.csv']);
          return;
        }
        fakeRunDownload(remotePath, localPath, {
          config_profile: APPROVED_PROFILE,
          config_sha256: APPROVED_DIGEST
        });
      }
    });

    const result = await pull(
      makeContext({
        args: { url: 'https://example.com', config: APPROVED_PROFILE },
        settings: approvedSettings()
      })
    );

    const manifest = JSON.parse(fs.readFileSync((result.crawl as { manifestPath: string }).manifestPath, 'utf8'));
    expect(manifest.structured_data_extraction).toBe('not_captured');
  });

  test('pull with the approved profile marks extraction not_captured when the provenance digest is unapproved', async () => {
    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpUpload: async () => {},
      scpDownload: async ({ remotePath, localPath }) => {
        const normalized = remotePath.replace(/\\/g, '/');
        if (normalized.endsWith('/crawl')) {
          copyFixtureBundle(path.join(localPath, 'crawl'));
          copySdControlledBundle(path.join(localPath, 'crawl'));
          return;
        }
        fakeRunDownload(remotePath, localPath, {
          config_profile: APPROVED_PROFILE,
          config_sha256: 'c'.repeat(64)
        });
      }
    });

    const result = await pull(
      makeContext({
        args: { url: 'https://example.com', config: APPROVED_PROFILE },
        settings: approvedSettings()
      })
    );

    const manifest = JSON.parse(fs.readFileSync((result.crawl as { manifestPath: string }).manifestPath, 'utf8'));
    expect(manifest.structured_data_extraction).toBe('not_captured');
  });

  test('pull --skip-crawl computes extraction state from the reused run provenance and files', async () => {
    const runId = '2026-04-04T12-00-00Z-3fa9c2d1';

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        const normalized = remotePath.replace(/\\/g, '/');
        if (normalized.endsWith('/crawl')) {
          copyFixtureBundle(path.join(localPath, 'crawl'));
          copySdControlledBundle(path.join(localPath, 'crawl'));
          return;
        }
        fakeRunDownload(remotePath, localPath, {
          config_profile: APPROVED_PROFILE,
          config_sha256: APPROVED_DIGEST
        });
      }
    });

    const result = await pull(
      makeContext({
        args: { url: 'https://example.com', 'skip-crawl': runId },
        settings: approvedSettings()
      })
    );

    const runDir = path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', runId);
    const manifest = JSON.parse(fs.readFileSync(path.join(runDir, 'manifest.json'), 'utf8'));
    expect((result.crawl as { skippedCrawl: boolean }).skippedCrawl).toBe(true);
    expect(manifest.structured_data_extraction).toBe('enabled');
  });

  test('pull --list uploads the file, crawls with --crawl-list and leaves latest.json byte-identical', async () => {
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    fs.mkdirSync(siteRoot, { recursive: true });
    const latestPath = path.join(siteRoot, 'latest.json');
    const latestBytes = JSON.stringify({ path: 'crawls/decoy-run', timestamp: '2026-01-01T00-00-00Z' });
    fs.writeFileSync(latestPath, latestBytes, 'utf8');

    const listDir = makeTempDir();
    const listPath = path.join(listDir, 'urls.txt');
    fs.writeFileSync(listPath, 'https://example.com/a\nhttps://example.com/b\n', 'utf8');

    const events: string[] = [];
    const decoded: string[] = [];
    const scpUploads: Array<{ localPath: string; remotePath: string }> = [];

    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async ({ command, stream }) => {
        decoded.push(decodePs(command));
        events.push(stream === true ? 'ssh-crawl' : 'ssh-mkdir');
        return remoteExit('', '', 0);
      },
      scpUpload: async ({ localPath, remotePath }) => {
        events.push('scp-upload');
        scpUploads.push({ localPath, remotePath });
      },
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, { crawl_list: 'urls.txt' });
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          list: listPath
        }
      })
    );

    const crawl = result.crawl as { runId: string; manifestPath: string };
    expect(result.ok).toBe(true);
    expect(events).toEqual(['ssh-mkdir', 'scp-upload', 'ssh-crawl']);
    expect(scpUploads).toEqual([
      { localPath: listPath, remotePath: `C:/data/crawls/example-com/${crawl.runId}/list` }
    ]);
    expect(decoded[0]).toContain(
      `New-Item -ItemType Directory -Force -Path 'C:\\data\\crawls\\example-com\\${crawl.runId}\\list'`
    );

    const crawlScript = decoded[decoded.length - 1];
    expect(crawlScript).toContain(`--crawl-list 'C:\\data\\crawls\\example-com\\${crawl.runId}\\list\\urls.txt'`);
    expect(crawlScript).not.toContain("--crawl '");
    expect(crawlScript).toContain("crawl_list = 'urls.txt'");

    const runDir = path.join(siteRoot, 'crawls', crawl.runId);
    const provenance = JSON.parse(fs.readFileSync(path.join(runDir, 'provenance.json'), 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8'));
    expect(provenance.crawl_list).toBe('urls.txt');
    expect(manifest.crawl_list).toBe('urls.txt');
    expect(fs.readFileSync(latestPath, 'utf8')).toBe(latestBytes);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull --list validates and uploads the caller-relative list path', async () => {
    // Caller cwd differs from repoRoot: a relative --list must name one file for
    // both statSync validation and the scp upload (real scp runs with cwd repoRoot()).
    const callerDir = makeTempDir();
    fs.mkdirSync(path.join(callerDir, 'exports'), { recursive: true });
    const callerList = path.join(callerDir, 'exports', 'urls.txt');
    fs.writeFileSync(callerList, 'https://example.com/a\n', 'utf8');
    // A same-named file under repoRoot must not be picked up instead.
    const decoyDir = path.join(projectRoot, 'exports');
    fs.mkdirSync(decoyDir, { recursive: true });
    fs.writeFileSync(path.join(decoyDir, 'urls.txt'), 'https://decoy.example/\n', 'utf8');

    const scpUploads: Array<{ localPath: string; remotePath: string }> = [];
    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T12:00:00Z'),
      sshExec: async () => remoteExit('', '', 0),
      scpUpload: async ({ localPath, remotePath }) => {
        scpUploads.push({ localPath, remotePath });
      },
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, { crawl_list: 'urls.txt' });
      }
    });

    const originalCwd = process.cwd();
    process.chdir(callerDir);
    try {
      const result = await pull(
        makeContext({
          args: {
            url: 'https://example.com',
            list: 'exports/urls.txt'
          }
        })
      );
      expect(result.ok).toBe(true);
    } finally {
      process.chdir(originalCwd);
    }

    expect(scpUploads).toHaveLength(1);
    expect(scpUploads[0].localPath).toBe(callerList);
  });

  test('pull --skip-crawl moves latest.json only when the reused run names no list', async () => {
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const latestPath = path.join(siteRoot, 'latest.json');
    const latestBytes = JSON.stringify({ path: 'crawls/decoy-run', timestamp: '2026-01-01T00-00-00Z' });
    fs.mkdirSync(siteRoot, { recursive: true });
    fs.writeFileSync(latestPath, latestBytes, 'utf8');

    const listRunId = '2026-04-04T12-00-00Z-3fa9c2d1';
    const oldRunId = '2026-04-03T12-00-00Z-aaaa0000';

    setSeoSpiderRuntimeForTests({
      sshExec: async () => remoteExit('True', '', 0),
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(
          remotePath,
          localPath,
          remotePath.includes(listRunId) ? { crawl_list: 'urls.txt' } : {}
        );
      }
    });

    const listResult = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': listRunId
        }
      })
    );

    expect(listResult.ok).toBe(true);
    expect(fs.readFileSync(latestPath, 'utf8')).toBe(latestBytes);

    const oldResult = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': oldRunId
        }
      })
    );

    expect(oldResult.ok).toBe(true);
    const latest = JSON.parse(fs.readFileSync(latestPath, 'utf8'));
    expect(latest.path).toBe(`crawls/${oldRunId}`);
    expect(scratchResidue()).toEqual([]);
  });

  test('pull --list refuses invalid invocations before any scratch folder or SSH call', async () => {
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    const listDir = makeTempDir();
    const emptyFile = path.join(listDir, 'empty.txt');
    fs.writeFileSync(emptyFile, '', 'utf8');
    const realList = path.join(listDir, 'urls.txt');
    fs.writeFileSync(realList, 'https://example.com/\n', 'utf8');
    const missingPath = path.join(listDir, 'missing.txt');

    const cases: Array<{ name: string; args: Record<string, string | boolean>; match: RegExp }> = [
      {
        name: '--list with --skip-crawl',
        args: { url: 'https://example.com', list: realList, 'skip-crawl': '2026-01-01T00-00-00Z-deadbeef' },
        match: /skip-crawl/
      },
      { name: 'bare --list', args: { url: 'https://example.com', list: true }, match: /--list/ },
      { name: 'empty --list', args: { url: 'https://example.com', list: '   ' }, match: /--list/ },
      { name: 'missing list path', args: { url: 'https://example.com', list: missingPath }, match: /missing\.txt/ },
      { name: 'list path is a directory', args: { url: 'https://example.com', list: listDir }, match: /file/ },
      { name: 'empty list file', args: { url: 'https://example.com', list: emptyFile }, match: /empty/ }
    ];

    for (const testCase of cases) {
      const sshCalls: string[] = [];
      const scpCalls: string[] = [];
      setSeoSpiderRuntimeForTests({
        sshExec: async ({ command }) => {
          sshCalls.push(command);
          return remoteExit('', '', 0);
        },
        scpUpload: async ({ remotePath }) => {
          scpCalls.push(remotePath);
        },
        scpDownload: async ({ remotePath }) => {
          scpCalls.push(remotePath);
        }
      });

      let message = '';
      try {
        await pull(makeContext({ args: testCase.args }));
        throw new Error('Expected pull to throw');
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message, `case ${testCase.name}`).toMatch(testCase.match);
      expect(sshCalls, `case ${testCase.name}`).toEqual([]);
      expect(scpCalls, `case ${testCase.name}`).toEqual([]);
      expect(fs.existsSync(path.join(siteRoot, 'crawls')), `case ${testCase.name}`).toBe(false);
      expect(scratchResidue(), `case ${testCase.name}`).toEqual([]);
    }
  });

  test('pull preserves full-tier runtime artifacts including URL and hreflang exports', async () => {
    setSeoSpiderRuntimeForTests({
      now: () => new Date('2026-04-04T14:00:00Z'),
      sshExec: async ({ command }) => {
        expect(decodePs(command)).toContain('URL:All');
        return remoteExit('', '', 0);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        fakeRunDownload(remotePath, localPath, {}, ['url_all.csv', 'hreflang_all.csv', 'structured_data_all.csv']);
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com',
          'export-tier': 'full'
        }
      })
    );

    const crawl = result.crawl as { manifestPath: string };
    const manifest = JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8')) as {
      export_tier: string;
      structured_data_extraction: string;
      files: Array<{ name: string }>;
    };

    expect(result.ok).toBe(true);
    expect(manifest.export_tier).toBe('full');
    expect(manifest.structured_data_extraction).toBe('not_captured');
    expect(manifest.files.map((file) => file.name)).toEqual(
      expect.arrayContaining(['internal_all.csv', 'url_all.csv', 'hreflang_all.csv', 'structured_data_all.csv'])
    );
  });
});

describe('sshExec streaming', () => {
  test('stream mode routes remote stdout and stderr to the parent stderr and keeps the buffers', async () => {
    const stderrChunks: string[] = [];
    const originalWrite = process.stderr.write.bind(process.stderr);
    const spawned: Array<{ stdout: unknown; stderr: unknown }> = [];
    const spawn = (args: string[], options: { cwd: string; stdout: string; stderr: string }) => {
      spawned.push({ stdout: options.stdout, stderr: options.stderr });
      return {
        stdout: new ReadableStream<Uint8Array>({
          start: (controller) => {
            controller.enqueue(new TextEncoder().encode('remote progress line\n'));
            controller.close();
          }
        }),
        stderr: new ReadableStream<Uint8Array>({
          start: (controller) => {
            controller.enqueue(new TextEncoder().encode('remote warning line\n'));
            controller.close();
          }
        }),
        exited: Promise.resolve(0),
        kill: () => {}
      };
    };
    process.stderr.write = ((chunk: unknown, ...rest: unknown[]) => {
      stderrChunks.push(String(chunk));
      return true;
    }) as typeof process.stderr.write;
    try {
      const outcome = await sshExec(
        {
          host: 'seo-vps',
          user: 'crawlbot',
          keyPath: 'C:/keys/id_ed25519',
          command: 'echo hi',
          stream: true
        },
        { spawn }
      );
      expect(outcome).toEqual({
        kind: 'remote-exit',
        stdout: 'remote progress line\n',
        stderr: 'remote warning line\n',
        exitCode: 0
      });
    } finally {
      process.stderr.write = originalWrite;
    }
    expect(spawned).toEqual([{ stdout: 'pipe', stderr: 'pipe' }]);
    expect(stderrChunks.join('')).toContain('remote progress line');
    expect(stderrChunks.join('')).toContain('remote warning line');
  });
});
