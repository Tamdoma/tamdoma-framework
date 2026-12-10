import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'bun:test';
import type { IntegrationContext, IntegrationConfig } from '../_internal/types';
import dataforseo from '../dataforseo/index';
import doctor from '../dataforseo/commands/doctor';
import serp from '../dataforseo/commands/serp';
import contentParsing from '../dataforseo/commands/content-parsing';
import businessInfo from '../dataforseo/commands/business-info';
import locations from '../dataforseo/commands/locations';
import keywordIdeas from '../dataforseo/commands/keyword-ideas';
import searchVolume from '../dataforseo/commands/search-volume';
import { runIntegrationCli } from '../_runner';
import {
  API_HOST,
  API_VERSION,
  CONCURRENCY,
  REQUEST_TIMEOUT_MS,
  DataforseoApiError,
  DataforseoBatchError,
  DataforseoInputError,
  DataforseoMaxCostError,
  DataforseoMissingEnvError,
  fingerprintTask,
  setDataforseoRuntimeForTests
} from '../dataforseo/shared';

const repoRoot = process.cwd();
const fixtureRoot = path.join(repoRoot, 'integrations', 'tests', 'fixtures', 'dataforseo');

const LOGIN = 'dfs-login@sentinel.test';
const PASSWORD = 'dfs-password-sentinel-9f8c';
const BASIC = Buffer.from(`${LOGIN}:${PASSWORD}`).toString('base64');

const ENDPOINTS: Record<string, string> = {
  'user-data': 'appendix/user_data',
  serp: 'serp/google/organic/live/advanced',
  'content-parsing': 'on_page/content_parsing/live',
  'business-info': 'business_data/google/my_business_info/live',
  locations: 'serp/google/locations/us',
  'keyword-ideas': 'keywords_data/google_ads/keywords_for_keywords/live',
  'search-volume': 'keywords_data/google_ads/search_volume/live',
  maps: 'serp/google/maps/live/advanced'
};

const SERP_TASK = {
  keyword: 'exterminator buffalo ny',
  location_code: 1022764,
  language_code: 'en',
  depth: 10
};

const CONTENT_TASK = { url: 'https://www.orkin.com/locations/new-york-ny/buffalo-pest-control' };

const BUSINESS_TASK = {
  keyword: 'cid:11030643876081962213',
  location_code: 1022764,
  language_code: 'en'
};

const KEYWORD_IDEAS_TASK = {
  keywords: ['bed bug exterminator', 'mouse exterminator', 'pest control'],
  location_code: 1022764,
  language_code: 'en'
};

const SEARCH_VOLUME_TASK = {
  keywords: ['pest control western new york', 'pest control buffalo niagara', 'exterminator sanborn ny'],
  location_code: 21167,
  language_code: 'en'
};

const tempDirs: string[] = [];

interface RecordedCall {
  url: string;
  init?: RequestInit;
  body?: unknown[];
}

const calls: RecordedCall[] = [];
const sleeps: number[] = [];

function fixtureText(name: string): string {
  return fs.readFileSync(path.join(fixtureRoot, name), 'utf8');
}

function jsonResponse(status: number, body: string): Response {
  return new Response(body, { status, headers: { 'content-type': 'application/json' } });
}

function recordedResponse(name: string): Response {
  return jsonResponse(200, fixtureText(name));
}

function recordedBody(name: string): {
  status_code?: number;
  cost?: number;
  tasks?: { status_code?: number; cost?: number; status_message?: string }[];
  result?: unknown;
} {
  return JSON.parse(fixtureText(name));
}

function userDataBody(balance = 42.804242, dayTotal = 50): string {
  return JSON.stringify({
    status_code: 20000,
    status_message: 'Ok.',
    time: '1.23 sec.',
    cost: 0,
    tasks: [{
      id: 'x',
      status_code: 20000,
      status_message: 'Ok.',
      cost: 0,
      result: [{ login: LOGIN, money: { total: balance, balance, limits: { day: { total: dayTotal } }, statistics: {} } }]
    }]
  });
}

function failBody(taskStatus: number, cost: number | null = null): string {
  return JSON.stringify({
    status_code: 20000,
    status_message: 'Ok.',
    cost,
    tasks: [{ status_code: taskStatus, status_message: `Task status ${taskStatus}`, cost, result: null }]
  });
}

function topFailBody(topStatus: number): string {
  return JSON.stringify({
    status_code: topStatus,
    status_message: `Top status ${topStatus}`,
    cost: null,
    tasks: []
  });
}

function installRuntime(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response> | Error,
  extra: Partial<{ now: () => Date; nonce: () => string }> = {}
): void {
  setDataforseoRuntimeForTests({
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const signal = init?.signal as AbortSignal | null | undefined;
      if (signal?.aborted) {
        throw (signal.reason as Error | undefined) ?? new Error('The operation was aborted.');
      }
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      let body: unknown[] | undefined;
      if (typeof init?.body === 'string') {
        body = JSON.parse(init.body) as unknown[];
      }
      calls.push({ url, init, body });
      const result = handler(url, init);
      if (result instanceof Error) throw result;
      return result;
    }) as typeof fetch,
    sleep: async (ms: number) => {
      sleeps.push(ms);
    },
    ...extra
  });
}

function guardRuntime(
  extra: Partial<{ now: () => Date; nonce: () => string }> = {}
): void {
  installRuntime(
    (url) => new Error(`no-network guard reached, refusing real request to ${url}`),
    extra
  );
}

function dataforseoConfig(): IntegrationConfig {
  return {
    integration: 'dataforseo',
    status: 'active',
    profiles: {
      local: {
        credentials: { api_key_env: 'DATAFORSEO_PASSWORD', login_env: 'DATAFORSEO_LOGIN' },
        env_file: '.env'
      }
    },
    commands: ['doctor', 'serp', 'content-parsing', 'business-info', 'locations', 'keyword-ideas', 'search-volume', 'maps']
  };
}

interface PaidArgs {
  input?: string;
  out?: string;
  'max-cost'?: number | boolean | string;
  [key: string]: unknown;
}

function makeOut(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dataforseo-out-'));
  tempDirs.push(dir);
  return dir;
}

function writeInput(tasks: unknown[]): string {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dataforseo-input-')), 'input.json');
  tempDirs.push(path.dirname(file)!);
  fs.writeFileSync(file, JSON.stringify(tasks), 'utf8');
  return file;
}

function makeCtx(args: Record<string, unknown> = {}, overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'dataforseo',
    profile: 'local',
    args: args as Record<string, string | boolean>,
    artifactDir: path.join(repoRoot, '.temp', 'integrations', 'dataforseo'),
    apiKey: PASSWORD,
    apiKeyEnv: 'DATAFORSEO_PASSWORD',
    envValues: { DATAFORSEO_LOGIN: LOGIN, DATAFORSEO_PASSWORD: PASSWORD },
    settings: {},
    missingCredentialEnv: null,
    config: dataforseoConfig(),
    ...overrides
  };
}

function paidArgs(tasks: unknown[], extra: PaidArgs = {}): Record<string, unknown> {
  return { input: writeInput(tasks), out: makeOut(), 'max-cost': 1, ...extra };
}

async function expectThrow(promise: Promise<unknown>, pattern: RegExp): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    expect(err.message).toMatch(pattern);
    return err;
  }
  throw new Error('Expected the call to throw');
}

function manifestFiles(dir: string): string[] {
  return fs.readdirSync(dir).filter((name) => /^manifest-.*\.json$/.test(name));
}

function readManifest(dir: string): {
  integration?: string;
  totals?: { spent?: number; highest_single_cost?: number | null; cost_state?: string };
  tasks?: Record<string, unknown>[];
} {
  const names = manifestFiles(dir);
  expect(names).toHaveLength(1);
  return JSON.parse(fs.readFileSync(path.join(dir, names[0]!), 'utf8'));
}

function answerFiles(dir: string): string[] {
  return fs.readdirSync(dir).filter((name) => /^(serp|content-parsing|business-info|locations|keyword-ideas|search-volume|maps)-[0-9a-f]{16}\.json$/.test(name));
}

function dirSnapshot(dir: string): Map<string, string> {
  const snapshot = new Map<string, string>();
  for (const name of fs.readdirSync(dir)) {
    snapshot.set(name, fs.readFileSync(path.join(dir, name), 'utf8'));
  }
  return snapshot;
}

async function expectInputError(promise: Promise<unknown>, pattern: RegExp): Promise<void> {
  const err = await expectThrow(promise, pattern);
  expect(err).toBeInstanceOf(DataforseoInputError);
  expect(calls).toEqual([]);
}

afterEach(() => {
  setDataforseoRuntimeForTests(null);
  calls.length = 0;
  sleeps.length = 0;
  for (const dir of tempDirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('module and config declaration (criterion 10)', () => {
  test('module exports exactly the declared commands, no write or tolerant commands', () => {
    expect(Object.keys(dataforseo.commands).sort()).toEqual([
      'business-info',
      'content-parsing',
      'doctor',
      'keyword-ideas',
      'locations',
      'maps',
      'search-volume',
      'serp'
    ]);
    expect(dataforseo.writeCommands).toEqual([]);
    expect(dataforseo.credentialTolerantCommands).toBeUndefined();
    expect(dataforseo.buildExchangePayload).toBeUndefined();
    expect(CONCURRENCY).toBeLessThan(10);
    expect(REQUEST_TIMEOUT_MS).toBeGreaterThan(260_000);
  });
});

describe('doctor (criterion 1)', () => {
  test('reports balance and daily limit, prints neither login nor the raw response', async () => {
    installRuntime(() => jsonResponse(200, userDataBody()));
    const result = await doctor(makeCtx({}));
    expect(result.ok).toBe(true);
    expect(result.balance).toBe(42.804242);
    expect(result.daily_money_limit).toBe(50);
    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(LOGIN);
    expect(serialized).not.toContain(BASIC);
    expect(serialized).not.toContain('"tasks"');
    expect(serialized).not.toContain('"result"');
    expect(serialized).not.toContain('"money"');
    expect(serialized).not.toMatch(/"statistics"/);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(`${API_HOST}/${API_VERSION}/appendix/user_data`);
    const headers = (calls[0]!.init?.headers ?? {}) as Record<string, string>;
    expect(headers.Authorization ?? headers.authorization).toBe(`Basic ${BASIC}`);
    expect(fs.readdirSync(fixtureRoot).every((name) => !name.startsWith('manifest'))).toBe(true);
  });

  test('each missing credential name is a finding and makes no network call', async () => {
    guardRuntime();
    const noPassword = await doctor(
      makeCtx({}, { apiKey: null, missingCredentialEnv: 'DATAFORSEO_PASSWORD', envValues: { DATAFORSEO_LOGIN: LOGIN } })
    );
    const noLogin = await doctor(
      makeCtx({}, { envValues: { DATAFORSEO_PASSWORD: PASSWORD } })
    );
    for (const [result, missing, present] of [
      [noPassword, 'DATAFORSEO_PASSWORD', 'DATAFORSEO_LOGIN'],
      [noLogin, 'DATAFORSEO_LOGIN', 'DATAFORSEO_PASSWORD']
    ] as const) {
      const steps = result.steps as { name: string; ok: boolean; detail: string }[];
      const missingStep = steps.find((step) => step.detail.includes(missing));
      expect(missingStep, `expected a step naming ${missing}`).toBeDefined();
      expect(missingStep!.ok).toBe(false);
      expect(JSON.stringify(steps)).toContain(present);
      expect(result.ok).toBe(false);
      expect(result.balance).toBeUndefined();
    }
    expect(calls).toEqual([]);
  });

  test('a task field outside the endpoint allowed list is refused by name', async () => {
    guardRuntime();
    for (const [command, task, badField] of [
      [serp, { ...SERP_TASK, bogus_field: 1 }, 'bogus_field'],
      [serp, { ...SERP_TASK, enable_javascript: true }, 'enable_javascript'],
      [contentParsing, { ...CONTENT_TASK, custom_js: 'return 1' }, 'custom_js'],
      [businessInfo, { ...BUSINESS_TASK, device: 'desktop' }, 'device']
    ] as const) {
      const err = await expectThrow(
        command(makeCtx(paidArgs([task]))),
        new RegExp(badField)
      );
      expect(err).toBeInstanceOf(DataforseoInputError);
    }
    expect(calls).toEqual([]);
  });


  test('the same task twice in one list is refused, key order aside', async () => {
    guardRuntime();
    const reversed = Object.fromEntries(Object.entries(SERP_TASK).reverse());
    await expectInputError(serp(makeCtx(paidArgs([SERP_TASK, reversed]))), /same task twice|duplicate|fingerprint/i);
    expect(fingerprintTask(SERP_TASK)).toBe(fingerprintTask(reversed));
  });


  test('a missing or non-existent --out is refused', async () => {
    guardRuntime();
    const fileAsOut = writeInput([SERP_TASK]);
    const businessTask = { keyword: 'cid:1' };
    for (const [command, task, extra, pattern] of [
      [serp, SERP_TASK, { out: path.join(makeOut(), 'never-made') }, /--out/i],
      [contentParsing, CONTENT_TASK, { out: fileAsOut }, /--out/i],
      [businessInfo, businessTask, { out: undefined }, /--out/],
      [locations, SERP_TASK, {}, /--out|country/]
    ] as const) {
      await expectInputError(
        command(makeCtx(paidArgs([task], extra as PaidArgs))),
        pattern
      );
    }
  })
});

describe('paid command refusals before any network call (criterion 3)', () => {

  test('an occupied manifest name stops the run before any call and never overwrites it', async () => {
    const out = makeOut();
    const occupied = 'manifest-20990101T000000.000-deadbeef.json';
    fs.writeFileSync(path.join(out, occupied), '{"held":true}', 'utf8');
    guardRuntime({
      now: () => new Date('2099-01-01T00:00:00.000Z'),
      nonce: () => 'deadbeef'
    });
    const args = paidArgs([SERP_TASK], { out });
    const err = await expectThrow(serp(makeCtx(args)), /manifest/i);
    expect(err).toBeInstanceOf(DataforseoInputError);
    expect(fs.readFileSync(path.join(out, occupied), 'utf8')).toBe('{"held":true}');
    expect(calls).toEqual([]);
  });
});

describe('endpoint field schemas (criterion 7)', () => {
  test('serp accepts resolve_goto_urls and sends it in the task body', async () => {
    installRuntime(() => recordedResponse('serp-live.json'));
    const task = { ...SERP_TASK, resolve_goto_urls: true };
    const result = await serp(makeCtx(paidArgs([task])));
    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toEqual([task]);
  });

  test('serp accepts the other documented request fields', async () => {
    installRuntime(() => recordedResponse('serp-live.json'));
    const task = {
      keyword: 'exterminator',
      location_name: 'Buffalo,New York,United States',
      language_name: 'English',
      device: 'mobile',
      os: 'android',
      se_domain: 'google.com',
      target: 'buffaloexterminators.com',
      tag: 'probe',
      depth: 20,
      max_crawl_pages: 2,
      search_param: 'tbs=qdr:m',
      remove_from_url: ['srsltid'],
      location_coordinate: '42.886,-78.878,200',
      group_organic_results: false,
      url: 'https://www.google.com/search?q=test&hl=en&gl=US'
    };
    await serp(makeCtx(paidArgs([task])));
    expect(calls[0]!.body).toEqual([task]);
  });

  test('content-parsing accepts its documented fields', async () => {
    installRuntime(() => recordedResponse('content-parsing-live.json'));
    const task = {
      url: CONTENT_TASK.url,
      custom_user_agent: 'Mozilla/5.0 probe',
      browser_preset: 'mobile',
      browser_screen_width: 390,
      browser_screen_height: 844,
      browser_screen_scale_factor: 3,
      store_raw_html: true,
      disable_cookie_popup: true,
      accept_language: 'en-US',
      enable_javascript: true,
      enable_browser_rendering: true,
      enable_xhr: true,
      switch_pool: true,
      ip_pool_for_scan: 'us',
      markdown_view: true
    };
    await contentParsing(makeCtx(paidArgs([task])));
    expect(calls[0]!.body).toEqual([task]);
  });

  test('business-info accepts keyword, location, language and tag fields', async () => {
    installRuntime(() => recordedResponse('business-info-live.json'));
    const task = {
      keyword: 'place_id:GhIJQWDl0CIeQUARxks3icF8U8A',
      location_name: 'Buffalo,New York,United States',
      location_coordinate: '42.886,-78.878,200',
      language_name: 'English',
      tag: 'probe'
    };
    await businessInfo(makeCtx(paidArgs([task])));
    expect(calls[0]!.body).toEqual([task]);
  });


  test('a request running past 260 s is not aborted (timeout wired above 260 s)', async () => {
    const timeouts: number[] = [];
    const originalTimeout = AbortSignal.timeout.bind(AbortSignal);
    (AbortSignal as { timeout: typeof AbortSignal.timeout }).timeout = (ms: number) => {
      timeouts.push(ms);
      return originalTimeout(ms);
    };
    try {
      installRuntime(async (_url, init) => {
        await Bun.sleep(25);
        const signal = init?.signal as AbortSignal | undefined;
        expect(signal?.aborted ?? true).toBe(false);
        return recordedResponse('serp-live.json');
      });
      const result = await serp(makeCtx(paidArgs([SERP_TASK])));
      expect(result.ok).toBe(true);
    } finally {
      (AbortSignal as { timeout: typeof AbortSignal.timeout }).timeout = originalTimeout;
    }
    expect(timeouts).toEqual([REQUEST_TIMEOUT_MS]);
    expect(REQUEST_TIMEOUT_MS).toBeGreaterThan(260_000);
  });
});

describe('committed recordings replay through the commands (criterion 2)', () => {
  const cases: [string, (ctx: IntegrationContext) => Promise<Record<string, unknown>>, string, Record<string, unknown>][] = [
    ['serp', serp, 'serp-live.json', SERP_TASK],
    ['content-parsing', contentParsing, 'content-parsing-live.json', CONTENT_TASK],
    ['business-info', businessInfo, 'business-info-live.json', BUSINESS_TASK],
    ['keyword-ideas', keywordIdeas, 'keyword-ideas-live.json', KEYWORD_IDEAS_TASK],
    ['search-volume', searchVolume, 'search-volume-live.json', SEARCH_VOLUME_TASK]
  ];

  for (const [label, command, fixture, task] of cases) {
    test(`${label} writes the recorded answer under a fingerprint name and the manifest carries its non-zero cost`, async () => {
      installRuntime(() => recordedResponse(fixture));
      const out = makeOut();
      const result = await command(makeCtx(paidArgs([task], { out })));
      expect(result.ok).toBe(true);

      const recorded = recordedBody(fixture);
      expect(typeof recorded.cost).toBe('number');
      expect(recorded.cost).toBeGreaterThan(0);
      const recordedTask = recorded.tasks![0]!;
      expect(recordedTask.status_code).toBe(20000);

      const answers = answerFiles(out);
      expect(answers).toHaveLength(1);
      expect(answers[0]).toMatch(new RegExp(`^${label}-[0-9a-f]{16}\\.json$`));
      const saved = fs.readFileSync(path.join(out, answers[0]!), 'utf8');
      expect(saved).toBe(fixtureText(fixture));

      expect(calls).toHaveLength(1);
      expect(calls[0]!.url).toBe(`${API_HOST}/${API_VERSION}/${ENDPOINTS[label]}`);
      const headers = (calls[0]!.init?.headers ?? {}) as Record<string, string>;
      expect(headers.Authorization ?? headers.authorization).toBe(`Basic ${BASIC}`);

      const manifest = readManifest(out);
      expect(manifest.integration).toBe('dataforseo');
      const rows = manifest.tasks!.filter((row) => row.state === 'answered');
      expect(rows).toHaveLength(1);
      expect(rows[0]!.cost).toBeCloseTo(recorded.cost!, 8);
      expect(rows[0]!.endpoint).toBe(ENDPOINTS[label]);
      expect(rows[0]!.http_status).toBe(200);
      expect(rows[0]!.task_status).toBe(20000);
      expect(rows[0]!.file).toBe(answers[0]);
      expect(rows[0]!.fingerprint).toBe(answers[0]!.replace(`${label}-`, '').replace('.json', ''));
      expect(typeof rows[0]!.time).toBe('string');
      expect(manifest.totals!.spent).toBeCloseTo(recorded.cost!, 8);
      expect(manifest.totals!.cost_state).toBe('exact');
    });
  }
});

describe('locations (criterion 8)', () => {
  test('writes the location list for the country to a file in --out at no cost', async () => {
    installRuntime(() => recordedResponse('locations-us.json'));
    const out = makeOut();
    const result = await locations(makeCtx({ country: 'us', out }));
    expect(result.ok).toBe(true);
    expect(result.cost).toBe(0);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(`${API_HOST}/${API_VERSION}/serp/google/locations/us`);
    const method = calls[0]!.init?.method ?? 'GET';
    expect(method).toBe('GET');
    const files = fs.readdirSync(out);
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(/^locations-us|locations.*\.json$/);
    const saved = fs.readFileSync(path.join(out, files[0]!), 'utf8');
    const body = JSON.parse(saved);
    const rows = body.result ?? body.tasks?.[0]?.result ?? body;
    expect(Array.isArray(rows)).toBe(true);
    expect(result.file).toBe(files[0]);
  });
});

describe('fingerprint reuse (criterion 4)', () => {
  test('a second run reuses the fingerprint file at $0, writes a new manifest and changes no existing file', async () => {
    const out = makeOut();
    installRuntime(() => recordedResponse('serp-live.json'));
    await serp(makeCtx(paidArgs([SERP_TASK], { out })));
    const firstSnapshot = dirSnapshot(out);
    const firstManifestNames = manifestFiles(out);

    await serp(makeCtx(paidArgs([SERP_TASK], { out })));
    const answers = answerFiles(out);
    expect(answers).toHaveLength(1);
    const secondManifestNames = manifestFiles(out);
    expect(secondManifestNames).toHaveLength(2);
    expect(secondManifestNames.filter((name) => !firstManifestNames.includes(name))).toHaveLength(1);

    for (const [name, content] of firstSnapshot) {
      expect(fs.readFileSync(path.join(out, name), 'utf8')).toBe(content);
    }
    expect(calls).toHaveLength(1);

    const newName = secondManifestNames.find((name) => !firstManifestNames.includes(name))!;
    const manifest = JSON.parse(fs.readFileSync(path.join(out, newName), 'utf8'));
    expect(manifest.tasks).toHaveLength(1);
    expect(manifest.tasks[0].state).toBe('reused');
    expect(manifest.tasks[0].cost).toBe(0);
    expect(manifest.tasks[0].file).toBe(answers[0]);
    expect(manifest.totals.spent).toBe(0);
  });

  test('the manifest is a complete object after a mid-batch failure', async () => {
    let served = 0;
    installRuntime(() => {
      served += 1;
      return served === 1 ? jsonResponse(200, failBody(40501)) : recordedResponse('serp-live.json');
    });
    const out = makeOut();
    const err = await expectThrow(
      serp(makeCtx(paidArgs([SERP_TASK, { ...SERP_TASK, keyword: 'other keyword' }], { out }))),
      /40501|failed/i
    );
    expect(err).toBeInstanceOf(DataforseoBatchError);
    const manifest = readManifest(out);
    expect(manifest.tasks!.length).toBeGreaterThanOrEqual(2);
    const states = manifest.tasks!.map((row) => row.state).sort();
    expect(states).toEqual(['answered', 'failed']);
  });
});

describe('retry classes (criterion 5)', () => {
  test('network errors, HTTP 5xx and task 5xxxx are retried up to 3 times with waits', async () => {
    for (const [label, responder] of [
      ['network', (() => { let n = 0; return () => (++n < 4 ? new Error('socket closed') : recordedResponse('serp-live.json')); })()],
      ['http5xx', (() => { let n = 0; return () => (++n < 4 ? jsonResponse(503, 'unavailable') : recordedResponse('serp-live.json')); })()],
      ['task5xxxx', (() => { let n = 0; return () => (++n < 4 ? jsonResponse(200, failBody(50000)) : recordedResponse('serp-live.json')); })()]
    ] as const) {
      installRuntime(responder);
      const result = await serp(makeCtx(paidArgs([SERP_TASK])));
      expect(result.ok).toBe(true);
      expect(calls.length).toBe(4);
      expect(sleeps.slice(0, 3)).toEqual([10_000, 30_000, 60_000]);
      calls.length = 0;
      sleeps.length = 0;
    }
  });

  test('a fourth failure ends the task; its row records cost null and the totals stay a lower bound', async () => {
    installRuntime(() => new Error('socket closed'));
    const out = makeOut();
    const err = await expectThrow(serp(makeCtx(paidArgs([SERP_TASK], { out }))), /failed|socket/i);
    expect(err).toBeInstanceOf(DataforseoBatchError);
    expect(calls).toHaveLength(4);
    const manifest = readManifest(out);
    expect(manifest.tasks![0]!.state).toBe('failed');
    expect(manifest.tasks![0]!.cost).toBeNull();
    expect(manifest.totals!.cost_state).toBe('lower_bound');
  });

  for (const [label, body, httpStatus] of [
    ['HTTP 401', '', 401],
    ['HTTP 402', '', 402],
    ['task 40100', topFailBody(40100), 200],
    ['task 40200', topFailBody(40200), 200],
    ['task 40203', topFailBody(40203), 200],
    ['task 40210', topFailBody(40210), 200],
    ['task 40501', failBody(40501), 200]
  ] as const) {
    test(`${label} is never retried`, async () => {
      installRuntime(() => (body === '' ? new Response('denied', { status: httpStatus }) : jsonResponse(httpStatus, body)));
      const err = await expectThrow(serp(makeCtx(paidArgs([SERP_TASK]))), /\d{5}|401|402|failed|denied/i);
      expect(err).toBeInstanceOf(DataforseoBatchError);
      expect(calls).toHaveLength(1);
      calls.length = 0;
      sleeps.length = 0;
    });
  }

  test('a non-retryable task failure does not stop a mixed batch; exit names failed tasks', async () => {
    const tasks = [
      { ...SERP_TASK, keyword: 'fails' },
      { ...SERP_TASK, keyword: 'works' }
    ];
    let n = 0;
    installRuntime(() => (++n === 1 ? jsonResponse(200, failBody(40501)) : recordedResponse('serp-live.json')));
    const err = await expectThrow(serp(makeCtx(paidArgs(tasks))), /fails|failed|1/i);
    expect(err).toBeInstanceOf(DataforseoBatchError);
    expect(calls).toHaveLength(2);
  });

  for (const [label, body, httpStatus] of [
    ['HTTP 401', '', 401],
    ['HTTP 402', '', 402],
    ['task 40200', topFailBody(40200), 200],
    ['task 40203', topFailBody(40203), 200],
    ['task 40210', topFailBody(40210), 200]
  ] as const) {
    test(`${label} stops the batch: a later task is never sent`, async () => {
      installRuntime(() => (body === '' ? new Response('denied', { status: httpStatus }) : jsonResponse(httpStatus, body)));
      const tasks = [
        { ...SERP_TASK, keyword: 'first' },
        { ...SERP_TASK, keyword: 'never sent' }
      ];
      const err = await expectThrow(serp(makeCtx(paidArgs(tasks))), /401|402|failed|denied/i);
      expect(err).toBeInstanceOf(DataforseoBatchError);
      const sentKeywords = calls.map((call) => (call.body?.[0] as Record<string, unknown> | undefined)?.keyword);
      expect(sentKeywords).not.toContain('never sent');
      calls.length = 0;
      sleeps.length = 0;
    });
  }

  test('every task failing the same way stops the batch early', async () => {
    installRuntime(() => jsonResponse(200, failBody(40501)));
    const tasks = [
      { ...SERP_TASK, keyword: 'a' },
      { ...SERP_TASK, keyword: 'b' },
      { ...SERP_TASK, keyword: 'c' }
    ];
    const err = await expectThrow(serp(makeCtx(paidArgs(tasks))), /every|same|40501|failed/i);
    expect(err).toBeInstanceOf(DataforseoBatchError);
    const sentKeywords = calls.map((call) => (call.body?.[0] as Record<string, unknown> | undefined)?.keyword);
    expect(sentKeywords).not.toContain('c');
  });
});

describe('cost cap (criteria 5 and 6)', () => {
  test('when spent plus the highest single cost seen would pass --max-cost, no further request goes out', async () => {
    installRuntime(() => recordedResponse('serp-live.json'));
    const tasks = [
      { ...SERP_TASK, keyword: 'first' },
      { ...SERP_TASK, keyword: 'capped' }
    ];
    const out = makeOut();
    const err = await expectThrow(serp(makeCtx(paidArgs(tasks, { out, 'max-cost': 0.002 }))), /max.?cost|cap|budget/i);
    expect(err).toBeInstanceOf(DataforseoMaxCostError);
    expect(calls).toHaveLength(1);
    const manifest = readManifest(out);
    expect(manifest.tasks!.length).toBe(2);
    const capped = manifest.tasks!.find((row) => (row.task as Record<string, unknown> | undefined)?.keyword === 'capped');
    expect(capped?.state).toBe('skipped');
  });

  test('a retry attempt that would pass the cap is never sent', async () => {
    let n = 0;
    installRuntime(() => {
      n += 1;
      return n === 1 ? recordedResponse('serp-live.json') : jsonResponse(503, 'unavailable');
    });
    const tasks = [
      { ...SERP_TASK, keyword: 'cheap' },
      { ...SERP_TASK, keyword: 'keeps failing' }
    ];
    const err = await expectThrow(
      serp(makeCtx(paidArgs(tasks, { 'max-cost': 0.005 }))),
      /max.?cost|cap|failed/i
    );
    expect(err).toBeInstanceOf(DataforseoMaxCostError);
    expect(calls.length).toBeLessThanOrEqual(2);
    const failedAttempts = calls.filter((call) => (call.body?.[0] as Record<string, unknown> | undefined)?.keyword === 'keeps failing');
    expect(failedAttempts).toHaveLength(1);
  });

  test('an unanswered attempt counts against the cap at the highest single cost seen', async () => {
    let n = 0;
    installRuntime(() => {
      n += 1;
      if (n === 1) return recordedResponse('serp-live.json');
      return new Error('socket closed');
    });
    const tasks = [
      { ...SERP_TASK, keyword: 'ok' },
      { ...SERP_TASK, keyword: 'loses answer' },
      { ...SERP_TASK, keyword: 'capped after null' }
    ];
    const out = makeOut();
    const err = await expectThrow(
      serp(makeCtx(paidArgs(tasks, { out, 'max-cost': 0.0045 }))),
      /max.?cost|cap|failed/i
    );
    expect(err).toBeInstanceOf(DataforseoMaxCostError);
    const sentKeywords = calls.map((call) => (call.body?.[0] as Record<string, unknown> | undefined)?.keyword);
    expect(sentKeywords).not.toContain('capped after null');
    const manifest = readManifest(out);
    const lost = manifest.tasks!.find((row) => (row.task as Record<string, unknown> | undefined)?.keyword === 'loses answer');
    expect(lost?.cost).toBeNull();
    expect(manifest.totals!.cost_state).toBe('lower_bound');
  });
});

describe('redaction (criterion 9)', () => {
  test('the login is scrubbed from a saved answer that echoes it', async () => {
    installRuntime(() =>
      jsonResponse(200, fixtureText('serp-live.json').replace('google.com', LOGIN))
    );
    const out = makeOut();
    await serp(makeCtx(paidArgs([SERP_TASK], { out })));
    const answers = answerFiles(out);
    expect(answers).toHaveLength(1);
    const saved = fs.readFileSync(path.join(out, answers[0]!), 'utf8');
    expect(saved).not.toContain(LOGIN);
    expect(saved).not.toContain(BASIC);
    expect(saved).toContain('[redacted]');
  });

  test('no error carries the Authorization header or the login', async () => {
    installRuntime(() =>
      jsonResponse(200, `{"status_code":20000,"tasks":[{"status_code":40501,"status_message":"denied ${LOGIN} ${BASIC}","cost":0}]}`)
    );
    const err = await expectThrow(serp(makeCtx(paidArgs([SERP_TASK]))), /.*/);
    const serialized = JSON.stringify(err, Object.getOwnPropertyNames(err));
    expect(serialized).not.toContain(LOGIN);
    expect(serialized).not.toContain(BASIC);
    expect(serialized).not.toContain('Authorization');
  });

  test('no manifest or printed output contains the login or the header', async () => {
    installRuntime(() =>
      jsonResponse(200, fixtureText('serp-live.json').replace('google.com', LOGIN))
    );
    const out = makeOut();
    const result = await serp(makeCtx(paidArgs([SERP_TASK], { out })));
    const manifestText = manifestFiles(out).map((name) => fs.readFileSync(path.join(out, name), 'utf8')).join('');
    const serialized = JSON.stringify(result) + manifestText;
    expect(serialized).not.toContain(LOGIN);
    expect(serialized).not.toContain(BASIC);
    expect(serialized).not.toContain('Authorization');
  });
});

test('B-F1 redacts task credentials from initial manifests, API errors and task labels', async () => {
  const task: Record<string, string | number> = { ...SERP_TASK, keyword: LOGIN, tag: `Basic ${BASIC}` };
  for (const body of [topFailBody(40203), failBody(40501)]) {
    const out: string = makeOut();
    let initialManifest: string = '';
    installRuntime(() => {
      initialManifest = fs.readFileSync(path.join(out, manifestFiles(out)[0]!), 'utf8');
      return jsonResponse(200, body);
    });
    const error: Error = await expectThrow(serp(makeCtx(paidArgs([task], { out }))), /40203|40501/);
    const output: string = initialManifest + JSON.stringify(readManifest(out)) +
      JSON.stringify(error, Object.getOwnPropertyNames(error));
    expect(output).not.toContain(LOGIN);
    expect(output).not.toContain(BASIC);
    expect(output).toContain('[redacted]');
    expect(calls[calls.length - 1]!.body).toEqual([task]);
  }
});

test('B-F2 persists an unanswered attempt before waiting and retains it after retry success', async () => {
  const out: string = makeOut();
  let attempt: number = 0;
  setDataforseoRuntimeForTests({
    fetch: (async () => {
      attempt += 1;
      if (attempt === 1) throw new Error('socket closed');
      return recordedResponse('serp-live.json');
    }) as typeof fetch,
    sleep: async () => {
      const manifest = readManifest(out);
      expect(manifest.tasks![0]!.attempts).toBeDefined();
      const recorded = manifest.tasks![0]!.attempts as { cost: number | null }[];
      expect(recorded.map((entry) => entry.cost)).toEqual([null]);
      expect(manifest.totals!.cost_state).toBe('lower_bound');
    }
  });
  const result = await serp(makeCtx(paidArgs([SERP_TASK], { out })));
  expect(result.ok).toBe(true);
  expect(attempt).toBe(2);
  const manifest = readManifest(out);
  const recorded = manifest.tasks![0]!.attempts as { cost: number | null; time: string; error?: string }[];
  expect(recorded.map((entry) => entry.cost)).toEqual([null, recordedBody('serp-live.json').cost!]);
  expect(recorded.every((entry) => typeof entry.time === 'string')).toBe(true);
  expect(recorded[0]!.error).toContain('socket closed');
  expect(manifest.tasks![0]!.state).toBe('answered');
  expect(manifest.totals!.cost_state).toBe('lower_bound');
});

test('B-F3 finalizes stopped batches and names the failed or capped task', async () => {
  const cases: { mode: 'account' | 'identical' | 'cap'; states: string[]; name: string }[] = [
    { mode: 'account', states: ['failed', 'skipped', 'skipped'], name: 'first keyword' },
    { mode: 'identical', states: ['failed', 'failed', 'skipped'], name: 'first keyword' },
    { mode: 'cap', states: ['answered', 'skipped', 'skipped'], name: 'second keyword' }
  ];
  for (const entry of cases) {
    installRuntime(() => entry.mode === 'account' ? new Response('denied', { status: 402 }) :
      entry.mode === 'identical' ? jsonResponse(200, failBody(40501)) : recordedResponse('serp-live.json'));
    const out: string = makeOut();
    const tasks = ['first keyword', 'second keyword', 'third keyword'].map((keyword) => ({ ...SERP_TASK, keyword }));
    const error: Error = await expectThrow(
      serp(makeCtx(paidArgs(tasks, { out, 'max-cost': entry.mode === 'cap' ? 0.002 : 1 }))), /.*/
    );
    expect(readManifest(out).tasks!.map((row) => row.state)).toEqual(entry.states);
    expect(error.message).toContain(entry.name);
    if (entry.mode === 'account') expect(error).toBeInstanceOf(DataforseoApiError);
    if (entry.mode === 'cap') expect(error).toBeInstanceOf(DataforseoMaxCostError);
  }
});

test('B-F4 concurrent invocations preserve the first saved answer and record the losing paid attempt', async () => {
  const out: string = makeOut();
  const args: Record<string, unknown> = paidArgs([SERP_TASK], { out });
  const gates: { promise: Promise<Response>; resolve: (value: Response) => void }[] = [
    Promise.withResolvers<Response>(), Promise.withResolvers<Response>()
  ];
  const arrived: { promise: Promise<void>; resolve: () => void } = Promise.withResolvers<void>();
  let dispatched: number = 0;
  setDataforseoRuntimeForTests({
    fetch: (async () => {
      const gate = gates[dispatched]!;
      dispatched += 1;
      if (dispatched === 2) arrived.resolve();
      return gate.promise;
    }) as typeof fetch
  });
  const first: ReturnType<typeof serp> = serp(makeCtx(args));
  const second: ReturnType<typeof serp> = serp(makeCtx(args));
  const settled = Promise.allSettled([first, second]);
  await arrived.promise;
  gates[0]!.resolve(recordedResponse('serp-live.json'));
  await Promise.race([first, second]);
  const file: string = answerFiles(out)[0]!;
  const saved: string = fs.readFileSync(path.join(out, file), 'utf8');
  gates[1]!.resolve(jsonResponse(200, JSON.stringify({ ...recordedBody('serp-live.json'), time: 'second capture' })));
  const results = await settled;
  expect(fs.readFileSync(path.join(out, file), 'utf8')).toBe(saved);
  expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
  const manifests = manifestFiles(out).map((name) => JSON.parse(fs.readFileSync(path.join(out, name), 'utf8')) as {
    totals: { spent: number }; tasks: { state: string; cost: number | null }[];
  });
  expect(manifests.map((manifest) => manifest.tasks[0]!.state).sort()).toEqual(['answered', 'failed']);
  expect(manifests.every((manifest) => manifest.totals.spent === recordedBody('serp-live.json').cost)).toBe(true);
});

test('A-F1 locations refuses API error envelopes and malformed JSON without saving an answer', async () => {
  const bodies: { body: string; status: number | null }[] = [
    { body: topFailBody(40501), status: 40501 },
    { body: failBody(40501, 0), status: 40501 },
    { body: `invalid JSON ${LOGIN}`, status: null }
  ];
  for (const entry of bodies) {
    const out: string = makeOut();
    installRuntime(() => jsonResponse(200, entry.body));
    const error: Error = await expectThrow(locations(makeCtx({ country: 'gbr', out })), /locations/i);
    expect(error).toBeInstanceOf(DataforseoApiError);
    const apiError: DataforseoApiError = error as DataforseoApiError;
    expect(apiError.httpStatus).toBe(200);
    expect(apiError.taskStatus).toBe(entry.status);
    expect(apiError.url).toBe(`${API_HOST}/${API_VERSION}/serp/google/locations/gbr`);
    expect(apiError.responseBody).not.toContain(LOGIN);
    expect(fs.readdirSync(out)).toEqual([]);
  }
});

interface VolumeRow {
  keyword?: string;
  search_volume?: number | null;
}

interface KeywordRecording {
  tasks: { status_code: number; cost: number; data: Record<string, unknown>; result: VolumeRow[] | null }[];
}

function savedAnswer(out: string): KeywordRecording {
  const answers = answerFiles(out);
  expect(answers).toHaveLength(1);
  return JSON.parse(fs.readFileSync(path.join(out, answers[0]!), 'utf8')) as KeywordRecording;
}

describe('keyword-ideas and search-volume recordings (brief criteria 1 and 2)', () => {
  test('keyword-ideas sends the three Buffalo seeds at 1022764 and saves every idea with its search_volume', async () => {
    installRuntime(() => recordedResponse('keyword-ideas-live.json'));
    const out = makeOut();
    const result = await keywordIdeas(makeCtx(paidArgs([KEYWORD_IDEAS_TASK], { out })));
    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toEqual([KEYWORD_IDEAS_TASK]);

    const recorded = JSON.parse(fixtureText('keyword-ideas-live.json')) as KeywordRecording;
    expect(recorded.tasks[0]!.data.keywords).toEqual(KEYWORD_IDEAS_TASK.keywords);
    expect(recorded.tasks[0]!.data.location_code).toBe(1022764);

    const ideas = savedAnswer(out).tasks[0]!.result!;
    expect(ideas.length).toBeGreaterThan(0);
    for (const idea of ideas) {
      expect(Object.hasOwn(idea, 'search_volume')).toBe(true);
      expect(idea.search_volume === null || typeof idea.search_volume === 'number').toBe(true);
    }
    expect(ideas.some((idea) => typeof idea.search_volume === 'number')).toBe(true);
    expect(readManifest(out).totals!.spent).toBeCloseTo(recorded.tasks[0]!.cost, 8);
  });

  test('search-volume sends the three region phrases at 21167 and keeps null volumes as null', async () => {
    installRuntime(() => recordedResponse('search-volume-live.json'));
    const out = makeOut();
    const result = await searchVolume(makeCtx(paidArgs([SEARCH_VOLUME_TASK], { out })));
    expect(result.ok).toBe(true);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.body).toEqual([SEARCH_VOLUME_TASK]);

    const recorded = JSON.parse(fixtureText('search-volume-live.json')) as KeywordRecording;
    expect(recorded.tasks[0]!.data.keywords).toEqual(SEARCH_VOLUME_TASK.keywords);
    expect(recorded.tasks[0]!.data.location_code).toBe(21167);
    const recordedRows = recorded.tasks[0]!.result!;
    const recordedNulls = recordedRows.filter((row) => row.search_volume === null).map((row) => row.keyword);
    expect(recordedNulls.length).toBeGreaterThan(0);

    const savedRows = savedAnswer(out).tasks[0]!.result!;
    expect(savedRows.filter((row) => row.search_volume === null).map((row) => row.keyword)).toEqual(recordedNulls);
    expect(readManifest(out).totals!.spent).toBeCloseTo(recorded.tasks[0]!.cost, 8);
  });


  test('keyword-ideas refuses more than 20 seeds', async () => {
    guardRuntime();
    const twentyOneSeeds = Array.from({ length: 21 }, (_, index) => `seed ${index}`);
    const out = makeOut();
    await expectInputError(keywordIdeas(makeCtx(paidArgs([{ ...KEYWORD_IDEAS_TASK, keywords: twentyOneSeeds }], { out }))), /20/);
    expect(manifestFiles(out)).toEqual([]);
  });
});

describe('keyword command refusals before any request (brief criterion 3)', () => {
  const twentyOne = Array.from({ length: 21 }, (_, index) => `seed ${index}`);
  const { location_code: _code, ...noLocationIdeas } = KEYWORD_IDEAS_TASK;
  const { location_code: _volumeCode, ...noLocationVolume } = SEARCH_VOLUME_TASK;

  test('both commands refuse a task with no location_code or location_name', async () => {
    guardRuntime();
    for (const [command, task] of [
      [keywordIdeas, noLocationIdeas],
      [searchVolume, noLocationVolume]
    ] as const) {
      const out = makeOut();
      await expectInputError(command(makeCtx(paidArgs([task], { out }))), /location_code|location_name/);
      expect(manifestFiles(out)).toEqual([]);
    }
  });


  test('both commands refuse a coordinate location by field name', async () => {
    guardRuntime();
    for (const [command, task] of [
      [keywordIdeas, noLocationIdeas],
      [searchVolume, noLocationVolume]
    ] as const) {
      const out = makeOut();
      await expectInputError(
        command(makeCtx(paidArgs([{ ...task, location_coordinate: '42.8864,-78.8784' }], { out }))),
        /location_coordinate/
      );
      expect(manifestFiles(out)).toEqual([]);
    }
  });


  test('a refused task later in the list stops the earlier valid tasks too', async () => {
    guardRuntime();
    for (const [command, valid, refused] of [
      [keywordIdeas, KEYWORD_IDEAS_TASK, { ...KEYWORD_IDEAS_TASK, keywords: twentyOne }],
      [keywordIdeas, KEYWORD_IDEAS_TASK, { ...noLocationIdeas, keywords: ['termite inspection'] }],
      [searchVolume, SEARCH_VOLUME_TASK, { ...noLocationVolume, keywords: ['termite inspection'] }]
    ] as const) {
      const out = makeOut();
      await expectInputError(command(makeCtx(paidArgs([valid, refused], { out }))), /20|location_code|location_name/);
      expect(manifestFiles(out)).toEqual([]);
      expect(answerFiles(out)).toEqual([]);
    }
  });
});

describe('keyword commands through the integration entry (brief criterion 4)', () => {
  for (const [command, fixture, task] of [
    ['keyword-ideas', 'keyword-ideas-live.json', KEYWORD_IDEAS_TASK],
    ['search-volume', 'search-volume-live.json', SEARCH_VOLUME_TASK]
  ] as const) {
    test(`bun run integration dataforseo ${command} replays its recording`, async () => {
      installRuntime(() => recordedResponse(fixture));
      const out = makeOut();
      const result = await runIntegrationCli(
        ['dataforseo', command, '--input', writeInput([task]), '--out', out, '--max-cost', '1'],
        { cwd: repoRoot, ambientEnv: { DATAFORSEO_LOGIN: LOGIN, DATAFORSEO_PASSWORD: PASSWORD } }
      );
      expect(result.ok).toBe(true);
      expect(result.action).toBe(command);
      expect(calls).toHaveLength(1);
      expect(calls[0]!.url).toBe(`${API_HOST}/${API_VERSION}/${ENDPOINTS[command]}`);
      expect(fs.readFileSync(path.join(out, answerFiles(out)[0]!), 'utf8')).toBe(fixtureText(fixture));
    });


  test('a missing --max-cost is refused', async () => {
    guardRuntime();
    for (const [command, extra] of [
      [serp, { 'max-cost': undefined }],
      [contentParsing, { 'max-cost': true }],
      [businessInfo, {}]
    ] as const) {
      const args = paidArgs([SERP_TASK]);
      delete args['max-cost'];
      Object.assign(args, extra);
      await expectInputError(command(makeCtx(args)), /max-cost|--max-cost/);
    }
  });


  test('a missing credential name is refused before any call', async () => {
    guardRuntime();
    for (const command of [serp, contentParsing, businessInfo] as const) {
      const err = await expectThrow(
        command(makeCtx(paidArgs([SERP_TASK]), { envValues: { DATAFORSEO_PASSWORD: PASSWORD } })),
        /DATAFORSEO_LOGIN/
      );
      expect(err).toBeInstanceOf(DataforseoMissingEnvError);
    }
    expect(calls).toEqual([]);
  });
  }
});

describe('maps command (providers-from-maps-search criterion 1)', () => {
  const MAPS_TASK = {
    keyword: "Zingerman's Delicatessen, Ann Arbor, Michigan",
    location_name: 'United States',
    language_code: 'en',
    depth: 20
  };
  const MAPS_OPTIONS = {
    cwd: repoRoot,
    ambientEnv: { DATAFORSEO_LOGIN: LOGIN, DATAFORSEO_PASSWORD: PASSWORD }
  };

  test('bun run integration dataforseo maps replays its recording, records cost and reuses at $0', async () => {
    installRuntime(() => recordedResponse('maps-live.json'));
    const out = makeOut();
    const args = ['dataforseo', 'maps', '--input', writeInput([MAPS_TASK]), '--out', out, '--max-cost', '0.01'];
    const result = await runIntegrationCli(args, MAPS_OPTIONS);
    expect(result.ok).toBe(true);
    expect(result.action).toBe('maps');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe(`${API_HOST}/${API_VERSION}/${ENDPOINTS.maps}`);
    expect(calls[0]!.body).toEqual([MAPS_TASK]);
    const answers = answerFiles(out);
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatch(/^maps-[0-9a-f]{16}\.json$/);
    expect(fs.readFileSync(path.join(out, answers[0]!), 'utf8')).toBe(fixtureText('maps-live.json'));
    const manifest = readManifest(out);
    expect(manifest.totals!.spent).toBeCloseTo(0.002, 8);
    expect(manifest.tasks![0]!.endpoint).toBe(ENDPOINTS.maps);

    calls.length = 0;
    const reused = await runIntegrationCli(args, MAPS_OPTIONS);
    expect(reused.ok).toBe(true);
    expect(calls).toEqual([]);
  });

  test('maps refuses a task with no location and an unknown field before any call', async () => {
    guardRuntime();
    const out = makeOut();
    await expectThrow(
      runIntegrationCli(
        ['dataforseo', 'maps', '--input', writeInput([{ keyword: 'x', language_code: 'en', depth: 20 }]), '--out', out, '--max-cost', '0.01'],
        MAPS_OPTIONS
      ),
      /location/
    );
    await expectThrow(
      runIntegrationCli(
        ['dataforseo', 'maps', '--input', writeInput([{ ...MAPS_TASK, keywords: ['x'] }]), '--out', out, '--max-cost', '0.01'],
        MAPS_OPTIONS
      ),
      /field "keywords" is not allowed/
    );
    expect(calls).toEqual([]);
  });
});
