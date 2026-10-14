#!/usr/bin/env bun
/**
 * verify-offer-tracking.ts — collect-capture checker proving per-offer tracking.
 *
 * Usage:
 *   bun verify-offer-tracking.ts --base-url <url> --offers-yaml <path> --desired-state-dir <dir> --analytics-config <path> --out <dir>
 *   bun verify-offer-tracking.ts --self-test [--fixtures <dir>]
 *
 * For each offer from offers.yaml it visits the offer route, one variant route,
 * and /<slug>/thank-you?form=<form-key>&variant=<variant>. Every GA4 collect
 * request is recorded and aborted so no hit reaches GA4.
 *
 * Capture rule (landing-hub S7): match /g/collect on any host, read en, dl,
 * tid and ep.* from the URL and from each line of a batched POST body, ignore
 * requests with no en.
 *
 * Pass only when every planned event appears on its expected route with tid
 * equal to the shared measurement id, its own offer_slug and the right variant,
 * and no offer event appears on another offer path. One offer checks alone.
 *
 * Consent: none clicks nothing, simple_banner clicks [data-consent-accept],
 * external_cmp halts with CONSENT_CMP_UNSUPPORTED.
 *
 * Headless Chromium, trace on, no video, trace kept under --out with
 * offer-tracking.json. Browser library loads dynamically like the parity
 * script does at l.30.
 */
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import yaml from 'js-yaml';
const { chromium } = await import('@playwright/test');
const { launchTestBrowser } = await import('../../_shared/libraries/browser-owner/index.mjs');
type Browser = Awaited<ReturnType<typeof chromium.launch>>;
type Page = Awaited<ReturnType<Browser['newPage']>>;

export interface ExpectedEntry { route: string; variant: string; events: string[]; }
export interface OfferInput { slug: string; routes: string[]; formKey: string; expected: ExpectedEntry[]; }
export interface TrackingInput { baseUrl: string; measurementId: string; consentMode: string; offers: OfferInput[]; traceDir: string; }
export interface TrackingResult { ok: boolean; failures: string[]; visits: string[]; eventCount: number; ignoredNoEn: number; }

interface CapturedEvent {
  visitRoute: string;
  visitUrl: string;
  en: string;
  tid: string;
  dl: string;
  offerSlug: string;
  variant: string;
  method: string;
}

interface PendingRequest { rawUrl: string; method: string; postData: string | null; }

const VIEWPORT = { width: 1280, height: 800 };
const VISIT_WAIT_MS = 600;

function normRoute(route: string): string {
  const noQuery = route.split('?')[0] ?? route;
  if (noQuery === '/') return '/';
  return noQuery.replace(/\/+$/, '') || '/';
}

function variantRouteFor(slug: string, routes: string[]): string | null {
  const cands = routes.filter((r) => r.startsWith('/' + slug + '/v/')).sort();
  return cands.length ? (cands[0] as string) : null;
}

function variantLetterFromRoute(route: string): string {
  const parts = route.split('/').filter((s) => s.length > 0);
  return parts.length ? (parts[parts.length - 1] as string) : '';
}

function parseCollectRequest(rawUrl: string, method: string, postData: string | null): Array<{ en: string; tid: string; dl: string; offerSlug: string; variant: string }> {
  const out: Array<{ en: string; tid: string; dl: string; offerSlug: string; variant: string }> = [];
  const urlParams = new URL(rawUrl).searchParams;
  const readMerged = (merged: URLSearchParams): { en: string; tid: string; dl: string; offerSlug: string; variant: string } | null => {
    const en = merged.get('en') ?? '';
    if (!en) return null;
    return {
      en,
      tid: merged.get('tid') ?? '',
      dl: merged.get('dl') ?? '',
      offerSlug: merged.get('ep.offer_slug') ?? '',
      variant: merged.get('ep.variant') ?? '',
    };
  };
  if (method === 'POST' && postData) {
    const lines = postData.split(/\r?\n/).map((s) => s.trim()).filter((s) => s.length > 0);
    if (lines.length > 0) {
      for (const line of lines) {
        const merged = new URLSearchParams(urlParams.toString());
        const lineParams = new URLSearchParams(line);
        for (const [k, v] of lineParams) merged.set(k, v);
        const parsed = readMerged(merged);
        if (parsed) out.push(parsed);
      }
      return out;
    }
  }
  const single = readMerged(urlParams);
  if (single) out.push(single);
  return out;
}

function planVisits(offer: OfferInput): Array<{ path: string; full: string }> {
  const variantRoute = variantRouteFor(offer.slug, offer.routes);
  if (!variantRoute) throw new Error('TRACKING_NO_VARIANT_ROUTE: offer ' + offer.slug + ' has no /' + offer.slug + '/v/<variant> route');
  const letter = variantLetterFromRoute(variantRoute);
  const offerPath = '/' + offer.slug;
  const thankPath = '/' + offer.slug + '/thank-you?form=' + encodeURIComponent(offer.formKey) + '&variant=' + encodeURIComponent(letter);
  return [{ path: offerPath, full: offerPath }, { path: variantRoute, full: variantRoute }, { path: '/' + offer.slug + '/thank-you', full: thankPath }];
}

export async function runOfferTrackingCheck(input: TrackingInput): Promise<TrackingResult> {
  if (input.consentMode === 'external_cmp') {
    throw new Error('CONSENT_CMP_UNSUPPORTED: external_cmp needs a manual consent step the checker cannot perform');
  }
  if (input.offers.length === 0) throw new Error('TRACKING_NO_OFFERS: offers list is empty');
  mkdirSync(input.traceDir, { recursive: true });
  const logPath = path.join(input.traceDir, 'offer-tracking.log');
  writeFileSync(logPath, '');
  const log = (line: string): void => { console.log(line); appendFileSync(logPath, line + '\n'); };
  const base = input.baseUrl.replace(/\/+$/, '');
  const knownSlugs = new Set(input.offers.map((o) => o.slug));
  const visits: string[] = [];
  const captured: CapturedEvent[] = [];
  let ignoredNoEn = 0;
  let pending: PendingRequest[] = [];

  const browser: Browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true } as Record<string, unknown>);
  try {
    const ctx = await browser.newContext({ viewport: VIEWPORT });
    await ctx.route(/\/g\/collect/, async (route) => {
      const req = route.request();
      pending.push({ rawUrl: req.url(), method: req.method(), postData: req.postData() });
      await route.abort();
    });
    await ctx.tracing.start({ screenshots: true, snapshots: true });
    const page: Page = await ctx.newPage();
    for (const offer of input.offers) {
      const planned = planVisits(offer);
      for (const v of planned) {
        const fullUrl = base + v.full;
        visits.push(v.full);
        log('visit ' + v.full);
        await page.goto(fullUrl, { waitUntil: 'load' });
        if (input.consentMode === 'simple_banner') {
          const btn = page.locator('[data-consent-accept]').first();
          if ((await btn.count()) > 0) {
            await btn.click();
            log('consent accepted on ' + v.full);
          }
        }
        await page.waitForTimeout(VISIT_WAIT_MS);
        const batch = pending;
        pending = [];
        for (const p of batch) {
          const isPostWithBody = p.method === 'POST' && p.postData && p.postData.trim().length > 0;
          if (!isPostWithBody) {
            const params = new URL(p.rawUrl).searchParams;
            if (!(params.get('en') ?? '')) ignoredNoEn += 1;
          } else {
            const lines = (p.postData as string).split(/\r?\n/).map((s) => s.trim()).filter((s) => s.length > 0);
            const urlParams = new URL(p.rawUrl).searchParams;
            for (const line of lines) {
              const merged = new URLSearchParams(urlParams.toString());
              for (const [k, v2] of new URLSearchParams(line)) merged.set(k, v2);
              if (!(merged.get('en') ?? '')) ignoredNoEn += 1;
            }
            if (lines.length === 0) {
              const params2 = new URL(p.rawUrl).searchParams;
              if (!(params2.get('en') ?? '')) ignoredNoEn += 1;
            }
          }
          const events = parseCollectRequest(p.rawUrl, p.method, p.postData);
          for (const e of events) {
            captured.push({ visitRoute: v.path, visitUrl: fullUrl, en: e.en, tid: e.tid, dl: e.dl, offerSlug: e.offerSlug, variant: e.variant, method: p.method });
            log('collect en=' + e.en + ' tid=' + e.tid + ' slug=' + e.offerSlug + ' variant=' + e.variant + ' on ' + v.path);
          }
        }
      }
    }
    await ctx.tracing.stop({ path: path.join(input.traceDir, 'trace.zip') });
    await ctx.close();
  } finally {
    await browser.close();
  }

  const failures: string[] = [];
  for (const offer of input.offers) {
    for (const exp of offer.expected) {
      for (const eventName of exp.events) {
        const cands = captured.filter((c) => normRoute(c.visitRoute) === normRoute(exp.route) && c.en === eventName);
        if (cands.length === 0) {
          failures.push('missing event "' + eventName + '" for ' + offer.slug + ' on ' + exp.route + ' variant=' + exp.variant);
          continue;
        }
        const good = cands.some((c) => c.tid === input.measurementId && c.offerSlug === offer.slug && c.variant === exp.variant);
        if (!good) {
          const got = cands.map((c) => 'tid=' + (c.tid || '(missing)') + ' offer_slug=' + (c.offerSlug || '(missing)') + ' variant=' + (c.variant || '(missing)')).join('; ');
          failures.push('event "' + eventName + '" for ' + offer.slug + ' on ' + exp.route + ': expected tid=' + input.measurementId + ' offer_slug=' + offer.slug + ' variant=' + exp.variant + ', got ' + got);
        }
      }
    }
  }
  for (const c of captured) {
    if (!c.offerSlug || !knownSlugs.has(c.offerSlug)) continue;
    const visitSlug = (c.visitRoute.split('/').filter((s) => s.length > 0)[0] ?? '');
    if (visitSlug && visitSlug !== c.offerSlug && knownSlugs.has(visitSlug)) {
      failures.push('cross-path event: "' + c.en + '" with offer_slug=' + c.offerSlug + ' appeared on ' + c.visitRoute + ' (expected only on /' + c.offerSlug + ' paths)');
    }
  }

  const result: TrackingResult = { ok: failures.length === 0, failures, visits, eventCount: captured.length, ignoredNoEn };
  const report = {
    baseUrl: input.baseUrl,
    measurementId: input.measurementId,
    consentMode: input.consentMode,
    offers: input.offers.map((o) => ({ slug: o.slug, routes: o.routes, formKey: o.formKey, expected: o.expected })),
    visits,
    events: captured,
    ignoredNoEn,
    failures,
    ok: result.ok,
  };
  writeFileSync(path.join(input.traceDir, 'offer-tracking.json'), JSON.stringify(report, null, 2));
  for (const f of failures) log('[FAIL] ' + f);
  log('tracking: ' + (result.ok ? 'PASS' : 'FAIL') + ' — ' + captured.length + ' events, ' + ignoredNoEn + ' ignored no-en');
  return result;
}

interface DesiredTag { name: string; type: string; parameter?: Array<{ key?: string; value?: string }>; firingTriggerId?: string[]; }
interface DesiredTrigger { name: string; _trigger_ref?: string; filter?: Array<{ parameter?: Array<{ key?: string; value?: string }> }>; }
interface DesiredState { measurement_id?: string; tags?: DesiredTag[]; triggers?: DesiredTrigger[]; }
interface OffersYaml { offers?: Array<{ slug: string; routes: string[]; form_entries: string[] }>; }
interface AnalyticsYaml { privacy?: { consent?: { mode?: string } }; }

function readJsonFile(filePath: string): unknown {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function eventNameOf(tag: DesiredTag): string | null {
  for (const p of tag.parameter ?? []) {
    if (p.key === 'eventName' && typeof p.value === 'string' && p.value.length > 0) return p.value;
  }
  return null;
}

function triggerMentionsThankYou(trigger: DesiredTrigger): boolean {
  for (const f of trigger.filter ?? []) {
    for (const p of f.parameter ?? []) {
      if (typeof p.value === 'string' && p.value.toLowerCase().includes('thank-you')) return true;
    }
  }
  return false;
}

function desiredStatePathFor(dir: string, slug: string): string | null {
  const cands = [
    path.join(dir, slug, 'gtm-desired-state.json'),
    path.join(dir, 'gtm-desired-state-' + slug + '.json'),
    path.join(dir, slug + '-gtm-desired-state.json'),
    path.join(dir, slug + '.json'),
  ];
  for (const c of cands) if (existsSync(c)) return c;
  return null;
}

function buildExpectedFromDesired(slug: string, routes: string[], desired: DesiredState): ExpectedEntry[] {
  const offerTags = (desired.tags ?? []).filter((t) => t.type === 'gaawe' && typeof t.name === 'string' && t.name.endsWith(' - ' + slug));
  const byRef = new Map<string, DesiredTrigger>();
  for (const t of desired.triggers ?? []) if (t._trigger_ref) byRef.set(t._trigger_ref, t);
  const pageEvents: string[] = [];
  const thankYouEvents: string[] = [];
  for (const tag of offerTags) {
    const eventName = eventNameOf(tag);
    if (!eventName) continue;
    let thankYou = false;
    for (const ref of tag.firingTriggerId ?? []) {
      const m = /^__TRIGGER_REF__(.+)__$/.exec(ref);
      const trig = m ? byRef.get(m[1] as string) : undefined;
      if (trig && triggerMentionsThankYou(trig)) thankYou = true;
    }
    if (thankYou) thankYouEvents.push(eventName);
    else pageEvents.push(eventName);
  }
  const variantRoute = variantRouteFor(slug, routes);
  if (!variantRoute) throw new Error('TRACKING_NO_VARIANT_ROUTE: offer ' + slug + ' has no /' + slug + '/v/<variant> route');
  const letter = variantLetterFromRoute(variantRoute);
  const expected: ExpectedEntry[] = [];
  if (pageEvents.length > 0) {
    expected.push({ route: '/' + slug, variant: 'main', events: [...pageEvents] });
    expected.push({ route: variantRoute, variant: letter, events: [...pageEvents] });
    expected.push({ route: '/' + slug + '/thank-you', variant: letter, events: [...pageEvents, ...thankYouEvents] });
  } else if (thankYouEvents.length > 0) {
    expected.push({ route: '/' + slug + '/thank-you', variant: letter, events: [...thankYouEvents] });
  }
  return expected;
}

export function loadTrackingInput(baseUrl: string, offersYamlPath: string, desiredStateDir: string, analyticsConfigPath: string, traceDir: string): TrackingInput {
  const offersDoc = yaml.load(readFileSync(offersYamlPath, 'utf8')) as OffersYaml;
  const entries = offersDoc.offers ?? [];
  if (entries.length === 0) throw new Error('TRACKING_NO_OFFERS: no offers in ' + offersYamlPath);
  const analyticsDoc = yaml.load(readFileSync(analyticsConfigPath, 'utf8')) as AnalyticsYaml;
  const consentMode = analyticsDoc.privacy?.consent?.mode ?? '';
  if (consentMode !== 'none' && consentMode !== 'simple_banner' && consentMode !== 'external_cmp') {
    throw new Error('TRACKING_BAD_CONSENT: privacy.consent.mode must be none, simple_banner or external_cmp, got "' + consentMode + '"');
  }
  let measurementId = '';
  const offers: OfferInput[] = [];
  for (const entry of entries) {
    const dsPath = desiredStatePathFor(desiredStateDir, entry.slug);
    if (!dsPath) throw new Error('TRACKING_NO_DESIRED_STATE: no gtm-desired-state.json for ' + entry.slug + ' under ' + desiredStateDir);
    const desired = readJsonFile(dsPath) as DesiredState;
    const mid = desired.measurement_id ?? '';
    if (!mid) throw new Error('TRACKING_NO_MEASUREMENT_ID: ' + dsPath + ' has no measurement_id');
    if (!measurementId) measurementId = mid;
    else if (mid !== measurementId) throw new Error('TRACKING_MEASUREMENT_MISMATCH: ' + entry.slug + ' has ' + mid + ', expected shared ' + measurementId);
    const formKey = (entry.form_entries ?? [])[0] ?? '';
    if (!formKey) throw new Error('TRACKING_NO_FORM_KEY: offer ' + entry.slug + ' has no form_entries');
    const expected = buildExpectedFromDesired(entry.slug, entry.routes ?? [], desired);
    if (expected.length === 0) throw new Error('TRACKING_NO_PLANNED_EVENTS: no offer event tags ending with " - ' + entry.slug + '" in ' + dsPath);
    offers.push({ slug: entry.slug, routes: entry.routes ?? [], formKey, expected });
  }
  return { baseUrl, measurementId, consentMode, offers, traceDir };
}

function serveFixture(caseDir: string, fallbackDir: string | null): Promise<{ server: http.Server; url: string }> {
  const server = http.createServer((req, res) => {
    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    const fileName = pathname.replace(/^\//, '').replace(/\//g, '-') + '.html';
    let filePath = path.join(caseDir, fileName);
    if (!existsSync(filePath) && fallbackDir) filePath = path.join(fallbackDir, fileName);
    if (!existsSync(filePath)) {
      res.writeHead(404).end('Not found: ' + pathname);
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(readFileSync(filePath));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: 'http://127.0.0.1:' + (typeof addr === 'object' && addr ? addr.port : 0) });
    });
  });
}

interface SelfCase {
  name: string;
  expect: 'pass' | 'fail' | 'halt';
  consentMode: string;
  offers: OfferInput[];
  caseDir: string;
  fallbackDir: string | null;
  failContains?: string;
}

function correctExpectedFor(slug: string): ExpectedEntry[] {
  return [
    { route: '/' + slug, variant: 'main', events: ['page_view'] },
    { route: '/' + slug + '/v/a', variant: 'a', events: ['page_view'] },
    { route: '/' + slug + '/thank-you', variant: 'a', events: ['generate_lead'] },
  ];
}

function twoOfferInputs(): OfferInput[] {
  return [
    { slug: 'offer-a', routes: ['/offer-a', '/offer-a/v/a', '/offer-a/disclaimer', '/offer-a/thank-you'], formKey: 'offer-a-lead', expected: correctExpectedFor('offer-a') },
    { slug: 'offer-b', routes: ['/offer-b', '/offer-b/v/a', '/offer-b/disclaimer', '/offer-b/thank-you'], formKey: 'offer-b-lead', expected: correctExpectedFor('offer-b') },
  ];
}

function buildSelfCases(): SelfCase[] {
  const two = twoOfferInputs();
  const batched = twoOfferInputs();
  batched[0] = { ...batched[0] as OfferInput, expected: [
    { route: '/offer-a', variant: 'main', events: ['page_view', 'scroll'] },
    { route: '/offer-a/v/a', variant: 'a', events: ['page_view'] },
    { route: '/offer-a/thank-you', variant: 'a', events: ['generate_lead'] },
  ] };
  const thankYouOnly: OfferInput[] = [
    { slug: 'offer-a', routes: ['/offer-a', '/offer-a/v/a', '/offer-a/disclaimer', '/offer-a/thank-you'], formKey: 'offer-a-lead', expected: [{ route: '/offer-a/thank-you', variant: 'a', events: ['generate_lead'] }] },
    { slug: 'offer-b', routes: ['/offer-b', '/offer-b/v/a', '/offer-b/disclaimer', '/offer-b/thank-you'], formKey: 'offer-b-lead', expected: [{ route: '/offer-b/thank-you', variant: 'a', events: ['generate_lead'] }] },
  ];
  const oneOffer: OfferInput[] = [
    { slug: 'offer-a', routes: ['/offer-a', '/offer-a/v/a', '/offer-a/disclaimer', '/offer-a/thank-you'], formKey: 'offer-a-lead', expected: correctExpectedFor('offer-a') },
  ];
  return [
    { name: 'correct', expect: 'pass', consentMode: 'none', offers: two, caseDir: 'correct', fallbackDir: null },
    { name: 'cross-path', expect: 'fail', consentMode: 'none', offers: twoOfferInputs(), caseDir: 'cross-path', fallbackDir: 'correct', failContains: 'cross-path' },
    { name: 'missing-variant', expect: 'fail', consentMode: 'none', offers: twoOfferInputs(), caseDir: 'missing-variant', fallbackDir: 'correct', failContains: 'page_view' },
    { name: 'batched', expect: 'pass', consentMode: 'none', offers: batched, caseDir: 'batched', fallbackDir: 'correct' },
    { name: 'no-en', expect: 'pass', consentMode: 'none', offers: twoOfferInputs(), caseDir: 'no-en', fallbackDir: 'correct' },
    { name: 'missing-event', expect: 'fail', consentMode: 'none', offers: twoOfferInputs(), caseDir: 'missing-event', fallbackDir: 'correct', failContains: 'generate_lead' },
    { name: 'wrong-tid', expect: 'fail', consentMode: 'none', offers: twoOfferInputs(), caseDir: 'wrong-tid', fallbackDir: 'correct', failContains: 'page_view' },
    { name: 'thankyou-variant', expect: 'pass', consentMode: 'none', offers: thankYouOnly, caseDir: 'correct', fallbackDir: null },
    { name: 'one-offer', expect: 'pass', consentMode: 'none', offers: oneOffer, caseDir: 'one-offer', fallbackDir: null },
    { name: 'consent-banner', expect: 'pass', consentMode: 'simple_banner', offers: twoOfferInputs(), caseDir: 'consent', fallbackDir: null },
    { name: 'external-cmp', expect: 'halt', consentMode: 'external_cmp', offers: twoOfferInputs(), caseDir: 'correct', fallbackDir: null },
  ];
}

async function selfTest(fixturesDir: string): Promise<number> {
  const outRoot = mkdtempSync(path.join(os.tmpdir(), 'offer-tracking-selftest-'));
  try {
    const repoRoot = path.resolve(import.meta.dir, '..', '..', '..', '..');
    if (!path.relative(repoRoot, outRoot).startsWith('..')) {
      console.error('self-test scratch ' + outRoot + ' is inside the checkout ' + repoRoot);
      return 1;
    }
    return await runSelfCases(fixturesDir, outRoot);
  } finally {
    rmSync(outRoot, { recursive: true, force: true });
  }
}

async function runSelfCases(fixturesDir: string, outRoot: string): Promise<number> {
  const cases = buildSelfCases();
  let failures = 0;
  for (const c of cases) {
    const outDir = path.join(outRoot, c.name);
    if (c.expect === 'halt') {
      try {
        await runOfferTrackingCheck({ baseUrl: 'http://127.0.0.1:1', measurementId: 'G-TEST123456', consentMode: c.consentMode, offers: c.offers, traceDir: outDir });
        console.error('[FAIL] fixture ' + c.name + ': expected halt, got pass');
        failures += 1;
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (msg.includes('CONSENT_CMP_UNSUPPORTED')) console.log('[PASS] fixture ' + c.name + ' (expected halt)');
        else { console.error('[FAIL] fixture ' + c.name + ': expected CONSENT_CMP_UNSUPPORTED, got: ' + msg); failures += 1; }
      }
      continue;
    }
    const caseDir = path.join(fixturesDir, c.caseDir);
    const fallbackDir = c.fallbackDir ? path.join(fixturesDir, c.fallbackDir) : null;
    const { server, url } = await serveFixture(caseDir, fallbackDir);
    try {
      const result = await runOfferTrackingCheck({ baseUrl: url, measurementId: 'G-TEST123456', consentMode: c.consentMode, offers: c.offers, traceDir: outDir });
      if (c.expect === 'pass') {
        if (result.ok) console.log('[PASS] fixture ' + c.name);
        else { console.error('[FAIL] fixture ' + c.name + ': expected pass, failures: ' + result.failures.join(' | ')); failures += 1; }
      } else {
        if (result.ok) { console.error('[FAIL] fixture ' + c.name + ': expected failure, got pass'); failures += 1; }
        else if (c.failContains && !result.failures.some((f) => f.includes(c.failContains as string))) {
          console.error('[FAIL] fixture ' + c.name + ': expected failure containing "' + c.failContains + '", got: ' + result.failures.join(' | ')); failures += 1;
        } else console.log('[PASS] fixture ' + c.name + ' (expected failure)');
      }
    } catch (e) {
      console.error('[FAIL] fixture ' + c.name + ': threw ' + (e instanceof Error ? e.message : String(e)));
      failures += 1;
    } finally {
      server.close();
    }
  }
  console.log('self-test artifacts (removed at exit): ' + outRoot);
  return failures ? 1 : 0;
}

function usage(): never {
  console.error('usage: verify-offer-tracking.ts --base-url <url> --offers-yaml <path> --desired-state-dir <dir> --analytics-config <path> --out <dir>');
  console.error('       verify-offer-tracking.ts --self-test [--fixtures <dir>]');
  process.exit(2);
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const opts: Record<string, string> = {};
  let self = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--self-test') self = true;
    else if (argv[i] === '--help' || argv[i] === '-h') usage();
    else if ((argv[i] as string).startsWith('--')) { opts[(argv[i] as string).slice(2)] = argv[i + 1] ?? ''; i += 1; }
    else usage();
  }
  if (self) {
    const fixtures = opts['fixtures'] || path.join(import.meta.dir, 'fixtures', 'offer-tracking');
    process.exit(await selfTest(fixtures));
  }
  for (const k of ['base-url', 'offers-yaml', 'desired-state-dir', 'analytics-config', 'out']) if (!opts[k]) usage();
  for (const k of ['offers-yaml', 'analytics-config']) {
    if (!existsSync(opts[k] as string)) { console.error('--' + k + ' not found: ' + opts[k]); process.exit(2); }
  }
  if (!existsSync(opts['desired-state-dir'] as string)) { console.error('--desired-state-dir not found: ' + opts['desired-state-dir']); process.exit(2); }
  try {
    const input = loadTrackingInput(opts['base-url'] as string, opts['offers-yaml'] as string, opts['desired-state-dir'] as string, opts['analytics-config'] as string, opts['out'] as string);
    const result = await runOfferTrackingCheck(input);
    process.exit(result.ok ? 0 : 1);
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    process.exit(1);
  }
}

const isMain = import.meta.path === Bun.main;
if (isMain) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
