import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, test } from 'bun:test';
import type { IntegrationContext } from '../_internal/types';
import pagespeed from '../pagespeed/index';
import collect from '../pagespeed/commands/collect';
import doctor from '../pagespeed/commands/doctor';
import {
  parsePagespeedFile,
  setPagespeedRuntimeForTests
} from '../pagespeed/shared';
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

function cruxFixture(_url: string, _body?: string): Response {
  return fixtureResponse('recorded-crux-200.json');
}

function installRuntime(
  handler: (url: string, body: string | undefined) => Response | Promise<Response> | Error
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
    sleep: async (ms: number) => {
      sleeps.push(ms);
    },
    now: () => new Date('2026-10-13T12:00:00Z')
  });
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
    expect(sleeps.slice(0, 3)).toEqual([10_000, 30_000, 60_000]);

    const psiAttempts = psiCalls().length;
    const cruxAttemptCount = cruxCalls().length;
    calls.length = 0;
    sleeps.length = 0;

    installRuntime(defaultHandler);
    await collect(makeContext());
    const second = readResult();
    expect(second.processed).toBe(true);
    expect(second.full_lab_coverage).toBe(true);
    expect(psiCalls().length).toBe(6);
    expect(cruxCalls()).toEqual([]);
    expect(psiAttempts).toBeGreaterThan(cruxAttemptCount * 0);
  });

  test('rerun never repeats a final slot and fills only retried-class ones', async () => {
    seedRun();
    installRuntime(defaultHandler);
    await collect(makeContext());
    const first = readResult();

    const seeded = { ...first, processed: false };
    seeded.urls[0]!.lab.desktop = { status: 'api_error', status_code: 500, reason: 'boom' };
    seeded.urls[1]!.field.PHONE = { status: 'pending' };
    fs.writeFileSync(pagespeedPath(), JSON.stringify(seeded), 'utf8');
    calls.length = 0;

    installRuntime(defaultHandler);
    await collect(makeContext());
    expect(psiCalls()).toHaveLength(1);
    expect(cruxCalls()).toHaveLength(1);
    const second = readResult();
    expect(second.urls[0]!.lab.desktop.status).toBe('measured');
    expect(second.urls[1]!.field.PHONE.status).not.toBe('pending');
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

  // Replays one PSI response through the real collect path and returns the
  // mobile lab slot of the first URL. `mutate` transforms the recorded
  // lighthouseResult.audits before the response is served (derived copies,
  // never new fixture files).
  async function collectMobileSlot(mutate?: (audits: Record<string, PsiAudit>) => void): Promise<Record<string, unknown>> {
    seedRun();
    const parsed = JSON.parse(fixtureJson('recorded-psi-200.json')) as {
      lighthouseResult: { audits: Record<string, PsiAudit> };
    };
    mutate?.(parsed.lighthouseResult.audits);
    installRuntime((url, body) =>
      url.includes('chromeuxreport') ? cruxFixture(url, body) : jsonResponse(200, JSON.stringify(parsed))
    );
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

describe('doctor', () => {
  test('reports the credential check without printing the key', async () => {
    installRuntime(defaultHandler);
    const result = await doctor(makeContext({ args: {} }));
    expect(JSON.stringify(result)).toContain('PAGESPEED_API_KEY');
    expect(JSON.stringify(result)).not.toContain(SENTINEL_KEY);
  });
});
