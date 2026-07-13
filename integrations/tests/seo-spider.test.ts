import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { TransportError, type SshExecOutcome } from '../_internal/ssh';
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

function remoteExit(stdout: string, stderr: string, exitCode: number): SshExecOutcome {
  return { kind: 'remote-exit', stdout, stderr, exitCode };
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
  test('preserves streaming crawl execution as a single remote-exit outcome', async () => {
    const remoteRoot = makeTempDir();
    const remoteCrawlDir = path.join(remoteRoot, '2026-04-04T11-00-00Z');
    copyFixtureBundle(remoteCrawlDir);
    const streamFlags: Array<boolean | undefined> = [];

    setSeoSpiderRuntimeForTests({
      now: (() => {
        const dates = [new Date('2026-04-04T11:00:00Z'), new Date('2026-04-04T11:04:00Z')];
        let index = 0;
        return () => dates[Math.min(index++, dates.length - 1)];
      })(),
      sshExec: async ({ stream }) => {
        streamFlags.push(stream);
        if (streamFlags.length === 1) {
          return remoteExit('', '', 0);
        }
        if (streamFlags.length === 2) {
          return remoteExit(remoteCrawlDir, '', 0);
        }
        if (streamFlags.length === 3) {
          return remoteExit('23.4', '', 0);
        }
        throw new Error('Unexpected ssh command');
      },
      scpDownload: async ({ remotePath, localPath }) => {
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

    expect(result.ok).toBe(true);
    expect(streamFlags).toEqual([true, undefined, undefined]);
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
          return remoteExit('', '', 0);
        }
        if (callIndex === 2) {
          return remoteExit(remoteCrawlDir, '', 0);
        }
        if (callIndex === 3) {
          return remoteExit('23.4', '', 0);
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
    expect(JSON.parse(fs.readFileSync(crawl.manifestPath, 'utf8')).structured_data_extraction).toBe('not_captured');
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
          return remoteExit('', '', 0);
        }
        if (callIndex === 2) {
          return remoteExit(remoteCrawlDir, '', 0);
        }
        if (callIndex === 3) {
          return remoteExit('23.4', '', 0);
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
          'agent-acknowledged-write': 'true'
        }
      })
    );

    expect(result.ok).toBe(true);
    expect(commands).toHaveLength(3);
    expect(
      JSON.parse(fs.readFileSync(path.join(getSeoSiteArtifactRoot('example-com'), 'crawls', '2026-04-04T13-00-00Z', 'manifest.json'), 'utf8'))
        .structured_data_extraction
    ).toBe('not_captured');
  });

  test('pull preserves full-tier runtime artifacts including URL and hreflang exports', async () => {
    const remoteRoot = makeTempDir();
    const remoteCrawlDir = path.join(remoteRoot, '2026-04-04T14-00-00Z');
    copyFixtureBundle(remoteCrawlDir, ['url_all.csv', 'hreflang_all.csv', 'structured_data_all.csv']);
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
          return remoteExit('', '', 0);
        }
        if (callIndex === 1) {
          callIndex += 1;
          return remoteExit(remoteCrawlDir, '', 0);
        }
        if (callIndex === 2) {
          callIndex += 1;
          return remoteExit('23.4', '', 0);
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
