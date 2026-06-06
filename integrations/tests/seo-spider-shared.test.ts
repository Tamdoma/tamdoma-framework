import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import {
  buildScreamingFrogCommand,
  countCsvRows,
  getSeoWorkspaceArtifactRoot,
  getSeoSpiderAppConfig,
  repoRoot,
  resolveRemoteSfConfigDir,
  setSeoSpiderRuntimeForTests,
  siteSlugFromUrl,
  sshParamsFromContext,
  writeLatestPointer,
  writeManifest
} from '../seo-spider/shared';

const tempDirs: string[] = [];
const fixtureRoot = path.join(process.cwd(), 'integrations', 'tests', 'fixtures', 'seo-spider');

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tamdoma-seo-spider-shared-'));
  tempDirs.push(dir);
  return dir;
}

function makeContext(): IntegrationContext {
  return {
    integration: 'seo-spider',
    profile: 'local',
    baseUrl: 'ssh://vps-host',
    basePath: '/agent',
    args: {},
    artifactDir: path.join(repoRoot(), '.temp', 'integrations', 'seo-spider'),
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
          credentials: {
            api_key_env: 'SEO_SPIDER_SSH_KEY_PATH'
          },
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
    }
  };
}

afterEach(() => {
  setSeoSpiderRuntimeForTests(null);
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('seo-spider shared helpers', () => {
  test('normalizes site slugs from urls', () => {
    expect(siteSlugFromUrl('https://www.Example.com/About?x=1#two')).toBe('example-com-about');
    expect(siteSlugFromUrl('https://blog.example.com/')).toBe('blog-example-com');
  });

  test('extracts ssh params from app config env mapping', () => {
    const params = sshParamsFromContext(makeContext());
    expect(params).toEqual({
      host: 'seo-vps',
      user: 'crawlbot',
      keyPath: 'C:/keys/id_ed25519'
    });
  });

  test('counts csv rows without loading the whole file', async () => {
    expect(await countCsvRows(path.join(fixtureRoot, 'internal_all.csv'))).toBe(3);
    expect(await countCsvRows(path.join(fixtureRoot, 'response_codes_client_error_(4xx).csv'))).toBe(1);
    expect(await countCsvRows(path.join(fixtureRoot, 'structured_data_all.csv'))).toBe(1);
    expect(await countCsvRows(path.join(fixtureRoot, 'structured_data_all_empty.csv'))).toBe(0);
  });

  test('writes manifest and latest pointer from raw crawl files', async () => {
    const crawlDir = makeTempDir();
    const rawDir = path.join(crawlDir, 'raw');
    fs.mkdirSync(rawDir, { recursive: true });
    fs.copyFileSync(path.join(fixtureRoot, 'internal_all.csv'), path.join(rawDir, 'internal_all.csv'));
    fs.copyFileSync(
      path.join(fixtureRoot, 'response_codes_client_error_(4xx).csv'),
      path.join(rawDir, 'response_codes_client_error_(4xx).csv')
    );
    fs.copyFileSync(
      path.join(fixtureRoot, 'response_codes_server_error_(5xx).csv'),
      path.join(rawDir, 'response_codes_server_error_(5xx).csv')
    );

    const manifest = await writeManifest({
      dir: crawlDir,
      site: 'https://example.com',
      siteSlug: 'example-com',
      crawlStart: '2026-04-04T12-00-00Z',
      crawlEnd: '2026-04-04T12-10-00Z',
      vpsHostAlias: 'seo-vps',
      sfVersion: '23.4',
      configProfile: 'default',
      exportTier: 'extended',
      structuredDataExtraction: 'not_captured'
    });

    const artifactRoot = makeTempDir();
    await writeLatestPointer({
      artifactRoot,
      crawlRelPath: 'crawls/2026-04-04T12-00-00Z',
      timestamp: '2026-04-04T12-10-00Z'
    });

    expect(manifest.url_count).toBe(3);
    expect(manifest.error_count).toBe(2);
    expect(manifest.structured_data_extraction).toBe('not_captured');
    expect(fs.existsSync(path.join(crawlDir, 'manifest.json'))).toBe(true);
    expect(fs.readFileSync(path.join(artifactRoot, 'latest.json'), 'utf8')).toContain('"crawls/2026-04-04T12-00-00Z"');
  });

  test('reads the typed seo-spider app config', () => {
    const appConfig = getSeoSpiderAppConfig(makeContext().appConfig);
    expect(appConfig.defaultExportTier).toBe('extended');
    expect(appConfig.defaultOutputDir).toBe('C:/data/crawls');
  });

  test('resolves the remote Screaming Frog config dir from the SSH user placeholder', () => {
    expect(resolveRemoteSfConfigDir('C:/Users/<ssh-user>/.ScreamingFrogSEOSpider', 'crawlbot')).toBe(
      'C:/Users/crawlbot/.ScreamingFrogSEOSpider'
    );
  });

  test('resolves the workspace artifact root from the seo workspace manifest', () => {
    expect(getSeoWorkspaceArtifactRoot()).toBe(path.join(repoRoot(), 'seo'));
  });

  test('builds a crawl command that targets the Windows CLI and config directory', () => {
    const appConfig = getSeoSpiderAppConfig(makeContext().appConfig);
    const command = buildScreamingFrogCommand({
      appConfig,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteSiteRoot: 'C:/data/crawls/example-com',
      exportTier: 'extended',
      configName: 'default',
      authConfigName: 'members'
    });

    expect(command).toContain("& 'C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe'");
    expect(command).toContain("'C:\\data\\crawls\\example-com'");
    expect(command).toContain("'C:\\Users\\crawlbot\\.ScreamingFrogSEOSpider\\default.seospiderconfig'");
    expect(command).toContain("'C:\\Users\\crawlbot\\.ScreamingFrogSEOSpider\\members.seospiderauthconfig'");
    expect(command).toContain('--save-crawl');
    expect(command).toContain('--export-tabs');
    expect(command).toContain('--save-report');
    expect(command).not.toContain('--export-format');
  });

  test('keeps core and extended export tiers stable while extending full', () => {
    const appConfig = getSeoSpiderAppConfig(makeContext().appConfig);

    const coreCommand = buildScreamingFrogCommand({
      appConfig,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteSiteRoot: 'C:/data/crawls/example-com',
      exportTier: 'core'
    });
    expect(coreCommand).toContain('Internal:All,Response Codes:Client Error (4xx)');
    expect(coreCommand).not.toContain('URL:All');
    expect(coreCommand).not.toContain('Hreflang:All');
    expect(coreCommand).not.toContain('--bulk-export');

    const extendedCommand = buildScreamingFrogCommand({
      appConfig,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteSiteRoot: 'C:/data/crawls/example-com',
      exportTier: 'extended'
    });
    expect(extendedCommand).toContain('Page Titles:All');
    expect(extendedCommand).toContain('Images:Missing Alt Text');
    expect(extendedCommand).toContain('Links:All Inlinks');
    expect(extendedCommand).not.toContain('URL:All');
    expect(extendedCommand).not.toContain('Hreflang:All');
    expect(extendedCommand).not.toContain('Content:All');
    expect(extendedCommand).not.toContain('Pagination:All');
  });

  test('extends the full tier with URL and hreflang without adding conditional tabs', () => {
    const appConfig = getSeoSpiderAppConfig(makeContext().appConfig);
    const command = buildScreamingFrogCommand({
      appConfig,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteSiteRoot: 'C:/data/crawls/example-com',
      exportTier: 'full'
    });

    expect(command).toContain('URL:All');
    expect(command).toContain('Hreflang:All');
    expect(command).toContain('Structured Data:All');
    expect(command).toContain('Links:All Outlinks');
    expect(command).toContain('Response Codes:Redirection (3xx) Inlinks');
    expect(command).toContain('Redirects:Redirect Chains');
    expect(command).not.toContain('Content:All');
    expect(command).not.toContain('Pagination:All');
    expect(command).not.toContain('JavaScript:All');
    expect(command).not.toContain('PageSpeed:All');
  });
});
