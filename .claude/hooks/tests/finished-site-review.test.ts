/**
 * finished-site-review test (brief-4 D10, brief-6 replay extension)
 *
 * Proof and replay for the rendered-site review:
 * - the committed 'claude -p' recordings pin one real test-verify dispatch
 *   per fixture case (unacceptable + acceptable): argv, child tier,
 *   captured outputs, real browser captures
 * - the recorded unacceptable findings.json replays through the real
 *   gate-repairs emit and per-producer batch-lane repair CLIs under a
 *   throwaway git root in os.tmpdir(): rendered_review units stage grouped
 *   per producer with producer-correct paths and output roots; operator
 *   findings print OPERATOR_DISPOSITION lines and never stage
 * - the acceptable recording replays empty findings + pass verdict +
 *   filled unproven through the same assertions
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
import { extractFrontmatter } from '../infrastructure/frontmatter-utils';
import {
  assertSiteDistRoot,
  readBuildOriginRoutes,
} from '../../skills/_shared/libraries/finished-site-review/site-capture';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const FSR_FIXTURES = path.join(ROOT, 'hooks', 'tests', 'fixtures', 'finished-site-review');
const REC = path.join(FSR_FIXTURES, 'recordings', 'review-unacceptable');
const REC_ACCEPTABLE = path.join(FSR_FIXTURES, 'recordings', 'review-acceptable');
const FIXTURES = path.join(ROOT, 'skills', 'test-verify', 'kit', 'fixtures', 'finished-site-review');
const SCRIPTS = path.join(ROOT, 'skills', '_shared', 'scripts');
const CAPTURE_CLI = path.join(ROOT, 'skills', 'test-verify', 'scripts', 'run-site-capture.ts');
const ROUTES = ['/', '/404.html', '/products/drain-jetter', '/services/drain-clearing', '/services/water-main-repair', '/thank-you'];
const BATCH_PRODUCERS = ['dev-assemble-batch', 'design-compose-batch', 'write-batch'] as const;

interface RepairEntry {
  unit_id: string;
  kind: string;
  items: string[];
  path: string;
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

interface SiteReviewDoc {
  routes: { route: string; result: string }[];
  findings: { route: string; judgment: string; producer: string }[];
  unproven: string[];
  result: string;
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

function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(ROOT, 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: string; effort?: string };
  return { model: fm.model ?? '', effort: fm.effort ?? '' };
}

// findings.json entries carry the route inside items[]: recordings write it
// bare at index 1 (items[0] is the judgment); older recordings used a
// 'route: <path>' prefix. Accept both.
function routeOf(f: RepairEntry): string {
  const prefixed = (f.items ?? []).find((i) => i.startsWith('route: '));
  if (prefixed !== undefined) return prefixed.slice(7).trim();
  return f.items?.[1] ?? '';
}

// PNG IHDR width/height, big-endian at bytes 16/20. A 1x1 stub fails.
function pngSize(abs: string): { width: number; height: number } {
  const buf = fs.readFileSync(abs);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

// ---------------------------------------------------------------------------
// Recording assertions, parameterized over both committed recordings
// (criterion 4a). Case-specific judgments live in the per-case blocks below.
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
  const siteReview = readJson(path.join(recDir, 'output', 'site-review', 'site-review.json')) as SiteReviewDoc;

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

  test('child transcript matches the test-verify model/effort pin', () => {
    const tier = checkChildTier(
      session.dispatches[0] as any,
      { path: session.dispatches[0].child_transcript_path, entries: transcriptEntries(recDir) },
      skillPin('test-verify'),
    );
    expect(tier.pass).toBe(true);
  });

  test('site-review.json covers every published route and fills unproven', () => {
    expect(siteReview.routes.map((r) => r.route).sort()).toEqual([...ROUTES].sort());
    expect(Array.isArray(siteReview.unproven)).toBe(true);
    expect(siteReview.unproven.length).toBeGreaterThan(0);
  });

  test('recorded run wrote the gate log and real browser captures', () => {
    expect(fs.existsSync(path.join(recDir, 'log.md'))).toBe(true);
    const captureDir = path.join(recDir, 'output', 'site-review', 'capture');
    const manifest = readJson(path.join(captureDir, 'capture-manifest.json'));
    expect(manifest.routes.map((r: { url_path: string }) => r.url_path).sort())
      .toEqual([...ROUTES].sort());
    const seenPngHashes = new Map<number, Set<string>>();
    for (const r of manifest.routes) {
      expect(r.captures.map((c: { width: number }) => c.width)).toEqual([360, 1440]);
      for (const c of r.captures as { width: number; png: string; png_sha256: string }[]) {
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

describe('review-unacceptable recording', () => {
  describeRecording(REC);
  const findings = recordedFindings(REC);
  const siteReview = readJson(path.join(REC, 'output', 'site-review', 'site-review.json')) as SiteReviewDoc;

  test('recorded findings carry the seeded defects with route and producer', () => {
    expect(findings.route).toBe('development-render-verify');
    expect(findings.verdict).toBe('fail');
    const list = findings.findings;
    const seeded: { judgment: string; routes: string[]; producers: string[] }[] = [
      { judgment: 'colors', routes: ['/', '/services/drain-clearing'], producers: ['dev-assemble-batch'] },
      { judgment: 'missing-action', routes: ['/services/drain-clearing', '/services/water-main-repair'], producers: ['design-compose-batch'] },
      { judgment: 'missing-action', routes: ['/'], producers: ['dev-assemble-batch'] },
      { judgment: 'shape-fit', routes: ['/'], producers: ['write-batch'] },
      { judgment: 'shape-fit', routes: ['/services/drain-clearing'], producers: ['dev-assemble-batch'] },
      { judgment: 'product-first-screen', routes: ['/products/drain-jetter'], producers: ['dev-assemble-batch'] },
      { judgment: 'image-delivery', routes: ['/products/drain-jetter'], producers: ['dev-assemble-batch'] },
      { judgment: 'card-navigation', routes: ['/products/drain-jetter'], producers: ['dev-assemble-batch'] },
    ];
    for (const s of seeded) {
      const hit = list.find((f) => f.judgment === s.judgment && s.routes.includes(routeOf(f))
        && s.producers.includes(f.producer ?? ''));
      expect(hit, 'missing seeded judgment ' + s.judgment + ' on ' + s.routes.join(' ')
        + ' for ' + s.producers.join('|') + ' in ' + JSON.stringify(list)).toBeTruthy();
      expect(hit!.kind).toBe('rendered_review');
    }
    // The manifest-less 404 carries a finalize-owned status-page finding the
    // producer table routes to operator.
    const operator = list.find((f) => f.producer === 'operator');
    expect(operator, 'no operator finding in ' + JSON.stringify(list)).toBeTruthy();
    expect(operator!.judgment).toBe('status-page');
    expect(routeOf(operator!)).toBe('/404.html');
  });

  test('the template-family finding binds the unit_type: template compose unit', () => {
    // /services/water-main-repair is composed by templates/service.json (the
    // 'service' family), not a custom/<slug>.json. Its emitted repair entry
    // must carry the template unit's identity, the compose manifest's
    // output_dir, and the compose reads.repair fields.
    const LANE = '/.temp/proof-34b/site-review-unacceptable';
    const hit = findings.findings.find((f) => f.judgment === 'missing-action'
      && routeOf(f) === '/services/water-main-repair' && f.producer === 'design-compose-batch');
    expect(hit, 'no design-compose-batch missing-action finding on /services/water-main-repair in '
      + JSON.stringify(findings.findings)).toBeTruthy();
    expect(hit!.unit_id).toBe('service');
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

  test('site-review.json verdict is fail with a per-producer finding set', () => {
    expect(siteReview.result).toBe('fail');
    const producers = new Set(siteReview.findings.map((f) => f.producer));
    for (const p of [...BATCH_PRODUCERS, 'operator']) {
      expect(producers.has(p), 'site-review findings missing producer ' + p).toBe(true);
    }
  });

  test('the recorded product-route capture carries the seeded evidence the judgments read', () => {
    const measured = readJson(path.join(
      REC, 'output', 'site-review', 'capture', 'products-drain-jetter-360.json'));
    // product-first-screen: buy action and price sit below the 800 CSS px first screen.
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
  const siteReview = readJson(path.join(REC_ACCEPTABLE, 'output', 'site-review', 'site-review.json')) as SiteReviewDoc;

  test('recorded findings are empty with a pass verdict', () => {
    expect(findings.route).toBe('development-render-verify');
    expect(findings.verdict).toBe('pass');
    expect(findings.findings).toEqual([]);
  });

  test('site-review.json result is pass with no finding on the product route', () => {
    expect(siteReview.result).toBe('pass');
    const product = siteReview.routes.find((r) => r.route === '/products/drain-jetter');
    expect(product, 'product route missing from site-review.json').toBeTruthy();
    expect(siteReview.findings.filter((f) => f.route === '/products/drain-jetter')).toEqual([]);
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

// ---------------------------------------------------------------------------
// Replay: recorded findings -> gate-repairs emit -> per-producer batch-lane
// repair under a tmp git root (criterion 4c/4d/4e)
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

// Recorded findings cite consumer-absolute '/.temp/proof-34b/site-review-<case>/...'
// inputs. The committed inputs/ snapshot restores them verbatim; a structural
// read key pointing under that prefix at a missing file fails the test.
// Evidence strings carry '#anchor'/'(note)' suffixes, so only the key set the
// batch reads maps consume is checked.
const STRUCTURAL_KEYS = new Set(['path', 'spec_path', 'content_files', 'component_map_path', 'tokens_path', 'wireframe_path', 'mockup_path']);
function materializeRecordedPaths(tmp: string, recDir: string, entries: RepairEntry[]): string {
  const lanePrefix = '/.temp/proof-34b/' + path.basename(recDir).replace('review-', 'site-review-') + '/';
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
  const plain = path.join(recDir, 'output', 'findings.json');
  fs.copyFileSync(fs.existsSync(plain) ? plain : path.join(recDir, 'output', '_variant-review', 'findings.json'), path.join(tmp, 'run', 'findings.json'));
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

describe('replay: unacceptable findings -> emit -> per-producer repair', () => {
  const findings = recordedFindings(REC);

  test('emit replays the recorded findings into grouped rendered_review repairs plus operator dispositions', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-emit-'));
    try {
      makeTmpRepo(tmp);
      const envelope = runEmit(tmp, REC);
      // The recorded run's own emit output is byte-reproducible from the
      // recorded findings.
      expect(fs.readFileSync(path.join(tmp, 'run', 'repairs.json'), 'utf8'))
        .toBe(fs.readFileSync(recordedRepairsPath(REC), 'utf8'));
      expect(envelope.gate_handoff_id).toBe(findings.gate_handoff_id);
      const batch = envelope.repairs as RepairEntry[];
      const dispositions = (envelope.operator_dispositions ?? []) as RepairEntry[];
      const recordedBatch = findings.findings.filter((f) => f.producer !== 'operator');
      const recordedOperator = findings.findings.filter((f) => f.producer === 'operator');
      expect(batch.length).toBe(recordedBatch.length);
      expect(dispositions.length).toBe(recordedOperator.length);
      expect(dispositions.length).toBeGreaterThan(0);
      const producers = new Set(batch.map((e) => e.producer));
      for (const p of BATCH_PRODUCERS) {
        expect(producers.has(p), 'repairs missing producer ' + p + ' in ' + JSON.stringify(batch)).toBe(true);
      }
      for (const entry of batch) {
        expect(entry.kind).toBe('rendered_review');
        const source = recordedBatch.find((f) => f.unit_id === entry.unit_id && f.path === entry.path
          && f.judgment === entry.judgment);
        expect(source, 'repair entry not in recorded findings: ' + JSON.stringify(entry)).toBeTruthy();
        expect(entry.producer).toBe(source!.producer);
        expect(entry.producer_output_dir).toBe(source!.producer_output_dir);
      }
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('per-producer batch-lane repair stages producer-correct units; operator dispositions never stage', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-repair-'));
    try {
      makeTmpRepo(tmp);
      fs.writeFileSync(path.join(tmp, 'objective.txt'), 'Repair the rendered-review findings.\n');
      const gateHandoff = stageGateHandoff(tmp, REC, findings);
      const envelope = runEmit(tmp, REC) as {
        repairs: RepairEntry[];
        operator_dispositions?: RepairEntry[];
        [key: string]: unknown;
      };

      const lanePrefix = materializeRecordedPaths(tmp, REC, [
        ...envelope.repairs,
        ...(envelope.operator_dispositions ?? []),
      ]);

      // design-compose-batch repair units carry assignment_manifest_path on
      // every unit (batch.reads.repair requires the key). The recorded
      // findings predate the key, so the replay materializes one manifest
      // file and stamps its path on compose entries before staging.
      const manifestRel = lanePrefix + 'design/compositions/assignment-manifest.json';
      fs.writeFileSync(path.join(tmp, manifestRel.slice(1)), '{"revision":"replay","pool_revision":"reviewed","slots":[]}\n');
      for (const entry of envelope.repairs) {
        if (entry.producer === 'design-compose-batch') entry.assignment_manifest_path = manifestRel;
      }

      // The parallel.md producer-filtered recipe: one derived envelope per
      // distinct batch-skill producer, output_dir rebound to that producer's
      // producer_output_dir, operator_dispositions removed so batch runs do
      // not re-print them.
      const grouped = new Map<string, RepairEntry[]>();
      const skipped: RepairEntry[] = [];
      for (const entry of envelope.repairs) {
        if ((BATCH_PRODUCERS as readonly string[]).includes(entry.producer ?? '')) {
          const list = grouped.get(entry.producer!) ?? [];
          list.push(entry);
          grouped.set(entry.producer!, list);
        } else {
          skipped.push(entry);
        }
      }
      // Operator findings live only under operator_dispositions; nothing
      // outside the three batch producers reaches repairs[].
      expect(skipped).toEqual([]);
      expect([...grouped.keys()].sort()).toEqual([...BATCH_PRODUCERS].sort());

      // Per-producer path shapes the binding contract pins: compose units
      // resolve to custom/<slug>.json, writer units to markdown, assembly
      // units to src/pages/*.astro.
      const PATH_SHAPES: Record<string, RegExp> = {
        'dev-assemble-batch': /^src\/pages\/[^/]+\.astro$/,
        'design-compose-batch': /^(custom|templates)\/[^/]+\.json$/,
        'write-batch': /\.md$/,
      };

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
        // Distinct unit_ids survive; same-unit findings merged into one entry.
        const distinctUnits = new Set(entries.map((e) => e.unit_id));
        expect(stagedUnits.length).toBe(distinctUnits.size);
        const seenIds = new Set<unknown>();
        for (const unit of stagedUnits) {
          seenIds.add(unit.unit_id);
          expect(distinctUnits.has(unit.unit_id as string)).toBe(true);
          expect((unit.repair as { kind: string }).kind).toBe('rendered_review');
          expect(unit.producer).toBe(producer);
          // batch-lane rewrites path/output_path to output_dir + entry.path:
          // producer-correct artifact under that producer's own output root.
          const src = entries.find((e) => e.unit_id === unit.unit_id);
          expect(unit.output_path).toBe(producerOutdir + '/' + src!.path);
          expect(unit.path).toBe(producerOutdir + '/' + src!.path);
          expect(PATH_SHAPES[producer].test(src!.path as string),
            producer + ' unit path not producer-correct: ' + src!.path).toBe(true);
          // The staged unit targets a materialized real artifact.
          expect(fs.existsSync(path.join(tmp, (unit.output_path as string).slice(1))),
            'staged output_path missing: ' + unit.output_path).toBe(true);
          // Producer-correct spec_path lives under the staged lane inputs.
          expect(String(unit.spec_path).startsWith(lanePrefix),
            producer + ' spec_path outside the recorded producer tree: ' + String(unit.spec_path)).toBe(true);
        }
        if (producer === 'design-compose-batch') {
          // The template-family entry stages a compose handoff unit whose
          // path/output_path resolve under the compose output root
          // (design/compositions), not the astro project root.
          const templateUnit = stagedUnits.find((u) => u.unit_id === 'service');
          expect(templateUnit, 'compose repair staged no template unit').toBeTruthy();
          expect(templateUnit!.path).toBe(producerOutdir + '/templates/service.json');
          expect(producerOutdir.endsWith('/design/compositions'),
            'compose producer_output_dir is not the compositions dir: ' + producerOutdir).toBe(true);
          expect(producerOutdir.endsWith('/project'),
            'compose producer_output_dir leaked the astro project root').toBe(false);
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
      const dispositions = envelope.operator_dispositions ?? [];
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
  });
});

describe('replay: acceptable findings -> emit', () => {
  test('emit writes an empty repairs envelope for the pass verdict', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsr-emit-ok-'));
    try {
      makeTmpRepo(tmp);
      const envelope = runEmit(tmp, REC_ACCEPTABLE);
      expect(envelope.repairs).toEqual([]);
      // No operator findings recorded -> no dispositions field.
      expect(envelope.operator_dispositions).toBeUndefined();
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

  test('finished-site-review.md carries the three judgments with their rules', () => {
    for (const judgment of ['product-first-screen', 'image-delivery', 'card-navigation']) {
      expect(skillDoc, 'judgment ' + judgment + ' missing from the review checklist')
        .toContain(judgment);
    }
    // product-first-screen: the consent-dismissal and incomplete-evidence rules.
    expect(skillDoc).toMatch(/dismissed/);
    expect(skillDoc).toMatch(/incomplete evidence/);
    // image-delivery: pointer-not-verdict plus bytes and unobserved rules.
    expect(skillDoc).toMatch(/pointer/);
    expect(skillDoc).toMatch(/unobserved/);
    // card-navigation: secondary destination and informational-card scope.
    expect(skillDoc).toMatch(/second destination|secondary control/);
    // Producer dispatch names a batch producer for the three judgments.
    for (const judgment of ['product-first-screen', 'image-delivery', 'card-navigation']) {
      expect(skillDoc).toMatch(new RegExp(judgment + '[\\s\\S]{0,200}dev-assemble-batch'));
    }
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
      expect(manifest.routes.map((r: { url_path: string }) => r.url_path)).toEqual(ROUTES);
      for (const r of manifest.routes) {
        expect(r.captures.map((c: { width: number }) => c.width)).toEqual([360, 1440]);
      }
      expect(fs.readdirSync(out).filter((f) => f.endsWith('.png')).length).toBe(12);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
});
