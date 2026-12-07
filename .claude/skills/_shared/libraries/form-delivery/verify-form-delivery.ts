#!/usr/bin/env bun
/**
 * verify-form-delivery.ts (website-form-closure U1, plan D1-D6, D11, D12)
 *
 * Serves a built dist tree on 127.0.0.1 under the Content-Security-Policy
 * occurrences its _headers file assigns each route, loads every page in
 * headless Chromium, fills and submits each in-scope form (absolute https:
 * action, method POST), and reports a finding unless the submit sends exactly
 * one POST to the form's own action, carrying _botpoison when the form uses
 * the Botpoison SDK.
 *
 * No request leaves the machine: unpkg's @botpoison/browser is answered from
 * the committed recording, api.botpoison.com /challenge and /session are
 * answered with a fabricated challenge and a 200, submit-form.com is answered
 * 200, and every other external request is aborted and listed.
 *
 * CLI: bun verify-form-delivery.ts <dist_root>
 * Prints one JSON report on stdout; exit 0 on pass, 1 on findings or a failed
 * run, 2 on usage. Diagnostics go to stderr.
 */

import { existsSync, readFileSync, readdirSync, writeSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join, relative, resolve, sep } from 'node:path';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { LENS_MOCKUP_CONTENT_TYPES } from '../../../../../integrations/lens/mockup-types';
import { readHeaderPolicies } from '../csp/effective-policy';
import { resolveStaticFile } from '../static-http.mjs';
import { launchTestBrowser, mintBrowserRuntime, removeBrowserRuntime, stopBrowsersByProfiles } from '../browser-owner/index.mjs';

export interface CspViolation {
  violatedDirective: string;
  blockedURI: string;
}

export interface FormFinding {
  page: string;
  form_index: number;
  form_action: string;
  reason: string;
  detail: string;
  violations: CspViolation[];
}

export interface SkippedForm {
  page: string;
  form_index: number;
  reason: string;
}

export interface FormDeliveryReport {
  dist_root: string;
  policy_status: 'headers' | 'no_headers';
  pages: string[];
  findings: FormFinding[];
  violations: CspViolation[];
  aborted_requests: string[];
  skipped_forms: SkippedForm[];
  limits: string;
}

const LIMITS = 'Provider-side acceptance is outside scope: api.botpoison.com and submit-form.com are answered by this check (recording and fabricated replies), so the report proves the submit dispatched correctly, not that the provider accepted it.';

const NAVIGATION_TIMEOUT_MS = 30_000;
const SUBMIT_TIMEOUT_MS = 15_000;
const POST_QUIET_MS = 1_000;
const NO_POST_SETTLE_MS = 2_000;

const SDK_RECORDING = fileURLToPath(new URL('./botpoison-browser-1.2.0.js', import.meta.url));

// Routes normalize built html paths to served form, matching
// effective-policy pageFiles: /index.html -> '/', /about/index.html ->
// '/about/', /x.html -> '/x'. Other files keep their path so _headers
// entries for css can still apply.
function routeForFile(relativeFile: string): string {
  const route = '/' + relativeFile.split(sep).join('/');
  if (route.endsWith('index.html')) return route.slice(0, -'index.html'.length) || '/';
  if (route.endsWith('.html')) return route.slice(0, -'.html'.length);
  return route;
}

function pageRoutes(distRoot: string): string[] {
  return readdirSync(distRoot, { recursive: true })
    .map((entry) => entry.toString())
    .filter((entry) => entry.endsWith('.html'))
    .map(routeForFile)
    .sort((a, b) => a.localeCompare(b));
}

interface ServedSite {
  origin: string;
  close: () => Promise<void>;
}

// Minimal sibling of serveStatic (static-http.mjs stays untouched): the same
// resolveStaticFile lookup plus the per-route CSP header lines
// readHeaderPolicies computes. Repeated header lines mean intersected
// policies, matching a static host.
function serveWithHeaders(distRoot: string, policies: Map<string, { policy: { text: string } }[]>): Promise<ServedSite> {
  const root = resolve(distRoot);
  const server: Server = createServer((req, res) => {
    let pathname: string;
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    const file = resolveStaticFile(root, pathname);
    if (file === null) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    const headers: Record<string, string | string[]> = {
      'content-type': LENS_MOCKUP_CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    };
    const occurrences = policies.get(routeForFile(relative(root, file)));
    if (occurrences !== undefined && occurrences.length > 0) {
      headers['content-security-policy'] = occurrences.map((occurrence) => occurrence.policy.text);
    }
    res.writeHead(200, headers);
    res.end(readFileSync(file));
  });
  return new Promise((resolvePromise, rejectPromise) => {
    server.once('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        rejectPromise(new Error('verify-form-delivery: loopback server returned no port'));
        return;
      }
      resolvePromise({
        origin: 'http://127.0.0.1:' + address.port,
        // close() waits for keep-alive sockets; Chromium keeps some alive,
        // so destroy tracked sockets before asking it to drain.
        close: () => {
          server.closeAllConnections?.();
          return new Promise((done) => server.close(() => done()));
        },
      });
    });
  });
}

// Playwright route handlers race with requests that die on their own: a
// settled route makes continue/fulfill/abort throw, and that is not a verdict.
async function quietRoute(promise: Promise<unknown>): Promise<void> {
  try {
    await promise;
  } catch {
    /* request already settled */
  }
}

const isSubmitHost = (hostname: string): boolean =>
  hostname === 'submit-form.com' || hostname.endsWith('.submit-form.com');

const dedupeViolations = (violations: readonly CspViolation[]): CspViolation[] => {
  const seen = new Set<string>();
  return violations.filter((violation) => {
    const key = violation.violatedDirective + ' ' + violation.blockedURI;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

// urlencoded first (the real shape), substring second so multipart bodies
// still count.
const bodyCarriesBotpoison = (body: string | null): boolean =>
  body !== null && (new URLSearchParams(body).has('_botpoison') || body.includes('_botpoison'));

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

// Submit-settle decision as pure functions so the classifier is provable
// without a browser: the live loop below feeds the same observations in real
// time. A poll iteration is one observation of the wire state at a moment;
// `advance` answers whether the wait is over.
export interface SettleObservation {
  elapsedMs: number;
  posts: number;
  botpoisonInflight: number;
  msSinceBotpoisonActivity: number;
  quietMs: number;
}

export function settleDone(observation: SettleObservation): boolean {
  if (observation.posts >= 2) return true;
  if (observation.posts === 1 && observation.quietMs >= POST_QUIET_MS) return true;
  if (
    observation.posts === 0
    && observation.elapsedMs >= NO_POST_SETTLE_MS
    && observation.botpoisonInflight === 0
    && observation.msSinceBotpoisonActivity >= 1000
  ) return true;
  return observation.elapsedMs >= SUBMIT_TIMEOUT_MS;
}

// The zero-post branches order on the elapsed clock first: a run that reached
// the deadline is a timeout whatever else settled, a run that settled early
// is no_post (or form_action_blocked when the policy ate the POST).
export function classifyZeroPost(elapsedMs: number, formActionViolation: boolean): 'submit_timeout' | 'form_action_blocked' | 'no_post' {
  if (elapsedMs >= SUBMIT_TIMEOUT_MS) return 'submit_timeout';
  if (formActionViolation) return 'form_action_blocked';
  return 'no_post';
}

interface ScannedSkip {
  skip: string;
}

interface ScannedForm {
  index: number;
  action: string;
  botpoison: boolean;
}

type ScannedEntry = ScannedSkip | ScannedForm;

interface FillResult {
  stage: 'fill' | 'submit';
  ok: boolean;
  fired?: boolean;
  error?: string;
}

export async function verifyFormDelivery(distRoot: string): Promise<FormDeliveryReport> {
  const root = resolve(distRoot);
  const policies = readHeaderPolicies(root);
  const report: FormDeliveryReport = {
    dist_root: root,
    policy_status: existsSync(join(root, '_headers')) ? 'headers' : 'no_headers',
    pages: [],
    findings: [],
    violations: [],
    aborted_requests: [],
    skipped_forms: [],
    limits: LIMITS,
  };
  const aborted = new Set<string>();
  const addFinding = (page: string, formIndex: number, formAction: string, reason: string, detail: string, violations: readonly CspViolation[]): void => {
    report.findings.push({ page, form_index: formIndex, form_action: formAction, reason, detail, violations: dedupeViolations(violations) });
  };
  const routes = pageRoutes(root);
  if (routes.length === 0) {
    addFinding('', -1, '', 'helper_error', 'no built HTML pages found in dist', []);
    return report;
  }

  const server = await serveWithHeaders(root, policies);
  const runtime = mintBrowserRuntime('form-delivery-');
  const { chromium } = await import('@playwright/test');
  const browser = await launchTestBrowser(chromium, { headless: true, env: { TMPDIR: runtime.dir } });
  // A page that died mid-run (navigation timeout, renderer kill, blocked
  // main thread) can stall or reject its close; none of that changes the
  // report, so race every close and track the browser's.
  const closeRace = (promise: Promise<unknown>, ms: number): Promise<boolean> =>
    new Promise((done) => {
      const timer: ReturnType<typeof setTimeout> = setTimeout(() => done(false), ms);
      const finished = (): void => {
        clearTimeout(timer);
        done(true);
      };
      void promise.then(finished, finished);
    });
  try {
    const context = await browser.newContext();
    await context.tracing.start({ screenshots: true, snapshots: true });
    await context.routeWebSocket('**/*', async (socket) => {
      aborted.add(socket.url());
      await socket.close();
    });

    let pageViolations: CspViolation[] = [];
    await context.exposeBinding('__fdViolation', (_source: unknown, violation: CspViolation) => {
      pageViolations.push({ violatedDirective: violation.violatedDirective, blockedURI: violation.blockedURI });
    });
    await context.addInitScript(() => {
      const push = (event: Event): void => {
        const violation = event as unknown as CspViolation;
        const hook = (window as unknown as { __fdViolation?: (value: CspViolation) => void }).__fdViolation;
        if (hook !== undefined) {
          hook({ violatedDirective: violation.violatedDirective, blockedURI: violation.blockedURI });
        }
      };
      // Capture at both targets: Chromium dispatches the event to the
      // violating element when there is one and to document otherwise.
      document.addEventListener('securitypolicyviolation', push, true);
      window.addEventListener('securitypolicyviolation', push, true);
    });

    let lastBotpoisonActivity = 0;
    let botpoisonInflight = 0;
    await context.route('**/*', async (route) => {
      const request = route.request();
      const url = request.url();
      let parsed: URL;
      try {
        parsed = new URL(url);
      } catch {
        await quietRoute(route.continue());
        return;
      }
      if (parsed.origin === server.origin || (parsed.protocol !== 'http:' && parsed.protocol !== 'https:')) {
        await quietRoute(route.continue());
        return;
      }
      if (parsed.hostname === 'unpkg.com' && parsed.pathname.startsWith('/@botpoison/browser')) {
        await quietRoute(route.fulfill({ contentType: 'application/javascript', body: readFileSync(SDK_RECORDING) }));
        return;
      }
      if (parsed.hostname === 'api.botpoison.com') {
        lastBotpoisonActivity = Date.now();
        if (request.method() === 'POST' && parsed.pathname === '/challenge') {
          const modulus = randomBytes(33);
          modulus[0] = modulus[0] | 0x80; // nonzero leading byte, nontrivial modulus
          await quietRoute(route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({ payload: { nonce: 'fd-' + randomBytes(8).toString('hex'), modulus: modulus.toString('base64'), squarings: 5 } }),
          }));
          return;
        }
        if (request.method() === 'POST' && parsed.pathname === '/session') {
          await quietRoute(route.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' }));
          return;
        }
        await quietRoute(route.abort());
        aborted.add(url);
        return;
      }
      if (isSubmitHost(parsed.hostname)) {
        await quietRoute(route.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' }));
        return;
      }
      await quietRoute(route.abort());
      aborted.add(url);
    });

    const page = await context.newPage();
    const posts: { url: string; body: string | null }[] = [];
    const isBotpoison = (requestUrl: string): boolean => {
      try {
        return new URL(requestUrl).hostname === 'api.botpoison.com';
      } catch {
        return false;
      }
    };
    // Stamp activity and count in-flight requests at request events, not in
    // the route handler: routing dispatches serially and can lag over a
    // second under load, while issue events arrive promptly. A delivery
    // stall also delays finish events, keeping inflight high, so a stalled
    // run can never look quiet.
    page.on('request', (request) => {
      if (isBotpoison(request.url())) {
        lastBotpoisonActivity = Date.now();
        botpoisonInflight += 1;
        return;
      }
      if (request.method() !== 'POST') return;
      let hostname = '';
      try {
        hostname = new URL(request.url()).hostname;
      } catch {
        hostname = '';
      }
      posts.push({ url: request.url(), body: request.postData() });
    });
    const closeBotpoisonRequest = (request: { url(): string }): void => {
      if (isBotpoison(request.url())) {
        lastBotpoisonActivity = Date.now();
        botpoisonInflight = Math.max(0, botpoisonInflight - 1);
      }
    };
    page.on('requestfinished', closeBotpoisonRequest);
    page.on('requestfailed', closeBotpoisonRequest);

    const collectPageViolations = (): void => {
      for (const violation of dedupeViolations(pageViolations)) {
        report.violations.push(violation);
        try {
          const url = new URL(violation.blockedURI);
          if (url.origin !== server.origin && (url.protocol === 'http:' || url.protocol === 'https:')) {
            aborted.add(violation.blockedURI);
          }
        } catch {
          /* non-URL blockedURI (inline, eval) is not an aborted request */
        }
      }
    };

    // Playwright's own goto timeout starves under **/* route interception on
    // a page whose main thread is blocked, so a side-channel watch enforces
    // the navigation deadline instead.
    const navigate = (pageUrl: string): Promise<null | Error> =>
      new Promise((done) => {
        const timer: ReturnType<typeof setTimeout> = setTimeout(() => done(new Error('goto: Timeout ' + NAVIGATION_TIMEOUT_MS + 'ms exceeded.')), NAVIGATION_TIMEOUT_MS + 5_000);
        const finished = (error: null | Error): void => {
          clearTimeout(timer);
          done(error);
        };
        void page.goto(pageUrl, { timeout: NAVIGATION_TIMEOUT_MS }).then(() => finished(null), (error: Error) => finished(error));
      });

    for (const route of routes) {
      pageViolations = [];
      posts.length = 0;
      const pageUrl = server.origin + route;
      let navigated = false;
      const navError = await navigate(pageUrl);
      if (navError === null) {
        navigated = true;
      } else {
        const reason = errorMessage(navError).toLowerCase().includes('timeout') ? 'navigation_timeout' : 'helper_error';
        addFinding(route, -1, '', reason, 'page.goto ' + pageUrl + ' failed: ' + errorMessage(navError), pageViolations);
      }
      report.pages.push(route);
      if (!navigated) {
        collectPageViolations();
        continue;
      }

      const scanned = await page.evaluate((): ScannedEntry[] => {
        const out: ScannedEntry[] = [];
        document.querySelectorAll('form').forEach((form, index) => {
          const method = (form.getAttribute('method') ?? 'get').toLowerCase();
          if (method !== 'post') {
            out.push({ skip: 'get_method' });
            return;
          }
          if (form.querySelector('input[type="file"]') !== null) {
            out.push({ skip: 'file_input' });
            return;
          }
          let parsed: URL | null = null;
          try {
            parsed = new URL(form.action);
          } catch {
            parsed = null;
          }
          if (parsed === null || parsed.protocol !== 'https:') {
            out.push({ skip: 'action_not_https' });
            return;
          }
          out.push({ index, action: parsed.href, botpoison: form.hasAttribute('data-botpoison-public-key') });
        });
        return out;
      });

      for (const [formIndex, entry] of scanned.entries()) {
        if ('skip' in entry) {
          report.skipped_forms.push({ page: route, form_index: formIndex, reason: entry.skip });
          continue;
        }
        const action = entry.action;
        // A previous submit navigated away (native or Botpoison form.submit):
        // reload the page before touching the next form.
        if (!page.url().startsWith(server.origin)) {
          const reloadError = await navigate(pageUrl);
          if (reloadError !== null) {
            const reason = errorMessage(reloadError).toLowerCase().includes('timeout') ? 'navigation_timeout' : 'helper_error';
            addFinding(route, formIndex, action, reason, 'page.goto ' + pageUrl + ' for form ' + formIndex + ' failed: ' + errorMessage(reloadError), pageViolations);
            continue;
          }
        }

        posts.length = 0;
        let result: FillResult;
        try {
          result = await page.evaluate((index): FillResult => {
            const form = document.querySelectorAll('form')[index];
            if (form === undefined) {
              return { stage: 'fill', ok: false, error: 'form ' + index + ' no longer in the document' };
            }
            const submitterSelector = 'button:not([type]), button[type="submit"], button[type="image"], input[type="submit"], input[type="image"]';
            const submitters = Array.from(form.querySelectorAll(submitterSelector)).filter((el) => !(el as HTMLButtonElement).disabled);
            if (submitters.length === 0) {
              return { stage: 'fill', ok: false, error: 'no enabled submit control' };
            }
            const fields = Array.from(form.querySelectorAll('input, textarea, select')) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[];
            for (const el of fields) {
              if (el.required && el.disabled) {
                return { stage: 'fill', ok: false, error: 'required ' + el.tagName.toLowerCase() + ' name="' + el.name + '" is disabled' };
              }
            }
            for (const el of fields) {
              if (el.disabled || !el.required) continue;
              if (el instanceof HTMLTextAreaElement) {
                el.value = 'Test';
              } else if (el instanceof HTMLSelectElement) {
                const option = Array.from(el.options).find((candidate) => !candidate.disabled && candidate.value !== '');
                if (option === undefined) {
                  return { stage: 'fill', ok: false, error: 'select name="' + el.name + '" has no usable option' };
                }
                el.value = option.value;
              } else {
                const type = (el.getAttribute('type') ?? 'text').toLowerCase();
                if (type === 'checkbox') {
                  el.checked = true;
                } else if (type === 'radio') {
                  const group = Array.from(form.elements).filter((candidate): candidate is HTMLInputElement =>
                    candidate instanceof HTMLInputElement && candidate.type === 'radio' && candidate.name === el.name);
                  (group.find((candidate) => !candidate.disabled) ?? el).checked = true;
                } else if (type === 'email') {
                  el.value = 'lead@example.test';
                } else if (type === 'tel') {
                  el.value = '+15551234567';
                } else if (type === 'number') {
                  el.value = '1';
                } else {
                  el.value = 'Test';
                }
              }
            }
            let fired = false;
            form.addEventListener('submit', () => { fired = true; }, { once: true });
            try {
              form.requestSubmit();
            } catch (error) {
              return { stage: 'submit', ok: false, error: 'requestSubmit threw: ' + (error instanceof Error ? error.message : String(error)) };
            }
            return { stage: 'submit', ok: true, fired };
          }, formIndex);
        } catch (error) {
          addFinding(route, formIndex, action, 'helper_error', 'fill/submit evaluation failed: ' + errorMessage(error), pageViolations);
          continue;
        }
        if (!result.ok) {
          const reason = result.stage === 'fill' ? 'unfillable' : 'helper_error';
          addFinding(route, formIndex, action, reason, result.error ?? 'fill/submit failed', pageViolations);
          continue;
        }
        if (result.fired === false) {
          addFinding(route, formIndex, action, 'unfillable', 'requestSubmit did not fire a submit event (validation or submitter rejected it)', pageViolations);
          continue;
        }

        const submitStart = Date.now();
        let quietSince = 0;
        for (;;) {
          const now = Date.now();
          if (posts.length === 1 && quietSince === 0) quietSince = now;
          const done = settleDone({
            elapsedMs: now - submitStart,
            posts: posts.length,
            botpoisonInflight,
            msSinceBotpoisonActivity: now - lastBotpoisonActivity,
            quietMs: quietSince === 0 ? 0 : now - quietSince,
          });
          if (done) break;
          await new Promise((resolvePromise) => setTimeout(resolvePromise, 100));
        }

        if (posts.length === 0) {
          const zeroReason = classifyZeroPost(
            Date.now() - submitStart,
            pageViolations.some((violation) => violation.violatedDirective.includes('form-action')),
          );
          if (zeroReason === 'submit_timeout') {
            addFinding(route, formIndex, action, 'submit_timeout', 'no POST observed within ' + SUBMIT_TIMEOUT_MS + 'ms of requestSubmit', pageViolations);
          } else if (zeroReason === 'form_action_blocked') {
            addFinding(route, formIndex, action, 'form_action_blocked', 'the submit POST was blocked by a form-action policy', pageViolations);
          } else {
            addFinding(route, formIndex, action, 'no_post', 'submit fired but no POST reached the wire', pageViolations);
          }
        } else if (posts.length > 1) {
          addFinding(route, formIndex, action, 'multiple_posts', 'submit produced ' + posts.length + ' POSTs: ' + posts.map((post) => post.url).join(', '), pageViolations);
        } else if (posts[0].url !== action) {
          addFinding(route, formIndex, action, 'wrong_action', 'submit posted to ' + posts[0].url + ' instead of the form action', pageViolations);
        } else if (entry.botpoison && !bodyCarriesBotpoison(posts[0].body)) {
          addFinding(route, formIndex, action, 'missing_botpoison_field', 'form declares data-botpoison-public-key but the POST body has no _botpoison field', pageViolations);
        }
      }
      collectPageViolations();
    }

    report.aborted_requests = [...aborted];
    await closeRace(page.close(), 5_000);
    // Tracing on a wedged context can leave pending native work that stalls
    // the process at exit; stop it under the same race.
    try { await closeRace(context.tracing.stop(), 5_000); } catch { /* tracing already stopped */ }
    await closeRace(context.close(), 5_000);
  } finally {
    report.aborted_requests = report.aborted_requests.length > 0 ? report.aborted_requests : [...aborted];
    await closeRace(browser.close(), 5_000);
    // browser.close() kills only the main process; renderer/gpu children of
    // a wedged browser outlive it and hold the CLI's pipes, so reap the
    // profile tree under our runtime dir (no-op when the tree is gone).
    try {
      const profileDirs = readdirSync(runtime.dir)
        .filter((entry) => entry.startsWith('playwright_'))
        .map((entry) => join(runtime.dir, entry));
      stopBrowsersByProfiles(profileDirs);
    } catch { /* runtime dir already gone */ }
    removeBrowserRuntime(runtime);
    try { await server.close(); } catch { /* already closed */ }
  }
  return report;
}

// The report on stdout is the contract; the exit code records whether
// findings exist. An unreferenced fuse self-SIGKILLs if pending native
// work ever defers process.exit on a wedged page, so the process can
// never hang past its report.
const exitCli = (code: number): never => {
  setTimeout(() => { try { process.kill(process.pid, 'SIGKILL'); } catch { /* dead */ } }, 5_000).unref();
  process.exit(code);
};

if (import.meta.main) {
  const distRoot = process.argv[2];
  if (distRoot === undefined) {
    console.error('usage: bun verify-form-delivery.ts <dist_root>');
    exitCli(2);
  }
  try {
    const report = await verifyFormDelivery(distRoot);
    writeSync(1, JSON.stringify(report) + '\n');
    exitCli(report.findings.length > 0 ? 1 : 0);
  } catch (error) {
    const report: FormDeliveryReport = {
      dist_root: resolve(distRoot),
      policy_status: existsSync(join(resolve(distRoot), '_headers')) ? 'headers' : 'no_headers',
      pages: [],
      findings: [{
        page: '',
        form_index: -1,
        form_action: '',
        reason: 'helper_error',
        detail: 'run failed: ' + errorMessage(error),
        violations: [],
      }],
      violations: [],
      aborted_requests: [],
      skipped_forms: [],
      limits: LIMITS,
    };
    writeSync(1, JSON.stringify(report) + '\n');
    exitCli(1);
  }
}
