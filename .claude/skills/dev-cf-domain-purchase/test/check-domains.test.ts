// early-check criterion tests for the manual entry: scripts/check-domains.ts
// over an existing network (criterion 3), the launch-line env loading it
// shares with the five other token-reading scripts (criterion 4), and the
// doc/deletion surface (criterion 5). Registrar replies come from
// test/fixtures/recorded/ or a hand-written replies map (premium, unpriced,
// non-USD, failed and unreadable are documented negative inputs, never
// recordings); every fetch goes through test/check-preload.ts or
// test/replies-stub.ts, so no test makes a live call.

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, expect, test } from 'bun:test';
import type { NetworkLedger, SatelliteNetworkConfig, SiteLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';

const REPO = join(import.meta.dir, '..', '..', '..', '..');
const SCRIPT = join(REPO, '.claude', 'skills', 'dev-cf-domain-purchase', 'scripts', 'check-domains.ts');
const PRELOAD = join(import.meta.dir, 'check-preload.ts');
const FIXTURES = join(import.meta.dir, 'fixtures', 'recorded');
const CONTROL = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'control', 'satellite-network-config.json');
const NOW = '2026-11-12T00:00:00.000Z';
const NETWORK_ID = 'early-check-manual-2026-11';

const TOKEN_A = 'CF_ACCT_A_API_TOKEN';
const TOKEN_B = 'CF_ACCT_B_API_TOKEN';
const CLEAN_ENV = { CF_ACCT_A_API_TOKEN: undefined, CF_ACCT_B_API_TOKEN: undefined };

const recorded = (name: string): unknown => JSON.parse(readFileSync(join(FIXTURES, name), 'utf8')) as unknown;

function replyFor(name: string, source: string, mutate?: (entry: Record<string, unknown>) => void): unknown {
  const envelope = JSON.parse(JSON.stringify(recorded(source))) as { result: { domains: Record<string, unknown>[] } };
  const entry = envelope.result.domains[0];
  entry.name = name;
  if (mutate !== undefined) mutate(entry);
  return envelope;
}

interface FixtureSite {
  siteId: string;
  mode: 'new' | 'existing';
  state: string;
  domainStatus: 'planned' | 'purchased' | 'configured';
}

interface CheckNet {
  root: string;
  controlRoot: string;
  networkRoot: string;
  configPath: string;
  ledgerPath: string;
  handoffPath: string;
}

const siteDomain = (siteId: string): string => `${siteId}.early-2026.com`;

function makeNetwork(sites: FixtureSite[], options: { siteId?: string } = {}): CheckNet {
  const root = mkdtempSync(join(tmpdir(), 'early-check-'));
  const controlRoot = join(root, 'control');
  const networkRoot = join(root, 'network');
  const config = JSON.parse(readFileSync(CONTROL, 'utf8')) as SatelliteNetworkConfig;
  config.network_id = NETWORK_ID;
  (config.sites as unknown as Array<Record<string, unknown>>) = sites.map((site) => ({
    site_id: site.siteId,
    site_type: 'info_or_blog',
    working_title: site.siteId,
    persona_angle: site.siteId + ' fixture angle',
    target_city: 'Tucson',
    target_keywords: [site.siteId + ' keyword'],
    domain: { mode: site.mode, preferred_name: siteDomain(site.siteId) }
  }));
  config.infrastructure = {
    ...config.infrastructure,
    cf_hosting_pool: [
      { cf_hosting_label: 'pool-a', account_id: 'acct-a', account_id_env: 'CF_ACCT_A_ID', api_token_env: TOKEN_A },
      { cf_hosting_label: 'pool-b', account_id: 'acct-b', account_id_env: 'CF_ACCT_B_ID', api_token_env: TOKEN_B }
    ],
    cf_deploy_rotation_strategy: 'round_robin'
  };
  config.per_site_overrides = [
    { site_id: 'site-1', overrides: { cf_hosting_label: 'pool-a' } },
    { site_id: 'site-2', overrides: { cf_hosting_label: 'pool-b' } }
  ] as SatelliteNetworkConfig['per_site_overrides'];
  const siteRow = (site: FixtureSite): SiteLedger => ({
    site_id: site.siteId,
    site_type: 'info_or_blog',
    current_state: site.state,
    artifact_root: `seo/satellite-network/${NETWORK_ID}/${site.siteId}`,
    domain: { mode: site.mode, name: siteDomain(site.siteId), status: site.domainStatus },
    drip_state: 'pending',
    drip_last_run_ts: null,
    last_updated_at: NOW
  });
  const ledger: NetworkLedger = {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'early-check-fixture',
    current_state: 'building',
    created_at: NOW,
    updated_at: NOW,
    sites: sites.map(siteRow),
    phase_log: [],
    drip_history: [],
    teardown: null,
    indexing: [],
    operator_intents: []
  } as unknown as NetworkLedger;
  const configPath = join(controlRoot, 'satellite-network-config.json');
  const ledgerPath = join(controlRoot, 'ledger.json');
  mkdirSync(controlRoot, { recursive: true });
  writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
  writeFileSync(ledgerPath, JSON.stringify(ledger, null, 2) + '\n');
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'check-domains-fixture',
    inputs: { network_config_path: configPath, ledger_path: ledgerPath, network_root: networkRoot }
  };
  if (options.siteId !== undefined) (handoff.inputs as Record<string, string>).site_id = options.siteId;
  const handoffPath = join(root, 'handoff.json');
  writeFileSync(handoffPath, JSON.stringify(handoff));
  return { root, controlRoot, networkRoot, configPath, ledgerPath, handoffPath };
}

function writeLiveLog(net: CheckNet, siteId: string): void {
  const dir = join(net.networkRoot, siteId, '08-domain');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'purchase_log.json'), JSON.stringify({ status: 'registering' }));
}

function writeReplies(net: CheckNet, map: Record<string, unknown>): string {
  const file = join(net.root, 'replies.json');
  writeFileSync(file, JSON.stringify(map));
  return file;
}

function treeFiles(root: string, prefix = ''): string[] {
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix === '' ? entry.name : prefix + '/' + entry.name;
    return entry.isDirectory() ? treeFiles(join(root, entry.name), rel) : [rel];
  });
}

interface RunOut {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCheck(net: CheckNet, options: { replies?: string; env?: Record<string, string | undefined>; envFiles?: string[] } = {}): RunOut {
  const argv: string[] = [process.execPath];
  for (const file of options.envFiles ?? []) argv.push('--env-file=' + file);
  if (options.replies !== undefined) argv.push('--preload', PRELOAD);
  argv.push(SCRIPT, net.handoffPath);
  const result = spawnSync(argv[0], argv.slice(1), {
    encoding: 'utf8',
    cwd: net.root,
    env: {
      ...process.env,
      ...(options.replies !== undefined ? { CHECK_REPLY_FILE: options.replies } : {}),
      ...options.env
    }
  });
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

const twoPending = (): FixtureSite[] => [
  { siteId: 'site-1', mode: 'new', state: 'planned', domainStatus: 'planned' },
  { siteId: 'site-2', mode: 'new', state: 'planned', domainStatus: 'planned' }
];

// C3: the manual check reports the same problems for pending new-mode sites
// without a live purchase log, writes nothing and exits non-zero on any.
test('a pending taken name exits non-zero naming the name, its reason and the no-rename step, writing nothing', () => {
  const net = makeNetwork(twoPending());
  const replies = writeReplies(net, {
    [siteDomain('site-1')]: replyFor(siteDomain('site-1'), 'domain-check-taken.json'),
    [siteDomain('site-2')]: replyFor(siteDomain('site-2'), 'domain-check-available.json')
  });
  const before = { config: readFileSync(net.configPath, 'utf8'), ledger: readFileSync(net.ledgerPath, 'utf8'), tree: treeFiles(net.root) };
  const run = runCheck(net, { replies, env: { ...CLEAN_ENV, [TOKEN_A]: 'token-a', [TOKEN_B]: 'token-b' } });
  expect(run.status === 1, 'a taken pending name must exit non-zero, got: ' + run.status + ' ' + run.stderr).toBe(true);
  const out = run.stdout + run.stderr;
  expect(out.includes(siteDomain('site-1')), 'the output names the rejected name, got: ' + out).toBe(true);
  expect(out.includes('domain_unavailable'), 'the output carries the recorded reason, got: ' + out).toBe(true);
  expect(out.includes('switch the site to existing mode if it is yours'), 'a domain_unavailable line carries the owned-name hint, got: ' + out).toBe(true);
  expect(out.includes('no supported rename exists for an existing ledger'), 'the manual entry never prints the init step, got: ' + out).toBe(true);
  expect(out.includes(siteDomain('site-2')), 'the verified available name is still reported with its price, got: ' + out).toBe(true);
  expect(out.includes('11.17'), 'the verified name reports its recorded price, got: ' + out).toBe(true);
  expect(readFileSync(net.configPath, 'utf8') === before.config, 'the check writes no config file').toBe(true);
  expect(readFileSync(net.ledgerPath, 'utf8') === before.ledger, 'the check writes no ledger file').toBe(true);
  expect(treeFiles(net.root).filter((file) => !before.tree.includes(file)).length === 0, 'the check writes no site, ledger or config file, got: ' + JSON.stringify(treeFiles(net.root))).toBe(true);
  rmSync(net.root, { recursive: true, force: true });
});

test('a pending site with a live purchase log is skipped and exits 0', () => {
  const net = makeNetwork(twoPending());
  writeLiveLog(net, 'site-1');
  const replies = writeReplies(net, {
    [siteDomain('site-1')]: replyFor(siteDomain('site-1'), 'domain-check-taken.json'),
    [siteDomain('site-2')]: replyFor(siteDomain('site-2'), 'domain-check-available.json')
  });
  const run = runCheck(net, { replies, env: { ...CLEAN_ENV, [TOKEN_B]: 'token-b' } });
  expect(run.status === 0, 'site-1 is the purchase command\'s to own once a live log exists, got: ' + run.status + ' ' + run.stdout + run.stderr).toBe(true);
  expect((run.stdout + run.stderr).includes(siteDomain('site-1')) === false, 'the logged site is not checked at all, got: ' + run.stdout).toBe(true);
  rmSync(net.root, { recursive: true, force: true });
});

test('a missing token is named with its account label before any Registrar call', () => {
  const net = makeNetwork(twoPending());
  const replies = writeReplies(net, {});
  const run = runCheck(net, { replies, env: { ...CLEAN_ENV, [TOKEN_B]: 'token-b' } });
  const out = run.stdout + run.stderr;
  expect(run.status === 1, 'a missing token must exit non-zero, got: ' + run.status + ' ' + out).toBe(true);
  expect(out.includes(TOKEN_A), 'the missing variable is named, got: ' + out).toBe(true);
  expect(out.includes('pool-a'), 'the missing variable carries its account label, got: ' + out).toBe(true);
  expect(out.includes('site-1'), 'the missing variable carries the sites it serves, got: ' + out).toBe(true);
  expect(out.includes('domain_unavailable') === false && out.includes('taken') === false, 'no domain-check problem is invented for the unread account, got: ' + out).toBe(true);
  rmSync(net.root, { recursive: true, force: true });
});

test('a failed or unreadable reply is reported as could not verify, never as taken', () => {
  const net = makeNetwork(twoPending());
  const replies = writeReplies(net, {
    [siteDomain('site-1')]: { __status__: 500 },
    [siteDomain('site-2')]: { result: { no_domains_key: true }, success: true }
  });
  const run = runCheck(net, { replies, env: { ...CLEAN_ENV, [TOKEN_A]: 'token-a', [TOKEN_B]: 'token-b' } });
  const out = run.stdout + run.stderr;
  expect(run.status === 1, 'an unverifiable reply must exit non-zero, got: ' + run.status + ' ' + out).toBe(true);
  expect(out.includes('could not verify'), 'a failed or unreadable reply reports could not verify, got: ' + out).toBe(true);
  expect(out.includes('taken') === false, 'a failed or unreadable reply is never reported as taken, got: ' + out).toBe(true);
  rmSync(net.root, { recursive: true, force: true });
});

test('site_id scopes the check to one pending site', () => {
  const net = makeNetwork(twoPending(), { siteId: 'site-2' });
  const replies = writeReplies(net, {
    [siteDomain('site-2')]: replyFor(siteDomain('site-2'), 'domain-check-available.json')
  });
  // site-1's account token is deliberately absent: a scoped run must not
  // read it, proving the work set narrowed before the token step.
  const run = runCheck(net, { replies, env: { ...CLEAN_ENV, [TOKEN_B]: 'token-b' } });
  expect(run.status === 0, 'a scoped run checks only site-2, got: ' + run.status + ' ' + run.stdout + run.stderr).toBe(true);
  rmSync(net.root, { recursive: true, force: true });
});

// C4: the launch line's env loading — a token in .env.local is found with the
// token unset in the shell; a token in no loaded file is reported missing.
test('the launch line loads .env.local: a token in the file is found, and absent from every file it is reported missing', () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'planned', domainStatus: 'planned' }]);
  const replies = writeReplies(net, {
    [siteDomain('site-1')]: replyFor(siteDomain('site-1'), 'domain-check-available.json')
  });
  const envLocal = join(net.root, '.env.local');
  writeFileSync(envLocal, TOKEN_A + '=token-from-env-local\n');
  const found = runCheck(net, {
    replies,
    envFiles: [join(net.root, '.env'), envLocal],
    env: { ...CLEAN_ENV }
  });
  expect(found.status === 0, 'a token in .env.local is found with the token unset in the shell, got: ' + found.status + ' ' + found.stdout + found.stderr).toBe(true);

  rmSync(envLocal);
  const missing = runCheck(net, {
    replies,
    envFiles: [join(net.root, '.env'), envLocal],
    env: { ...CLEAN_ENV }
  });
  expect(missing.status === 1, 'a token in no loaded file is reported missing, got: ' + missing.status).toBe(true);
  expect((missing.stdout + missing.stderr).includes(TOKEN_A), 'the missing report names the variable, got: ' + missing.stdout + missing.stderr).toBe(true);
  rmSync(net.root, { recursive: true, force: true });
});

test('a later env file wins over an earlier one, and a missing file is skipped', () => {
  const net = makeNetwork([{ siteId: 'site-1', mode: 'new', state: 'planned', domainStatus: 'planned' }]);
  const replies = writeReplies(net, {
    [siteDomain('site-1')]: replyFor(siteDomain('site-1'), 'domain-check-available.json')
  });
  const frameworkEnv = join(net.root, 'framework.env');
  writeFileSync(frameworkEnv, TOKEN_A + '=\n');
  const localEnv = join(net.root, 'local.env');
  writeFileSync(localEnv, TOKEN_A + '=token-from-local\n');
  // The later file supplies the token the earlier file left empty; the
  // absent middle file is skipped rather than failing the launch.
  const run = runCheck(net, {
    replies,
    envFiles: [frameworkEnv, join(net.root, 'absent.env'), localEnv],
    env: { ...CLEAN_ENV }
  });
  expect(run.status === 0, 'the later env file supplies the token the earlier file left empty, got: ' + run.status + ' ' + run.stdout + run.stderr).toBe(true);
  rmSync(net.root, { recursive: true, force: true });
});

// C4: every markdown launch line of the token-reading scripts carries the
// one launch rule. Scanned across all of .claude/; shutdown.md is the design's
// named out-of-scope entry (its run-per-site line is the teardown's spawn).
// renewal-at-approval adds admin-satellite-approve/scripts/resolve-gate.ts:
// the gate reads the account tokens for its pre-caps quote.
test('every markdown launch line of the token readers carries the env-file launch rule', () => {
  const scripts = [
    'arch-plan-satellite-network/scripts/init.ts',
    'admin-satellite-approve/scripts/resolve-gate.ts',
    'dev-cf-domain-purchase/scripts/check-domains.ts',
    'dev-cf-domain-purchase/scripts/purchase-domains.ts',
    'dev-cf-domain-purchase/scripts/domain-ready.ts',
    'dev-cf-pages-deploy/scripts/run-network.ts',
    'dev-cf-pages-deploy/scripts/run-per-site.ts',
    'dev-cf-pages-deploy/scripts/run-per-pitch.ts'
  ];
  const exempt = new Set(['.claude/skills/dev-cf-pages-deploy/subroutines/phases/shutdown.md']);
  const flags = ['--env-file=<framework>/.env', '--env-file=.env', '--env-file=.env.local'];
  const offenders: string[] = [];
  const coverage = new Map<string, number>(scripts.map((script) => [script, 0]));
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) { walk(path); continue; }
      if (!entry.name.endsWith('.md')) continue;
      const rel = path.slice(REPO.length + 1);
      if (exempt.has(rel)) continue;
      const lines = readFileSync(path, 'utf8').split('\n');
      for (const line of lines) {
        for (const script of scripts) {
          if (!line.includes(script) || !line.includes('bun')) continue;
          if (flags.every((flag) => line.includes(flag))) coverage.set(script, (coverage.get(script) ?? 0) + 1);
          else offenders.push(rel + ' :: ' + script + ' :: ' + line.trim());
        }
      }
    }
  };
  walk(join(REPO, '.claude'));
  expect(offenders, 'launch lines missing the env-file rule:\n' + offenders.join('\n')).toEqual([]);
  const uncovered = scripts.filter((script) => (coverage.get(script) ?? 0) === 0);
  expect(uncovered, 'every script keeps at least one documented launch line; uncovered: ' + uncovered.join(', ')).toEqual([]);
});

// C5: the deleted surface is referenced nowhere under .claude/, the dry-run
// route runs the script, and the operator doc names the token contract.
test('no file under .claude/ references the deleted readiness surface', () => {
  const banned = [
    'buildOperator' + 'ReadinessReport',
    'operator-readiness' + '.schema.json',
    'buildSmoke' + 'TestGate',
    'buildBrowser' + 'CoreAutomationPlan',
    'aggregate' + 'Preflight',
    'Account' + 'Semaphore',
    'derive' + 'IdempotencyKey',
    'prefilter' + 'Availability',
    'generate' + 'SlugCandidates',
    'check-' + 'availability'
  ];
  const hits: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.(ts|mjs|md|json|yaml|yml)$/.test(entry.name)) {
        const text = readFileSync(path, 'utf8');
        for (const literal of banned) {
          if (text.includes(literal)) hits.push(path.slice(REPO.length) + ' :: ' + literal);
        }
      }
    }
  };
  walk(join(REPO, '.claude'));
  expect(hits, 'deleted-surface references under .claude/:\n' + hits.join('\n')).toEqual([]);
});

test('the dry-run route runs check-domains.ts and drops the dry-run purchase log', () => {
  const doc = readFileSync(join(REPO, '.claude', 'skills', 'dev-cf-domain-purchase', 'subroutines', 'phases', 'dry-run-availability.md'), 'utf8');
  expect(doc.includes('scripts/check-domains.ts'), 'dry-run-availability.md must run scripts/check-domains.ts').toBe(true);
  expect(doc.includes('purchase_log.' + 'dry-run-availability.json') === false, 'the dry-run purchase log output is gone').toBe(true);
  const quickref = readFileSync(join(REPO, '.claude', 'skills', 'dev-cf-domain-purchase', 'kit', 'quickref.md'), 'utf8');
  expect(quickref.includes('operator-' + 'readiness') === false, 'quickref drops the readiness report').toBe(true);
  const formDoc = readFileSync(join(REPO, '.claude', 'skills', '_shared', 'subroutines', 'validation', 'form-integration.md'), 'utf8');
  expect(formDoc.includes('domain-' + 'purchase-core.ts') === false, 'form-integration.md drops the citation of the deleted gate helper').toBe(true);
});

test('secret-env-operator-setup.md names the Registrar token contract and the launch-line files', () => {
  const doc = readFileSync(join(REPO, '.claude', 'docs', 'secret-env-operator-setup.md'), 'utf8');
  expect(doc.includes('CF_<acct8>_API_TOKEN'), 'the doc names the CF_<acct8>_API_TOKEN convention').toBe(true);
  expect(doc.includes('.env.local'), 'the doc names the launch-line files').toBe(true);
  expect(/Registrar/.test(doc), 'the doc names the Registrar permission').toBe(true);
});

// Library unit boundary: the check over values, no disk, no spawn.
test('checkEarlyDomains lists every missing token and every rejected name in one result', async () => {
  const { checkEarlyDomains } = await import('../libraries/early-check');
  const { repliesMapFetcher } = await import('./replies-stub');
  const sites: FixtureSite[] = twoPending();
  const ledger = {
    network_id: NETWORK_ID,
    sites: sites.map((site) => ({
      site_id: site.siteId,
      current_state: site.state,
      domain: { mode: site.mode, name: siteDomain(site.siteId), status: site.domainStatus }
    }))
  };
  const config = {
    sites: sites.map((site) => ({ site_id: site.siteId })),
    infrastructure: {
      cf_hosting_pool: [
        { cf_hosting_label: 'pool-a', account_id: 'acct-a', account_id_env: 'CF_ACCT_A_ID', api_token_env: TOKEN_A },
        { cf_hosting_label: 'pool-b', account_id: 'acct-b', account_id_env: 'CF_ACCT_B_ID', api_token_env: TOKEN_B }
      ],
      cf_deploy_rotation_strategy: 'round_robin' as const
    },
    per_site_overrides: [
      { site_id: 'site-1', overrides: { cf_hosting_label: 'pool-a' } },
      { site_id: 'site-2', overrides: { cf_hosting_label: 'pool-b' } }
    ]
  };
  const stub = repliesMapFetcher({
    [siteDomain('site-2')]: replyFor(siteDomain('site-2'), 'domain-check-available.json')
  });
  const result = await checkEarlyDomains(
    { ledger: ledger as NetworkLedger, config: config as SatelliteNetworkConfig, liveLogSiteIds: new Set<string>() },
    {
      fetcher: stub.fetcher,
      readToken: (envVar) => (envVar === TOKEN_B ? { ok: true as const, value: 'token-b' } : { ok: false as const, envVar, remediation: '.env' })
    }
  );
  expect(result.ok === false, 'one missing token fails the whole check').toBe(true);
  if (result.ok) return;
  const missing = result.problems.filter((problem) => problem.kind === 'missing_token');
  expect(missing.length === 1 && missing[0].env_var === TOKEN_A, 'the missing token is reported once with its env var, got: ' + JSON.stringify(result.problems)).toBe(true);
  expect(missing[0].account_label === 'pool-a' && missing[0].site_ids.includes('site-1'), 'the missing token carries its account label and sites, got: ' + JSON.stringify(missing)).toBe(true);
  expect(stub.calls.length === 0, 'a missing token stops every Registrar call, got: ' + JSON.stringify(stub.calls)).toBe(true);
  expect(result.verified.length === 0, 'a missing token leaves nothing verified, got: ' + JSON.stringify(result.verified)).toBe(true);
});

test('checkEarlyDomains reports non-standard tier, unpriced and non-USD as hand-written negatives', async () => {
  const { checkEarlyDomains } = await import('../libraries/early-check');
  const { repliesMapFetcher } = await import('./replies-stub');
  const ledger = { network_id: NETWORK_ID, sites: [{ site_id: 'site-1', current_state: 'planned', domain: { mode: 'new', name: siteDomain('site-1'), status: 'planned' } }] };
  const config = {
    sites: [{ site_id: 'site-1' }],
    infrastructure: { cf_hosting_pool: [{ cf_hosting_label: 'pool-a', account_id: 'acct-a', account_id_env: 'CF_ACCT_A_ID', api_token_env: TOKEN_A }] },
    per_site_overrides: [{ site_id: 'site-1', overrides: { cf_hosting_label: 'pool-a' } }]
  };
  const run = async (mutate: (entry: Record<string, unknown>) => void) => checkEarlyDomains(
    { ledger: ledger as NetworkLedger, config: config as SatelliteNetworkConfig, liveLogSiteIds: new Set<string>() },
    {
      fetcher: repliesMapFetcher({ [siteDomain('site-1')]: replyFor(siteDomain('site-1'), 'domain-check-available.json', mutate) }).fetcher,
      readToken: () => ({ ok: true as const, value: 'token-a' })
    }
  );
  const premium = await run((entry) => { entry.tier = 'premium'; });
  expect(premium.ok === false && premium.problems.some((problem) => problem.detail.includes('tier')), 'a premium-tier name is rejected by the registrable step').toBe(true);
  const unpriced = await run((entry) => { delete entry.pricing; });
  expect(unpriced.ok === false && unpriced.problems.some((problem) => problem.detail.includes('unpriced')), 'an unpriced name is rejected by the registrable step').toBe(true);
  const eur = await run((entry) => { (entry.pricing as Record<string, unknown>).currency = 'EUR'; });
  expect(eur.ok === false && eur.problems.some((problem) => problem.code === 'CF_BILLING_CURRENCY_MISMATCH'), 'a non-USD quote is rejected by the registrable step').toBe(true);
});
