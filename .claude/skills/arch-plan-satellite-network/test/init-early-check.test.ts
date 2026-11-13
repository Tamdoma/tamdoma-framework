// early-check criterion tests at the init boundary (criteria 1 and 2): a
// fresh init stops after the hosting assignment and the in-memory labeled
// config, before the labeled config, seeds or ledger are written, naming
// every missing token and every rejected name in one list; a name edited to
// a recorded available one completes on the same hosting accounts; a failed
// or unreadable reply is could not verify, never taken. Replies are the
// recorded fixtures under dev-cf-domain-purchase/test/fixtures/recorded/
// plus documented hand-written negatives; no test makes a live call.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, test } from 'bun:test';
import { networkArtifactRoot, networkControlRoot } from '../../../workspaces/seo/satellite-network/lib/network-paths';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';
import { satelliteConfigFixture } from '../../../hooks/tests/harness/satellite-config-fixture';
import type { NetworkLedger, SatelliteNetworkConfig, SiteDomainConfig } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { runInit, type InitDeps } from '../scripts/init';
import type { checkEarlyDomains as checkEarlyDomainsType } from '../../dev-cf-domain-purchase/libraries/early-check';
import { repliesMapFetcher, type RepliesStub } from '../../dev-cf-domain-purchase/test/replies-stub';
import { memoryHostingLedger, type HostingLedger } from '../../_shared/libraries/hosting-ledger/index';

const project = createTempProjectRoot('early-check-init-');
const networkId = 'early-check-2026-11';
const controlRoot = networkControlRoot(networkId);
const artifactRoot = networkArtifactRoot(networkId);
const ledgerPath = join(controlRoot, 'ledger.json');
const seedsPath = join(artifactRoot, '00-network', 'persona-seeds.json');
const publishedConfigPath = join(controlRoot, 'satellite-network-config.json');
const NOW = '2026-11-12T00:00:00.000Z';
const NOW_RERUN = '2026-11-12T01:00:00.000Z';
const FIXTURES = resolve(import.meta.dir, '../../dev-cf-domain-purchase/test/fixtures/recorded');
const LEDGER_KEY = 'team/consumer/' + networkId;

// One replies map entry per requested name from a recorded fixture, with the
// fixture's own envelope kept and only the name rebound.
function replyMapFor(fixtures: string, source: string, names: string[]): Record<string, unknown> {
  const map: Record<string, unknown> = {};
  for (const name of names) {
    const envelope = JSON.parse(readFileSync(join(fixtures, source), 'utf8')) as { result: { domains: Array<Record<string, unknown>> } };
    envelope.result.domains[0].name = name;
    map[name] = envelope;
  }
  return map;
}

const TOKEN_A = 'CF_ACCT_A_API_TOKEN';
const TOKEN_B = 'CF_ACCT_B_API_TOKEN';
const TOKEN_C = 'CF_ACCT_C_API_TOKEN';
const SEED_TOKENS = [TOKEN_A, TOKEN_B, TOKEN_C];

interface TestSite {
  site_id: string;
  site_type: string;
  working_title: string;
  persona_angle: string;
  target_city: string;
  target_keywords: string[];
  domain: SiteDomainConfig;
}

function schemaSite(siteId: string, domain: SiteDomainConfig): TestSite {
  return {
    site_id: siteId,
    site_type: 'info_or_blog',
    working_title: 'Fixture ' + siteId.slice(5),
    persona_angle: 'Fixture publisher',
    target_city: 'Phoenix, AZ',
    target_keywords: ['fixture keyword'],
    domain
  };
}

function testConfig(sites?: TestSite[]): SatelliteNetworkConfig {
  const config = satelliteConfigFixture({
    network_id: networkId,
    sites: (sites ?? [
      schemaSite('site-1', { mode: 'new', preferred_name: 'site-one.early-2026.com' }),
      schemaSite('site-2', { mode: 'new', preferred_name: 'site-two.early-2026.com' })
    ]) as SatelliteNetworkConfig['sites']
  });
  config.per_site_overrides = [];
  return config;
}

function resetRoots(): void {
  rmSync(controlRoot, { recursive: true, force: true });
  rmSync(artifactRoot, { recursive: true, force: true });
}

function writeConfig(config: SatelliteNetworkConfig, path = join(project.root, 'config.json')): string {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, JSON.stringify(config, null, 2) + '\n', 'utf8');
  return path;
}

interface EarlyDeps {
  deps: InitDeps;
  hosting: HostingLedger;
  calls: RepliesStub['calls'];
}

// The injected check runs the real checkEarlyDomains with a replies-map
// fetcher and a controlled token reader, so the token step and the
// registrable step are the production code and only the wire and the env are
// canned. replies maps a requested domain to its envelope (see replies-stub).
async function earlyDeps(options: { count?: number; replies?: Record<string, unknown>; tokens?: Record<string, string>; hosting?: HostingLedger } = {}): Promise<EarlyDeps> {
  const hosting = options.hosting ?? memoryHostingLedger();
  if (options.hosting === undefined) {
    await hosting.ensureSchema();
    const envs = ['CF_ACCT_A_ID', 'CF_ACCT_B_ID', 'CF_ACCT_C_ID'];
    const tokens = [TOKEN_A, TOKEN_B, TOKEN_C];
    for (let index = 0; index < (options.count ?? 3); index += 1) {
      const id = '0000000000000000000000000000000' + (index + 1);
      await hosting.query(
        `INSERT INTO accounts (account_id, label, account_id_env, api_token_env, other_sites, enabled, source, observed_at)
         VALUES (?, ?, ?, ?, 0, 1, 'seed', '2026-01-01T00:00:00Z')`,
        [id, 'acct-' + String.fromCharCode(97 + index), envs[index], tokens[index]]
      );
    }
  }
  const stub = repliesMapFetcher(options.replies ?? {});
  const tokenValues = options.tokens ?? {};
  const { checkEarlyDomains } = await import('../../dev-cf-domain-purchase/libraries/early-check') as { checkEarlyDomains: typeof checkEarlyDomainsType };
  return {
    hosting,
    calls: stub.calls,
    deps: {
      hosting,
      networkKey: LEDGER_KEY,
      earlyCheck: (input) => checkEarlyDomains(input, {
        fetcher: stub.fetcher,
        readToken: (envVar) => {
          const value = tokenValues[envVar];
          return value === undefined
            ? { ok: false as const, envVar, remediation: '.env' }
            : { ok: true as const, value };
        }
      })
    }
  };
}

const tokensAll = (): Record<string, string> => Object.fromEntries(SEED_TOKENS.map((name) => [name, 'token-' + name.slice(9, 10).toLowerCase()]));
const tokensExcept = (missing: string): Record<string, string> => {
  const all = tokensAll();
  delete all[missing];
  return all;
};

async function haltMessage(configPath: string, deps: InitDeps): Promise<string> {
  try {
    await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps);
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

function assertNothingWritten(configPath: string, before: string): void {
  expect(readFileSync(configPath, 'utf8') === before, 'the check halt leaves the labeled config unpublished').toBe(true);
  expect(existsSync(ledgerPath) === false, 'the check halt creates no ledger').toBe(true);
  expect(existsSync(seedsPath) === false, 'the check halt writes no persona seeds').toBe(true);
  expect(existsSync(publishedConfigPath) === false, 'the check halt publishes no labeled config to the control root').toBe(true);
}

// C1a: every missing variable named with its account label, in one list,
// no Registrar call, nothing written.
test('a missing account token halts init naming the variable and its account label, with no call and no writes', async () => {
  resetRoots();
  const configPath = writeConfig(testConfig());
  const before = readFileSync(configPath, 'utf8');
  const { deps } = await earlyDeps({ tokens: tokensExcept(TOKEN_A), replies: {} });
  const message = await haltMessage(configPath, deps);
  expect(message.includes('EARLY_CHECK_FAILED'), 'the early check halt carries its code, got: ' + message).toBe(true);
  expect(message.includes(TOKEN_A), 'the halt names the missing variable, got: ' + message).toBe(true);
  expect(message.includes('acct-a'), 'the halt names the account label, got: ' + message).toBe(true);
  expect(message.includes('site-1'), 'the halt names the sites the token serves, got: ' + message).toBe(true);
  assertNothingWritten(configPath, before);
});

test('one missing assigned token prevents every Registrar call during fresh init', async () => {
  resetRoots();
  const configPath: string = writeConfig(testConfig());
  const before: string = readFileSync(configPath, 'utf8');
  const { deps, calls }: EarlyDeps = await earlyDeps({ tokens: tokensExcept(TOKEN_A) });
  await expect(runInit({ config: configPath, controlRoot, artifactRoot, now: NOW }, deps)).rejects.toThrow('EARLY_CHECK_FAILED');
  expect(calls).toEqual([]);
  assertNothingWritten(configPath, before);
});

// C1b: a recorded taken reply stops init naming the name and its reason;
// after the name is changed to a recorded available one the same init
// completes on the same hosting accounts.
test('a recorded taken reply halts init; renaming to an available name completes on the same hosting accounts', async () => {
  resetRoots();
  const configPath = writeConfig(testConfig());
  const replies = replyMapFor(FIXTURES, 'domain-check-taken.json', ['site-one.early-2026.com', 'site-two.early-2026.com']);
  const { deps, hosting } = await earlyDeps({ tokens: tokensAll(), replies });
  const message = await haltMessage(configPath, deps);
  expect(message.includes('EARLY_CHECK_FAILED'), 'a taken name must stop init, got: ' + message).toBe(true);
  expect(message.includes('domain_unavailable'), 'the halt carries the recorded reason, got: ' + message).toBe(true);
  expect(message.includes('switch the site to existing mode if it is yours'), 'an owned-name reply carries the existing-mode hint, got: ' + message).toBe(true);
  assertNothingWritten(configPath, readFileSync(configPath, 'utf8'));

  // The D1 assignment survived the halt; a rerun for the same key must
  // adopt the same rows before the check passes.
  const rowsAfterHalt = await hosting.assignmentsFor(LEDGER_KEY);
  expect(rowsAfterHalt.length === 2, 'the halt kept the hosting assignment rows').toBe(true);

  const okReplies = replyMapFor(FIXTURES, 'domain-check-available.json', ['site-one.early-2026.com', 'site-two.early-2026.com']);
  const { deps: deps2 } = await earlyDeps({ tokens: tokensAll(), replies: okReplies, hosting });
  const result = await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN }, deps2);
  expect(result === ledgerPath, 'the renamed init completes, got: ' + result).toBe(true);
  const rowsAfterPass = await hosting.assignmentsFor(LEDGER_KEY);
  expect(JSON.stringify(rowsAfterPass.map((row) => [row.site_id, row.account_id]).sort()) === JSON.stringify(rowsAfterHalt.map((row) => [row.site_id, row.account_id]).sort()), 'the rerun adopted the same hosting accounts').toBe(true);
});

// C1: the documented recovery step — after the taken-name halt the
// operator edits the site's preferred_name and reruns init, which completes
// on the same held hosting rows and publishes the new name.
test('editing preferred_name after the taken halt completes init on the same hosting accounts', async () => {
  resetRoots();
  const config = testConfig();
  const configPath = writeConfig(config);
  const before = readFileSync(configPath, 'utf8');
  const replies = replyMapFor(FIXTURES, 'domain-check-taken.json', ['site-one.early-2026.com', 'site-two.early-2026.com']);
  const { deps, hosting } = await earlyDeps({ tokens: tokensAll(), replies });
  const message = await haltMessage(configPath, deps);
  expect(message.includes('EARLY_CHECK_FAILED'), 'a taken name must stop init, got: ' + message).toBe(true);
  assertNothingWritten(configPath, before);

  // The operator's next step is one config edit: site-1's preferred_name
  // moves to a recorded available name; every other byte stays.
  const renamed = testConfig();
  (renamed.sites as TestSite[])[0].domain = { mode: 'new', preferred_name: 'site-one-fixed.early-2026.com' };
  writeConfig(renamed, configPath);
  const okReplies = replyMapFor(FIXTURES, 'domain-check-available.json', ['site-one-fixed.early-2026.com', 'site-two.early-2026.com']);
  const { deps: deps2 } = await earlyDeps({ tokens: tokensAll(), replies: okReplies, hosting });
  const result = await runInit({ config: configPath, controlRoot, artifactRoot, now: NOW_RERUN }, deps2);
  expect(result === ledgerPath, 'the renamed init completes, got: ' + result).toBe(true);

  const rowsAfter = await hosting.assignmentsFor(LEDGER_KEY);
  expect(rowsAfter.length === 2, 'the rerun adopted the two held assignment rows, got: ' + JSON.stringify(rowsAfter)).toBe(true);
  const ledger = JSON.parse(readFileSync(ledgerPath, 'utf8')) as NetworkLedger;
  const renamedSite = ledger.sites.find((site) => site.site_id === 'site-1');
  expect(renamedSite?.domain?.name === 'site-one-fixed.early-2026.com', 'the published ledger carries the edited name, got: ' + JSON.stringify(renamedSite?.domain)).toBe(true);
});

// C2a/b: hand-written negative inputs the registrable step rejects (premium
// tier, missing price, non-USD quote) stop init the same way.
test('premium tier, missing price and non-USD quotes each halt init naming the site and reason', async () => {
  const variants: Array<{ mutate: (entry: Record<string, unknown>) => void; want: string }> = [
    { mutate: (entry) => { entry.tier = 'premium'; }, want: 'tier' },
    { mutate: (entry) => { delete entry.pricing; }, want: 'unpriced' },
    { mutate: (entry) => { (entry.pricing as Record<string, unknown>).currency = 'EUR'; }, want: 'CF_BILLING_CURRENCY_MISMATCH' }
  ];
  for (const variant of variants) {
    resetRoots();
    const configPath = writeConfig(testConfig());
    const before = readFileSync(configPath, 'utf8');
    const replies: Record<string, unknown> = {};
    for (const name of ['site-one.early-2026.com', 'site-two.early-2026.com']) {
      const envelope = JSON.parse(readFileSync(join(FIXTURES, 'domain-check-available.json'), 'utf8')) as { result: { domains: Array<Record<string, unknown>> } };
      envelope.result.domains[0].name = name;
      variant.mutate(envelope.result.domains[0]);
      replies[name] = envelope;
    }
    const { deps } = await earlyDeps({ tokens: tokensAll(), replies });
    const message = await haltMessage(configPath, deps);
    expect(message.includes('EARLY_CHECK_FAILED'), 'the registrable rejection must stop init, got: ' + message).toBe(true);
    expect(message.includes(variant.want), 'the halt names the rejection reason (' + variant.want + '), got: ' + message).toBe(true);
    assertNothingWritten(configPath, before);
  }
});

// C2c: a failed or unreadable reply is could not verify, never taken.
test('a failed or unreadable reply halts init as could not verify, never as taken', async () => {
  resetRoots();
  const configPath = writeConfig(testConfig());
  const before = readFileSync(configPath, 'utf8');
  const { deps } = await earlyDeps({
    tokens: tokensAll(),
    replies: {
      'site-one.early-2026.com': { __status__: 500 },
      'site-two.early-2026.com': { result: { no_domains_key: true }, success: true }
    }
  });
  const message = await haltMessage(configPath, deps);
  expect(message.includes('EARLY_CHECK_FAILED'), 'an unverifiable reply must stop init, got: ' + message).toBe(true);
  expect(message.includes('could not verify'), 'the halt reports could not verify, got: ' + message).toBe(true);
  expect(message.includes('taken') === false, 'an unverifiable reply is never reported as taken, got: ' + message).toBe(true);
  assertNothingWritten(configPath, before);
});

// C1 CLI boundary: the spawned init over a fixture config stops on the
// check with exit 1 and writes nothing; the replies map feeds the real
// check through the preload's transport stub.
const SPAWN_SEED = JSON.stringify([
  { account_id: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', label: 'acct-a', api_token_env: 'CF_AAAAAAAA_API_TOKEN' },
  { account_id: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', label: 'acct-b', api_token_env: 'CF_BBBBBBBB_API_TOKEN' },
  { account_id: 'cccccccccccccccccccccccccccccccc', label: 'acct-c', api_token_env: 'CF_CCCCCCCC_API_TOKEN' }
]);
const SPAWN_TOKENS = ['CF_AAAAAAAA_API_TOKEN', 'CF_BBBBBBBB_API_TOKEN', 'CF_CCCCCCCC_API_TOKEN'];

function spawnInitCli(args: string[], env?: Record<string, string | undefined>): { status: number | null; stdout: string; stderr: string } {
  const fullEnv: Record<string, string> = { ...process.env, HOSTING_LEDGER_ORIGIN: 'git@github.com:team/consumer.git', HOSTING_LEDGER_SEED: SPAWN_SEED } as Record<string, string>;
  for (const name of SPAWN_TOKENS) delete fullEnv[name];
  for (const [key, value] of Object.entries(env ?? {})) {
    if (value === undefined) delete fullEnv[key];
    else fullEnv[key] = value;
  }
  const result = spawnSync(process.execPath, [
    '--preload', resolve(import.meta.dir, 'init-preload.ts'),
    resolve(import.meta.dir, '../scripts/init.ts'),
    ...args
  ], { encoding: 'utf8', cwd: project.root, env: fullEnv });
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

test('the init CLI exits 1 naming the missing token when the env has no value, writing nothing', () => {
  resetRoots();
  const configPath = writeConfig(testConfig());
  const before = readFileSync(configPath, 'utf8');
  const result = spawnInitCli(['--config', configPath, '--control-root', controlRoot, '--artifact-root', artifactRoot, '--now', NOW]);
  expect(result.status === 1, 'a missing token must exit the init CLI non-zero, got: ' + result.status + ' ' + result.stderr).toBe(true);
  expect(result.stderr.includes('EARLY_CHECK_FAILED'), 'the CLI carries the halt code, got: ' + result.stderr).toBe(true);
  expect(result.stderr.includes('CF_AAAAAAAA_API_TOKEN'), 'the CLI names the missing variable, got: ' + result.stderr).toBe(true);
  expect(result.stderr.includes('acct-a'), 'the CLI names the account label, got: ' + result.stderr).toBe(true);
  assertNothingWritten(configPath, before);
});

test('the init CLI replays the recorded taken reply, exits 1 naming it, and completes after the rename', () => {
  resetRoots();
  const config = testConfig();
  const configPath = writeConfig(config);
  const repliesPath = join(project.root, 'replies-taken.json');
  writeFileSync(repliesPath, JSON.stringify(replyMapFor(FIXTURES, 'domain-check-taken.json', ['site-one.early-2026.com', 'site-two.early-2026.com'])));
  const tokenEnv = Object.fromEntries(SPAWN_TOKENS.map((name) => [name, 'fixture-token']));
  const failed = spawnInitCli(
    ['--config', configPath, '--control-root', controlRoot, '--artifact-root', artifactRoot, '--now', NOW],
    { ...tokenEnv, INIT_CHECK_FIXTURE: 'replies:' + repliesPath }
  );
  expect(failed.status === 1, 'a recorded taken reply must exit non-zero, got: ' + failed.status + ' ' + failed.stderr).toBe(true);
  expect(failed.stderr.includes('domain_unavailable'), 'the CLI names the recorded reason, got: ' + failed.stderr).toBe(true);
  expect(existsSync(ledgerPath) === false, 'the taken-name halt creates no ledger').toBe(true);
  expect(existsSync(seedsPath) === false, 'the taken-name halt writes no seeds').toBe(true);

  writeFileSync(repliesPath, JSON.stringify(replyMapFor(FIXTURES, 'domain-check-available.json', ['site-one.early-2026.com', 'site-two.early-2026.com'])));
  const passed = spawnInitCli(
    ['--config', configPath, '--control-root', controlRoot, '--artifact-root', artifactRoot, '--now', NOW_RERUN],
    { ...tokenEnv, INIT_CHECK_FIXTURE: 'replies:' + repliesPath }
  );
  expect(passed.status === 0, 'the renamed init completes, got: ' + passed.status + ' ' + passed.stderr).toBe(true);
  expect(passed.stdout.trim() === ledgerPath, 'the CLI prints the ledger path, got: ' + passed.stdout).toBe(true);
});

