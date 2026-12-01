import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import pagespeed from '../pagespeed/index';
import collect from '../pagespeed/commands/collect';
import doctor from '../pagespeed/commands/doctor';
import {
  LAB_METRIC_IDS,
  listEligibleUrls,
  parsePagespeedFile,
  parsePagespeedSamplesFile,
  setPagespeedRuntimeForTests,
  type LabSlot,
  type Strategy
} from '../pagespeed/shared';
import { rankPagespeed } from '../../.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed';
import { getSeoSiteArtifactRoot } from '../seo-spider/shared';

const repoRoot = process.cwd();
const fixtureRoot = path.join(repoRoot, 'integrations', 'tests', 'fixtures', 'pagespeed');

// collect() writes crawl artifacts under getSeoSiteArtifactRoot(), which
// resolves under repoRoot() and follows CLAUDE_PROJECT_DIR. Pin it to a temp
// project root so a run never creates seo/ inside the checkout: parallel
// lanes snapshot git status --ignored and read the transient dir as drift.
const projectRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pagespeed-root-'));
const previousProjectDir = process.env.CLAUDE_PROJECT_DIR;
fs.mkdirSync(path.join(projectRoot, '.claude', 'workspaces', 'seo'), { recursive: true });
fs.copyFileSync(
  path.join(repoRoot, '.claude', 'workspaces', 'seo', 'manifest.yaml'),
  path.join(projectRoot, '.claude', 'workspaces', 'seo', 'manifest.yaml')
);
process.env.CLAUDE_PROJECT_DIR = projectRoot;
afterAll(() => {
  if (previousProjectDir === undefined) delete process.env.CLAUDE_PROJECT_DIR;
  else process.env.CLAUDE_PROJECT_DIR = previousProjectDir;
  fs.rmSync(projectRoot, { recursive: true, force: true });
});
const SITE = 'example-com';
const RUN_ID = '2026-10-13T12-00-00Z-deadbeef';
const SENTINEL_KEY = 'SENTINEL-KEY-12345';

interface RecordedCall {
  url: string;
  body?: string;
}

const calls: RecordedCall[] = [];
const sleeps: number[] = [];

function fixtureJson(name: string): string {
  return fs.readFileSync(path.join(fixtureRoot, name), 'utf8');
}

function jsonResponse(status: number, body: string): Response {
  return new Response(body, { status, headers: { 'content-type': 'application/json' } });
}

function fixtureResponse(name: string, status = 200): Response {
  return jsonResponse(status, fixtureJson(name));
}

function psiFixture(_url: string): Response {
  return fixtureResponse('recorded-psi-200.json');
}

// Lab sampling serves one derived copy per call: distinct fetchTime stamps so
// every attempt counts, with per-call overrides for the value under test.
// Derived copies of the recorded PSI body, never new fixture files.
function psiVariant(
  index: number,
  mutate?: (lighthouseResult: Record<string, unknown>) => void
): Response {
  const parsed = JSON.parse(fixtureJson('recorded-psi-200.json')) as {
    lighthouseResult: Record<string, unknown>;
  };
  parsed.lighthouseResult['fetchTime'] = `2026-10-14T01:${String(index).padStart(2, '0')}:00.000Z`;
  mutate?.(parsed.lighthouseResult);
  return jsonResponse(200, JSON.stringify(parsed));
}

function setVariantLcp(lighthouseResult: Record<string, unknown>, value: number): void {
  const audits = lighthouseResult['audits'] as Record<string, Record<string, unknown>>;
  audits['largest-contentful-paint']!['numericValue'] = value;
}

function cruxFixture(_url: string, _body?: string): Response {
  return fixtureResponse('recorded-crux-200.json');
}

function installRuntime(
  handler: (url: string, body: string | undefined) => Response | Promise<Response> | Error,
  sleepImpl?: (ms: number) => Promise<void>
): void {
  setPagespeedRuntimeForTests({
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const body = typeof init?.body === 'string' ? init.body : undefined;
      calls.push({ url, body });
      const result = handler(url, body);
      if (result instanceof Error) throw result;
      return result;
    }) as typeof fetch,
    sleep: sleepImpl ?? (async (ms: number) => {
      sleeps.push(ms);
    }),
    now: () => new Date('2026-10-13T12:00:00Z')
  });
}

interface TrackedCall {
  api: 'psi' | 'crux';
  key: string;
  start: number;
  end: number;
}

interface TrackedRuntime {
  events: TrackedCall[];
  maxInFlight: () => number;
  sameUrlOverlap: () => boolean;
}

// installRuntime plus a logical clock: every API call is stamped start/end in
// event order, the count of target URLs with a PSI call in flight is tracked,
// and a start for a URL already in flight flags a same-URL overlap.
function installTrackedRuntime(
  handler: (url: string, body: string | undefined) => Response | Promise<Response> | Error
): TrackedRuntime {
  const events: TrackedCall[] = [];
  const inFlight = new Set<string>();
  let maxInFlightCount = 0;
  let overlap = false;
  let tick = 0;
  installRuntime(async (url, body) => {
    const isPsi = !url.includes('chromeuxreport');
    let key: string;
    if (isPsi) {
      key = new URL(url).searchParams.get('url') ?? '';
    } else {
      try {
        const parsed: unknown = JSON.parse(body ?? '{}');
        key =
          typeof parsed === 'object' && parsed !== null
            ? String((parsed as Record<string, unknown>)['url'] ?? (parsed as Record<string, unknown>)['origin'] ?? '')
            : '';
      } catch {
        key = '';
      }
    }
    const start = ++tick;
    if (isPsi) {
      overlap ||= inFlight.has(key);
      inFlight.add(key);
      maxInFlightCount = Math.max(maxInFlightCount, inFlight.size);
    }
    const finish = (): void => {
      if (isPsi) inFlight.delete(key);
      events.push({ api: isPsi ? 'psi' : 'crux', key, start, end: ++tick });
    };
    try {
      const result = await handler(url, body);
      finish();
      if (result instanceof Error) throw result;
      return result;
    } catch (error) {
      finish();
      throw error;
    }
  });
  return { events, maxInFlight: () => maxInFlightCount, sameUrlOverlap: () => overlap };
}

function defaultHandler(url: string, body?: string): Response {
  return url.includes('chromeuxreport') ? cruxFixture(url, body) : psiFixture(url);
}

function makeContext(overrides: Partial<IntegrationContext> = {}): IntegrationContext {
  return {
    integration: 'pagespeed',
    profile: 'local',
    args: { site: SITE, run: RUN_ID },
    artifactDir: path.join(repoRoot, '.temp', 'integrations', 'pagespeed'),
    apiKey: SENTINEL_KEY,
    apiKeyEnv: 'PAGESPEED_API_KEY',
    envValues: { PAGESPEED_API_KEY: SENTINEL_KEY },
    settings: {},
    missingCredentialEnv: null,
    config: {
      integration: 'pagespeed',
      status: 'active',
      profiles: {
        local: {
          credentials: { api_key_env: 'PAGESPEED_API_KEY' },
          env_file: '.env'
        }
      },
      commands: ['doctor', 'collect']
    },
    ...overrides
  };
}

function runDir(): string {
  return path.join(getSeoSiteArtifactRoot(SITE), 'crawls', RUN_ID);
}

function pagespeedPath(): string {
  return path.join(runDir(), 'pagespeed.json');
}

function seedRun(csv = 'internal_all.csv'): string {
  const dir = runDir();
  fs.mkdirSync(path.join(dir, 'raw'), { recursive: true });
  fs.copyFileSync(path.join(fixtureRoot, csv), path.join(dir, 'raw', 'internal_all.csv'));
  return dir;
}

const EXTRA_URLS = [
  'https://example.com/spa',
  'https://example.com/med',
  'https://example.com/dental',
  'https://example.com/estate'
];

// A seven-eligible-URL export derived in memory from the recorded one: four
// more text/html 200 rows copied from the /about row, inserted before the
// cross-origin row so the pool order is example.com/, /about, /spa, /med,
// /dental, /estate, sub.other.org/.
function seedRunWithExtraUrls(): string {
  const dir = runDir();
  fs.mkdirSync(path.join(dir, 'raw'), { recursive: true });
  const recorded = fs.readFileSync(path.join(fixtureRoot, 'internal_all.csv'), 'utf8');
  const rows = EXTRA_URLS.map((url) => `"${url}","text/html","200","OK","Extra"`);
  const derived = recorded.replace('"https://sub.other.org/"', rows.join('\n') + '\n"https://sub.other.org/"');
  fs.writeFileSync(path.join(dir, 'raw', 'internal_all.csv'), derived, 'utf8');
  return dir;
}

function readResult(): ReturnType<typeof parsePagespeedFile> {
  return parsePagespeedFile(fs.readFileSync(pagespeedPath(), 'utf8'));
}

function psiCalls(): RecordedCall[] {
  return calls.filter((call) => call.url.includes('pagespeedonline'));
}

function cruxCalls(): RecordedCall[] {
  return calls.filter((call) => call.url.includes('chromeuxreport'));
}

function cruxOriginCalls(): RecordedCall[] {
  return cruxCalls().filter((call) => call.body?.includes('"origin"'));
}

async function expectThrow(promise: Promise<unknown>, pattern: RegExp): Promise<string> {
  try {
    await promise;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    expect(message).toMatch(pattern);
    return message;
  }
  throw new Error('Expected the call to throw');
}

beforeEach(() => {
  fs.rmSync(getSeoSiteArtifactRoot(SITE), { recursive: true, force: true });
  calls.length = 0;
  sleeps.length = 0;
});

afterEach(() => {
  setPagespeedRuntimeForTests(null);
  fs.rmSync(getSeoSiteArtifactRoot(SITE), { recursive: true, force: true });
});

describe('pagespeed module shape', () => {
  test('exports exactly the declared commands with no write commands or auth stubs', () => {
    expect(Object.keys(pagespeed.commands).sort()).toEqual(['collect', 'doctor']);
    expect(pagespeed.writeCommands).toEqual([]);
    expect(pagespeed.buildExchangePayload).toBeUndefined();
    expect(pagespeed.artifactScopedCommands).toBeUndefined();
  });
});

describe('collect boundary validation', () => {
  test('throws naming the missing run folder', async () => {
    await expectThrow(collect(makeContext()), /crawls/);
    await expectThrow(collect(makeContext()), new RegExp(RUN_ID.replace(/-/g, '-')));
  });

  test('throws naming the missing internal_all.csv', async () => {
    fs.mkdirSync(runDir(), { recursive: true });
    await expectThrow(collect(makeContext()), /internal_all\.csv/);
  });

  test('throws on missing or empty --site and --run', async () => {
    seedRun();
    await expectThrow(collect(makeContext({ args: { run: RUN_ID } })), /--site/);
    await expectThrow(collect(makeContext({ args: { site: SITE } })), /--run/);
    await expectThrow(collect(makeContext({ args: { site: SITE, run: true } })), /--run/);
  });

  test('throws when internal_all.csv lacks the Content Type column', async () => {
    const dir = runDir();
    fs.mkdirSync(path.join(dir, 'raw'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'raw', 'internal_all.csv'),
      '"Address","Status Code"\n"https://example.com/","200"\n',
      'utf8'
    );
    await expectThrow(collect(makeContext()), /Content Type/);
  });

  test('throws when the key is absent', async () => {
    seedRun();
    await expectThrow(collect(makeContext({ apiKey: null })), /PAGESPEED_API_KEY|api.?key/i);
    expect(calls).toEqual([]);
  });
});

describe('collect eligibility and result file', () => {
  test('collects only text/html status-200 rows and writes every slot a named status', async () => {
    seedRun();
    installRuntime(defaultHandler);
    await collect(makeContext());

    const result = readResult();
    expect(result.run_id).toBe(RUN_ID);
    expect(result.urls.map((entry) => entry.url).sort()).toEqual([
      'https://example.com/',
      'https://example.com/about',
      'https://sub.other.org/'
    ]);
    for (const entry of result.urls) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        expect(entry.lab[strategy].status).toBe('measured');
        if (entry.lab[strategy].status === 'measured') {
          expect(typeof entry.lab[strategy].score).toBe('number');
          expect(entry.lab[strategy].metrics['largest-contentful-paint'].unit).toBe('millisecond');
        }
      }
      expect(['measured', 'no_data']).toContain(entry.field.PHONE.status);
      expect(['measured', 'no_data']).toContain(entry.field.DESKTOP.status);
    }
    expect(result.processed).toBe(true);
    expect(result.full_lab_coverage).toBe(true);
    expect(result.counts.lab.mobile).toEqual({ expected: 3, measured: 3 });
    expect(result.counts.lab.desktop).toEqual({ expected: 3, measured: 3 });
    expect(fs.readdirSync(runDir()).filter((name) => name.endsWith('.tmp'))).toEqual([]);
  });

  test('a 200 carrying runWarnings stays measured with the warnings kept', async () => {
    seedRun();
    installRuntime((url, body) =>
      url.includes('chromeuxreport') ? cruxFixture(url, body) : fixtureResponse('recorded-psi-404-warning.json')
    );
    await collect(makeContext());
    const result = readResult();
    expect(result.urls[0]!.lab.mobile.status).toBe('measured');
    if (result.urls[0]!.lab.mobile.status === 'measured') {
      expect(result.urls[0]!.lab.mobile.run_warnings.length).toBeGreaterThan(0);
    }
  });

  test('a lighthouse-domain 400 is page_error and never holds the step', async () => {
    seedRun();
    installRuntime((url, body) =>
      url.includes('chromeuxreport')
        ? cruxFixture(url, body)
        : fixtureResponse('recorded-psi-lighthouse-error.json', 400)
    );
    const output = await collect(makeContext());
    expect(output.ok).toBe(true);
    const result = readResult();
    expect(result.urls[0]!.lab.mobile.status).toBe('page_error');
    expect(result.full_lab_coverage).toBe(false);
    expect(result.processed).toBe(true);
  });
});

describe('internal_all parser ownership and eligibility', () => {
  test('parseInternalAllCsv is defined exactly once in seo-spider/shared.ts and pagespeed imports it', () => {
    // Criterion: only one internal_all parser exists in integrations/ after the
    // move. Scan every integration source file for a definition; the one live
    // home is the seo-spider shared module, pagespeed consuming the import.
    const integrationsRoot = path.join(repoRoot, 'integrations');
    const definitions: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === 'tests' || entry.name === 'node_modules') continue;
          walk(full);
          continue;
        }
        if (!entry.name.endsWith('.ts')) continue;
        const source = fs.readFileSync(full, 'utf8');
        if (/export function parseInternalAllCsv\b/.test(source)) {
          definitions.push(path.relative(integrationsRoot, full).replace(/\\/g, '/'));
        }
      }
    };
    walk(integrationsRoot);
    expect(definitions).toEqual(['seo-spider/shared.ts']);

    const pagespeedShared = fs.readFileSync(path.join(integrationsRoot, 'pagespeed', 'shared.ts'), 'utf8');
    const importMatch = pagespeedShared.match(/import\s*\{([^}]+)\}\s*from\s*['"]\.\.\/seo-spider\/shared['"]/);
    expect(importMatch, 'pagespeed/shared.ts imports from ../seo-spider/shared').not.toBeNull();
    expect(importMatch![1]).toContain('parseInternalAllCsv');
  });

  test('listEligibleUrls for the pagespeed export keeps exactly the text/html status-200 rows', async () => {
    // The eligibility list is derived from the recorded export input by a
    // naive quoted-field scan, independent of the product parser, so a parser
    // move that changes parsing shows here.
    const dir = seedRun();

    const expected: string[] = [];
    for (const line of fs.readFileSync(path.join(fixtureRoot, 'internal_all.csv'), 'utf8').split(/\r?\n/).slice(1)) {
      const match = line.match(/^"([^"]*)","([^"]*)","([^"]*)"/);
      if (!match) continue;
      const [, address, contentType, statusCode] = match;
      if (contentType!.toLowerCase().startsWith('text/html') && statusCode === '200') {
        expected.push(address!);
      }
    }
    expect(expected.length).toBeGreaterThan(0);

    const eligible = await listEligibleUrls(dir);
    expect(eligible.sort()).toEqual([...expected].sort());
  });
});

describe('field data and origin slots', () => {
  test('404 NOT_FOUND marks url and origin no_data; origin counted outside per-url counts', async () => {
    seedRun();
    installRuntime((url, body) =>
      url.includes('chromeuxreport') ? fixtureResponse('recorded-crux-404.json', 404) : psiFixture(url)
    );
    await collect(makeContext());
    const result = readResult();
    for (const entry of result.urls) {
      expect(entry.field.PHONE.status).toBe('no_data');
      expect(entry.field.DESKTOP.status).toBe('no_data');
    }
    expect(result.origin_field['https://example.com'].PHONE.status).toBe('no_data');
    expect(result.origin_field['https://sub.other.org'].PHONE.status).toBe('no_data');
    expect(result.counts.field.PHONE).toMatchObject({ expected: 3, measured: 0, no_data: 3 });
    expect(result.counts.origin_field.PHONE).toMatchObject({ expected: 2, measured: 0, no_data: 2 });
  });

  test('fetches one origin record per distinct origin per form factor', async () => {
    seedRun();
    installRuntime(defaultHandler);
    await collect(makeContext());
    expect(cruxOriginCalls()).toHaveLength(4);
    expect(cruxCalls()).toHaveLength(3 * 2 + 4);
    const result = readResult();
    expect(Object.keys(result.origin_field).sort()).toEqual(['https://example.com', 'https://sub.other.org']);
  });

  test('url without a record gets no_data while the origin stays measured', async () => {
    seedRun();
    installRuntime((url, body) => {
      if (url.includes('chromeuxreport')) {
        return body?.includes('"url"')
          ? fixtureResponse('recorded-crux-404.json', 404)
          : fixtureResponse('recorded-crux-200.json');
      }
      return psiFixture(url);
    });
    await collect(makeContext());
    const result = readResult();
    expect(result.urls[0]!.field.PHONE.status).toBe('no_data');
    const origin = result.origin_field['https://example.com'].PHONE;
    expect(origin.status).toBe('measured');
    if (origin.status === 'measured') {
      expect(origin.collection_period.firstDate?.year ?? origin.collection_period.lastDate?.year).toBeTruthy();
      expect(typeof origin.metrics.cumulative_layout_shift.p75).toBe('number');
    }
  });
});

describe('quota, retries and resume', () => {
  test('429 marks only that API\'s unfinished slots quota_exhausted; the other API continues; rerun retries only retried-class slots', async () => {
    seedRun();
    // hand-written 429 body — shape never observed live
    installRuntime((url, body) =>
      url.includes('chromeuxreport') ? cruxFixture(url, body) : fixtureResponse('handwritten-429.json', 429)
    );
    const output = await collect(makeContext());
    expect(output.ok).toBe(true);

    const first = readResult();
    for (const entry of first.urls) {
      expect(entry.lab.mobile.status).toBe('quota_exhausted');
      expect(entry.lab.desktop.status).toBe('quota_exhausted');
      expect(['measured', 'no_data']).toContain(entry.field.PHONE.status);
    }
    expect(first.processed).toBe(false);
    expect(first.full_lab_coverage).toBe(false);
    expect(JSON.stringify(output)).toContain('quota_exhausted');
    // Concurrent PSI calls and the CrUX pace (500 ms) interleave; every 429 call waits 10, 30 and 60 s once each.
    const retryWaits = sleeps.filter((ms) => ms !== 500);
    const waitCount = (ms: number): number => retryWaits.filter((wait) => wait === ms).length;
    expect([...new Set(retryWaits)]).toEqual([10_000, 30_000, 60_000]);
    expect(waitCount(10_000)).toBeGreaterThan(0);
    expect(waitCount(30_000)).toBe(waitCount(10_000));
    expect(waitCount(60_000)).toBe(waitCount(10_000));

    const psiAttempts = psiCalls().length;
    const cruxAttemptCount = cruxCalls().length;
    // A lab quota that stops every PSI call still lets the field pass run to
    // completion: all per-url and origin slots measured across both form factors.
    expect(cruxAttemptCount).toBe(10);
    for (const entry of first.urls) {
      expect(entry.field.PHONE.status).toBe('measured');
      expect(entry.field.DESKTOP.status).toBe('measured');
    }
    for (const slots of Object.values(first.origin_field)) {
      expect(slots.PHONE.status).toBe('measured');
      expect(slots.DESKTOP.status).toBe('measured');
    }
    calls.length = 0;
    sleeps.length = 0;

    let rerunIndex = 0;
    installRuntime((url, body) => {
      if (url.includes('chromeuxreport')) return cruxFixture(url, body);
      rerunIndex += 1;
      return psiVariant(rerunIndex);
    });
    await collect(makeContext());
    const second = readResult();
    expect(second.processed).toBe(true);
    expect(second.full_lab_coverage).toBe(true);
    expect(psiCalls().length).toBe(30);
    expect(cruxCalls()).toEqual([]);
    expect(psiAttempts).toBeGreaterThan(cruxAttemptCount * 0);
  });

  test('rerun never repeats a final slot and fills only retried-class ones', async () => {
    seedRun();
    installRuntime(defaultHandler);
    await collect(makeContext());
    const first = readResult();

    // Drop the sidecar to stand in for a run folder written before it existed:
    // measured slots stay final and retried-class slots are sampled from zero.
    fs.rmSync(path.join(runDir(), 'pagespeed-samples.json'));
    const seeded = { ...first, processed: false };
    seeded.urls[0]!.lab.desktop = { status: 'api_error', status_code: 500, reason: 'boom' };
    seeded.urls[1]!.field.PHONE = { status: 'pending' };
    fs.writeFileSync(pagespeedPath(), JSON.stringify(seeded), 'utf8');
    calls.length = 0;

    let index = 0;
    installRuntime((url, body) => {
      if (url.includes('chromeuxreport')) return cruxFixture(url, body);
      index += 1;
      return psiVariant(index);
    });
    await collect(makeContext());
    expect(psiCalls()).toHaveLength(5);
    expect(cruxCalls()).toHaveLength(1);
    const second = readResult();
    expect(second.urls[0]!.lab.desktop.status).toBe('measured');
    expect(second.urls[1]!.field.PHONE.status).not.toBe('pending');
  });
});

describe('lab sampling', () => {
  const LAB_URLS = ['https://example.com/', 'https://example.com/about', 'https://sub.other.org/'];
  const ALL_SLOTS: [string, Strategy][] = LAB_URLS.flatMap((url) =>
    (['mobile', 'desktop'] as Strategy[]).map((strategy) => [url, strategy] as [string, Strategy])
  );

  interface SampleAttempt {
    slot: LabSlot;
    fetch_time: string | null;
    counted: boolean;
  }
  interface SampleSlot {
    open: boolean;
    attempts: SampleAttempt[];
    spread: Record<string, { low: number; high: number }>;
  }

  const samplesPath = (): string => path.join(runDir(), 'pagespeed-samples.json');
  const readSamples = (): { lab: Record<string, Record<string, SampleSlot>> } =>
    JSON.parse(fs.readFileSync(samplesPath(), 'utf8'));
  const slotKey = (url: string, strategy: string): string => `${url}#${strategy}`;
  const slotCalls = (url: string, strategy: string): RecordedCall[] =>
    psiCalls().filter((call) => {
      const parsed = new URL(call.url);
      return parsed.searchParams.get('url') === url && parsed.searchParams.get('strategy') === strategy;
    });

  // Per-slot response queues keyed by url#strategy; an unexpected call throws.
  function queueHandler(queues: Record<string, (() => Response | Promise<Response>)[]>) {
    return async (url: string, body?: string): Promise<Response> => {
      if (url.includes('chromeuxreport')) return cruxFixture(url, body);
      const request = new URL(url);
      const key = slotKey(request.searchParams.get('url') ?? '', request.searchParams.get('strategy') ?? '');
      const queue = queues[key];
      if (queue === undefined || queue.length === 0) {
        throw new Error(`unexpected PSI call for ${key}`);
      }
      return queue.shift()!();
    };
  }

  // A counted sample: unique fetchTime, the given LCP, every lab metric
  // scaled from the LCP so spreads differ per metric, and a score and LCP
  // node label derived from it so the representative run is identifiable.
  const METRIC_SCALES: Record<string, number> = {
    'total-blocking-time': 0.1,
    'first-contentful-paint': 0.25,
    'speed-index': 0.6,
    'cumulative-layout-shift': 0.00001
  };
  function measuredCall(index: number, lcp: number): () => Response {
    return () =>
      psiVariant(index, (result) => {
        setVariantLcp(result, lcp);
        const categories = result['categories'] as Record<string, Record<string, unknown>>;
        categories['performance']!['score'] = Math.min(0.99, lcp / 10_000);
        const audits = result['audits'] as Record<string, {
          numericValue?: number;
          details?: { items?: { type?: string; nodeLabel?: string }[] } | null;
        }>;
        for (const [metricId, scale] of Object.entries(METRIC_SCALES)) {
          if (audits[metricId]) audits[metricId]!['numericValue'] = lcp * scale;
        }
        const node = audits['lcp-breakdown-insight']?.details?.items?.find((item) => item.type === 'node');
        if (node) node.nodeLabel = `variant-${lcp}`;
      });
  }

  function measuredQueues(lcps: number[], startIndex = 1): Record<string, (() => Response)[]> {
    const queues: Record<string, (() => Response)[]> = {};
    let index = startIndex;
    for (const [url, strategy] of ALL_SLOTS) {
      queues[slotKey(url, strategy)] = lcps.map((lcp) => measuredCall(index++, lcp));
    }
    return queues;
  }

  test('collects up to 5 samples per slot in rounds and writes the median-LCP sample', async () => {
    seedRun();
    // Per slot five counted samples whose LCP order is not monotonic: the
    // sorted median 5000 ms is the first call, so an unsorted pick lands on
    // the 7000 ms middle call and fails.
    installRuntime(queueHandler(measuredQueues([5000, 9000, 7000, 3000, 1000])));
    await collect(makeContext());

    const order = psiCalls().map((call) => {
      const request = new URL(call.url);
      return slotKey(request.searchParams.get('url')!, request.searchParams.get('strategy')!);
    });
    expect(order).toHaveLength(ALL_SLOTS.length * 5);
    const positions = new Map<string, number[]>();
    order.forEach((key, index) => {
      positions.set(key, [...(positions.get(key) ?? []), index]);
    });
    for (const [key, own] of positions) {
      expect(own).toHaveLength(5);
      for (const [, other] of positions) {
        for (let k = 0; k < 4; k += 1) {
          expect(own[k]!).toBeLessThan(other[k + 1]!);
        }
      }
    }

    const samples = readSamples();
    const result = readResult();
    for (const [url, strategy] of ALL_SLOTS) {
      const sampleSlot = samples.lab[url]![strategy]!;
      expect(sampleSlot.open).toBe(false);
      expect(sampleSlot.attempts).toHaveLength(5);
      expect(sampleSlot.attempts.every((attempt) => attempt.counted)).toBe(true);
      expect(Object.keys(sampleSlot.spread).sort()).toEqual([
        'cumulative-layout-shift',
        'first-contentful-paint',
        'largest-contentful-paint',
        'speed-index',
        'total-blocking-time'
      ]);
      // Every metric's spread comes from the counted attempts' own values,
      // not from one shared metric.
      for (const metricId of LAB_METRIC_IDS) {
        const countedValues = sampleSlot.attempts
          .filter((attempt) => attempt.counted)
          .map((attempt) => (attempt.slot.status === 'measured' ? attempt.slot.metrics[metricId]!.value : NaN));
        expect(sampleSlot.spread[metricId]).toEqual({
          low: Math.min(...countedValues),
          high: Math.max(...countedValues)
        });
      }
      expect(sampleSlot.spread['largest-contentful-paint']).toEqual({ low: 1000, high: 9000 });

      const entry = result.urls.find((candidate) => candidate.url === url)!;
      const lab = entry.lab[strategy];
      // The projection is the whole median-LCP attempt: metrics, fetch_time,
      // score, and the diagnosis derived from that variant.
      expect(lab).toEqual(sampleSlot.attempts[0]!.slot);
      expect(lab.status).toBe('measured');
      if (lab.status === 'measured') {
        expect(lab.metrics['largest-contentful-paint']!.value).toBe(5000);
      }
    }
    expect(result.processed).toBe(true);
    expect(result.full_lab_coverage).toBe(true);
    expect(fs.readdirSync(runDir()).filter((name) => name.endsWith('.tmp'))).toEqual([]);
  });

  test('runs URLs at the same time but never a URL\'s mobile and desktop calls together', async () => {
    seedRun();
    const queues = measuredQueues([1000, 1100, 1200, 1300, 1400]);
    const inFlight = new Set<string>();
    let maxInFlight = 0;
    let sameUrlOverlap = false;
    const serve = queueHandler(queues);
    installRuntime(async (url, body) => {
      if (url.includes('chromeuxreport')) return cruxFixture(url, body);
      const target = new URL(url).searchParams.get('url') ?? '';
      sameUrlOverlap ||= inFlight.has(target);
      inFlight.add(target);
      maxInFlight = Math.max(maxInFlight, inFlight.size);
      await new Promise((resolve) => setTimeout(resolve, 1));
      inFlight.delete(target);
      return serve(url, body);
    });
    await collect(makeContext());

    expect(maxInFlight).toBe(LAB_URLS.length);
    expect(sameUrlOverlap).toBe(false);
    expect(psiCalls()).toHaveLength(ALL_SLOTS.length * 5);
    expect(readResult().processed).toBe(true);
  });

  test('lab calls pool across at most six URLs at once, never overlapping one URL\'s two strategies', async () => {
    seedRunWithExtraUrls();
    const POOLED_URLS = ['https://example.com/', 'https://example.com/about', ...EXTRA_URLS, 'https://sub.other.org/'];
    const lcps = [1000, 1100, 1200, 1300, 1400];
    const queues: Record<string, (() => Response)[]> = {};
    let index = 1;
    for (const url of POOLED_URLS) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        queues[slotKey(url, strategy)] = lcps.map((lcp) => measuredCall(index++, lcp));
      }
    }
    const serve = queueHandler(queues);
    const tracked = installTrackedRuntime(async (url, body) => {
      if (url.includes('chromeuxreport')) return cruxFixture(url, body);
      const response = await serve(url, body);
      await new Promise((resolve) => setTimeout(resolve, 1));
      return response;
    });
    await collect(makeContext());

    // More than six URLs in the run: never more than six target URLs in
    // flight at once, and real parallelism rather than one URL at a time.
    expect(tracked.maxInFlight()).toBe(6);
    expect(tracked.sameUrlOverlap()).toBe(false);
    expect(psiCalls()).toHaveLength(70);

    const samples = parsePagespeedSamplesFile(fs.readFileSync(samplesPath(), 'utf8'));
    const result = readResult();
    for (const url of POOLED_URLS) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        const slot = samples.lab[url]![strategy]!;
        expect(slot.open).toBe(false);
        expect(slot.attempts).toHaveLength(5);
        expect(slot.attempts.every((attempt) => attempt.counted)).toBe(true);
        const entry = result.urls.find((candidate) => candidate.url === url)!;
        expect(entry.lab[strategy].status).toBe('measured');
      }
    }
    expect(result.processed).toBe(true);
  });

  test('the field pass starts before the lab pass ends and both passes land their shapes', async () => {
    seedRun();
    const tracked = installTrackedRuntime(queueHandler(measuredQueues([1000, 2000, 3000, 4000, 5000])));
    await collect(makeContext());

    const cruxEvents = tracked.events.filter((event) => event.api === 'crux');
    const psiEvents = tracked.events.filter((event) => event.api === 'psi');
    expect(cruxEvents.length).toBeGreaterThan(0);
    expect(psiEvents.length).toBeGreaterThan(0);
    expect(cruxEvents[0]!.start).toBeLessThan(Math.max(...psiEvents.map((event) => event.end)));

    const samples = parsePagespeedSamplesFile(fs.readFileSync(samplesPath(), 'utf8'));
    const result = readResult();
    for (const [url, strategy] of ALL_SLOTS) {
      const slot = samples.lab[url]![strategy]!;
      expect(slot.open).toBe(false);
      expect(slot.attempts).toHaveLength(5);
      expect(slot.attempts.every((attempt) => attempt.counted)).toBe(true);
    }
    for (const entry of result.urls) {
      expect(entry.lab.mobile.status).toBe('measured');
      expect(entry.lab.desktop.status).toBe('measured');
      expect(entry.field.PHONE.status).toBe('measured');
      expect(entry.field.DESKTOP.status).toBe('measured');
    }
    for (const slots of Object.values(result.origin_field)) {
      expect(slots.PHONE.status).toBe('measured');
      expect(slots.DESKTOP.status).toBe('measured');
    }
    expect(result.processed).toBe(true);
  });

  test('a lab quota lets in-flight calls finish, starts no new lab call and lets the field pass complete', async () => {
    seedRun();
    // url1's 429 responses resolve instantly, so its quota outcome is applied
    // inside the first microtask drain; url2 and url3's measured mobile
    // responses wait on a real timer, so their in-flight calls can only
    // finish after the quota stop. Any desktop start is an unexpected call.
    const quota = (): (() => Response)[] =>
      Array.from({ length: 4 }, () => () => fixtureResponse('handwritten-429.json', 429));
    const delayed = (produce: () => Response): (() => Promise<Response>) => () =>
      new Promise<Response>((resolve) => setTimeout(() => resolve(produce()), 25));
    const queues: Record<string, (() => Response | Promise<Response>)[]> = {
      [slotKey('https://example.com/', 'mobile')]: quota(),
      [slotKey('https://example.com/about', 'mobile')]: [delayed(measuredCall(1, 1000))],
      [slotKey('https://sub.other.org/', 'mobile')]: [delayed(measuredCall(2, 2000))]
    };
    installTrackedRuntime(queueHandler(queues));
    const output = await collect(makeContext());
    expect(output.ok).toBe(true);

    // The in-flight chains finished: url1 mobile retried its 429 to the end
    // (4 fetches), url2 and url3 mobile completed their one call each, and no
    // URL ever started its desktop slot after the quota stop.
    expect(psiCalls()).toHaveLength(6);
    for (const url of ['https://example.com/', 'https://example.com/about', 'https://sub.other.org/']) {
      expect(slotCalls(url, 'desktop')).toHaveLength(0);
    }

    const samples = parsePagespeedSamplesFile(fs.readFileSync(samplesPath(), 'utf8'));
    for (const url of ['https://example.com/about', 'https://sub.other.org/']) {
      const slot = samples.lab[url]!['mobile']!;
      expect(slot.open).toBe(true);
      expect(slot.attempts).toHaveLength(1);
      expect(slot.attempts[0]!.counted).toBe(true);
    }
    const first = readResult();
    expect(first.urls[0]!.lab.mobile.status).toBe('quota_exhausted');
    expect(first.urls[1]!.lab.mobile.status).toBe('measured');
    expect(first.urls[2]!.lab.mobile.status).toBe('measured');
    for (const entry of first.urls) {
      expect(entry.lab.desktop.status).toBe('quota_exhausted');
      expect(entry.field.PHONE.status).toBe('measured');
      expect(entry.field.DESKTOP.status).toBe('measured');
    }
    expect(cruxCalls()).toHaveLength(10);
  });

  test('a retry waiting when quota exhausts starts no new request and its slot stays resumable', async () => {
    seedRun();
    // url1 and url2 both open round 1 with instant 429s, so their first
    // responses resolve in fetch order and url1's 10 s wait is recorded
    // first. The second 10 s wait — url2's retry wait — is held on a gate,
    // letting url1 exhaust its whole ladder while url2 sleeps. The final
    // 429 opens the gate after its body is handled, independent of startup time.
    const { promise: quotaHandled, resolve: releaseQuota } = Promise.withResolvers<void>();
    let tensSeen = 0;
    const sleepImpl = async (ms: number): Promise<void> => {
      if (ms === 10_000) {
        tensSeen += 1;
        if (tensSeen === 2) await quotaHandled;
      }
    };
    const quota = (): Response => fixtureResponse('handwritten-429.json', 429);
    const lastQuota = (): Response => {
      const response = quota();
      const readBody = response.text.bind(response);
      response.text = async (): Promise<string> => {
        const body = await readBody();
        setImmediate(releaseQuota);
        return body;
      };
      return response;
    };
    const queues: Record<string, (() => Response | Promise<Response>)[]> = {
      [slotKey('https://example.com/', 'mobile')]: [quota, quota, quota, lastQuota],
      [slotKey('https://example.com/about', 'mobile')]: [quota, measuredCall(1, 1000)],
      [slotKey('https://sub.other.org/', 'mobile')]: [
        async () => {
          await quotaHandled;
          return measuredCall(2, 2000)();
        }
      ]
    };
    installRuntime(queueHandler(queues), sleepImpl);
    const output = await collect(makeContext());
    expect(output.ok).toBe(true);

    // url1 exhausted its ladder in 4 fetches; url3's in-flight mobile
    // finished; url2 never sent its waiting retry, so it ends at one fetch
    // and its mobile slot stays untouched by any attempt.
    expect(slotCalls('https://example.com/', 'mobile')).toHaveLength(4);
    expect(slotCalls('https://example.com/about', 'mobile')).toHaveLength(1);
    expect(slotCalls('https://example.com/about', 'desktop')).toHaveLength(0);
    expect(slotCalls('https://sub.other.org/', 'mobile')).toHaveLength(1);
    expect(psiCalls()).toHaveLength(6);

    const samples = parsePagespeedSamplesFile(fs.readFileSync(samplesPath(), 'utf8'));
    expect(samples.lab['https://example.com/about']?.['mobile']).toBeUndefined();
    expect(samples.lab['https://sub.other.org/']!['mobile']!.attempts).toHaveLength(1);
    const first = readResult();
    expect(first.urls[1]!.lab.mobile.status).toBe('quota_exhausted');
    expect(first.urls[2]!.lab.mobile.status).toBe('measured');
    for (const entry of first.urls) {
      expect(entry.field.PHONE.status).toBe('measured');
      expect(entry.field.DESKTOP.status).toBe('measured');
    }
    expect(cruxCalls()).toHaveLength(10);

    // The skipped slot is resumable: the rerun samples it from zero, and the
    // already-sampled url3 mobile takes only its remaining attempts.
    calls.length = 0;
    installRuntime(
      queueHandler({
        [slotKey('https://example.com/', 'mobile')]: [3, 4, 5, 6, 7].map((n) => measuredCall(n, n * 500)),
        [slotKey('https://example.com/', 'desktop')]: [8, 9, 10, 11, 12].map((n) => measuredCall(n, n * 500)),
        [slotKey('https://example.com/about', 'mobile')]: [13, 14, 15, 16, 17].map((n) => measuredCall(n, n * 500)),
        [slotKey('https://example.com/about', 'desktop')]: [18, 19, 20, 21, 22].map((n) => measuredCall(n, n * 500)),
        [slotKey('https://sub.other.org/', 'mobile')]: [23, 24, 25, 26].map((n) => measuredCall(n, n * 500)),
        [slotKey('https://sub.other.org/', 'desktop')]: [27, 28, 29, 30, 31].map((n) => measuredCall(n, n * 500))
      })
    );
    await collect(makeContext());
    expect(slotCalls('https://example.com/about', 'mobile')).toHaveLength(5);
    expect(slotCalls('https://example.com/about', 'desktop')).toHaveLength(5);
    expect(slotCalls('https://sub.other.org/', 'mobile')).toHaveLength(4);
    const secondSamples = parsePagespeedSamplesFile(fs.readFileSync(samplesPath(), 'utf8'));
    expect(secondSamples.lab['https://example.com/about']!['mobile']!.attempts).toHaveLength(5);
    expect(secondSamples.lab['https://example.com/about']!['mobile']!.open).toBe(false);
    const second = readResult();
    expect(second.urls[1]!.lab.mobile.status).toBe('measured');
    expect(second.processed).toBe(true);
    expect(cruxCalls()).toHaveLength(0);
  });

  test('a retry resuming in the quota-classification turn starts no new request', async () => {
    seedRun();
    // url1's terminal 429 body read and url2's retry wait are each held on a
    // test promise. When both are pending the test resolves the body first,
    // then the retry gate, in one synchronous pair: url1's classification
    // continuation runs first and url2's retry wakes inside the same
    // microtask turn, in the window before the worker continuation could
    // publish the stop the old way.
    const terminalText = Promise.withResolvers<string>();
    const terminalRead = Promise.withResolvers<void>();
    const retryGate = Promise.withResolvers<void>();
    const retrySleeping = Promise.withResolvers<void>();
    const terminal429 = (): Response => {
      const response = fixtureResponse('handwritten-429.json', 429);
      response.text = () => {
        terminalRead.resolve();
        return terminalText.promise;
      };
      return response;
    };
    const queue429 = (): Response => fixtureResponse('handwritten-429.json', 429);
    let tensSeen = 0;
    const gatedSleep = async (ms: number): Promise<void> => {
      if (ms !== 10_000) return;
      tensSeen += 1;
      if (tensSeen === 2) {
        retrySleeping.resolve();
        await retryGate.promise;
      }
    };
    const queues: Record<string, (() => Response | Promise<Response>)[]> = {
      [slotKey('https://example.com/', 'mobile')]: [queue429, queue429, queue429, terminal429],
      [slotKey('https://example.com/about', 'mobile')]: [
        () => fixtureResponse('handwritten-429.json', 429),
        measuredCall(1, 1000)
      ],
      [slotKey('https://sub.other.org/', 'mobile')]: [measuredCall(2, 2000)],
      [slotKey('https://sub.other.org/', 'desktop')]: [measuredCall(3, 3000)]
    };
    installRuntime(queueHandler(queues), gatedSleep);
    const run = collect(makeContext());
    await Promise.all([terminalRead.promise, retrySleeping.promise]);
    terminalText.resolve(fixtureJson('handwritten-429.json'));
    retryGate.resolve();
    const output = await run;
    expect(output.ok).toBe(true);

    // url1 exhausted its ladder in 4 fetches. url3's instant mobile finished
    // inside the held window, so its desktop first fetch was legitimately in
    // flight when the stop landed and finishes too — but no retry of it fires.
    // url2's retry woke after the terminal classification yet made no second
    // request, so its slot carries no attempt and stays resumable.
    expect(slotCalls('https://example.com/', 'mobile')).toHaveLength(4);
    expect(slotCalls('https://example.com/about', 'mobile')).toHaveLength(1);
    expect(slotCalls('https://example.com/about', 'desktop')).toHaveLength(0);
    expect(slotCalls('https://sub.other.org/', 'mobile')).toHaveLength(1);
    expect(slotCalls('https://sub.other.org/', 'desktop')).toHaveLength(1);
    expect(psiCalls()).toHaveLength(7);

    const samples = parsePagespeedSamplesFile(fs.readFileSync(samplesPath(), 'utf8'));
    expect(samples.lab['https://example.com/about']?.['mobile']).toBeUndefined();
    expect(samples.lab['https://sub.other.org/']!['mobile']!.attempts).toHaveLength(1);
    expect(samples.lab['https://sub.other.org/']!['desktop']!.attempts).toHaveLength(1);
    const first = readResult();
    expect(first.urls[1]!.lab.mobile.status).toBe('quota_exhausted');
    expect(first.urls[2]!.lab.mobile.status).toBe('measured');
    for (const entry of first.urls) {
      expect(entry.field.PHONE.status).toBe('measured');
      expect(entry.field.DESKTOP.status).toBe('measured');
    }
    expect(cruxCalls()).toHaveLength(10);
  });

  test('a lab hold starts no new URL, fails the collect after both passes settle and writes nothing after return', async () => {
    seedRunWithExtraUrls();
    // The six pool positions start before the first response resolves, so the
    // in-flight URLs are positions 1-6 of the pool; each finishes its current
    // round (mobile then desktop) while no position 7 and no second round
    // ever starts after the hold.
    const inFlightUrls = ['https://example.com/about', ...EXTRA_URLS];
    const neverCalledUrls = ['https://sub.other.org/'];
    const queues: Record<string, (() => Response)[]> = {};
    queues[slotKey('https://example.com/', 'mobile')] = [
      () => fixtureResponse('recorded-invalid-key-psi.json', 400)
    ];
    let index = 1;
    for (const url of [...inFlightUrls, ...neverCalledUrls]) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        queues[slotKey(url, strategy)] = Array.from({ length: 5 }, () => measuredCall(index++, index * 500));
      }
    }
    installTrackedRuntime(queueHandler(queues));
    await expectThrow(collect(makeContext()), /API_KEY_INVALID/);

    // The holding URL made its single mobile call and nothing after; every
    // in-flight URL completed exactly its first round, and the pool's seventh
    // position was never called at all.
    expect(slotCalls('https://example.com/', 'mobile')).toHaveLength(1);
    expect(slotCalls('https://example.com/', 'desktop')).toHaveLength(0);
    for (const url of inFlightUrls) {
      expect(slotCalls(url, 'mobile')).toHaveLength(1);
      expect(slotCalls(url, 'desktop')).toHaveLength(1);
    }
    for (const url of neverCalledUrls) {
      expect(slotCalls(url, 'mobile')).toHaveLength(0);
      expect(slotCalls(url, 'desktop')).toHaveLength(0);
    }
    expect(psiCalls()).toHaveLength(11);

    // The collect failed only after both passes settled: the field pass ran
    // to completion and its results are in the final file, and nothing is
    // written after the collect returns.
    expect(cruxCalls()).toHaveLength(18);
    const bytesAtThrow = fs.readFileSync(pagespeedPath(), 'utf8');
    const sampleBytesAtThrow = fs.readFileSync(samplesPath(), 'utf8');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fs.readFileSync(pagespeedPath(), 'utf8')).toBe(bytesAtThrow);
    expect(fs.readFileSync(samplesPath(), 'utf8')).toBe(sampleBytesAtThrow);

    const result = parsePagespeedFile(bytesAtThrow);
    for (const entry of result.urls) {
      expect(entry.field.PHONE.status).toBe('measured');
      expect(entry.field.DESKTOP.status).toBe('measured');
    }
    expect(result.processed).toBe(false);
  });

  test('a field hold lets the lab pass complete, then fails the collect', async () => {
    seedRun();
    const serve = queueHandler(measuredQueues([1000, 2000, 3000, 4000, 5000]));
    let cruxSeen = 0;
    installTrackedRuntime((url, body) => {
      if (url.includes('chromeuxreport')) {
        cruxSeen += 1;
        return cruxSeen === 1 ? fixtureResponse('recorded-invalid-key-crux.json', 400) : cruxFixture(url, body);
      }
      return serve(url, body);
    });
    await expectThrow(collect(makeContext()), /API_KEY_INVALID/);

    // The field pass died on its first call; the lab pass still ran every
    // slot to its five samples before the collect failed.
    expect(cruxCalls()).toHaveLength(1);
    expect(psiCalls()).toHaveLength(30);
    const samples = parsePagespeedSamplesFile(fs.readFileSync(samplesPath(), 'utf8'));
    const result = readResult();
    for (const [url, strategy] of ALL_SLOTS) {
      const slot = samples.lab[url]![strategy]!;
      expect(slot.open).toBe(false);
      expect(slot.attempts).toHaveLength(5);
    }
    for (const entry of result.urls) {
      expect(entry.lab.mobile.status).toBe('measured');
      expect(entry.lab.desktop.status).toBe('measured');
      expect(entry.field.PHONE.status).not.toBe('measured');
    }
    expect(result.processed).toBe(false);
  });

  test('a repeated fetchTime is an uncounted duplicate and two extras close the slot', async () => {
    seedRun();
    const queues = measuredQueues([6000, 5000, 4000, 3000, 2000]);
    queues[slotKey('https://example.com/', 'mobile')] = [
      measuredCall(1, 1000),
      () => psiVariant(1, (result) => setVariantLcp(result, 9000)),
      measuredCall(2, 2000),
      () => psiVariant(1, (result) => setVariantLcp(result, 8000)),
      measuredCall(4, 4000)
    ];
    queues[slotKey('https://example.com/', 'desktop')] = [
      measuredCall(10, 1000),
      () => psiVariant(10),
      () => psiVariant(10)
    ];
    queues[slotKey('https://example.com/about', 'mobile')] = [11, 12, 13, 14, 15].map(
      (index) => () =>
        psiVariant(index, (result) => {
          delete result['fetchTime'];
          setVariantLcp(result, index * 100);
        })
    );
    installRuntime(queueHandler(queues));
    await collect(makeContext());

    // url1 mobile closes on its 2nd duplicate extra after 4 calls, before the
    // 5th variant is ever served; url1 desktop closes after 3 calls the same
    // way. The other four slots take 5 calls each.
    expect(psiCalls()).toHaveLength(4 + 3 + 5 + 5 + 5 + 5);

    const samples = readSamples();
    const mobile = samples.lab['https://example.com/']!['mobile']!;
    expect(mobile.open).toBe(false);
    expect(mobile.attempts.map((attempt) => attempt.counted)).toEqual([true, false, true, false]);
    expect(mobile.attempts[1]!.fetch_time).toBe(mobile.attempts[0]!.fetch_time);
    expect(mobile.attempts[3]!.fetch_time).toBe(mobile.attempts[0]!.fetch_time);
    // Only counted samples feed the spread: 1000 and 2000 ms, never the
    // 9000/8000 ms duplicate values.
    expect(mobile.spread['largest-contentful-paint']).toEqual({ low: 1000, high: 2000 });

    const desktop = samples.lab['https://example.com/']!['desktop']!;
    expect(desktop.open).toBe(false);
    expect(desktop.attempts.map((attempt) => attempt.counted)).toEqual([true, false, false]);
    expect(desktop.spread['largest-contentful-paint']).toEqual({ low: 1000, high: 1000 });

    const noFetchTime = samples.lab['https://example.com/about']!['mobile']!;
    expect(noFetchTime.attempts).toHaveLength(5);
    expect(noFetchTime.attempts.every((attempt) => attempt.counted && attempt.fetch_time === null)).toBe(true);

    const result = readResult();
    expect(result.urls[1]!.lab.mobile.status).toBe('measured');
    expect(result.urls[0]!.lab.desktop.status).toBe('measured');
  });

  test('one duplicate leaves room for five regular attempts', async () => {
    seedRun();
    const url = LAB_URLS[0]!;
    const queues = measuredQueues([6000, 5000, 4000, 3000, 2000]);
    queues[slotKey(url, 'mobile')] = [
      measuredCall(1, 1000),
      measuredCall(1, 1000),
      measuredCall(2, 2000),
      measuredCall(3, 3000),
      measuredCall(4, 4000),
      measuredCall(5, 5000)
    ];
    installRuntime(queueHandler(queues));
    await collect(makeContext());

    expect(slotCalls(url, 'mobile')).toHaveLength(6);
    const sampled = readSamples().lab[url]!['mobile']!;
    expect(sampled.attempts.map((attempt) => attempt.counted)).toEqual([true, false, true, true, true, true]);
    expect(sampled.open).toBe(false);
  });

  test('page_error attempts count while api_error and retried calls are not attempts', async () => {
    seedRun();
    const queues = measuredQueues([6000, 5000, 4000, 3000, 2000]);
    // api_error keeps today's handling: it is not an attempt and ends the
    // slot's part in this run (its 4 fetch calls are the internal retry
    // budget), staying retriable for a rerun.
    queues[slotKey('https://example.com/', 'mobile')] = [
      ...Array.from({ length: 4 }, () => () => fixtureResponse('handwritten-5xx.json', 500)),
      measuredCall(1, 1000),
      measuredCall(2, 2000),
      measuredCall(3, 3000),
      measuredCall(4, 4000),
      measuredCall(5, 5000)
    ];
    queues[slotKey('https://example.com/about', 'mobile')] = Array.from(
      { length: 5 },
      () => () => fixtureResponse('recorded-psi-lighthouse-error.json', 400)
    );
    queues[slotKey('https://sub.other.org/', 'mobile')] = [
      measuredCall(6, 1000),
      measuredCall(7, 2000),
      ...Array.from({ length: 4 }, () => () => fixtureResponse('handwritten-5xx.json', 500))
    ];
    installRuntime(queueHandler(queues));
    await collect(makeContext());

    const samples = readSamples();
    // url1 mobile recorded nothing: api_error is never an attempt.
    expect(samples.lab['https://example.com/']?.['mobile']).toBeUndefined();

    const pageError = samples.lab['https://example.com/about']!['mobile']!;
    expect(pageError.attempts).toHaveLength(5);
    expect(pageError.attempts.every((attempt) => attempt.slot.status === 'page_error' && !attempt.counted)).toBe(true);
    expect(pageError.open).toBe(false);

    const apiError = samples.lab['https://sub.other.org/']!['mobile']!;
    expect(apiError.attempts).toHaveLength(2);
    expect(apiError.open).toBe(true);

    const result = readResult();
    expect(result.urls[0]!.lab.mobile.status).toBe('api_error');
    expect(result.urls[1]!.lab.mobile.status).toBe('page_error');
    expect(result.urls[2]!.lab.mobile.status).toBe('api_error');
    expect(result.processed).toBe(false);

    calls.length = 0;
    installRuntime(
      queueHandler({
        [slotKey('https://example.com/', 'mobile')]: [10, 11, 12, 13, 14].map((n) => measuredCall(n, n * 500)),
        [slotKey('https://sub.other.org/', 'mobile')]: [
          measuredCall(20, 3000),
          measuredCall(21, 4000),
          measuredCall(22, 5000)
        ]
      })
    );
    await collect(makeContext());
    // url1 mobile resamples from zero (its api_error kept RETRIED_STATUSES),
    // url3 mobile takes only its remaining 3 attempts, the closed page_error
    // slot is never called again.
    expect(slotCalls('https://example.com/', 'mobile')).toHaveLength(5);
    expect(slotCalls('https://example.com/about', 'mobile')).toHaveLength(0);
    expect(slotCalls('https://sub.other.org/', 'mobile')).toHaveLength(3);
    const second = readResult();
    expect(second.urls[0]!.lab.mobile.status).toBe('measured');
    expect(second.urls[1]!.lab.mobile.status).toBe('page_error');
    expect(second.urls[2]!.lab.mobile.status).toBe('measured');
    expect(second.processed).toBe(true);
  });

  test('a quota stop restores a sample displaced by an earlier API error', async () => {
    seedRun();
    const url = LAB_URLS[0]!;
    const queues = measuredQueues([6000]);
    queues[slotKey(url, 'mobile')] = [
      measuredCall(1, 1000),
      ...Array.from({ length: 4 }, () => () => fixtureResponse('handwritten-5xx.json', 500))
    ];
    queues[slotKey(url, 'desktop')] = [
      measuredCall(2, 2000),
      ...Array.from({ length: 4 }, () => () => fixtureResponse('handwritten-429.json', 429))
    ];
    installRuntime(queueHandler(queues));
    await collect(makeContext());

    expect(slotCalls(url, 'mobile')).toHaveLength(5);
    expect(slotCalls(url, 'desktop')).toHaveLength(5);
    const sampled = readSamples().lab[url]!['mobile']!;
    expect(sampled.open).toBe(true);
    expect(sampled.attempts).toHaveLength(1);
    const result = readResult();
    expect(result.urls[0]!.lab.mobile).toEqual(sampled.attempts[0]!.slot);
    expect(result.processed).toBe(false);
  });

  test('a quota stop keeps counted samples measured and a rerun completes only remaining attempts', async () => {
    seedRun();
    // Quota hits url2 and url3 mobile in round 1 while url1 runs alongside:
    // url1's two slots keep their counted sample measured and open, and the
    // quota-stopped slots are marked quota_exhausted with no sidecar entry.
    // The 429s answer after a short delay so url1's chain always finishes first.
    const quota = (): (() => Promise<Response>)[] =>
      Array.from({ length: 4 }, () => () =>
        new Promise<Response>((resolve) => setTimeout(() => resolve(fixtureResponse('handwritten-429.json', 429)), 5))
      );
    const queues: Record<string, (() => Response | Promise<Response>)[]> = {
      [slotKey('https://example.com/', 'mobile')]: [measuredCall(1, 1000)],
      [slotKey('https://example.com/', 'desktop')]: [measuredCall(2, 2000)],
      [slotKey('https://example.com/about', 'mobile')]: quota(),
      [slotKey('https://sub.other.org/', 'mobile')]: quota()
    };
    installRuntime(queueHandler(queues));
    await collect(makeContext());

    const first = readResult();
    expect(first.urls[0]!.lab.mobile.status).toBe('measured');
    expect(first.urls[0]!.lab.desktop.status).toBe('measured');
    for (const entry of first.urls.slice(1)) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        expect(entry.lab[strategy].status).toBe('quota_exhausted');
      }
    }
    expect(first.processed).toBe(false);

    // No call starts after the quota stop: the stopped URLs never reach desktop.
    expect(slotCalls('https://example.com/about', 'desktop')).toHaveLength(0);
    expect(slotCalls('https://sub.other.org/', 'desktop')).toHaveLength(0);

    const firstSamples = readSamples();
    expect(firstSamples.lab['https://example.com/']!['mobile']!.open).toBe(true);
    expect(firstSamples.lab['https://example.com/']!['mobile']!.attempts).toHaveLength(1);
    expect(firstSamples.lab['https://example.com/about']?.['mobile']).toBeUndefined();
    expect(firstSamples.lab['https://sub.other.org/']?.['mobile']).toBeUndefined();

    calls.length = 0;
    installRuntime(
      queueHandler({
        [slotKey('https://example.com/', 'mobile')]: [5, 6, 7, 8].map((n) => measuredCall(n, n * 1000)),
        [slotKey('https://example.com/', 'desktop')]: [9, 10, 11, 12].map((n) => measuredCall(n, n * 1000)),
        [slotKey('https://example.com/about', 'mobile')]: [13, 14, 15, 16, 17].map((n) => measuredCall(n, n * 1000)),
        [slotKey('https://example.com/about', 'desktop')]: [18, 19, 20, 21, 22].map((n) => measuredCall(n, n * 1000)),
        [slotKey('https://sub.other.org/', 'mobile')]: [23, 24, 25, 26, 27].map((n) => measuredCall(n, n * 1000)),
        [slotKey('https://sub.other.org/', 'desktop')]: [28, 29, 30, 31, 32].map((n) => measuredCall(n, n * 1000))
      })
    );
    await collect(makeContext());

    // url1's open slots take only their 4 remaining attempts; the untouched
    // slots take all 5.
    expect(slotCalls('https://example.com/', 'mobile')).toHaveLength(4);
    expect(slotCalls('https://example.com/', 'desktop')).toHaveLength(4);
    for (const [url, strategy] of ALL_SLOTS.slice(2)) {
      expect(slotCalls(url, strategy)).toHaveLength(5);
    }
    const second = readResult();
    for (const entry of second.urls) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        expect(entry.lab[strategy].status).toBe('measured');
      }
    }
    expect(second.processed).toBe(true);
    expect(second.full_lab_coverage).toBe(true);

    const secondSamples = readSamples();
    expect(secondSamples.lab['https://example.com/']!['mobile']!.attempts).toHaveLength(5);
    expect(secondSamples.lab['https://example.com/']!['mobile']!.open).toBe(false);
  });

  test('a failed sidecar rename leaves the lab slot eligible on rerun', async () => {
    seedRun();
    installRuntime((): Response => {
      fs.mkdirSync(samplesPath());
      return measuredCall(1, 1000)();
    });
    await expectThrow(collect(makeContext()), /EISDIR|ENOTDIR/);

    expect(readResult().urls[0]!.lab.mobile).toEqual({ status: 'pending' });
    fs.rmdirSync(samplesPath());
    calls.length = 0;
    installRuntime(queueHandler(measuredQueues([1000, 2000, 3000, 4000, 5000])));
    await collect(makeContext());

    const url = LAB_URLS[0]!;
    expect(slotCalls(url, 'mobile')).toHaveLength(5);
    expect(readSamples().lab[url]!['mobile']!.attempts).toHaveLength(5);
  });

  test('a slot closed at its attempt bound makes no calls when quota stops the same round', async () => {
    seedRun();
    // url1 mobile closes on its 5th counted attempt in round 5 while url1
    // desktop hits quota on its 5th call. The four later slots keep their
    // earlier rounds' samples measured and open.
    const quota = (): (() => Response)[] =>
      Array.from({ length: 4 }, () => () => fixtureResponse('handwritten-429.json', 429));
    const queues: Record<string, (() => Response)[]> = {
      [slotKey('https://example.com/', 'mobile')]: [1, 2, 3, 4, 5].map((n) => measuredCall(n, n * 1000)),
      [slotKey('https://example.com/', 'desktop')]: [
        measuredCall(6, 1000),
        measuredCall(7, 2000),
        measuredCall(8, 3000),
        measuredCall(9, 4000),
        ...quota()
      ],
      [slotKey('https://example.com/about', 'mobile')]: [11, 12, 13, 14].map((n) => measuredCall(n, n * 1000)),
      [slotKey('https://example.com/about', 'desktop')]: [16, 17, 18, 19].map((n) => measuredCall(n, n * 1000)),
      [slotKey('https://sub.other.org/', 'mobile')]: [21, 22, 23, 24].map((n) => measuredCall(n, n * 1000)),
      [slotKey('https://sub.other.org/', 'desktop')]: [26, 27, 28, 29].map((n) => measuredCall(n, n * 1000))
    };
    installRuntime(queueHandler(queues));
    await collect(makeContext());

    const firstSamples = readSamples();
    expect(firstSamples.lab['https://example.com/']!['mobile']!.open).toBe(false);
    expect(firstSamples.lab['https://example.com/']!['mobile']!.attempts).toHaveLength(5);
    expect(firstSamples.lab['https://example.com/']!['desktop']!.open).toBe(true);
    expect(firstSamples.lab['https://example.com/']!['desktop']!.attempts).toHaveLength(4);
    const first = readResult();
    for (const entry of first.urls) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        expect(entry.lab[strategy].status).toBe('measured');
      }
    }
    expect(first.processed).toBe(false);

    calls.length = 0;
    installRuntime(
      queueHandler({
        [slotKey('https://example.com/', 'desktop')]: [measuredCall(30, 5000)],
        [slotKey('https://example.com/about', 'mobile')]: [measuredCall(15, 5000)],
        [slotKey('https://example.com/about', 'desktop')]: [measuredCall(20, 5000)],
        [slotKey('https://sub.other.org/', 'mobile')]: [measuredCall(25, 5000)],
        [slotKey('https://sub.other.org/', 'desktop')]: [measuredCall(31, 5000)]
      })
    );
    await collect(makeContext());

    expect(slotCalls('https://example.com/', 'mobile')).toHaveLength(0);
    for (const [url, strategy] of ALL_SLOTS.slice(1)) {
      expect(slotCalls(url, strategy)).toHaveLength(1);
    }
    const second = readResult();
    for (const entry of second.urls) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        expect(entry.lab[strategy].status).toBe('measured');
      }
    }
    expect(second.processed).toBe(true);
    expect(second.full_lab_coverage).toBe(true);
  });

  test('a stale pagespeed.json rebuilds lab slots from the sidecar with no PSI call', async () => {
    seedRun();
    installRuntime(queueHandler(measuredQueues([5000, 4000, 3000, 2000, 1000])));
    await collect(makeContext());
    const firstLab = readResult().urls.map((entry) => ({ url: entry.url, mobile: entry.lab.mobile }));

    // Stand in for a stop between the two writes: the sidecar recorded the
    // attempts but pagespeed.json still shows pending lab slots.
    const stale = JSON.parse(fs.readFileSync(pagespeedPath(), 'utf8')) as {
      urls: { lab: Record<string, unknown> }[];
    };
    for (const entry of stale.urls) {
      entry.lab['mobile'] = { status: 'pending' };
      entry.lab['desktop'] = { status: 'pending' };
    }
    fs.writeFileSync(pagespeedPath(), JSON.stringify(stale), 'utf8');

    calls.length = 0;
    installRuntime(defaultHandler);
    await collect(makeContext());
    expect(psiCalls()).toHaveLength(0);

    const rebuilt = readResult();
    for (const entry of rebuilt.urls) {
      expect(entry.lab.mobile.status).toBe('measured');
      expect(entry.lab.desktop.status).toBe('measured');
    }
    expect(rebuilt.processed).toBe(true);
    expect(rebuilt.urls[0]!.lab.mobile).toEqual(firstLab[0]!.mobile);
  });

  test('a stop between the sidecar rename and the file write still resumes from the sidecar', async () => {
    seedRun();
    // On url1 mobile's 5th call the next pagespeed.json write is broken: the
    // sidecar commits 5 attempts but the run folder's lab slot keeps the
    // pre-call projection (4 attempts, median 2000 ms).
    const queues = measuredQueues([9000, 8000, 7000, 6000, 4000]);
    queues[slotKey('https://example.com/', 'mobile')] = [
      measuredCall(40, 1000),
      measuredCall(41, 2000),
      measuredCall(42, 3000),
      measuredCall(43, 4000),
      () => {
        fs.mkdirSync(`${pagespeedPath()}.tmp`);
        return measuredCall(44, 5000)();
      }
    ];
    installRuntime(queueHandler(queues));
    await expectThrow(collect(makeContext()), /EISDIR|ENOTDIR/);

    const afterStop = readResult();
    expect(afterStop.urls[0]!.lab.mobile.status).toBe('measured');
    if (afterStop.urls[0]!.lab.mobile.status === 'measured') {
      expect(afterStop.urls[0]!.lab.mobile.metrics['largest-contentful-paint']!.value).toBe(2000);
    }
    const stoppedSamples = readSamples();
    expect(stoppedSamples.lab['https://example.com/']!['mobile']!.attempts).toHaveLength(5);
    expect(stoppedSamples.lab['https://example.com/']!['mobile']!.open).toBe(false);

    fs.rmdirSync(`${pagespeedPath()}.tmp`);
    calls.length = 0;
    installRuntime(defaultHandler);
    await collect(makeContext());
    // The recovered slot never re-calls: the throw also stopped url1 desktop
    // one attempt short, so the rerun takes only its single remaining call.
    expect(slotCalls('https://example.com/', 'mobile')).toHaveLength(0);
    expect(slotCalls('https://example.com/', 'desktop')).toHaveLength(1);

    const rebuilt = readResult();
    expect(rebuilt.urls[0]!.lab.mobile.status).toBe('measured');
    if (rebuilt.urls[0]!.lab.mobile.status === 'measured') {
      expect(rebuilt.urls[0]!.lab.mobile.metrics['largest-contentful-paint']!.value).toBe(3000);
    }
    expect(rebuilt.processed).toBe(true);
  });

  test('the new collect output parses and ranks to the same shape', async () => {
    seedRun();
    installRuntime(queueHandler(measuredQueues([1000, 2000, 3000, 4000, 5000])));
    await collect(makeContext());
    readResult();

    rankPagespeed(runDir());
    const ranked = JSON.parse(fs.readFileSync(path.join(runDir(), 'pagespeed-ranked.json'), 'utf8')) as {
      rules: { source: string[]; checked: string };
      urls: {
        lab: Record<string, { status: string; metrics?: Record<string, { band?: string; source?: string }> }>;
      }[];
    };
    expect(typeof ranked.rules.checked).toBe('string');
    const bands = new Set(['good', 'needs_improvement', 'poor']);
    for (const entry of ranked.urls) {
      for (const strategy of ['mobile', 'desktop'] as const) {
        expect(entry.lab[strategy]!.status).toBe('measured');
        expect(bands).toContain(entry.lab[strategy]!.metrics!['largest-contentful-paint']!.band);
        expect(entry.lab[strategy]!.metrics!['largest-contentful-paint']!.source).toBe('lab');
        expect(bands).toContain(entry.lab[strategy]!.metrics!['cumulative-layout-shift']!.band);
      }
    }
  });
});

describe('holds', () => {
  test('API_KEY_INVALID on either API stops the step naming the cause', async () => {
    seedRun();
    installRuntime((url) =>
      url.includes('chromeuxreport')
        ? fixtureResponse('recorded-invalid-key-crux.json', 400)
        : fixtureResponse('recorded-invalid-key-psi.json', 400)
    );
    const message = await expectThrow(collect(makeContext()), /API_KEY_INVALID|INVALID_ARGUMENT/);
    expect(message).not.toContain(SENTINEL_KEY);
    expect(fs.existsSync(pagespeedPath()) ? readResult().processed : false).toBe(false);
  });

  test('SERVICE_DISABLED and PERMISSION_DENIED stop the step (hand-written shapes, not observed live)', async () => {
    seedRun();
    installRuntime(() => fixtureResponse('handwritten-service-disabled.json', 403));
    await expectThrow(collect(makeContext()), /SERVICE_DISABLED|PERMISSION_DENIED/i);

    seedRun();
    installRuntime(() => fixtureResponse('handwritten-permission-denied.json', 403));
    await expectThrow(collect(makeContext()), /PERMISSION_DENIED/i);
  });

  test('a 200 that fails the response schema stops the step (writer/reader mismatch)', async () => {
    seedRun();
    installRuntime((url, body) =>
      url.includes('chromeuxreport')
        ? cruxFixture(url, body)
        : jsonResponse(200, '{"lighthouseResult": {"categories": {}}}')
    );
    await expectThrow(collect(makeContext()), /schema|invalid|parse/i);
  });

  test('a CrUX 200 with an empty record shape holds instead of storing measured with no values', async () => {
    seedRun();
    installRuntime((url, body) =>
      url.includes('chromeuxreport')
        ? jsonResponse(200, '{"record":{"collectionPeriod":{}}}')
        : psiFixture(url)
    );
    await expectThrow(collect(makeContext()), /schema|invalid|collection|metric/i);
    const result = readResult();
    expect(result.processed).toBe(false);
    for (const entry of result.urls) {
      for (const slot of Object.values(entry.field)) {
        expect(slot.status === 'measured').toBe(false);
      }
    }
  });

  test('an API ending the run with nothing measured and identical api_errors stops the step (hand-written 5xx)', async () => {
    seedRun();
    installRuntime((url, body) =>
      url.includes('chromeuxreport') ? cruxFixture(url, body) : fixtureResponse('handwritten-5xx.json', 500)
    );
    await expectThrow(collect(makeContext()), /api_error|500/i);
  });
});

describe('key redaction', () => {
  for (const api of ['PSI', 'CrUX']) {
    test(`redacts the key from malformed ${api} 200 parse errors (hand-written body)`, async () => {
      seedRun();
      const apiKey: string = 'AIzaSENTINELREVIEWKEY123';
      installRuntime((url: string): Response =>
        api === 'CrUX' && !url.includes('chromeuxreport')
          ? psiFixture(url)
          : jsonResponse(200, `${apiKey} invalid JSON`)
      );
      const message: string = await expectThrow(collect(makeContext({ apiKey })), /schema|invalid|parse/i);
      expect(message).not.toContain(apiKey);
      expect(fs.readFileSync(pagespeedPath(), 'utf8')).not.toContain(apiKey);
      expect(readResult().processed).toBe(false);
    });
  }

  test('the key never appears in errors, records or output', async () => {
    seedRun();
    installRuntime(
      (url) =>
        new Response(`{"error":{"code":400,"message":"bad key ${SENTINEL_KEY} in ${url}","status":"INVALID_ARGUMENT"}}`, {
          status: 400,
          headers: { 'content-type': 'application/json' }
        })
    );
    let output: unknown = null;
    try {
      output = await collect(makeContext());
    } catch (error) {
      output = error;
    }
    const serialized = JSON.stringify(output) + (fs.existsSync(pagespeedPath()) ? fs.readFileSync(pagespeedPath(), 'utf8') : '');
    expect(serialized).not.toContain(SENTINEL_KEY);
    expect(serialized).not.toMatch(/key=[^&\s"]+/);
  });
});

describe('parsePagespeedFile boundary', () => {
  test('round-trips a valid file and rejects malformed shapes', async () => {
    seedRun();
    installRuntime(defaultHandler);
    await collect(makeContext());
    const parsed = readResult();
    expect(parsePagespeedFile(JSON.stringify(parsed))).toEqual(parsed);

    expect(() => parsePagespeedFile('not json')).toThrow(/pagespeed/i);
    expect(() => parsePagespeedFile('{}')).toThrow(/pagespeed/i);
    const badStatus = JSON.parse(JSON.stringify(parsed)) as Record<string, unknown>;
    (badStatus.urls as { status: unknown }[])[0]!.lab = {
      mobile: { status: 'bogus' },
      desktop: { status: 'measured', score: 1, metrics: {}, run_warnings: [], lighthouse_version: '13.5.0' }
    } as never;
    expect(() => parsePagespeedFile(JSON.stringify(badStatus))).toThrow(/status/i);
    const noScore = JSON.parse(JSON.stringify(parsed)) as Record<string, unknown>;
    (noScore.urls as { lab: { mobile: Record<string, unknown> } }[])[0]!.lab.mobile = { status: 'measured' };
    expect(() => parsePagespeedFile(JSON.stringify(noScore))).toThrow(/score|metrics/i);
  });
});

describe('lcp_diagnosis', () => {
  interface LcpDiag {
    element: null | { selector: string | null; snippet: string | null; node_label: string | null };
    subparts: null | { subpart: string; duration_ms: number }[];
  }

  const LCP_AUDIT_ID = 'lcp-breakdown-insight';

  interface PsiAuditItem {
    type?: string;
    items?: Record<string, unknown>[];
    [key: string]: unknown;
  }

  interface PsiAudit {
    scoreDisplayMode?: string;
    details?: null | { items?: PsiAuditItem[]; [key: string]: unknown };
    [key: string]: unknown;
  }

  // Replays derived PSI copies through the real collect path and returns the
  // mobile lab slot of the first URL. `mutate` transforms the recorded
  // lighthouseResult.audits once for all served copies; each call carries its
  // own fetchTime so every sample counts.
  async function collectMobileSlot(mutate?: (audits: Record<string, PsiAudit>) => void): Promise<Record<string, unknown>> {
    seedRun();
    let index = 0;
    installRuntime((url, body) => {
      if (url.includes('chromeuxreport')) return cruxFixture(url, body);
      index += 1;
      return psiVariant(index, (result) => mutate?.(result['audits'] as Record<string, PsiAudit>));
    });
    await collect(makeContext());
    const result = readResult();
    const slot = result.urls[0]!.lab.mobile as Record<string, unknown>;
    expect(slot.status).toBe('measured');
    return slot;
  }

  const diagOf = (slot: Record<string, unknown>): LcpDiag | null =>
    (slot as Record<string, unknown> & { lcp_diagnosis?: LcpDiag | null }).lcp_diagnosis as LcpDiag | null;

  test('recorded PSI replay carries the H1 element and both subparts by type and key', async () => {
    const slot = await collectMobileSlot();
    const diag = diagOf(slot);
    expect(diag?.element?.selector).toBe('section.relative > div.relative > div.max-w-3xl > h1.font-display');
    expect(diag?.element?.snippet).toBe(
      '<h1 class="font-display text-4xl md:text-5xl lg:text-[3.75rem] font-bold text-navy le\u2026" style="font-optical-sizing: auto;">'
    );
    expect(diag?.element?.node_label).toBe(
      'The Med Spa Marketing Agency Built by a Med Spa and Plastic Surgery Center Owner'
    );
    expect(diag?.subparts).toEqual([
      { subpart: 'timeToFirstByte', duration_ms: 5.117 },
      { subpart: 'elementRenderDelay', duration_ms: 1326.571 }
    ]);
  });

  test('lookup is by item type: a swapped items order keeps element and subparts', async () => {
    const slot = await collectMobileSlot((audits) => {
      const items = audits[LCP_AUDIT_ID]?.details?.items;
      if (!items) throw new Error('fixture missing lcp-breakdown-insight items');
      items.reverse();
    });
    const diag = diagOf(slot);
    expect(diag?.element?.node_label).toContain('Med Spa');
    expect(diag?.subparts).toEqual([
      { subpart: 'timeToFirstByte', duration_ms: 5.117 },
      { subpart: 'elementRenderDelay', duration_ms: 1326.571 }
    ]);
  });

  test('a copy without the node item keeps subparts and writes element null', async () => {
    const slot = await collectMobileSlot((audits) => {
      const details = audits[LCP_AUDIT_ID]?.details;
      if (!details?.items) throw new Error('fixture missing lcp-breakdown-insight items');
      details.items = details.items.filter((item) => item.type !== 'node');
    });
    const diag = diagOf(slot);
    expect(diag?.element).toBeNull();
    expect(diag?.subparts).toEqual([
      { subpart: 'timeToFirstByte', duration_ms: 5.117 },
      { subpart: 'elementRenderDelay', duration_ms: 1326.571 }
    ]);
  });

  test('a selector-only node and no table writes subparts null and no invented strings', async () => {
    const slot = await collectMobileSlot((audits) => {
      const details = audits[LCP_AUDIT_ID]?.details;
      if (!details?.items) throw new Error('fixture missing lcp-breakdown-insight items');
      const node = details.items.find((item) => item.type === 'node');
      if (!node) throw new Error('fixture missing node item');
      node.snippet = undefined;
      node.nodeLabel = undefined;
      details.items = [node];
    });
    const diag = diagOf(slot);
    expect(diag?.element?.selector).toBe('section.relative > div.relative > div.max-w-3xl > h1.font-display');
    expect(diag?.element?.snippet).toBeNull();
    expect(diag?.element?.node_label).toBeNull();
    expect(diag?.subparts).toBeNull();
  });

  test('no audit writes lcp_diagnosis null beside lighthouse_version', async () => {
    const slot = await collectMobileSlot((audits) => {
      delete audits[LCP_AUDIT_ID];
    });
    expect(slot.lcp_diagnosis).toBeNull();
    expect(slot.lighthouse_version).toBe('13.5.0');
  });

  test('notApplicable with details null writes lcp_diagnosis null beside lighthouse_version', async () => {
    const slot = await collectMobileSlot((audits) => {
      const audit = audits[LCP_AUDIT_ID];
      if (!audit) throw new Error('fixture missing lcp-breakdown-insight audit');
      audit.scoreDisplayMode = 'notApplicable';
      audit.details = null;
    });
    expect(slot.lcp_diagnosis).toBeNull();
    expect(slot.lighthouse_version).toBe('13.5.0');
  });
});

describe('opportunity item urls', () => {
  // Replays the recorded PSI fixture through the real collect path; mutations
  // are derived copies, never new fixture files.
  async function collectMobileOpportunities(
    mutate?: (audits: Record<string, Record<string, unknown>>) => void
  ): Promise<Record<string, unknown>[]> {
    seedRun();
    let index = 0;
    installRuntime((url, body) => {
      if (url.includes('chromeuxreport')) return cruxFixture(url, body);
      index += 1;
      return psiVariant(index, (result) => mutate?.(result['audits'] as Record<string, Record<string, unknown>>));
    });
    await collect(makeContext());
    const result = readResult();
    const slot = result.urls[0]!.lab.mobile;
    expect(slot.status).toBe('measured');
    return (slot as unknown as { opportunities: Record<string, unknown>[] }).opportunities;
  }

  test('a kept opportunity carries at most 3 distinct item URLs stripped of query and fragment', async () => {
    const opportunities = await collectMobileOpportunities((audits) => {
      const audit = audits['unused-javascript']!;
      const items = (audit['details'] as { items: Record<string, unknown>[] }).items;
      // Plant a duplicate of the first item differing only in query and
      // fragment: stripping must collapse it before the cap applies.
      items.splice(1, 0, {
        ...items[0],
        url: `${items[0]!['url']}&dup=1#frag`
      });
    });
    const unused = opportunities.find((opp) => opp['id'] === 'unused-javascript')!;
    expect(unused['urls']).toEqual([
      'https://www.googletagmanager.com/gtag/js',
      'https://www.googletagmanager.com/gtm.js',
      'https://connect.facebook.net/en_US/fbevents.js'
    ]);
    for (const url of unused['urls'] as string[]) {
      expect(url).not.toContain('?');
      expect(url).not.toContain('#');
    }
    // cache-insight also carries item urls; its first item keeps origin plus path only.
    const cache = opportunities.find((opp) => opp['id'] === 'cache-insight')!;
    for (const url of cache['urls'] as string[]) {
      expect(url).not.toContain('?');
      expect(url).not.toContain('#');
      expect(url.startsWith('http')).toBe(true);
    }
  });

  test('an opportunity without item urls keeps no urls field', async () => {
    const opportunities = await collectMobileOpportunities((audits) => {
      delete audits['unused-javascript']!['details'];
    });
    const unused = opportunities.find((opp) => opp['id'] === 'unused-javascript')!;
    expect(unused['id']).toBe('unused-javascript');
    expect(unused['savings_ms']).toBe(1050);
    expect(unused['urls']).toBeUndefined();
    // Other opportunities still carry their urls: the absence is per-opportunity.
    const cache = opportunities.find((opp) => opp['id'] === 'cache-insight')!;
    expect(Array.isArray(cache['urls'])).toBe(true);
  });

  test('a Lighthouse inline CSS preview in item urls never aborts collection', async () => {
    // Realistic source: Lighthouse 13.x unused-css-rules rows carry a
    // stylesheet text preview in details.items[].url for inline styles; new
    // URL() throws ERR_INVALID_URL on it, and before the fix the throw aborted
    // the whole PSI parse, so the sample was never recorded.
    const opportunities = await collectMobileOpportunities((audits) => {
      const css = audits['unused-css-rules']!;
      css['details'] = {
        type: 'opportunity',
        items: [
          { url: '.hero { padding: 24px; background: linear-gradient(#fff, #000); }' },
          { url: 'https://cdn.example.com/site.css?ver=42' }
        ]
      };
      css['metricSavings'] = { LCP: 1200, FCP: 0 };
    });
    // Collection survived the preview: the measured slot exists with its
    // opportunities (the helper already asserts status measured).
    const css = opportunities.find((opp) => opp['id'] === 'unused-css-rules')!;
    expect(css['urls']).toEqual(['https://cdn.example.com/site.css']);
    // The preview never consumed a cap slot or leaked into any opportunity.
    for (const opp of opportunities) {
      for (const url of (opp['urls'] ?? []) as string[]) {
        expect(url.startsWith('http')).toBe(true);
      }
    }
    const unused = opportunities.find((opp) => opp['id'] === 'unused-javascript')!;
    expect(unused['urls']).toEqual([
      'https://www.googletagmanager.com/gtag/js',
      'https://www.googletagmanager.com/gtm.js',
      'https://connect.facebook.net/en_US/fbevents.js'
    ]);
  });
});

describe('doctor', () => {
  test('reports the credential check without printing the key', async () => {
    installRuntime(defaultHandler);
    const result = await doctor(makeContext({ args: {} }));
    expect(JSON.stringify(result)).toContain('PAGESPEED_API_KEY');
    expect(JSON.stringify(result)).not.toContain(SENTINEL_KEY);
  });
});
