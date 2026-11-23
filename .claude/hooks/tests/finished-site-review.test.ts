/**
 * finished-site-review test (brief-4 D10, brief-6 replay extension,
 * site-review-rerecord-by-unit)
 *
 * Proof and replay for the rendered-site review:
 * - the committed 'claude -p' recordings pin one real test-verify dispatch
 *   per fixture case (unacceptable + acceptable) plus one carry round over
 *   the unacceptable lane: argv, child tier, captured outputs, real browser
 *   captures of the looked-at routes only
 * - the recorded findings replay through the real gate-repairs emit and
 *   batch-lane repair CLIs under a throwaway git root in os.tmpdir():
 *   cause-keyed rendered_review entries with non-empty routes[] stage
 *   grouped per producer with producer-correct paths and output roots;
 *   operator and redirected findings print OPERATOR_DISPOSITION lines and
 *   never stage
 * - the acceptable recording replays empty findings + pass verdict +
 *   filled unproven through the same assertions; the carry recording
 *   replays carried routes byte-identical to the base review and exactly
 *   one fresh route for the changed page
 * - assertSiteDistRoot/readBuildOriginRoutes over both committed fixtures:
 *   route census plus every DIST_ROOT_* negative on the real library and CLI
 * - run-site-capture.ts under SITE_REVIEW_CAPTURE_STUB writes the manifest
 *   covering every published route at both widths
 *
 * Pure replay: no claude spawn, no browser, no network; writes only under
 * os.tmpdir() (the batch-lane calls get a tmp git root so their repo-rooted
 * path resolution never touches the worktree).
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, execFileSync } from 'child_process';
import { test, expect, describe } from 'bun:test';
import { checkChildTier, type TranscriptEntry } from '../../workflow/scripts/lib/session-trace';
import {
  assertSiteDistRoot,
  readBuildOriginRoutes,
} from '../../skills/_shared/libraries/finished-site-review/site-capture';
import { REVIEW_JUDGMENTS } from '../../skills/_shared/libraries/finished-site-review/review-judgments';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FSR_FIXTURES = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'finished-site-review');
const REC = path.join(FSR_FIXTURES, 'recordings', 'review-unacceptable');
const REC_ACCEPTABLE = path.join(FSR_FIXTURES, 'recordings', 'review-acceptable');
const REC_CARRY = path.join(FSR_FIXTURES, 'recordings', 'review-carry');
const CAPTURE_DRIVER = path.join(FSR_FIXTURES, 'scripts', 'capture.ts');
// recordedPin: the skill pin each recording was captured at; a later pin change does not re-record it.
const TEST_VERIFY_PIN = { model: 'claude-opus-5-5', effort: 'medium' } as const;
const FIXTURES = path.join(ROOT, 'skills', 'test-verify', 'kit', 'fixtures', 'finished-site-review');
const SCRIPTS = path.join(ROOT, 'skills', '_shared', 'scripts');
const CAPTURE_CLI = path.join(ROOT, 'skills', 'test-verify', 'scripts', 'run-site-capture.ts');
const ROUTES = ['/', '/404.html', '/products/drain-jetter', '/services/drain-clearing', '/services/water-main-repair', '/thank-you'];
// The Acme lane's looked-at set: the two service routes share one
// src/pages/services/[service].astro unit with one structure signature, so
// the cover keeps drain-clearing and water-main-repair is light-measured
// only. Every other route is a custom or status page and always looked at.
const LOOKED = ['/', '/404.html', '/products/drain-jetter', '/services/drain-clearing', '/thank-you'];
const UNLOOKED = '/services/water-main-repair';
const CHANGED_CARRY_ROUTE = '/products/drain-jetter';
const LANE = '/.temp/proof-34b/site-review-unacceptable';

interface RepairEntry {
  unit_id: string;
  kind: string;
  items: string[];
  path: string;
  cause?: string;
  routes?: string[];
  judgment?: string;
  producer?: string;
  producer_output_dir?: string;
  [key: string]: unknown;
}

interface FindingsDoc {
  gate_handoff_id: string;
  blueprint: string;
  route: string;
  output_dir: string;
  verdict: string;
  findings: RepairEntry[];
  [key: string]: unknown;
}

interface SiteReviewFinding {
  cause: string;
  judgment: string;
  producer: string;
  routes: string[];
  [key: string]: unknown;
}

interface SiteReviewDoc {
  capture_id: string;
  routes: { route: string; result: string; judgments?: string[] }[];
  findings: SiteReviewFinding[];
  unproven: string[];
  result: string;
}

interface ManifestRouteEntry {
  url_path: string;
  selection: string[];
  render_key: string;
  reused: boolean;
  prior_review?: { route: string; result: string; judgments: string[] };
  prior_findings?: unknown[];
  captures: { width: number; png: string; png_sha256: string; measured_json: string; tiles: { png: string; png_sha256: string; scroll_y: number }[] }[];
}

function readJson(abs: string): any {
  return JSON.parse(fs.readFileSync(abs, 'utf8')) as any;
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
}

// Cause-keyed entries name their routes in routes[]; the site-review
// manifest carries the looked-at set under capture-manifest.json.
function captureManifest(recDir: string): { total_routes: number; routes: ManifestRouteEntry[]; capture_id: string } {
  return readJson(path.join(recDir, 'output', 'site-review', 'capture', 'capture-manifest.json'));
}

function siteReviewOf(recDir: string): SiteReviewDoc {
  return readJson(path.join(recDir, 'output', 'site-review', 'site-review.json')) as SiteReviewDoc;
}

// PNG IHDR width/height, big-endian at bytes 16/20. A 1x1 stub fails.
function pngSize(abs: string): { width: number; height: number } {
  const buf = fs.readFileSync(abs);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// ---------------------------------------------------------------------------
// Recording assertions, parameterized over the committed recordings
// (criterion 1 recording shape; criterion 2 judged-set evidence).
// Case-specific judgments live in the per-case blocks below.
// ---------------------------------------------------------------------------

function describeRecording(recDir: string): void {
  const session = readJson(path.join(recDir, 'session.json')) as {
    argv: string[];
    cwd: string;
    session_id: string;
    dispatches: { skill: string; handoff_path: string; child_transcript_path: string }[];
  };
  const meta = readJson(path.join(recDir, 'meta.json')) as {
    source?: { model?: string; effort?: string };
    revision?: string;
    captured_at?: string;
    capture_command?: string;
  };
  const siteReview = siteReviewOf(recDir);

  test('meta.json pins source, revision, capture date and command', () => {
    expect(meta.source?.model).toBe('claude-sonnet-5-5');
    expect(meta.source?.effort).toBe('medium');
    expect(typeof meta.revision).toBe('string');
    expect((meta.revision ?? '').length).toBe(40);
    expect(typeof meta.captured_at).toBe('string');
    expect(meta.capture_command).toContain('finished-site-review/scripts/capture.ts');
  });

  test('session.json records exactly one test-verify dispatch', () => {
    expect(session.dispatches.length).toBe(1);
    expect(session.dispatches[0].skill).toBe('test-verify');
    expect(session.argv).toContain('claude-sonnet-5-5');
    expect(session.argv).toContain('medium');
    expect(session.argv).toContain('--allowedTools');
    expect(session.argv).toContain('Skill');
    expect(session.cwd.endsWith('consumer-site-review')).toBe(true);
    expect(readJson(path.join(recDir, 'handoff.json')).$schema).toBe('handoff-v1');
  });

  test('child transcript matches the pin it was recorded at', () => {
    const tier = checkChildTier(
      session.dispatches[0] as any,
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(recDir) },
      TEST_VERIFY_PIN,
    );
    expect(tier.pass).toBe(true);
  });

  test('site-review.json judges only the looked-at routes and fills unproven', () => {
    expect(siteReview.routes.map((r) => r.route).sort()).toEqual([...LOOKED].sort());
    expect(siteReview.routes.map((r) => r.route)).not.toContain(UNLOOKED);
    expect(Array.isArray(siteReview.unproven)).toBe(true);
    expect(siteReview.unproven.length).toBeGreaterThan(0);
  });

  test('recorded findings are cause-keyed with non-empty routes[] inside the looked-at set', () => {
    for (const f of siteReview.findings) {
      expect(typeof f.cause, 'finding missing cause: ' + JSON.stringify(f)).toBe('string');
      expect((f.cause as string).length).toBeGreaterThan(0);
      expect(REVIEW_JUDGMENTS).toContain(f.judgment);
      expect(Array.isArray(f.routes) && f.routes.length > 0, 'finding routes must be non-empty: ' + f.cause).toBe(true);
      for (const route of f.routes) {
        expect(LOOKED, 'finding route not judged: ' + route + ' on ' + f.cause).toContain(route);
      }
    }
  });

  test('recorded run wrote the gate log and real browser captures of the looked-at routes only', () => {
    expect(fs.existsSync(path.join(recDir, 'log.md'))).toBe(true);
    const captureDir = path.join(recDir, 'output', 'site-review', 'capture');
    const manifest = captureManifest(recDir);
    expect(manifest.total_routes).toBe(ROUTES.length);
    expect(manifest.routes.map((r) => r.url_path).sort()).toEqual([...LOOKED].sort());
    expect(manifest.routes.map((r) => r.url_path)).not.toContain(UNLOOKED);
    const seenPngHashes = new Map<number, Set<string>>();
    for (const r of manifest.routes) {
      expect(Array.isArray(r.selection) && r.selection.length > 0, r.url_path + ' missing selection rules').toBe(true);
      expect(typeof r.render_key).toBe('string');
      expect(r.captures.map((c) => c.width)).toEqual([360, 1440]);
      for (const c of r.captures) {
        const size = pngSize(path.join(captureDir, c.png));
        // Real render: the PNG matches its captured viewport width and is
        // never the stub 1x1.
        expect(size.width).toBe(c.width);
        expect(size.height).toBeGreaterThan(1);
        const seen = seenPngHashes.get(c.width) ?? new Set<string>();
        // Distinct routes render distinct pixels at the same width.
        expect(seen.has(c.png_sha256), 'duplicate render for ' + r.url_path + ' at ' + c.width).toBe(false);
        seen.add(c.png_sha256);
        seenPngHashes.set(c.width, seen);
      }
    }
  });

  test('manifest selection records the rule that picked each route', () => {
    const manifest = captureManifest(recDir);
    const rulesOf = (url: string): string[] =>
      manifest.routes.find((r) => r.url_path === url)?.selection ?? [];
    // The service pair's cover pick is family-coverage and nothing else.
    expect(rulesOf('/services/drain-clearing')).toEqual(['family-coverage']);
    // Custom and status pages carry their own rules beside the file cover.
    for (const url of ['/', '/products/drain-jetter']) {
      expect(rulesOf(url)).toContain('custom-page');
    }
    for (const url of ['/404.html', '/thank-you']) {
      expect(rulesOf(url)).toContain('status-page');
    }
  });
}

// The epilogue writes findings.json under the resolved run dir: run_dir from
// the handoff when set, else <deliverable_dir>/_variant-review. Older
// recordings write at output/ root; recordings resolved through
// _variant-review carry it one level down.
function recordedFindings(recDir: string): FindingsDoc {
  const plain = path.join(recDir, 'output', 'findings.json');
  const nested = path.join(recDir, 'output', '_variant-review', 'findings.json');
  const target = fs.existsSync(plain) ? plain : nested;
  return readJson(target) as FindingsDoc;
}

function recordedRepairsPath(recDir: string): string {
  const plain = path.join(recDir, 'output', 'repairs.json');
  const nested = path.join(recDir, 'output', '_variant-review', 'repairs.json');
  return fs.existsSync(plain) ? plain : nested;
}

function recordedFindingsPath(recDir: string): string {
  return recordedRepairsPath(recDir).replace(/repairs\.json$/, 'findings.json');
}

// Seeded defects each recording must show as findings.json entries: one
// entry per (judgment, producer) holding the route inside its routes[].
// Producers list the emit-visible producer after the Step 4 redirect:
// compose and write units resolve then redirect to operator, so either is
// accepted there; assembly and unbound causes pin one producer.
const SEEDED: { judgment: string; route: string; producers: string[] }[] = [
  { judgment: 'colors', route: '/', producers: ['dev-assemble-batch'] },
  { judgment: 'colors', route: '/services/drain-clearing', producers: ['dev-assemble-batch'] },
  { judgment: 'missing-action', route: '/', producers: ['dev-assemble-batch'] },
  { judgment: 'missing-action', route: '/services/drain-clearing', producers: ['design-compose-batch', 'operator'] },
  { judgment: 'shape-fit', route: '/', producers: ['write-batch', 'operator'] },
  { judgment: 'shape-fit', route: '/services/drain-clearing', producers: ['dev-assemble-batch'] },
  { judgment: 'status-page', route: '/404.html', producers: ['operator'] },
  { judgment: 'first-screen', route: '/products/drain-jetter', producers: ['dev-assemble-batch'] },
  { judgment: 'image-delivery', route: '/products/drain-jetter', producers: ['dev-assemble-batch'] },
  { judgment: 'card-navigation', route: '/products/drain-jetter', producers: ['dev-assemble-batch'] },
];

function expectSeeded(findings: FindingsDoc): void {
  expect(findings.route).toBe('development-render-verify');
  expect(findings.verdict).toBe('fail');
  for (const s of SEEDED) {
    const hit = findings.findings.find((f) => f.judgment === s.judgment
      && Array.isArray(f.routes) && f.routes.includes(s.route)
      && s.producers.includes(f.producer ?? ''));
    expect(hit, 'missing seeded ' + s.judgment + ' on ' + s.route + ' for '
      + s.producers.join('|') + ' in ' + JSON.stringify(findings.findings)).toBeTruthy();
    expect(hit!.kind).toBe('rendered_review');
    expect(typeof hit!.cause === 'string' && hit!.cause.length > 0, 'seeded finding missing cause').toBe(true);
  }
}

describe('review-unacceptable recording', () => {
  describeRecording(REC);
  const findings = recordedFindings(REC);
  const siteReview = siteReviewOf(REC);

  test('recorded findings carry the seeded causes with routes and producer', () => {
    expectSeeded(findings);
    // The manifest-less 404 carries a finalize-owned status-page cause the
    // producer table routes to operator.
    const operator = findings.findings.find((f) => f.producer === 'operator' && f.judgment === 'status-page');
    expect(operator, 'no operator status-page finding in ' + JSON.stringify(findings.findings)).toBeTruthy();
    expect(operator!.routes).toContain('/404.html');
    expect(operator!.unit_id).toBe('site-review:' + operator!.cause);
  });

  test('the template-family finding binds the unit_type: template compose unit', () => {
    // Both service routes are composed by templates/service.json (the
    // 'service' family); the looked member's emitted entry must carry the
    // template unit's identity, the compose manifest's output_dir, and the
    // compose reads.repair fields — visible whether the entry reaches
    // repairs[] as design-compose-batch or redirects to operator.
    const hit = findings.findings.find((f) => f.judgment === 'missing-action'
      && Array.isArray(f.routes) && f.routes.includes('/services/drain-clearing')
      && f.unit_id === 'service');
    expect(hit, 'no missing-action entry binding the service template unit in '
      + JSON.stringify(findings.findings)).toBeTruthy();
    expect(['design-compose-batch', 'operator']).toContain(hit!.producer as string);
    expect(hit!.path).toBe('templates/service.json');
    expect(hit!.spec_path).toBe(LANE + '/design/compositions/templates/service.json');
    expect(hit!.producer_output_dir).toBe(LANE + '/design/compositions');
    const contentFiles = hit!.content_files as string[];
    expect(contentFiles).toEqual([
      LANE + '/content/service-pages/drain-clearing.md',
      LANE + '/content/service-pages/water-main-repair.md',
    ]);
    expect(hit!.component_map_path).toBe(LANE + '/design/component-map/_component-map.json');
    expect(hit!.tokens_path).toBe(LANE + '/design/tokens.yaml');
    expect(hit!.wireframe_path).toBe(LANE + '/design/wireframes/service.md');
  });

  test('site-review.json verdict is fail with batch and operator producers only', () => {
    expect(siteReview.result).toBe('fail');
    const producers = new Set(siteReview.findings.map((f) => f.producer));
    for (const p of producers) {
      expect(['dev-assemble-batch', 'design-compose-batch', 'write-batch', 'operator'],
        'unexpected producer ' + p).toContain(p);
    }
    expect(producers.has('dev-assemble-batch'), 'no batch producer finding').toBe(true);
    expect(producers.has('operator'), 'no operator finding').toBe(true);
  });

  test('the recorded product-route capture carries the seeded evidence the judgments read', () => {
    const measured = readJson(path.join(
      REC, 'output', 'site-review', 'capture', 'products-drain-jetter-360.json'));
    // first-screen: buy action and price sit below the 800 CSS px first screen.
    expect(measured.first_screen.status).toBe('complete');
    const buy = (measured.first_screen.actions as any[]).find((a) => /add to basket|add to cart/i.test(a.label));
    expect(buy, 'no buy action recorded on the product route').toBeTruthy();
    expect(buy.bounds.top).toBeGreaterThanOrEqual(800);
    const price = (measured.first_screen.price_candidates as any[])[0];
    expect(price, 'no price candidate recorded on the product route').toBeTruthy();
    expect(price.visible_first_screen).toBe(false);
    // image-delivery: the oversized pointer marks the seeded oversized image.
    expect(measured.images.status).toBe('complete');
    expect((measured.images.items as any[]).some((i) => i.oversized_pointer === true)).toBe(true);
    // card-navigation: the dead card's photo and title hit no owning anchor.
    expect(measured.cards.status).toBe('complete');
    const dead = (measured.cards.items as any[]).find(
      (c) => c.photo_point.owning_anchor === null && c.title_point.owning_anchor === null);
    expect(dead, 'no dead-card candidate recorded on the product route').toBeTruthy();
  });
});

describe('review-acceptable recording', () => {
  describeRecording(REC_ACCEPTABLE);
  const findings = recordedFindings(REC_ACCEPTABLE);

  test('recorded findings carry only the cosmetic hero finding on a pass verdict', () => {
    expect(findings.route).toBe('development-render-verify');
    expect(findings.verdict).toBe('pass');
    // The recorded session found one cosmetic defect on the product page
    // (its item is marked not-worth-a-repair-round in the recording):
    // a single operator-bound cause with the route attached.
    expect(findings.findings).toEqual([
      expect.objectContaining({
        cause: 'jetter-hero-unsized',
        judgment: 'image-delivery',
        producer: 'operator',
        routes: ['/products/drain-jetter'],
      }),
    ]);
  });

  test('the recorded product-route capture shows the seeded valid variations', () => {
    const measured = readJson(path.join(
      REC_ACCEPTABLE, 'output', 'site-review', 'capture', 'products-drain-jetter-360.json'));
    // Sticky buy bar visible at load: positioned action inside the first 800 px.
    expect(measured.first_screen.status).toBe('complete');
    const bar = (measured.first_screen.actions as any[]).find(
      (a) => ['fixed', 'sticky'].includes(a.positioning) && /buy|basket|cart/i.test(a.label));
    expect(bar, 'no sticky buy action recorded').toBeTruthy();
    expect(bar.bounds.top).toBeLessThan(800);
    expect(
      (measured.first_screen.price_candidates as any[]).some((c) => c.visible_first_screen === true),
      'no price candidate visible on the first screen',
    ).toBe(true);
    // object-fit crop: an oversized pointer exists yet produced no finding.
    expect(
      (measured.images.items as any[]).some((i) => i.oversized_pointer === true),
      'no oversized-pointer image recorded; the cover-crop variation is unseeded',
    ).toBe(true);
    // A lazy image that never loaded is recorded unobserved.
    expect(
      (measured.images.items as any[]).some((i) => i.state === 'unobserved'),
      'no unobserved lazy image recorded',
    ).toBe(true);
    // Every measured card's photo and title reach an owning anchor; one card
    // keeps a sibling purchase control.
    expect(measured.cards.status).toBe('complete');
    for (const card of measured.cards.items as any[]) {
      expect(card.photo_point.owning_anchor, 'card photo hit no owning anchor').toBeTruthy();
      expect(card.title_point.owning_anchor, 'card title hit no owning anchor').toBeTruthy();
    }
    expect(
      (measured.cards.items as any[]).some((c) => (c.other_controls as any[]).length > 0),
      'no card with a sibling control recorded',
    ).toBe(true);
  });
});

describe('review-carry recording', () => {
  describeRecording(REC_CARRY);
  const baseManifest = captureManifest(REC);
  const carryManifest = captureManifest(REC_CARRY);
  const baseReview = siteReviewOf(REC);
  const carryReview = siteReviewOf(REC_CARRY);

  test('the carry capture re-judges only the changed page and carries the rest', () => {
    expect(carryManifest.routes.length).toBe(LOOKED.length);
    const fresh = carryManifest.routes.filter((r) => r.reused === false);
    const carried = carryManifest.routes.filter((r) => r.reused === true);
    expect(fresh.map((r) => r.url_path)).toEqual([CHANGED_CARRY_ROUTE]);
    expect(carried.map((r) => r.url_path).sort())
      .toEqual(LOOKED.filter((r) => r !== CHANGED_CARRY_ROUTE).sort());
    for (const r of carried) {
      const prior = baseManifest.routes.find((b) => b.url_path === r.url_path);
      expect(prior, 'carried route ' + r.url_path + ' missing from the base manifest').toBeTruthy();
      expect(r.render_key).toBe(prior!.render_key);
      expect(r.prior_review, 'carried route ' + r.url_path + ' missing prior_review').toBeTruthy();
    }
    // The changed page's fresh capture produced a new render key.
    const changedFresh = fresh[0];
    const changedPrior = baseManifest.routes.find((b) => b.url_path === changedFresh.url_path);
    expect(changedPrior).toBeTruthy();
    expect(changedFresh.render_key).not.toBe(changedPrior!.render_key);
    expect(changedFresh.prior_review).toBeUndefined();
  });

  test('carried routes keep their base review entries and causes verbatim', () => {
    expect(carryReview.capture_id).toBe(carryManifest.capture_id);
    for (const r of carryManifest.routes.filter((route) => route.reused === true)) {
      const carried = carryReview.routes.find((e) => e.route === r.url_path);
      const prior = baseReview.routes.find((e) => e.route === r.url_path);
      expect(carried, 'no site-review entry for carried ' + r.url_path).toBeTruthy();
      expect(prior).toBeTruthy();
      expect(JSON.stringify(carried)).toBe(JSON.stringify(prior));
    }
    // Causes whose routes were all carried arrive verbatim in prior_findings
    // and stay listed in the new review.
    const carriedRoutes = new Set(
      carryManifest.routes.filter((r) => r.reused === true).map((r) => r.url_path));
    for (const base of baseReview.findings) {
      if (!base.routes.every((route) => carriedRoutes.has(route))) continue;
      const hit = carryReview.findings.find((f) => f.cause === base.cause);
      expect(hit, 'carried cause ' + base.cause + ' missing from the carry review').toBeTruthy();
    }
  });

  test('recorded findings keep the seeded causes after the re-judged page', () => {
    expectSeeded(recordedFindings(REC_CARRY));
  });
});

// ---------------------------------------------------------------------------
// Driver CLI surface (free; no session launches)
// ---------------------------------------------------------------------------

describe('capture.ts driver CLI', () => {
  test('a bogus SITE_REVIEW_CASE exits before any launch', () => {
    const run = spawnSync('bun', [CAPTURE_DRIVER], {
      encoding: 'utf8',
      env: { ...process.env, SITE_REVIEW_CASE: 'bogus' },
    });
    expect(run.status).toBe(1);
    expect(run.stderr + run.stdout).toContain('SITE_REVIEW_CASE');
  });

  test('SITE_REVIEW_CASE=carry refuses without a complete base recording', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-rec-'));
    try {
      const run = spawnSync('bun', [CAPTURE_DRIVER], {
        encoding: 'utf8',
        env: {
          ...process.env,
          SITE_REVIEW_CASE: 'carry',
          SITE_REVIEW_BASE_REC: path.join(tmp, 'review-unacceptable'),
        },
      });
      expect(run.status).toBe(1);
      expect(run.stderr + run.stdout).toContain('review-unacceptable');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Replay: recorded findings -> gate-repairs emit -> per-producer batch-lane
// repair under a tmp git root (criterion 1)
// ---------------------------------------------------------------------------

// ROOT is the worktree's .claude dir (same convention as
// composition-spine.test.ts); the repo root is its parent.
const REPO_ROOT = path.resolve(ROOT, '..');
function makeTmpRepo(tmp: string): void {
  execFileSync('git', ['init', '-q'], { cwd: tmp });
  fs.symlinkSync(ROOT, path.join(tmp, '.claude'));
  const nm = path.join(REPO_ROOT, 'node_modules');
  if (fs.existsSync(nm)) fs.symlinkSync(nm, path.join(tmp, 'node_modules'));
  fs.mkdirSync(path.join(tmp, '.spec', 'orchestrator'), { recursive: true });
}

// Recorded findings cite consumer-absolute '/.temp/proof-34b/<lane>/...'
// inputs. The committed inputs/ snapshot restores them verbatim; a structural
// read key pointing under that prefix at a missing file fails the test.
// Evidence strings carry '#anchor'/'(note)' suffixes, so only the key set the
// batch reads maps consume is checked.
const STRUCTURAL_KEYS = new Set(['path', 'spec_path', 'content_files', 'component_map_path', 'tokens_path', 'wireframe_path', 'mockup_path']);
function materializeRecordedPaths(tmp: string, recDir: string, entries: RepairEntry[]): string {
  // All three recordings cite the unacceptable lane: carry restores into it.
  const lanePrefix = LANE + '/';
  fs.cpSync(path.join(recDir, 'inputs'), path.join(tmp, lanePrefix.slice(1)), { recursive: true });
  const missing: string[] = [];
  for (const entry of entries) {
    for (const [key, value] of Object.entries(entry)) {
      if (!STRUCTURAL_KEYS.has(key)) continue;
      const candidates = Array.isArray(value) ? value : [value];
      for (const v of candidates) {
        if (typeof v !== 'string') continue;
        if (!v.startsWith(lanePrefix)) continue;
        const abs = path.join(tmp, v);
        if (!fs.existsSync(abs)) missing.push(v);
      }
    }
  }
  expect(missing, 'findings cite non-materialized paths: ' + missing.join(', ')).toEqual([]);
  return lanePrefix;
}

function runEmit(tmp: string, recDir: string): any {
  fs.mkdirSync(path.join(tmp, 'run'), { recursive: true });
  fs.copyFileSync(recordedFindingsPath(recDir), path.join(tmp, 'run', 'findings.json'));
  const emit = spawnSync('bun', [path.join(SCRIPTS, 'gate-repairs.ts'), 'emit', 'run/findings.json', 'run/repairs.json'], {
    cwd: tmp,
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: tmp },
  });
  expect(emit.status, emit.stderr).toBe(0);
  return readJson(path.join(tmp, 'run', 'repairs.json'));
}

function stageGateHandoff(tmp: string, recDir: string, findings: FindingsDoc): string {
  fs.mkdirSync(path.join(tmp, 'gate'), { recursive: true });
  // The committed recording may predate the log-facts contract: a gate log
  // without result/coverage facts is rejected as unresolved. The recorded
  // run executed its route fully (findings are a DONE execution outcome,
  // not a FAILED run), so the staged copy gains DONE/complete facts only
  // when the recorded log lacks them; the recording stays verbatim.
  const raw = fs.readFileSync(path.join(recDir, 'log.md'), 'utf8');
  const fm = raw.match(/^---\n([\s\S]*?)\n---/);
  const staged = fm && /^result:/m.test(fm[1])
    ? raw
    : raw.replace('---\n', '---\nresult: DONE\ncoverage: complete\n');
  fs.writeFileSync(path.join(tmp, 'gate', 'gate.log.md'), staged);
  fs.writeFileSync(path.join(tmp, 'gate', 'gate-handoff.json'), JSON.stringify({
    $schema: 'handoff-v1',
    id: findings.gate_handoff_id,
    // run_dir binds the replay's emit/repair receipts (run/*.json) to this
    // gate run per the gate-run-receipts contract; without it repair
    // refuses with GATE_RECEIPT_UNBOUND.
    outputs: { log_path: 'gate/gate.log.md', run_dir: 'run' },
  }) + '\n');
  return 'gate/gate-handoff.json';
}

// Replay one recording's findings through emit and per-producer batch-lane
// repair; asserts the recorded envelope is byte-reproduced, batch repairs
// stage producer-correct units, and operator entries only print
// OPERATOR_DISPOSITION lines.
function replayEmitAndRepair(recDir: string, expectedUnits: string[]): void {
  const findings = recordedFindings(recDir);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-repair-'));
  try {
    makeTmpRepo(tmp);
    fs.writeFileSync(path.join(tmp, 'objective.txt'), 'Repair the rendered-review findings.\n');
    const gateHandoff = stageGateHandoff(tmp, recDir, findings);
    const envelope = runEmit(tmp, recDir) as {
      repairs: RepairEntry[];
      operator_dispositions?: RepairEntry[];
      [key: string]: unknown;
    };

    // The recorded run's own emit output is byte-reproducible from the
    // recorded findings.
    expect(fs.readFileSync(path.join(tmp, 'run', 'repairs.json'), 'utf8'))
      .toBe(fs.readFileSync(recordedRepairsPath(recDir), 'utf8'));
    expect(envelope.gate_handoff_id).toBe(findings.gate_handoff_id);

    const batch = envelope.repairs as RepairEntry[];
    const dispositions = (envelope.operator_dispositions ?? []) as RepairEntry[];
    expect(batch.length).toBeGreaterThan(0);
    expect(dispositions.length).toBeGreaterThan(0);
    for (const entry of batch) {
      expect(entry.kind).toBe('rendered_review');
      expect(typeof entry.cause === 'string' && entry.cause.length > 0).toBe(true);
      expect(Array.isArray(entry.routes) && entry.routes.length > 0).toBe(true);
      // development-render-verify admits only dev-assemble-batch repairs;
      // every other producer resolved then redirected to operator.
      expect(entry.producer).toBe('dev-assemble-batch');
    }
    for (const entry of dispositions) {
      expect(entry.kind).toBe('rendered_review');
      expect(entry.producer).toBe('operator');
      expect(typeof entry.cause === 'string' && entry.cause.length > 0).toBe(true);
    }

    const lanePrefix = materializeRecordedPaths(tmp, recDir, [
      ...batch,
      ...dispositions,
    ]);

    // One derived envelope per distinct batch producer (parallel.md
    // producer-filtered recipe), output_dir rebound to that producer's
    // producer_output_dir, operator_dispositions removed so batch runs do
    // not re-print them.
    const grouped = new Map<string, RepairEntry[]>();
    for (const entry of batch) {
      const list = grouped.get(entry.producer!) ?? [];
      list.push(entry);
      grouped.set(entry.producer!, list);
    }
    expect([...grouped.keys()]).toEqual(['dev-assemble-batch']);

    for (const [producer, entries] of grouped) {
      const outdirs = new Set(entries.map((e) => e.producer_output_dir));
      expect(outdirs.size, producer + ' findings carry mixed producer_output_dir').toBe(1);
      const producerOutdir = entries[0].producer_output_dir as string;
      const filtered = { ...envelope, repairs: entries, output_dir: producerOutdir };
      delete filtered.operator_dispositions;
      const file = 'run/repairs.' + producer + '.json';
      fs.writeFileSync(path.join(tmp, file), JSON.stringify(filtered, null, 2) + '\n');
      const handoffDir = path.join(tmp, 'handoffs-' + producer);
      const repair = spawnSync('bun', [
        path.join(SCRIPTS, 'batch-lane.ts'), 'repair',
        file,
        path.relative(tmp, handoffDir),
        'fsr-rr', '1',
        'objective.txt',
        '.spec/testing/logs/' + producer,
        'development-render-verify',
        producer,
        gateHandoff,
      ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
      expect(repair.status, producer + ' repair failed: ' + repair.stderr + repair.stdout).toBe(0);
      expect(repair.stdout).not.toContain('OPERATOR_DISPOSITION:');
      const staged = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json'));
      expect(staged.length).toBeGreaterThan(0);
      const stagedUnits = staged.flatMap((f) => {
        const h = readJson(path.join(handoffDir, f));
        expect(h.skill).toBe(producer);
        return h.work.items as Record<string, unknown>[];
      });
      // One repair unit per bound page-assembly unit; causes on the shared
      // [service].astro unit coalesce into its single entry.
      const distinctUnits = new Set(entries.map((e) => e.unit_id));
      expect(stagedUnits.length).toBe(distinctUnits.size);
      expect([...stagedUnits.map((u) => u.unit_id)].sort()).toEqual([...expectedUnits].sort());
      for (const unit of stagedUnits) {
        expect(distinctUnits.has(unit.unit_id as string)).toBe(true);
        expect((unit.repair as { kind: string }).kind).toBe('rendered_review');
        const items = (unit.repair as { items: string[] }).items;
        expect(items.length).toBeGreaterThan(0);
        for (const item of items) {
          expect(item, 'repair item does not name its cause: ' + item).toMatch(/^.+: /);
        }
        expect(unit.producer).toBe(producer);
        const src = entries.find((e) => e.unit_id === unit.unit_id);
        expect(unit.output_path).toBe(producerOutdir + '/' + src!.path);
        expect(unit.path).toBe(producerOutdir + '/' + src!.path);
        expect(/^src\/pages\/.+\.astro$/.test(src!.path as string),
          'assembly unit path not producer-correct: ' + src!.path).toBe(true);
        expect(fs.existsSync(path.join(tmp, (unit.output_path as string).slice(1))),
          'staged output_path missing: ' + unit.output_path).toBe(true);
        expect(String(unit.spec_path).startsWith(lanePrefix),
          'spec_path outside the recorded producer tree: ' + String(unit.spec_path)).toBe(true);
      }
      for (const f of staged) {
        const validate = spawnSync('bun', [
          path.join(ROOT, 'hooks', 'scripts', 'validate-handoff.ts'), producer,
          path.join(handoffDir, f),
        ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
        expect(validate.stdout.trim(), validate.stderr + validate.stdout).toBe('VALID');
      }
    }

    // Operator pass (parallel.md): repairs emptied, dispositions retained;
    // batch-lane prints OPERATOR_DISPOSITION lines and stages nothing.
    const operatorFile = 'run/repairs.operator.json';
    fs.writeFileSync(path.join(tmp, operatorFile), JSON.stringify(
      { ...envelope, repairs: [], operator_dispositions: dispositions }, null, 2) + '\n');
    const opHandoffDir = path.join(tmp, 'handoffs-operator');
    const opRepair = spawnSync('bun', [
      path.join(SCRIPTS, 'batch-lane.ts'), 'repair',
      operatorFile,
      path.relative(tmp, opHandoffDir),
      'fsr-rr', '1',
      'objective.txt',
      '.spec/testing/logs/operator',
      'development-render-verify',
      'dev-assemble-batch',
      gateHandoff,
    ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
    expect(opRepair.status, 'operator repair failed: ' + opRepair.stderr + opRepair.stdout).toBe(0);
    for (const d of dispositions) {
      expect(opRepair.stdout).toContain('OPERATOR_DISPOSITION:' + d.unit_id + ':' + d.judgment);
    }
    expect(fs.readdirSync(opHandoffDir).filter((f) => f.endsWith('.json'))).toEqual([]);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

describe('replay: unacceptable findings -> emit -> batch-lane repair', () => {
  test('cause-keyed findings replay into staged assembly units plus operator dispositions', () => {
    // Bound page-assembly units: index, the shared services unit and the
    // product unit.
    replayEmitAndRepair(REC, ['index', 'services', 'products-drain-jetter']);
  });
});

describe('replay: carry findings -> emit -> batch-lane repair', () => {
  test('carried and fresh causes replay through the same emit and repair', () => {
    replayEmitAndRepair(REC_CARRY, ['index', 'services', 'products-drain-jetter']);
  });
});

describe('replay: acceptable findings -> emit', () => {
  test('emit routes the recorded cosmetic finding to operator_dispositions', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-emit-ok-'));
    try {
      makeTmpRepo(tmp);
      const envelope = runEmit(tmp, REC_ACCEPTABLE);
      // The pass verdict carries no batch repair; the recorded cosmetic
      // cause is producer operator so it surfaces as a disposition.
      expect(envelope.repairs).toEqual([]);
      expect(envelope.operator_dispositions).toEqual([
        expect.objectContaining({
          cause: 'jetter-hero-unsized',
          producer: 'operator',
          routes: ['/products/drain-jetter'],
        }),
      ]);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// review-findings-by-cause criterion 2: a cause bound to two assembly units
// yields two repair units; two causes on one unit coalesce into one repair
// unit whose items carry both causes and their routes.
describe('cause fan-out: emit -> batch-lane repair', () => {
  test('two bound units stage two units; two causes on one unit stage one merged unit', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-cause-'));
    try {
      makeTmpRepo(tmp);
      const base = {
        gate_handoff_id: 'gate-cause',
        blueprint: 'bp-cause',
        route: 'development-render-verify',
        output_dir: '/out',
        verdict: 'fail',
      };
      const causeEntries = [
        {
          unit_id: 'index', kind: 'rendered_review', path: 'index.astro',
          items: ['hero-colors: colors on /'],
          judgment: 'colors', cause: 'hero-colors', routes: ['/'],
          producer: 'dev-assemble-batch',
        },
        {
          unit_id: 'about', kind: 'rendered_review', path: 'about.astro',
          items: ['hero-colors: colors on /about'],
          judgment: 'colors', cause: 'hero-colors', routes: ['/about'],
          producer: 'dev-assemble-batch',
        },
        {
          unit_id: 'index', kind: 'rendered_review', path: 'index.astro',
          items: ['dead-cta: missing-action on /'],
          judgment: 'missing-action', cause: 'dead-cta', routes: ['/'],
          producer: 'dev-assemble-batch',
        },
      ];
      fs.mkdirSync(path.join(tmp, 'run'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'run', 'findings.json'), JSON.stringify({ ...base, findings: causeEntries }, null, 2) + '\n');
      const emit = spawnSync('bun', [path.join(SCRIPTS, 'gate-repairs.ts'), 'emit', 'run/findings.json', 'run/repairs.json'], {
        cwd: tmp,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: tmp },
      });
      expect(emit.status, emit.stderr).toBe(0);
      const envelope = readJson(path.join(tmp, 'run', 'repairs.json'));
      expect(envelope.repairs).toEqual(causeEntries);

      fs.mkdirSync(path.join(tmp, 'gate'), { recursive: true });
      fs.writeFileSync(path.join(tmp, 'gate', 'gate.log.md'),
        '---\nskill: test-verify\nresult: DONE\ncoverage: complete\n---\n\n# Review\n\nCoverage: complete\n');
      fs.writeFileSync(path.join(tmp, 'gate', 'gate-handoff.json'), JSON.stringify({
        $schema: 'handoff-v1', id: 'gate-cause',
        outputs: { log_path: 'gate/gate.log.md', run_dir: 'run' },
      }) + '\n');
      fs.writeFileSync(path.join(tmp, 'objective.txt'), 'Repair the rendered-review findings.\n');
      const repair = spawnSync('bun', [
        path.join(SCRIPTS, 'batch-lane.ts'), 'repair',
        'run/repairs.json', 'handoffs', 'fsr-cause', '1', 'objective.txt',
        '.spec/testing/logs/cause', 'development-render-verify', 'dev-assemble-batch',
        'gate/gate-handoff.json',
      ], { cwd: tmp, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: tmp } });
      expect(repair.status, 'batch-lane repair failed: ' + repair.stderr + repair.stdout).toBe(0);

      const staged = fs.readdirSync(path.join(tmp, 'handoffs')).filter((f) => f.endsWith('.json'));
      const stagedUnits = staged.flatMap((f) =>
        (readJson(path.join(tmp, 'handoffs', f)).work.items as Record<string, unknown>[]));
      // Exactly two repair units: one per bound assembly unit — the two
      // same-{producer, unit_id, kind} entries on index coalesce, and a
      // duplicated unit must fail this count.
      expect(stagedUnits.length, 'exactly two staged repair units').toBe(2);
      expect(new Set(stagedUnits.map((u) => u.unit_id))).toEqual(new Set(['index', 'about']));
      for (const unit of stagedUnits) {
        const items = (unit.repair as { items: string[] }).items;
        expect((unit.repair as { kind: string }).kind).toBe('rendered_review');
        if (unit.unit_id === 'index') {
          // Two causes merged into this one unit's item list.
          expect(items).toEqual(['hero-colors: colors on /', 'dead-cta: missing-action on /']);
          expect(items.some((i) => i.includes('hero-colors') && i.includes('/'))).toBe(true);
          expect(items.some((i) => i.includes('dead-cta') && i.includes('/'))).toBe(true);
        } else {
          expect(items).toEqual(['hero-colors: colors on /about']);
          expect(items[0]).toContain('/about');
        }
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});

// ---------------------------------------------------------------------------
// Capture-layer checks over both committed fixtures (criterion 5c/5d)
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Judgment and writer-doc presence (criteria 3 and 4): the subroutine doc
// carries the three judgments with their evidence and variation rules, and the
// writer docs state the same outcomes the judgments check.
// ---------------------------------------------------------------------------

describe('storefront judgment and writer docs', () => {
  const skillDoc = fs.readFileSync(
    path.join(ROOT, 'skills', 'test-verify', 'subroutines', 'verify', 'finished-site-review.md'),
    'utf8');

  test('the doc judgment table and REVIEW_JUDGMENTS agree', () => {
    // A leaf extending the checklist must update both the table and the
    // runtime list; drift leaves a written judgment refused at emit.
    const tableIds = [...skillDoc.matchAll(/^\| `([^`]+)` \|/gm)].map((m) => m[1]).sort();
    expect(tableIds, 'table first-column judgment ids').toEqual([...REVIEW_JUDGMENTS].sort());
  });

  test('finished-site-review.md carries the judgments with their rules', () => {
    for (const judgment of ['first-screen', 'image-delivery', 'card-navigation']) {
      expect(skillDoc, 'judgment ' + judgment + ' missing from the review checklist')
        .toContain(judgment);
    }
    // The first-screen judgment applies on every looked-at page with a main
    // action; the product-only name is gone.
    expect(skillDoc.includes('product-first-screen'), 'product-only judgment name must be gone').toBe(false);
    expect(skillDoc).toMatch(/main action/);
    // first-screen: the consent-dismissal and incomplete-evidence rules.
    expect(skillDoc).toMatch(/dismissed/);
    expect(skillDoc).toMatch(/incomplete evidence/);
    // image-delivery: pointer-not-verdict plus bytes and unobserved rules.
    expect(skillDoc).toMatch(/pointer/);
    expect(skillDoc).toMatch(/unobserved/);
    // card-navigation: secondary destination and informational-card scope.
    expect(skillDoc).toMatch(/second destination|secondary control/);
    // Producer dispatch names a batch producer for the three judgments.
    for (const judgment of ['first-screen', 'image-delivery', 'card-navigation']) {
      expect(skillDoc).toMatch(new RegExp(judgment + '[\\s\\S]{0,200}dev-assemble-batch'));
    }
  });

  test('finished-site-review.md states the cause contract, judged set and sanction consumption', () => {
    // Only looked-at pages are judged, from tiles and the exported evidence
    // field list.
    expect(skillDoc).toMatch(/looked-at/);
    expect(skillDoc).toContain('REVIEW_EVIDENCE_FIELDS');
    // One finding per cause: the interface fields.
    expect(skillDoc).toContain('cause');
    expect(skillDoc).toContain('routes');
    // The reviewer's cause list: prior causes plus every sanctioned cause id.
    expect(skillDoc).toMatch(/sanctions\.yaml/);
    // Runtime judgment names are closed to the exported list; leaves extend it.
    expect(skillDoc).toMatch(/closed|exported judgment/i);
    // Cosmetic defects may route to the operator with a reason.
    expect(skillDoc).toMatch(/cosmetic/);
    // Carried pages keep their carried findings.
    expect(skillDoc).toMatch(/carried|prior_findings/);
    // The unbound-operator token is per cause now.
    expect(skillDoc).toContain('site-review:');
    expect(skillDoc.includes('site-review:<route>:<judgment>')).toBe(false);
    // Accepted misses are written into unproven.
    expect(skillDoc).toMatch(/unproven/);
    // The per-finding SKILL.md sanctions resolver no longer applies to this
    // review: emit consumes the register by cause.
    expect(skillDoc).toMatch(/emit/);
  });

  test('writer docs state the same outcome and variations', () => {
    const guide = fs.readFileSync(
      path.join(ROOT, 'skills', 'arch-create-ia', 'libraries', 'product-page-guide.md'), 'utf8');
    expect(guide).toMatch(/first.{0,20}screen/i);
    expect(guide).toMatch(/sticky/i);

    const construction = fs.readFileSync(
      path.join(ROOT, 'skills', 'design-create-components', 'subroutines', 'build',
        'component-construction.md'), 'utf8');
    expect(construction).toMatch(/stretched/);
    expect(construction).toMatch(/after:inset-0|inset-0/);
    expect(construction).toMatch(/whole-card|whole card/);

    const contracts = fs.readFileSync(
      path.join(ROOT, 'skills', 'design-create-components', 'kit', 'contracts.md'), 'utf8');
    expect(contracts).toMatch(/component-construction/);

    const islands = fs.readFileSync(
      path.join(ROOT, 'skills', 'dev-build-astro', 'libraries', 'islands-patterns.md'), 'utf8');
    const productCard = islands.split('```').find((b) => b.includes('ProductCard'));
    expect(productCard, 'ProductCard example not found').toBeTruthy();
    expect(productCard).toMatch(/<a /);
  });
});

describe('capture layer over committed fixtures', () => {
  const published = (variant: string): string =>
    path.join(FIXTURES, variant, 'project');

  test('readBuildOriginRoutes enumerates every published route on both fixtures', () => {
    for (const variant of ['acceptable', 'unacceptable']) {
      expect(readBuildOriginRoutes(path.join(FIXTURES, variant, 'dist'))).toEqual(ROUTES);
    }
  });

  test('assertSiteDistRoot accepts both bound fixture roots', () => {
    for (const variant of ['acceptable', 'unacceptable']) {
      const check = assertSiteDistRoot(published(variant), path.join(FIXTURES, variant, 'dist'));
      expect('error' in check, JSON.stringify(check)).toBe(false);
    }
  });

  test('every DIST_ROOT_* negative returns its code', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-distroot-'));
    try {
      // Absent input is a CLI-level rejection.
      const handoff = path.join(tmp, 'handoff.json');
      fs.writeFileSync(handoff, JSON.stringify({ inputs: {}, outputs: {} }));
      const missing = spawnSync('bun', [CAPTURE_CLI, '--handoff', handoff, '--out', path.join(tmp, 'out')], {
        cwd: tmp,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: tmp, SITE_REVIEW_CAPTURE_STUB: '1' },
      });
      expect(missing.status).not.toBe(0);
      expect(missing.stderr).toContain('DIST_ROOT_MISSING');

      const project = published('acceptable');
      const notFound = assertSiteDistRoot(project, path.join(tmp, 'no-such-dist'));
      expect('error' in notFound && notFound.error.code).toBe('DIST_ROOT_NOT_FOUND');

      const filePath = path.join(tmp, 'dist-as-file');
      fs.writeFileSync(filePath, 'not a dir');
      const notDir = assertSiteDistRoot(project, filePath);
      expect('error' in notDir && notDir.error.code).toBe('DIST_ROOT_NOT_DIRECTORY');

      const emptyDir = path.join(tmp, 'empty-dist');
      fs.mkdirSync(path.join(emptyDir, 'nested', 'empty'), { recursive: true });
      const empty = assertSiteDistRoot(project, emptyDir);
      expect('error' in empty && empty.error.code).toBe('DIST_ROOT_EMPTY');

      // Foreign build: two populated builds whose .build-origin.json build_id
      // differs from the project root's .build-published.json.
      const foreignProject = path.join(tmp, 'foreign-project');
      fs.mkdirSync(foreignProject, { recursive: true });
      fs.writeFileSync(path.join(foreignProject, '.build-published.json'), JSON.stringify({ build_id: 'other-build' }));
      const foreign = assertSiteDistRoot(foreignProject, path.join(FIXTURES, 'acceptable', 'dist'));
      expect('error' in foreign && foreign.error.code).toBe('DIST_ROOT_FOREIGN_BUILD');
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('stub capture writes 6 routes x 2 widths on acceptable', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-stub-'));
    try {
      const handoff = path.join(tmp, 'handoff.json');
      fs.writeFileSync(handoff, JSON.stringify({
        inputs: {
          dist_root: path.join(FIXTURES, 'acceptable', 'dist'),
          project_path: path.join(FIXTURES, 'acceptable', 'project'),
        },
        outputs: {},
      }));
      const out = path.join(tmp, 'capture');
      const run = spawnSync('bun', [CAPTURE_CLI, '--handoff', handoff, '--out', out], {
        cwd: tmp,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: tmp, SITE_REVIEW_CAPTURE_STUB: '1' },
      });
      expect(run.status, run.stderr).toBe(0);
      const manifest = readJson(path.join(out, 'capture-manifest.json'));
      expect(manifest.capture_id).toMatch(/^[0-9a-f]{64}$/);
      expect(manifest.routes.map((r: { url_path: string }) => r.url_path)).toEqual(ROUTES);
      for (const r of manifest.routes) {
        expect(r.reused).toBe(false);
        expect(r.captures.map((c: { width: number }) => c.width)).toEqual([360, 1440]);
      }
      expect(fs.readdirSync(out).filter((f) => f.endsWith('.png')).length).toBe(12);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
