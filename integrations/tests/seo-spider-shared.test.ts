import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import {
  buildScreamingFrogCommand,
  countCsvRows,
  getSeoWorkspaceArtifactRoot,
  getSeoSpiderSettings,
  parseRunProvenance,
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
    args: {},
    artifactDir: path.join(repoRoot(), '.temp', 'integrations', 'seo-spider'),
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
          credentials: {
            api_key_env: 'SEO_SPIDER_SSH_KEY_PATH'
          },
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

  test('extracts ssh params from settings env mapping', () => {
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

    const provenance = parseRunProvenance(
      JSON.stringify({
        run_id: '2026-04-04T12-00-00Z-3fa9c2d1',
        site: 'https://example.com',
        crawl_start: '2026-04-04T12-00-00Z',
        crawl_end: '2026-04-04T12-10-00Z',
        sf_version: '24.3',
        config_profile: 'technical-audit-v1',
        config_sha256: 'a'.repeat(64),
        export_tier: 'extended',
        auth_config: 'members'
      })
    );
    const manifest = await writeManifest({
      dir: crawlDir,
      provenance,
      vpsHostAlias: 'seo-vps',
      structuredDataExtraction: 'not_captured'
    });

    const artifactRoot = makeTempDir();
    await writeLatestPointer({
      artifactRoot,
      crawlRelPath: 'crawls/2026-04-04T12-00-00Z-3fa9c2d1',
      timestamp: provenance.crawl_end
    });

    expect(manifest.url_count).toBe(3);
    expect(manifest.error_count).toBe(2);
    expect(manifest.structured_data_extraction).toBe('not_captured');
    expect(manifest.run_id).toBe('2026-04-04T12-00-00Z-3fa9c2d1');
    expect(manifest.site).toBe('https://example.com');
    expect(manifest.site_slug).toBe('example-com');
    expect(manifest.crawl_start).toBe('2026-04-04T12-00-00Z');
    expect(manifest.crawl_end).toBe('2026-04-04T12-10-00Z');
    expect(manifest.sf_version).toBe('24.3');
    expect(manifest.config_profile).toBe('technical-audit-v1');
    expect(manifest.config_sha256).toBe('a'.repeat(64));
    expect(manifest.auth_config).toBe('members');
    expect(manifest.export_tier).toBe('extended');
    expect(manifest.vps_host_alias).toBe('seo-vps');
    expect(fs.existsSync(path.join(crawlDir, 'manifest.json'))).toBe(true);
    expect(fs.readFileSync(path.join(artifactRoot, 'latest.json'), 'utf8')).toContain('"crawls/2026-04-04T12-00-00Z-3fa9c2d1"');
  });

  test('writes manifest provenance fields as null when the run used no config or auth', async () => {
    const crawlDir = makeTempDir();
    const rawDir = path.join(crawlDir, 'raw');
    fs.mkdirSync(rawDir, { recursive: true });
    fs.copyFileSync(path.join(fixtureRoot, 'internal_all.csv'), path.join(rawDir, 'internal_all.csv'));

    const provenance = parseRunProvenance(
      JSON.stringify({
        run_id: '2026-04-04T13-00-00Z-ab12cd34',
        site: 'https://example.com',
        crawl_start: '2026-04-04T13-00-00Z',
        crawl_end: '2026-04-04T13-05-00Z',
        sf_version: '24.3',
        config_profile: null,
        config_sha256: null,
        export_tier: 'full',
        auth_config: null
      })
    );
    const manifest = await writeManifest({
      dir: crawlDir,
      provenance,
      vpsHostAlias: 'seo-vps',
      structuredDataExtraction: 'not_captured'
    });

    expect(manifest.config_profile).toBeNull();
    expect(manifest.config_sha256).toBeNull();
    expect(manifest.auth_config).toBeNull();
    expect(manifest.run_id).toBe('2026-04-04T13-00-00Z-ab12cd34');
  });

  test('writeManifest derives a failed status when no export row carries an HTTP status', async () => {
    const crawlDir = makeTempDir();
    const rawDir = path.join(crawlDir, 'raw');
    fs.mkdirSync(rawDir, { recursive: true });
    fs.writeFileSync(
      path.join(rawDir, 'internal_all.csv'),
      'Address,Status Code\nhttps://example.com/,0\nhttps://example.com/a,99\nhttps://example.com/b,\n',
      'utf8'
    );

    const manifest = await writeManifest({
      dir: crawlDir,
      provenance: parseRunProvenance(
        JSON.stringify({
          run_id: 'r-unreached',
          site: 'https://example.com',
          crawl_start: 's',
          crawl_end: 'e',
          sf_version: '24.3',
          config_profile: null,
          config_sha256: null,
          export_tier: 'core',
          auth_config: null
        })
      ),
      vpsHostAlias: 'seo-vps',
      structuredDataExtraction: 'not_captured'
    });

    expect(manifest.status).toBe('failed');
    expect(typeof manifest.failure_reason).toBe('string');
    expect((manifest.failure_reason as string).trim()).not.toBe('');
  });

  test('writeManifest derives a complete status without failure_reason when one export row carries an HTTP status', async () => {
    const crawlDir = makeTempDir();
    const rawDir = path.join(crawlDir, 'raw');
    fs.mkdirSync(rawDir, { recursive: true });
    fs.writeFileSync(
      path.join(rawDir, 'internal_all.csv'),
      'Address,Status Code\nhttps://example.com/,0\nhttps://example.com/reached,200\n',
      'utf8'
    );

    const manifest = await writeManifest({
      dir: crawlDir,
      provenance: parseRunProvenance(
        JSON.stringify({
          run_id: 'r-reached',
          site: 'https://example.com',
          crawl_start: 's',
          crawl_end: 'e',
          sf_version: '24.3',
          config_profile: null,
          config_sha256: null,
          export_tier: 'core',
          auth_config: null
        })
      ),
      vpsHostAlias: 'seo-vps',
      structuredDataExtraction: 'not_captured'
    });

    expect(manifest.status).toBe('complete');
    expect(manifest.failure_reason).toBeUndefined();
  });

  test('parseRunProvenance returns the ten fields and rejects malformed input', () => {
    const parsed = parseRunProvenance(
      JSON.stringify({
        run_id: 'r1',
        site: 'https://example.com',
        crawl_start: 's',
        crawl_end: 'e',
        sf_version: '24.3',
        config_profile: null,
        config_sha256: 'f'.repeat(64),
        export_tier: 'core',
        auth_config: null,
        crawl_list: 'urls.txt'
      })
    );
    expect(parsed.run_id).toBe('r1');
    expect(parsed.export_tier).toBe('core');
    expect(parsed.crawl_list).toBe('urls.txt');

    const base = {
      run_id: 'r1',
      site: 'https://example.com',
      crawl_start: 's',
      crawl_end: 'e',
      sf_version: '24.3',
      config_profile: null,
      config_sha256: null,
      export_tier: 'core',
      auth_config: null
    };
    // crawl_list absent or null reads as null (runs recorded before the field);
    // only a non-empty string carries the list name.
    expect(parseRunProvenance(JSON.stringify(base)).crawl_list).toBeNull();
    expect(parseRunProvenance(JSON.stringify({ ...base, crawl_list: null })).crawl_list).toBeNull();
    expect(() => parseRunProvenance(JSON.stringify({ ...base, crawl_list: 42 }))).toThrow(/crawl_list/);
    expect(() => parseRunProvenance(JSON.stringify({ ...base, crawl_list: '' }))).toThrow(/crawl_list/);
    expect(() => parseRunProvenance(JSON.stringify({ ...base, crawl_list: '   ' }))).toThrow(/crawl_list/);

    expect(() => parseRunProvenance('not json')).toThrow(/provenance/i);
    expect(() => parseRunProvenance('{}')).toThrow(/run_id/);
  });

  test('preserves the recorded crawl_list basename verbatim into the manifest', async () => {
    // A legal basename with a leading space must survive the reader unchanged;
    // trimming desyncs the published provenance from the manifest copy.
    const crawlDir = makeTempDir();
    const rawDir = path.join(crawlDir, 'raw');
    fs.mkdirSync(rawDir, { recursive: true });
    fs.copyFileSync(path.join(fixtureRoot, 'internal_all.csv'), path.join(rawDir, 'internal_all.csv'));

    const provenance = parseRunProvenance(
      JSON.stringify({
        run_id: 'r1',
        site: 'https://example.com',
        crawl_start: 's',
        crawl_end: 'e',
        sf_version: '24.3',
        config_profile: null,
        config_sha256: null,
        export_tier: 'core',
        auth_config: null,
        crawl_list: ' urls.txt'
      })
    );
    expect(provenance.crawl_list).toBe(' urls.txt');

    const manifest = await writeManifest({
      dir: crawlDir,
      provenance,
      vpsHostAlias: 'seo-vps',
      structuredDataExtraction: 'not_captured'
    });
    expect(manifest.crawl_list).toBe(' urls.txt');
  });

  test('reads the typed seo-spider settings', () => {
    const settings = getSeoSpiderSettings(makeContext().settings);
    expect(settings.defaultExportTier).toBe('extended');
    expect(settings.defaultOutputDir).toBe('C:/data/crawls');
    expect(settings.approvedProfiles).toEqual({});
  });

  test('reads approved_profiles digests and rejects malformed entries', () => {
    const ctx = makeContext();
    const settings = getSeoSpiderSettings({
      ...ctx.settings,
      approved_profiles: {
        'technical-audit-v1': '1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511'
      }
    });
    expect(settings.approvedProfiles).toEqual({
      'technical-audit-v1': '1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511'
    });

    expect(() =>
      getSeoSpiderSettings({
        ...ctx.settings,
        approved_profiles: { 'technical-audit-v1': 'not-a-digest' }
      })
    ).toThrow(/approved_profiles/);
    expect(() =>
      getSeoSpiderSettings({
        ...ctx.settings,
        approved_profiles: 'technical-audit-v1'
      })
    ).toThrow(/approved_profiles/);
  });

  test('resolves the remote Screaming Frog config dir from the SSH user placeholder', () => {
    expect(resolveRemoteSfConfigDir('C:/Users/<ssh-user>/.ScreamingFrogSEOSpider', 'crawlbot')).toBe(
      'C:/Users/crawlbot/.ScreamingFrogSEOSpider'
    );
  });

  test('resolves the workspace artifact root from the seo workspace manifest', () => {
    expect(getSeoWorkspaceArtifactRoot()).toBe(path.join(repoRoot(), 'seo'));
  });

  test('builds a crawl command that targets the run crawl folder without timestamped output', () => {
    const settings = getSeoSpiderSettings(makeContext().settings);
    const command = buildScreamingFrogCommand({
      settings,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteCrawlDir: 'C:/data/crawls/example-com/2026-04-04T12-00-00Z-3fa9c2d1/crawl',
      exportTier: 'extended',
      configName: 'default',
      authConfigName: 'members'
    });

    expect(command).toContain("& 'C:\\Program Files (x86)\\Screaming Frog SEO Spider\\ScreamingFrogSEOSpiderCli.exe'");
    expect(command).toContain('--output-folder');
    expect(command).toContain("'C:\\data\\crawls\\example-com\\2026-04-04T12-00-00Z-3fa9c2d1\\crawl'");
    expect(command).toContain("'C:\\Users\\crawlbot\\.ScreamingFrogSEOSpider\\default.seospiderconfig'");
    expect(command).toContain("'C:\\Users\\crawlbot\\.ScreamingFrogSEOSpider\\members.seospiderauthconfig'");
    expect(command).toContain('--save-crawl');
    expect(command).toContain('--export-tabs');
    expect(command).toContain('--save-report');
    expect(command).not.toContain('--timestamped-output');
    expect(command).not.toContain('--export-format');
  });

  test('uses the run profile path verbatim for an approved uploaded profile', () => {
    const settings = getSeoSpiderSettings(makeContext().settings);
    const command = buildScreamingFrogCommand({
      settings,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteCrawlDir: 'C:/data/crawls/example-com/run-id/crawl',
      exportTier: 'full',
      configName: 'technical-audit-v1',
      configPath: 'C:\\data\\crawls\\example-com\\run-id\\profile\\technical-audit-v1.seospiderconfig'
    });

    expect(command).toContain(
      `--config 'C:\\data\\crawls\\example-com\\run-id\\profile\\technical-audit-v1.seospiderconfig'`
    );
    expect(command).not.toContain('.ScreamingFrogSEOSpider\\technical-audit-v1.seospiderconfig');
  });

  test('keeps core and extended export tiers stable while extending full', () => {
    const settings = getSeoSpiderSettings(makeContext().settings);

    const coreCommand = buildScreamingFrogCommand({
      settings,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteCrawlDir: 'C:/data/crawls/example-com/run-id/crawl',
      exportTier: 'core'
    });
    expect(coreCommand).toContain('Internal:All,Response Codes:Client Error (4xx)');
    expect(coreCommand).not.toContain('URL:All');
    expect(coreCommand).not.toContain('Hreflang:All');
    expect(coreCommand).not.toContain('--bulk-export');

    const extendedCommand = buildScreamingFrogCommand({
      settings,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteCrawlDir: 'C:/data/crawls/example-com/run-id/crawl',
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

  test('extends the full tier with the nine 24.3-verified export tabs', () => {
    const settings = getSeoSpiderSettings(makeContext().settings);
    const command = buildScreamingFrogCommand({
      settings,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteCrawlDir: 'C:/data/crawls/example-com/run-id/crawl',
      exportTier: 'full'
    });

    expect(command).toContain('URL:All');
    expect(command).toContain('Hreflang:All');
    expect(command).toContain('Structured Data:All');
    expect(command).toContain('Links:All Outlinks');
    expect(command).toContain('Response Codes:Redirection (3xx) Inlinks');
    expect(command).toContain('Redirects:Redirect Chains');
    expect(command).toContain('Structured Data:Validation Errors & Warnings');
    expect(command).toContain('--bulk-export');
    expect(command).toContain('Structured Data:Contains Structured Data');
    for (const selector of [
      'Content:All',
      'Images:All',
      'JavaScript:All',
      'Pagination:All',
      'Security:Missing HSTS Header',
      'Security:Missing X-Content-Type-Options Header',
      'Security:Missing X-Frame-Options Header',
      'Security:Missing Content-Security-Policy Header',
      'Security:Missing Secure Referrer-Policy Header'
    ]) {
      expect(command, `full tier must request ${selector}`).toContain(selector);
    }
    expect(command).not.toContain('PageSpeed:All');
  });

  test('keeps the contains-structured-data bulk export out of core and extended tiers', () => {
    const settings = getSeoSpiderSettings(makeContext().settings);

    const coreCommand = buildScreamingFrogCommand({
      settings,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteCrawlDir: 'C:/data/crawls/example-com/run-id/crawl',
      exportTier: 'core'
    });
    expect(coreCommand).not.toContain('Contains Structured Data');

    const extendedCommand = buildScreamingFrogCommand({
      settings,
      sshUser: 'crawlbot',
      url: 'https://example.com',
      remoteCrawlDir: 'C:/data/crawls/example-com/run-id/crawl',
      exportTier: 'extended'
    });
    expect(extendedCommand).toContain('Links:All Inlinks');
    expect(extendedCommand).not.toContain('Contains Structured Data');
  });
});
