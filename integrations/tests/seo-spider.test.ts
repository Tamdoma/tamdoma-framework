import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import seoSpider from '../seo-spider/index';
import doctor from '../seo-spider/commands/doctor';
import project from '../seo-spider/commands/project';
import pull from '../seo-spider/commands/pull';
import resolve from '../seo-spider/commands/resolve';
import { getSeoSiteArtifactRoot, setSeoSpiderRuntimeForTests } from '../seo-spider/shared';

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
    baseUrl: 'ssh://vps-host',
    basePath: '/agent',
    args: {},
    artifactDir: path.join(repoRoot, '.temp', 'integrations', 'seo-spider'),
    requiredScopes: ['none'],
    apiKey: 'C:/keys/id_ed25519',
    apiKeyEnv: 'SEO_SPIDER_SSH_KEY_PATH',
    envValues: {
      SEO_SPIDER_SSH_HOST: 'seo-vps',
      SEO_SPIDER_SSH_USER: 'crawlbot',
      SEO_SPIDER_SSH_KEY_PATH: 'C:/keys/id_ed25519'
    },
    appConfig: {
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
          base_url: 'ssh://vps-host',
          credentials: { api_key_env: 'SEO_SPIDER_SSH_KEY_PATH' },
          env_file: '.env'
        }
      },
      agent_api: {
        base_path: '/agent',
        required_scopes: ['none']
      },
      app: {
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

beforeEach(() => {
  fs.rmSync(getSeoSiteArtifactRoot('example-com'), { recursive: true, force: true });
});

afterEach(() => {
  setSeoSpiderRuntimeForTests(null);
  fs.rmSync(getSeoSiteArtifactRoot('example-com'), { recursive: true, force: true });
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('seo-spider module shape', () => {
  test('registers all required commands as degraded with a fixed artifact id', () => {
    expect(Object.keys(seoSpider.commands).sort()).toEqual(['doctor', 'project', 'pull', 'resolve']);
    expect(seoSpider.writeCommands).toEqual(['resolve']);
    expect(seoSpider.degradedCommands).toEqual(['doctor', 'project', 'pull', 'resolve']);
    expect(seoSpider.artifactScopedCommands).toEqual([]);
    expect(seoSpider.resolveArtifactId?.({
      appConfig: {},
      profile: 'local',
      envValues: {},
      config: makeContext().config
    })).toBe('seo-spider');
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
      { stdout: 'connected', stderr: '', exitCode: 0 },
      { stdout: 'C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe', stderr: '', exitCode: 0 },
      { stdout: 'present', stderr: '', exitCode: 0 },
      { stdout: 'accepted', stderr: '', exitCode: 0 },
      { stdout: '23.4', stderr: '', exitCode: 0 },
      { stdout: '4000000', stderr: '', exitCode: 0 }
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

  test('fails doctor when remote disk space is below the supported threshold', async () => {
    const keyPath = makeTempDir();
    const keyFile = path.join(keyPath, 'id_ed25519');
    fs.writeFileSync(keyFile, 'private-key', 'utf8');

    const remoteResults = [
      { stdout: 'connected', stderr: '', exitCode: 0 },
      { stdout: 'C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe', stderr: '', exitCode: 0 },
      { stdout: 'present', stderr: '', exitCode: 0 },
      { stdout: 'accepted', stderr: '', exitCode: 0 },
      { stdout: '23.4', stderr: '', exitCode: 0 },
      { stdout: '500000', stderr: '', exitCode: 0 }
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
        return {
          stdout: 'default.seospiderconfig\nlogin.seospiderconfig\n',
          stderr: '',
          exitCode: 0
        };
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
});

describe('seo-spider pull and resolve', () => {
  test('pull writes crawl artifacts under the seo workspace root', async () => {
    const remoteRoot = makeTempDir();
    const remoteCrawlDir = path.join(remoteRoot, '2026-04-04T12-00-00Z');
    copyFixtureBundle(remoteCrawlDir);

    const commands: string[] = [];
    setSeoSpiderRuntimeForTests({
      now: (() => {
        const dates = [new Date('2026-04-04T12:00:00Z'), new Date('2026-04-04T12:10:00Z')];
        let index = 0;
        return () => dates[Math.min(index++, dates.length - 1)];
      })(),
      sshExec: async ({ command }) => {
        commands.push(command);
        const callIndex = commands.length;
        if (callIndex === 1) {
          return { stdout: '', stderr: '', exitCode: 0 };
        }
        if (callIndex === 2) {
          return { stdout: remoteCrawlDir, stderr: '', exitCode: 0 };
        }
        if (callIndex === 3) {
          return { stdout: '23.4', stderr: '', exitCode: 0 };
        }
        throw new Error(`Unexpected ssh command: ${command}`);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        expect(remotePath).toBe(remoteCrawlDir.replace(/\\/g, '/'));
        const destination = path.join(localPath, path.win32.basename(remotePath.replace(/\//g, '\\')));
        fs.cpSync(remotePath, destination, { recursive: true });
      }
    });

    const result = await pull(
      makeContext({
        args: {
          url: 'https://example.com'
        }
      })
    );

    const crawl = result.crawl as { path: string; manifestPath: string };
    const siteRoot = getSeoSiteArtifactRoot('example-com');
    expect(result.ok).toBe(true);
    expect(crawl.path).toBe('seo/example-com/crawls/2026-04-04T12-00-00Z');
    expect(fs.existsSync(crawl.manifestPath)).toBe(true);
    expect(fs.existsSync(path.join(siteRoot, 'latest.json'))).toBe(true);
    expect(fs.existsSync(path.join(siteRoot, 'crawls', '2026-04-04T12-00-00Z', 'raw', 'internal_all.csv'))).toBe(true);
    expect(commands.every((command) => command.includes('-EncodedCommand'))).toBe(true);
  });

  test('resolve always runs a crawl even when skip-crawl is requested', async () => {
    const remoteRoot = makeTempDir();
    const remoteCrawlDir = path.join(remoteRoot, '2026-04-04T13-00-00Z');
    copyFixtureBundle(remoteCrawlDir);

    const commands: string[] = [];
    setSeoSpiderRuntimeForTests({
      now: (() => {
        const dates = [new Date('2026-04-04T13:00:00Z'), new Date('2026-04-04T13:05:00Z')];
        let index = 0;
        return () => dates[Math.min(index++, dates.length - 1)];
      })(),
      sshExec: async ({ command }) => {
        commands.push(command);
        const callIndex = commands.length;
        if (callIndex === 1) {
          return { stdout: '', stderr: '', exitCode: 0 };
        }
        if (callIndex === 2) {
          return { stdout: remoteCrawlDir, stderr: '', exitCode: 0 };
        }
        if (callIndex === 3) {
          return { stdout: '23.4', stderr: '', exitCode: 0 };
        }
        throw new Error(`Unexpected ssh command: ${command}`);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        const destination = path.join(localPath, path.win32.basename(remotePath.replace(/\//g, '\\')));
        fs.cpSync(remotePath, destination, { recursive: true });
      }
    });

    const result = await resolve(
      makeContext({
        args: {
          url: 'https://example.com',
          'skip-crawl': 'true',
          'confirmed-by-user': 'true'
        }
      })
    );

    expect(result.ok).toBe(true);
    expect(commands).toHaveLength(3);
  });

  test('pull preserves full-tier runtime artifacts including URL and hreflang exports', async () => {
    const remoteRoot = makeTempDir();
    const remoteCrawlDir = path.join(remoteRoot, '2026-04-04T14-00-00Z');
    copyFixtureBundle(remoteCrawlDir, ['url_all.csv', 'hreflang_all.csv']);
    let callIndex = 0;

    setSeoSpiderRuntimeForTests({
      now: (() => {
        const dates = [new Date('2026-04-04T14:00:00Z'), new Date('2026-04-04T14:08:00Z')];
        let index = 0;
        return () => dates[Math.min(index++, dates.length - 1)];
      })(),
      sshExec: async ({ command }) => {
        if (callIndex === 0) {
          callIndex += 1;
          return { stdout: '', stderr: '', exitCode: 0 };
        }
        if (callIndex === 1) {
          callIndex += 1;
          return { stdout: remoteCrawlDir, stderr: '', exitCode: 0 };
        }
        if (callIndex === 2) {
          callIndex += 1;
          return { stdout: '23.4', stderr: '', exitCode: 0 };
        }
        throw new Error(`Unexpected ssh command: ${command}`);
      },
      scpDownload: async ({ remotePath, localPath }) => {
        const destination = path.join(localPath, path.win32.basename(remotePath.replace(/\//g, '\\')));
        fs.cpSync(remotePath, destination, { recursive: true });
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
      files: Array<{ name: string }>;
    };

    expect(result.ok).toBe(true);
    expect(manifest.export_tier).toBe('full');
    expect(manifest.files.map((file) => file.name)).toEqual(
      expect.arrayContaining(['internal_all.csv', 'url_all.csv', 'hreflang_all.csv'])
    );
  });
});
