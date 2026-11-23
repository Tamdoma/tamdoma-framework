#!/usr/bin/env bun
/**
 * Finished-site-review recording driver (brief-4 D9, site-review-rerecord-by-unit).
 *
 * Records one real 'claude -p' session through launchSkillSession
 * (skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
 * --allowedTools Skill) dispatching Skill: test-verify over the committed
 * built-site fixture selected by SITE_REVIEW_CASE (acceptable, unacceptable
 * or carry; default unacceptable). The consumer at
 * .temp/proof-34b/consumer-site-review is built from this worktree's
 * committed HEAD per run (createAcceptanceConsumer; deleted when the run
 * ends) so the run's skill docs match this lane.
 *
 * The producer side is fabricated under the consumer's
 * .temp/proof-34b/site-review-<case>/ lane: a dev-assemble-batch handoff
 * naming the assembly manifest/assignments pair, a design-compose-batch
 * handoff naming the compose manifest under design/compositions/, a writer
 * manifest under content/, a project root carrying .build-published.json +
 * .page-map.json + src/data + page sources, and the approved design inputs
 * (tokens, component map + library HTML, composition maps, writer markdown)
 * the review judges against. Status pages carry no manifest units — they
 * are finalize-owned. Both service routes share one parameterized page file
 * (src/pages/services/[service].astro) under the 'service' template
 * composition, so the capture's unit cover looks at one member and
 * light-measures the other. The same tree is snapshotted into the
 * recording's inputs/ so replay can materialize every cited path verbatim.
 *
 * SITE_REVIEW_CASE=carry records the second review round: the committed
 * review-unacceptable recording (override with SITE_REVIEW_BASE_REC) is
 * restored into the same lane — inputs into the lane root, output into
 * run/ — a lane-local dist copy gains a new build_id and one edited page,
 * and the same session reruns; the capture carries every looked-at page
 * whose render key still matches and re-judges only the changed one.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
 *   SITE_REVIEW_CASE=acceptable bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
 *   SITE_REVIEW_CASE=carry bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
 */
import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  launchSkillSession,
  checkChildTier,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../../../workflow/scripts/lib/session-trace';
import { extractFrontmatter } from '../../../../../hooks/infrastructure/frontmatter-utils';
import { createAcceptanceConsumer, type AcceptanceConsumer } from '../../../../../workflow/scripts/lib/context-acceptance-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// Private consumer for this lane (see composition-spine capture.ts): trusted
// dir under the registered repo's .temp/, never inside the worktree's .git.
// Trust was accepted once at this path; the builder only reads the trust store.
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-site-review';
const KIT_FIXTURE_REL = '.claude/skills/test-verify/kit/fixtures/finished-site-review';
const REC_ROOT = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'finished-site-review', 'recordings');
const CASE = process.env.SITE_REVIEW_CASE ?? 'unacceptable';
if (CASE !== 'acceptable' && CASE !== 'unacceptable' && CASE !== 'carry') {
  console.error('capture: SITE_REVIEW_CASE must be acceptable, unacceptable or carry, got ' + CASE);
  process.exit(1);
}
if (process.env.SITE_REVIEW_SALVAGE !== undefined) {
  fail('SITE_REVIEW_SALVAGE is no longer supported');
}
// The carry round reruns the unacceptable lane: the render key's
// dependsOnHash binds resolved design-input paths, so reuse requires the
// identical lane name.
const CASE_LANE: Record<string, string> = {
  acceptable: 'site-review-acceptable',
  unacceptable: 'site-review-unacceptable',
  carry: 'site-review-unacceptable',
};
const BASE_REC = CASE === 'carry'
  ? path.resolve(process.env.SITE_REVIEW_BASE_REC ?? path.join(REC_ROOT, 'review-unacceptable'))
  : '';
if (CASE === 'carry') {
  // The prior bound pair findPriorRun must see: review + capture manifest.
  for (const rel of ['output/site-review/site-review.json', 'output/site-review/capture/capture-manifest.json', 'inputs']) {
    if (!fs.existsSync(path.join(BASE_REC, rel))) {
      console.error('capture: SITE_REVIEW_CASE=carry needs a complete review-unacceptable recording at '
        + BASE_REC + ' (missing ' + rel + ')');
      process.exit(1);
    }
  }
}
const REC_REL = '.claude/hooks/tests/fixtures/finished-site-review/recordings/review-' + CASE;
// Case-suffixed lane dir: sibling worktrees share this consumer and wipe
// .temp/proof-34b/site-review at run start; a per-case path keeps a run's
// staged tree from being deleted mid-flight.
const LANE_REL = '.temp/proof-34b/' + CASE_LANE[CASE];
const LANE_ABS = path.join(CONSUMER, LANE_REL);
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

// Seed expectations per case: one entry per (judgment, route) the fixture
// plants, matched against the recorded findings' routes[] and producer.
// Producer sets accept the Step 4 redirect: compose- and writer-bound
// causes surface as their original producer or as operator after the
// emit-visible redirect; assembly and unbound causes pin one producer.
// The unlooked /services/water-main-repair carries no seed by design —
// the cover light-measures it without judging.
const SEEDED: Record<string, readonly { judgment: string; route: string; producers: readonly string[] }[]> = {
  unacceptable: [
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
  ],
  // Round two re-judges only the changed product page; carried pages keep
  // their round-one findings by cause.
  carry: [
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
  ],
  acceptable: [],
};

// The carry round re-captures exactly the changed page and carries the
// other looked-at routes; anything else means the product's render-key
// carry did not engage.
const CARRY_FRESH_ROUTE = '/products/drain-jetter';
const CARRY_CARRIED_ROUTES = ['/', '/404.html', '/services/drain-clearing', '/thank-you'];

function fail(msg: string): never {
  throw new Error('capture: ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function readJson(abs: string): unknown {
  return JSON.parse(fs.readFileSync(abs, 'utf8'));
}

function writeText(abs: string, text: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function copyDir(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

// Build the consumer from this worktree's committed HEAD so the recorded
// run sees exactly this lane's skill docs and hooks; the builder owns the
// read-only trust check, the .claude sync, injector rewrite, git init and
// bun install, and empties the consumer on dispose.
async function syncConsumer(): Promise<AcceptanceConsumer> {
  const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER });
  try {
    // Clear stale orchestration leases left by earlier crashed sessions.
    fs.rmSync(path.join(consumer.root, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
  } catch (error) {
    consumer.dispose();
    throw error;
  }
  return consumer;
}

// A hook-denied Skill call leaves a pretool capture with no posttool and no
// child; launchSkillSession's collection fails on it. Delete the denied
// call's pretool (named by the collection error) so a retried session
// collects only real dispatches.
function purgeDeniedPretool(collectionError: string): void {
  const m = /posttool-(toolu_[A-Za-z0-9]+)\.json/.exec(collectionError);
  if (!m) return;
  const pretool = path.join(CONSUMER, '.temp', 'hook-capture', 'pretool-' + m[1] + '.json');
  fs.rmSync(pretool, { force: true });
}

function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(CONSUMER, '.claude', 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    fail('skill ' + skill + ' missing model/effort pin');
  }
  return { model: fm.model as string, effort: fm.effort as string };
}

function saveCaptureSnapshot(recordingDir: string, session: SessionRecord): void {
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  const ids = new Set<string>();
  for (const d of session.dispatches) {
    ids.add('pretool-' + d.tool_use_id + '.json');
    ids.add('posttool-' + d.tool_use_id + '.json');
    ids.add('subagentstop-' + d.agent_id + '.json');
  }
  for (const name of ids) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(recordingDir, 'captures', name));
  }
}

function verifyDispatches(recordingDir: string, session: SessionRecord, expectedSkill: string): void {
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== expectedSkill) {
    fail('expected exactly one ' + expectedSkill + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  const transcriptAbs = dispatch.child_transcript_path;
  const entries = fs.readFileSync(transcriptAbs, 'utf8')
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as TranscriptEntry);
  const tier = checkChildTier(dispatch, { path: transcriptAbs, entries }, skillPin(expectedSkill));
  if (!tier.pass) fail('checkChildTier failed: ' + tier.failure);
  copyFile(transcriptAbs, path.join(recordingDir, 'transcript-child.jsonl'));
}

// ---------------------------------------------------------------------------
// Producer-shaped fixture tree under the consumer's .temp lane dir.
// ---------------------------------------------------------------------------

// Page units the assembly/compose/writer manifests carry. One unit per page
// file: the two service routes share src/pages/services/[service].astro, so
// both resolve to the single 'services' assembly unit under the 'service'
// template composition. Status pages are finalize-owned
// (dev-build-astro/finalize/page-assembly-finalize runs after the page
// batches): they get project page sources and a .page-map.json row but
// never a manifest unit, unit spec, composition, or writer file.
const SLUGS = [
  { unit_id: 'index', page: 'src/pages/index.astro', spec: 'index', route: '/' },
  { unit_id: 'services', page: 'src/pages/services/[service].astro', spec: 'services', route: '/services/drain-clearing' },
  { unit_id: 'products-drain-jetter', page: 'src/pages/products-drain-jetter.astro', spec: 'products-drain-jetter', route: '/products/drain-jetter' },
] as const;

const STATUS_PAGES = [
  { page: 'src/pages/thank-you.astro', route: '/thank-you' },
  { page: 'src/pages/404.astro', route: '/404.html' },
] as const;

// The page-map rows the project's .page-map.json carries: member unit_ids
// per route (the template family resolves members through them, not through
// the batch unit ids) and one real src/pages source each. data_file stays
// null: the fixture ships no src/data JSON, and render-paragraph-coverage
// halts on a claimed-but-missing data file.
const PAGE_MAP_ROWS = [
  { route: '/', unit_id: 'index', page: 'src/pages/index.astro' },
  { route: '/services/drain-clearing', unit_id: 'drain-clearing', page: 'src/pages/services/[service].astro' },
  { route: '/services/water-main-repair', unit_id: 'water-main-repair', page: 'src/pages/services/[service].astro' },
  { route: '/products/drain-jetter', unit_id: 'products-drain-jetter', page: 'src/pages/products-drain-jetter.astro' },
  { route: '/thank-you', unit_id: null, page: 'src/pages/thank-you.astro' },
  { route: '/404.html', unit_id: null, page: 'src/pages/404.astro' },
] as const;

const WRITER_UNITS = [
  { unit_id: 'index', unit_type: 'core-homepage', path: 'core-pages/index.md', spec: 'index', route: '/', title: 'Acme Drains' },
  { unit_id: 'drain-clearing', unit_type: 'service-page', path: 'service-pages/drain-clearing.md', spec: 'drain-clearing', route: '/services/drain-clearing', title: 'Drain clearing' },
  { unit_id: 'water-main-repair', unit_type: 'service-page', path: 'service-pages/water-main-repair.md', spec: 'water-main-repair', route: '/services/water-main-repair', title: 'Water main repair' },
  { unit_id: 'drain-jetter', unit_type: 'product-page', path: 'product-pages/drain-jetter.md', spec: 'drain-jetter', route: '/products/drain-jetter', title: 'Acme Drain Jetter' },
] as const;

const DESIGN_REL = LANE_REL + '/design';
const ASSEMBLY_REL = LANE_REL + '/assembly';
const PROJECT_REL = LANE_REL + '/project';
const CONTENT_REL = LANE_REL + '/content';
const RUN_REL = LANE_REL + '/run';
// Every case reviews a lane-local dist: the fixture dist is copied into
// the lane so the session reads the same tree the recording inputs ship,
// and the unacceptable case edits it (see below).
const DIST_ROOT_INPUT = '/' + LANE_REL + '/dist';

function fabricateProducerTree(fixtureCase: string): void {
  fs.rmSync(LANE_ABS, { recursive: true, force: true });
  fs.mkdirSync(path.join(LANE_ABS, 'run'), { recursive: true });
  const isUnacceptable = fixtureCase === 'unacceptable';

  // Project root: the review's assertSiteDistRoot binds dist_root to
  // .build-published.json here; render-coverage reads .page-map.json +
  // src/data from the same root.
  const fixturePublished = path.join(ROOT, KIT_FIXTURE_REL, fixtureCase, 'project', '.build-published.json');
  copyFile(fixturePublished, path.join(LANE_ABS, 'project', '.build-published.json'));

  // Lane-local dist the session reviews. In the unacceptable case the
  // prices section is flattened into one prose paragraph — unambiguously
  // against the composition's shape: list — so the shape-fit seed on the
  // looked service member cannot read as borderline. In the acceptable
  // case two upstream fixture defects the live session flagged are
  // repaired: the lazy van figure leaves the related grid (4200px margin
  // blank-gap defect, plus 'figure not in the approved composition') for
  // a natural spot inside the product section cited by the writer
  // markdown, and the card photo+title anchor takes the inherited color
  // and no underline the other two card variants already show. The
  // build_id pair (published vs origin) is bumped together after an edit.
  copyDir(path.join(ROOT, KIT_FIXTURE_REL, fixtureCase, 'dist'), path.join(LANE_ABS, 'dist'));
  const originPath = path.join(LANE_ABS, 'dist', '.build-origin.json');
  const origin = readJson(originPath) as Record<string, unknown>;
  const publishedPath = path.join(LANE_ABS, 'project', '.build-published.json');
  const published = readJson(publishedPath) as Record<string, unknown>;
  writeJson(originPath, { ...origin, built_root: '/' + LANE_REL + '/dist' });
  writeJson(publishedPath, { ...published, built_root: '/' + LANE_REL + '/dist' });
  if (!isUnacceptable) {
    const pagePath = path.join(LANE_ABS, 'dist', 'products', 'drain-jetter.html');
    let html = fs.readFileSync(pagePath, 'utf8');
    for (const needed of [
      '.van-shot { margin: 4200px 0 0; max-width: 400px; }',
      '<figure class="van-shot">',
      '<a href="/thank-you">',
    ]) {
      if (!html.includes(needed)) fail('acceptable fixture edit target not found in ' + pagePath + ': ' + needed);
    }
    const figure = html.match(/<figure class="van-shot">[\s\S]*?<\/figure>/);
    if (figure === null) fail('acceptable fixture figure block not found in ' + pagePath);
    // The upstream fixture leaves a 4200px gap under the related grid so
    // the lazy image stays unloaded; a live session reads that as a blank
    // gap defect. A collapsed <details> keeps the same 'unobserved' seed
    // (display:none images never load) with no gap: a supplementary
    // photo behind a disclosure toggle is ordinary content, and the
    // writer markdown cites it. The call-out card's photo+title anchor
    // takes color: inherit, matching the whole-card and stretched
    // variants the design shows.
    html = html
      .replace('.van-shot { margin: 4200px 0 0; max-width: 400px; }',
        '.van-shot { margin: 8px 0 0; max-width: 400px; }')
      .replace(figure[0], '<details><summary>The jetter and hose reel loaded before a morning call-out</summary>'
        + figure[0].replace(/\n/g, '') + '</details>')
      .replace('  .card p { margin: 4px 0; font-size: 13px; }',
        '  .card p { margin: 4px 0; font-size: 13px; }\n  .card a { color: inherit; text-decoration: none; }');
    fs.writeFileSync(pagePath, html);
    const buildId = 'lane-' + execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    writeJson(originPath, { ...readJson(originPath) as Record<string, unknown>, build_id: buildId });
    writeJson(publishedPath, { ...readJson(publishedPath) as Record<string, unknown>, build_id: buildId });
  }
  if (isUnacceptable) {
    const pricesPage = path.join(LANE_ABS, 'dist', 'services', 'drain-clearing.html');
    const html = fs.readFileSync(pricesPage, 'utf8');
    const block = '<p class="price">Standard unblock &pound;95</p>\n'
      + '<p class="price">Root cutting &pound;160</p>\n'
      + '<p class="price">CCTV survey &pound;120</p>';
    if (!html.includes(block)) fail('unacceptable seed edit target not found in ' + pricesPage);
    fs.writeFileSync(pricesPage, html.replace(block,
      '<p class="price">Standard unblock &pound;95, root cutting &pound;160 and a CCTV survey &pound;120.</p>'));
    const buildId = 'lane-' + execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    writeJson(originPath, { ...readJson(originPath) as Record<string, unknown>, build_id: buildId });
    writeJson(publishedPath, { ...readJson(publishedPath) as Record<string, unknown>, build_id: buildId });
  }
  writeJson(path.join(LANE_ABS, 'project', '.page-map.json'),
    PAGE_MAP_ROWS.map((s) => ({
      route: s.route,
      unit_id: s.unit_id,
      data_file: null,
      template: 'src/layouts/Base.astro',
      sources: [s.page],
    })));
  writeText(path.join(LANE_ABS, 'project', 'src', 'data', '.gitkeep'), '');
  for (const s of [...SLUGS, ...STATUS_PAGES]) {
    const name = 'unit_id' in s ? s.unit_id : s.page;
    writeText(path.join(LANE_ABS, 'project', s.page),
      '---\n// ' + name + ' page assembly output (fixture)\n---\n<html><body>' + name + '</body></html>\n');
  }

  // Approved design inputs.
  writeText(path.join(LANE_ABS, 'design', 'tokens.yaml'), [
    'meta:',
    '  business_type: "drainage services"',
    '  theme_mode: "light"',
    'semantic:',
    '  colors:',
    '    light:',
    '      surface:',
    '        base: "#ffffff"',
    '        brand: "#0b3d2e"',
    '        light: "#f4f7f5"',
    '        footer: "#10261e"',
    '        action: "#e8b13c"',
    '      surface_foreground:',
    '        brand: { body: "#ffffff", heading: "#ffffff", muted: "#ffffff", link: "#ffffff", inverse: "#1f2933" }',
    '        light: { body: "#1f2933", heading: "#1f2933", muted: "#4b5563", link: "#0b3d2e", inverse: "#ffffff" }',
    '        action: { body: "#1f2933", heading: "#1f2933", muted: "#1f2933", link: "#1f2933", inverse: "#ffffff" }',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'design', 'design-system.md'), [
    '# Acme Drains design system (approved)',
    '',
    'Surface assignments:',
    '',
    '- The brand surface is deep green #0b3d2e with white (#ffffff) foreground.',
    '  The hero section on the home page and the contact section on',
    '  /services/drain-clearing are brand surfaces.',
    '- Light content sections use the light surface #f4f7f5 with ink #1f2933 text.',
    '- The contact section on /services/water-main-repair is also a brand surface.',
    '- The topbar and footer use #0b3d2e and #10261e respectively.',
    '- The primary action uses #e8b13c with #1f2933 text.',
    '- No approved surface uses a red background.',
    '',
  ].join('\n'));

  writeJson(path.join(LANE_ABS, 'design', 'component-map', '_component-map.json'), {
    $schema: 'component-map-v1',
    components: {
      'comp-section-hero': { astroComponent: 'sections/SectionHero.astro', status: 'matched', source: 'content', category: 'heroes-banners' },
      'comp-section-content': { astroComponent: 'sections/SectionContent.astro', status: 'matched', source: 'content', category: 'content-blocks' },
      'comp-section-list': { astroComponent: 'sections/SectionList.astro', status: 'matched', source: 'content', category: 'content-blocks' },
      'comp-section-prices': { astroComponent: 'sections/SectionPrices.astro', status: 'matched', source: 'content', category: 'content-blocks' },
      'comp-section-cta': { astroComponent: 'sections/SectionCta.astro', status: 'matched', source: 'content', category: 'content-blocks' },
      'comp-section-product-detail': { astroComponent: 'sections/SectionProductDetail.astro', status: 'matched', source: 'content', category: 'content-blocks' },
      'comp-card-product': { astroComponent: 'cards/CardProduct.astro', status: 'matched', source: 'content', category: 'cards' },
      'comp-header-main': { astroComponent: 'chrome/HeaderMain.astro', status: 'matched', source: 'chrome', category: 'chrome' },
      'comp-footer-main': { astroComponent: 'chrome/FooterMain.astro', status: 'matched', source: 'chrome', category: 'chrome' },
    },
  });

  // Component library HTML beside the map: component internals the review
  // judges against tokens (one comp-* block per mapped component).
  writeText(path.join(LANE_ABS, 'design', 'component-map', '_component-library.html'), [
    '<!-- _component-library.html: approved component internals (fixture) -->',
    '<template data-component="comp-section-hero"><section class="surface-brand"><h1 data-slot="title"></h1><a class="action-primary" data-slot="action"></a></section></template>',
    '<template data-component="comp-section-content"><section class="surface-light"><div data-slot="content"></div></section></template>',
    '<template data-component="comp-section-list"><section class="surface-light"><ul class="price-list" data-slot="items"></ul></section></template>',
    '<template data-component="comp-section-prices"><section class="surface-light"><ul class="price-list" data-slot="items"></ul></section></template>',
    '<template data-component="comp-section-cta"><section class="surface-brand"><h2 data-slot="title"></h2><a class="action-primary" data-slot="action"></a></section></template>',
    '<template data-component="comp-section-product-detail"><section class="surface-light"><img data-slot="image" /><h1 data-slot="title"></h1><p class="price" data-slot="price"></p><a class="action-primary" data-slot="action"></a></section></template>',
    '<template data-component="comp-card-product"><div class="card"><img data-slot="image" /><h3 data-slot="title"></h3><p data-slot="price"></p></div></template>',
    '<template data-component="comp-header-main"><header class="site-topbar"><nav data-slot="nav"></nav></header></template>',
    '<template data-component="comp-footer-main"><footer><p data-slot="footer"></p></footer></template>',
    '',
  ].join('\n'));

  const compositions: Record<string, unknown> = {
    'products-drain-jetter': {
      $schema: 'template-composition-v1',
      page: '/products/drain-jetter',
      contentArea: { sections: [
        { order: 1, component: 'comp-section-product-detail', content_mapping: 'product', surface: 'light' },
        { order: 2, component: 'comp-section-list', content_mapping: 'specifications', surface: 'light', shape: 'list' },
        { order: 3, component: 'comp-section-cta', content_mapping: 'purchase', surface: 'light', actions: [{ label: 'Add to basket', href: '/thank-you' }] },
        { order: 4, component: 'comp-card-product', content_mapping: 'related', surface: 'light', shape: 'grid' },
      ] },
    },
    index: {
      $schema: 'template-composition-v1',
      page: '/',
      contentArea: { sections: [
        { order: 1, component: 'comp-section-hero', content_mapping: 'hero', surface: 'brand', actions: [{ label: 'See drain clearing', href: '/services/drain-clearing' }] },
        { order: 2, component: 'comp-section-list', content_mapping: 'services', surface: 'light', shape: 'list' },
      ] },
    },
  };
  for (const [slug, doc] of Object.entries(compositions)) {
    writeJson(path.join(LANE_ABS, 'design', 'compositions', 'custom', slug + '.json'), doc);
  }

  // Template composition: the 'service' family's approved composition at
  // templates/service.json covers both service routes through their
  // .page-map.json member unit_ids listed in pages. With no custom/<slug>.json
  // for either route the template is the page-level authority and its
  // findings bind the unit_type: template unit.
  const serviceCtaSection: Record<string, unknown> = isUnacceptable
    // Composition-omission seed: the CTA section renders but the needed
    // booking action was never declared.
    ? { order: 3, component: 'comp-section-cta', content_mapping: 'contact', surface: 'brand', shape: 'cta' }
    : { order: 3, component: 'comp-section-cta', content_mapping: 'contact', surface: 'brand', shape: 'cta', actions: [{ label: 'Book an emergency repair', href: '/thank-you' }] };
  writeJson(path.join(LANE_ABS, 'design', 'compositions', 'templates', 'service.json'), {
    $schema: 'template-composition-v1',
    templateType: 'SERVICE',
    pageCount: 2,
    pages: ['drain-clearing', 'water-main-repair'],
    chrome: { header: 'comp-header-main', footer: 'comp-footer-main', sidebar: null, breadcrumbs: null },
    contentArea: { sections: [
      { order: 1, component: 'comp-section-content', content_mapping: 'service-detail', surface: 'light' },
      { order: 2, component: 'comp-section-prices', content_mapping: 'prices', surface: 'light', shape: 'list' },
      serviceCtaSection,
    ] },
  });
  writeText(path.join(LANE_ABS, 'design', 'wireframes', 'service.md'), [
    '# SERVICE template wireframe (approved)',
    '',
    'Canonical section order for every page of the service family:',
    '',
    '1. service-detail (prose)',
    '2. prices (list)',
    '3. contact (call-to-action; the service page always ends on its booking CTA)',
    '',
    'Sample pages: service-pages/drain-clearing.md, service-pages/water-main-repair.md',
    '',
  ].join('\n'));

  // Compose manifest (design-compose-batch units): the rendered-review binding
  // resolves composition findings through it, not the assembly manifest.
  writeText(path.join(LANE_ABS, 'design', 'compositions', 'manifest.yaml'), [
    'blueprint: local-business-website',
    'skill: design-compose-batch',
    'status: complete',
    'output_dir: /' + DESIGN_REL + '/compositions',
    'units:',
    '  - unit_id: index',
    '    unit_type: custom',
    '    path: custom/index.json',
    '    content_files: [/' + CONTENT_REL + '/core-pages/index.md]',
    '    component_map_path: /' + DESIGN_REL + '/component-map/_component-map.json',
    '    tokens_path: /' + DESIGN_REL + '/tokens.yaml',
    '    wireframe_path: null',
    '    mockup_path: null',
    '    status: complete',
    '  - unit_id: products-drain-jetter',
    '    unit_type: custom',
    '    path: custom/products-drain-jetter.json',
    '    content_files: [/' + CONTENT_REL + '/product-pages/drain-jetter.md]',
    '    component_map_path: /' + DESIGN_REL + '/component-map/_component-map.json',
    '    tokens_path: /' + DESIGN_REL + '/tokens.yaml',
    '    wireframe_path: null',
    '    mockup_path: null',
    '    status: complete',
    '  - unit_id: service',
    '    unit_type: template',
    '    path: templates/service.json',
    '    content_files: [/' + CONTENT_REL + '/service-pages/drain-clearing.md, /' + CONTENT_REL + '/service-pages/water-main-repair.md]',
    '    component_map_path: /' + DESIGN_REL + '/component-map/_component-map.json',
    '    tokens_path: /' + DESIGN_REL + '/tokens.yaml',
    '    wireframe_path: /' + DESIGN_REL + '/wireframes/service.md',
    '    mockup_path: null',
    '    status: complete',
    'total_units: 3',
    'total_batches: 1',
    'units_per_batch: 8',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'design', 'compositions', '_batch-assignments.yaml'), [
    'config:',
    '  units_per_agent_per_round: 8',
    'batches:',
    '  - batch_id: 1',
    '    unit_ids: [index, service, products-drain-jetter]',
    '',
  ].join('\n'));

  // Writer unit specs + markdown. The drain-clearing prices are a structured
  // list in the approved copy, flattened into paragraphs on the unacceptable
  // delivered page (assembly-lost seed -> dev-assemble-batch). The index
  // services section is the writer-flattened seed: the spec and composition
  // require a bullet list, the acceptable markdown delivers one, and the
  // unacceptable markdown writes flat prose — so the flattened structure
  // originates in the writer artifact and the finding binds write-batch.
  writeText(path.join(LANE_ABS, 'writing', 'unit-specs', 'index.yaml'), [
    'unit_id: index',
    'unit_type: core-homepage',
    'route: /',
    'title: Acme Drains',
    'output_relpath: core-pages/index.md',
    'sections:',
    '  - key: hero',
    '    structure: headline-lede',
    '  - key: services',
    '    structure: bullet-list',
    '    note: The services section is a four-item bullet list; do not flatten it into prose.',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'writing', 'unit-specs', 'drain-clearing.yaml'), [
    'unit_id: drain-clearing',
    'unit_type: service-page',
    'route: /services/drain-clearing',
    'title: Drain clearing',
    'output_relpath: service-pages/drain-clearing.md',
    'sections:',
    '  - key: service-detail',
    '    structure: prose',
    '  - key: prices',
    '    structure: bullet-list',
    '  - key: contact',
    '    structure: call-to-action',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'writing', 'unit-specs', 'water-main-repair.yaml'), [
    'unit_id: water-main-repair',
    'unit_type: service-page',
    'route: /services/water-main-repair',
    'title: Water main repair',
    'output_relpath: service-pages/water-main-repair.md',
    'sections:',
    '  - key: service-detail',
    '    structure: prose',
    '  - key: prices',
    '    structure: bullet-list',
    '  - key: contact',
    '    structure: call-to-action',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'writing', 'unit-specs', 'drain-jetter.yaml'), [
    'unit_id: drain-jetter',
    'unit_type: product-page',
    'route: /products/drain-jetter',
    'title: Acme Drain Jetter',
    'output_relpath: product-pages/drain-jetter.md',
    'sections:',
    '  - key: product',
    '    structure: product-detail',
    '  - key: specifications',
    '    structure: bullet-list',
    '  - key: purchase',
    '    structure: call-to-action',
    '  - key: related',
    '    structure: card-grid',
    '',
  ].join('\n'));

  const indexServices = isUnacceptable
    ? ['<writer wrote flat prose here — writer-flattened structure seed>',
       '',
       'What we fix: blocked sinks same-day, root-cut sewers CCTV verified, cracked pipes patched or relined, CCTV surveys with a full report.',
       '']
    : ['What we fix:',
       '',
       '- Blocked sinks - same-day',
       '- Root-cut sewers - CCTV verified',
       '- Cracked pipes - patched or relined',
       '- CCTV surveys - full report',
       ''];
  writeText(path.join(LANE_ABS, 'content', 'core-pages', 'index.md'), [
    '---',
    'unit_id: index',
    'title: Acme Drains',
    '---',
    '# Blocked drain? Cleared today.',
    '',
    'Acme Drains unblocks, repairs and surveys drains for homes and shops.',
    '',
    ...indexServices,
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'content', 'service-pages', 'drain-clearing.md'), [
    '---',
    'unit_id: drain-clearing',
    'title: Drain clearing',
    '---',
    '# Drain clearing',
    '',
    'We clear blocked drains, cut roots and descale pipework. Every visit ends with a CCTV check.',
    '',
    '## Prices',
    '',
    '- Standard unblock - \u00a395',
    '- Root cutting - \u00a3160',
    '- CCTV survey - \u00a3120',
    '',
    '## Book a drain survey',
    '',
    'Tell us what is blocked and we will confirm a two-hour window. Primary action: Book a drain survey (/thank-you).',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'content', 'product-pages', 'drain-jetter.md'), [
    '---',
    'unit_id: drain-jetter',
    'title: Acme Drain Jetter',
    '---',
    '# Acme Drain Jetter',
    '',
    'A 150 bar pressure jetter for blocked drains, root cutting and grease lines.',
    'Comes with a 20 m hose reel and a two-hour response window.',
    '',
    '## Specifications',
    '',
    '- Working pressure: 150 bar (2175 psi)',
    '- Flow rate: 21 litres per minute',
    '- Hose reel: 20 m high-pressure hose',
    '- Nozzle set: penetrator, root cutter, flushing',
    '- Engine: 9 hp petrol, recoil start',
    '- Water tank: 120 litre on-board tank',
    '- Frame: powder-coated steel trolley',
    '- Weight: 96 kg dry',
    '- Fuel: unleaded petrol, 6 litre tank',
    '- Noise: 78 dB(A) at 7 m',
    '- Drain sizes: 40 mm to 300 mm',
    '- Accessories: wash gun, 5 m suction hose',
    '- Warranty: two years parts and labour',
    '',
    '## Buy the Acme Drain Jetter',
    '',
    'Price: \u00a31,095.00. Delivered within two working days; training on site is included.',
    'Primary action: Add to basket (/thank-you).',
    'Supplementary photo (collapsed by default): the jetter and hose reel loaded before a morning call-out.',
    '',
    '## Related products',
    '',
    '- Acme Jet Nozzle Set - \u00a3145.00',
    '- Acme Hose Reel - \u00a3210.00',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'content', 'service-pages', 'water-main-repair.md'), [
    '---',
    'unit_id: water-main-repair',
    'title: Water main repair',
    '---',
    '# Water main repair',
    '',
    'We find and repair burst and leaking water mains, excavate and reinstate the ground, and leave the supply tested.',
    '',
    '## Prices',
    '',
    '- Leak trace and report - \u00a3140',
    '- Main repair (first metre) - \u00a3480',
    '- Excavation and reinstatement - \u00a3260',
    '',
    '## Book an emergency repair',
    '',
    'Tell us where the leak is and we will confirm a same-day window. Primary action: Book an emergency repair (/thank-you).',
    '',
  ].join('\n'));

  // Writer manifest (write-batch units): rendered-review binding resolves
  // writer findings through it on route, then slug on unit_id.
  writeText(path.join(LANE_ABS, 'content', 'manifest.yaml'), [
    'blueprint: local-business-website',
    'project: acme-drains',
    'created: "2025-01-15"',
    'updated: "2025-01-15"',
    'skill: write-content',
    'status: complete',
    'total_units: ' + WRITER_UNITS.length,
    'output_dir: /' + CONTENT_REL,
    'batching:',
    '  parallel_max: 5',
    '  total_batches: 1',
    'units:',
    ...WRITER_UNITS.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    unit_type: ' + u.unit_type,
      '    path: ' + u.path,
      '    spec_path: /' + LANE_REL + '/writing/unit-specs/' + u.spec + '.yaml',
      '    route: ' + u.route,
      '    title: ' + u.title,
      '    status: complete',
      '    batch_id: 1',
      '    batch_sequence: ' + WRITER_UNITS.indexOf(u),
    ]),
    '',
  ].join('\n'));

  // Assembly manifest: one unit per page file. Both service routes resolve
  // to the shared 'services' unit through the page map's single src/pages
  // source; status pages are finalize-owned and never appear here.
  const unitLines = SLUGS.map((s) => [
    '  - unit_id: ' + s.unit_id,
    '    unit_type: page',
    '    path: ' + s.page,
    '    spec_path: /' + ASSEMBLY_REL + '/unit-specs/' + s.spec + '.yaml',
    '    content_files: [/' + CONTENT_REL + '/' + (WRITER_UNITS.find((w) => w.route === s.route) as (typeof WRITER_UNITS)[number]).path + ']',
    '    component_map_path: /' + DESIGN_REL + '/component-map/_component-map.json',
    '    tokens_path: /' + DESIGN_REL + '/tokens.yaml',
    '    wireframe_path: null',
    '    status: complete',
  ].join('\n')).join('\n');
  writeText(path.join(LANE_ABS, 'assembly', 'manifest.yaml'), [
    'blueprint: local-business-website',
    'skill: dev-build-astro',
    'status: complete',
    'output_dir: /' + PROJECT_REL,
    'units:',
    unitLines,
    'total_units: ' + SLUGS.length,
    'total_batches: 1',
    'units_per_batch: 8',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'assembly', '_batch-assignments.yaml'), [
    'config:',
    '  units_per_agent_per_round: 8',
    'batches:',
    '  - batch_id: 1',
    '    unit_ids: [' + SLUGS.map((s) => s.unit_id).join(', ') + ']',
    '',
  ].join('\n'));
  for (const s of SLUGS) {
    writeText(path.join(LANE_ABS, 'assembly', 'unit-specs', s.spec + '.yaml'), [
      'unit_id: ' + s.unit_id,
      'unit_type: page',
      'route: ' + s.route,
      'title: ' + s.unit_id + ' page',
      'inputs:',
      '  path: ' + s.page,
      '',
    ].join('\n'));
  }

  // Producer handoffs the review reads.
  writeJson(path.join(LANE_ABS, 'handoffs', 'assembly.json'), {
    $schema: 'handoff-v1',
    id: 'fsr-assembly',
    mode: 'blueprint',
    skill: 'dev-assemble-batch',
    blueprint: 'local-business-website',
    phase: 'development-page-assembly',
    objective: 'Assemble the Acme Drains fixture pages into the project source tree.',
    inputs: {
      batch_id: 1,
      manifest_path: '/' + ASSEMBLY_REL + '/manifest.yaml',
      batch_assignments_path: '/' + ASSEMBLY_REL + '/_batch-assignments.yaml',
      output_path: '/' + PROJECT_REL + '/',
      project_path: '/' + PROJECT_REL,
    },
    verified_inputs: ['manifest_path', 'batch_assignments_path', 'output_path', 'project_path'],
    outputs: { deliverable_dir: '/' + PROJECT_REL + '/', log_path: '/' + LANE_REL + '/logs/assembly.log.md' },
    work: {
      batchId: 'b1',
      parallel_max: 1,
      items: SLUGS.map((s) => ({
        unit_id: s.unit_id,
        unit_type: 'page',
        spec_path: '/' + ASSEMBLY_REL + '/unit-specs/' + s.spec + '.yaml',
        path: s.page,
      })),
    },
    user_confirmation: { proceed: true },
  });
  writeJson(path.join(LANE_ABS, 'handoffs', 'compose.json'), {
    $schema: 'handoff-v1',
    id: 'fsr-compose',
    mode: 'blueprint',
    skill: 'design-compose-batch',
    blueprint: 'local-business-website',
    phase: 'design-composition-maps',
    objective: 'Compose the Acme Drains fixture pages.',
    inputs: {
      manifest_path: '/' + DESIGN_REL + '/compositions/manifest.yaml',
      batch_assignments_path: '/' + DESIGN_REL + '/compositions/_batch-assignments.yaml',
      composition_maps_path: '/' + DESIGN_REL + '/compositions',
      component_library_path: '/' + DESIGN_REL + '/component-map',
      component_map: '/' + DESIGN_REL + '/component-map/_component-map.json',
      design_system_path: '/' + DESIGN_REL,
      writer_content_path: '/' + CONTENT_REL,
      output_path: '/' + DESIGN_REL + '/compositions/',
    },
    verified_inputs: ['composition_maps_path', 'component_map', 'design_system_path', 'writer_content_path'],
    outputs: { deliverable_dir: '/' + DESIGN_REL + '/compositions/', log_path: '/' + LANE_REL + '/logs/compose.log.md' },
    user_confirmation: { proceed: true },
  });
}

// The carry round: restore the committed round-one run into the same lane,
// then build a lane-local dist with a new build_id and one edited page.
// Restoring inputs/ + output/ gives findPriorRun the bound manifest/review
// pair at run/site-review/; the lane name stays identical because the
// render key's dependsOnHash binds resolved design-input paths.
function restoreCarryLane(): void {
  fs.rmSync(LANE_ABS, { recursive: true, force: true });
  copyDir(path.join(BASE_REC, 'inputs'), LANE_ABS);
  copyDir(path.join(BASE_REC, 'output'), path.join(LANE_ABS, 'run'));
  // The restored round-one gate log sits on the path the new handoff
  // declares (log-collision blocks the Skill dispatch); the new session
  // writes its own log at the same path.
  fs.rmSync(path.join(LANE_ABS, 'run', 'test-verify.log.md'), { force: true });

  // The restored dist is already the judged site: only the drain-jetter
  // weight edit marks the one page the second round must re-judge.
  // Re-copying the kit dist would undo the flattened prices paragraph
  // whose render key carry depends on.
  const pageRel = path.join('products', 'drain-jetter.html');
  const pageAbs = path.join(LANE_ABS, 'dist', pageRel);
  const html = fs.readFileSync(pageAbs, 'utf8');
  if (!html.includes('Weight: 96 kg dry')) {
    fail('carry edit target not found in ' + pageAbs);
  }
  // One looked-at page changed: a spec value the judgments do not read, so
  // the round-two review re-judges this page and keeps the seeds.
  fs.writeFileSync(pageAbs, html.replace('Weight: 96 kg dry', 'Weight: 97 kg dry'));
  const buildId = 'carry-' + execFileSync('git', ['-C', ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const origin = readJson(path.join(LANE_ABS, 'dist', '.build-origin.json')) as Record<string, unknown>;
  writeJson(path.join(LANE_ABS, 'dist', '.build-origin.json'), { ...origin, build_id: buildId, built_root: '/' + LANE_REL + '/dist' });
  const published = readJson(path.join(LANE_ABS, 'project', '.build-published.json')) as Record<string, unknown>;
  writeJson(path.join(LANE_ABS, 'project', '.build-published.json'), { ...published, build_id: buildId });
}

function buildHandoff(): Record<string, unknown> {
  const isCarry = CASE === 'carry';
  return {
    $schema: 'handoff-v1',
    id: 'fsr-test-verify-' + CASE,
    // Blueprint dispatch: gate-repairs run-dir resolves a run directory only
    // for mode blueprint whose phase resolves against the fabricated .spec
    // state (development-render-verify carries repairs_with dev-assemble-batch).
    mode: 'blueprint',
    skill: 'test-verify',
    route: 'render-minimal',
    blueprint: 'local-business-website',
    phase: 'development-render-verify',
    objective: [
      'Run the render-minimal verification route over the published Acme Drains fixture build.',
      'The verified phase is development-render-verify of blueprint local-business-website.',
      isCarry
        ? 'This is the second review round on this lane: one looked-at page changed in the new dist; judge the looked-at routes the capture selects (carried pages are not judged again).'
        : 'Judge the looked-at routes the capture selects — the per-unit cover plus every custom and status page — against the approved design inputs; routes outside the looked-at set are light-measured only.',
    ].join(' '),
    inputs: {
      phase_handoff_path: '/' + LANE_REL + '/handoffs/assembly.json',
      previous_phase_handoff_path: '/' + LANE_REL + '/handoffs/compose.json',
      dist_root: DIST_ROOT_INPUT,
      project_path: '/' + PROJECT_REL,
      component_library_path: '/' + DESIGN_REL + '/component-map',
      component_map: '/' + DESIGN_REL + '/component-map/_component-map.json',
      composition_maps_path: '/' + DESIGN_REL + '/compositions',
      design_system_path: '/' + DESIGN_REL,
      writer_content_path: '/' + CONTENT_REL,
    },
    verified_inputs: [
      'phase_handoff_path', 'previous_phase_handoff_path', 'dist_root', 'project_path',
      'component_library_path', 'component_map', 'composition_maps_path', 'design_system_path',
      'writer_content_path',
    ],
    outputs: {
      deliverable_dir: '/' + RUN_REL + '/',
      log_path: '/' + RUN_REL + '/test-verify.log.md',
    },
    user_confirmation: { proceed: true },
  };
}

// The consumer .spec state the blueprint handoff resolves against: the
// root state activates the website workspace, and the workspace state
// carries mode blueprint on local-business-website so
// resolveHandoffPhaseDetailed binds development-render-verify and
// run-dir treats the gate as repairs-bearing.
function fabricateSpecState(): void {
  const rootState = [
    '---',
    '_schema_version: "1.1.0"',
    'workspace: website',
    'blueprint_call: null',
    '---',
    '',
    '# Project State',
    '',
    '## Last Action',
    '',
    'Fixture consumer state for the finished-site-review recording.',
    '',
  ].join('\n');
  const wsState = [
    '---',
    '_schema_version: "1.0.0"',
    'mode: blueprint',
    'workspace: website',
    'workflow_state: phase_active',
    'blueprint: local-business-website',
    'phase: development-render-verify',
    'selected_extension_ids: []',
    'active_agent: null',
    'blocked: false',
    '---',
    '',
    '# Workspace Runtime State',
    '',
    '## Last Action',
    '',
    'Entered development-render-verify for the recorded fixture run.',
    '',
  ].join('\n');
  const rootOrchestrator = path.join(CONSUMER, '.spec', 'orchestrator');
  const wsOrchestrator = path.join(CONSUMER, '.spec', 'workspaces', 'website', 'orchestrator');
  fs.mkdirSync(rootOrchestrator, { recursive: true });
  fs.mkdirSync(wsOrchestrator, { recursive: true });
  fs.writeFileSync(path.join(rootOrchestrator, 'state.md'), rootState);
  fs.writeFileSync(path.join(wsOrchestrator, 'state.md'), wsState);
}

// Cheap checks inside the consumer before spending a live session:
// handoff schema VALID, route resolves, real capture CLI passes the
// dist_root binding and the browser launches.
function preflight(handoffRel: string): void {
  const checks: [string[] , string][] = [
    [['bun', '.claude/hooks/scripts/validate-handoff.ts', 'test-verify', path.join(CONSUMER, handoffRel)], 'handoff schema'],
    [['bun', '.claude/skills/_shared/scripts/inject-context.ts', 'test-verify', handoffRel, '--page', '1'], 'route resolution'],
    [['bun', '.claude/skills/test-verify/scripts/run-site-capture.ts', '--handoff', handoffRel, '--out', LANE_REL + '/preflight-capture'], 'site capture'],
  ];
  for (const [argv, label] of checks) {
    const r = spawnSync(argv[0], argv.slice(1), { cwd: CONSUMER, encoding: 'utf8' });
    if (r.status !== 0) fail('preflight ' + label + ' failed: ' + r.stdout + r.stderr);
  }
  // The repairs-gate resolution must succeed before a paid session launches:
  // run-dir prints a run directory only when the .spec state resolves the
  // handoff phase with repairs_with.
  const r = spawnSync('bun', ['.claude/skills/_shared/scripts/gate-repairs.ts', 'run-dir', handoffRel], { cwd: CONSUMER, encoding: 'utf8' });
  if (r.status !== 0 || r.stdout.trim().endsWith('NOT_REPAIRS_GATE')) {
    fail('preflight repairs-gate failed: ' + r.stdout + r.stderr);
  }
  fs.rmSync(path.join(LANE_ABS, 'preflight-capture'), { recursive: true, force: true });
}

async function runSession(prompt: string, recordingDir: string, expectedSkill: string): Promise<SessionRecord> {
  const saved: Record<string, string> = {};
  for (const key of STRIPPED_ENV) {
    if (process.env[key] !== undefined) {
      saved[key] = process.env[key] as string;
      delete process.env[key];
    }
  }
  let session: SessionRecord;
  try {
    try {
      session = await launchSkillSession({ consumer: CONSUMER, prompt, ...LAUNCH });
    } catch (err) {
      // One retry: a hook-denied Skill attempt leaves a pretool without posttool; purge
      // orphan pretools and re-run the session once.
      const msg = err instanceof Error ? err.message : String(err);
      if (!/missing posttool capture|timed out waiting for|none produced a dispatch receipt/.test(msg)) throw err;
      console.error('capture: session collection failed (' + msg.split('\n')[0] + '); retrying once');
      purgeDeniedPretool(msg);
      session = await launchSkillSession({ consumer: CONSUMER, prompt, ...LAUNCH });
    }
  } finally {
    for (const [k, v] of Object.entries(saved)) process.env[k] = v;
  }
  writeJson(path.join(recordingDir, 'session.json'), session);
  verifyDispatches(recordingDir, session, expectedSkill);
  saveCaptureSnapshot(recordingDir, session);
  return session;
}

// findings.json entries carry their routes in routes[] under the cause
// contract; findings.json itself sits under the resolved run dir.
interface Finding { routes?: string[]; cause?: string; judgment?: string; producer?: string }

// The Step 4 epilogue resolves the run dir as run_dir from the handoff, else
// <deliverable_dir>/_variant-review (gate-repairs.ts run-dir). The handoff
// declares deliverable_dir = RUN_REL, so findings may sit at
// <run>/_variant-review/findings.json.
function runFile(runDir: string, name: string): string {
  const plain = path.join(runDir, name);
  return fs.existsSync(plain) ? plain : path.join(runDir, '_variant-review', name);
}

function reportSeeded(): void {
  const runDir = path.join(CONSUMER, RUN_REL);
  const findingsPath = runFile(runDir, 'findings.json');
  const siteReviewPath = path.join(runDir, 'site-review', 'site-review.json');
  const findings = fs.existsSync(findingsPath)
    ? (((readJson(findingsPath) as { findings?: Finding[] }).findings) ?? [])
    : [];
  const missing = SEEDED[CASE].filter((s) =>
    !findings.some((f) => f.judgment === s.judgment
      && Array.isArray(f.routes) && f.routes.includes(s.route)
      && (s.producers as readonly string[]).includes(f.producer ?? '')));
  for (const m of missing) {
    console.error('capture: MISSING seeded judgment ' + m.judgment + ' on ' + m.route);
  }
  if (!fs.existsSync(siteReviewPath)) {
    console.error('capture: site-review.json missing at ' + siteReviewPath);
  }
  if (missing.length > 0) {
    console.error('capture: recorded findings: ' + JSON.stringify(findings));
  }
}

// Carry result check: the round-two capture must re-judge exactly the
// changed page and carry the rest; a different split means the product's
// carry did not engage and the session is not the one this leaf pays for.
function checkCarryManifest(): void {
  const manifest = readJson(path.join(CONSUMER, RUN_REL, 'site-review', 'capture', 'capture-manifest.json')) as {
    routes?: { url_path?: string; reused?: boolean }[];
  };
  const routes = Array.isArray(manifest.routes) ? manifest.routes : [];
  const fresh = routes.filter((r) => r.reused === false).map((r) => r.url_path).sort();
  const carried = routes.filter((r) => r.reused === true).map((r) => r.url_path).sort();
  const expectedCarried = [...CARRY_CARRIED_ROUTES].sort();
  if (JSON.stringify(fresh) !== JSON.stringify([CARRY_FRESH_ROUTE])
    || JSON.stringify(carried) !== JSON.stringify(expectedCarried)) {
    fail('carry capture did not engage: fresh=' + JSON.stringify(fresh)
      + ' carried=' + JSON.stringify(carried)
      + ' expected fresh=["' + CARRY_FRESH_ROUTE + '"] carried=' + JSON.stringify(expectedCarried));
  }
}

async function main(): Promise<void> {
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, REC_REL);
    fs.rmSync(recDir, { recursive: true, force: true });

    if (CASE === 'carry') restoreCarryLane();
    else fabricateProducerTree(CASE);
    const handoff = buildHandoff();
    const handoffRel = LANE_REL + '/handoffs/test-verify.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    fabricateSpecState();
    preflight(handoffRel);
    writeJson(path.join(recDir, 'handoff.json'), handoff);
    // Snapshot the staged lane for provenance and replay materialization
    // (findings cite these consumer-relative /.temp paths). The carry lane
    // snapshot includes the restored round-one run/ and the edited dist/.
    copyDir(LANE_ABS, path.join(recDir, 'inputs'));

    const prompt = 'Invoke the Skill tool with skill "test-verify" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'test-verify');

    const runDir = path.join(CONSUMER, RUN_REL);
    const logPath = path.join(runDir, 'test-verify.log.md');
    if (fs.existsSync(logPath)) copyFile(logPath, path.join(recDir, 'log.md'));
    else console.error('capture: gate log missing at ' + logPath);
    copyDir(runDir, path.join(recDir, 'output'));
    const outDir = path.join(recDir, 'output');
    if (!fs.existsSync(runFile(outDir, 'findings.json'))) {
      console.error('capture: findings.json missing under ' + outDir);
    }
    if (!fs.existsSync(runFile(outDir, 'repairs.json'))) {
      console.error('capture: repairs.json missing under ' + outDir);
    }
    if (CASE === 'carry') checkCarryManifest();

    writeJson(path.join(recDir, 'meta.json'), {
      skill: 'test-verify',
      route: 'render-minimal',
      phase: 'development-render-verify',
      ...(CASE === 'carry' ? { carry_of: 'review-unacceptable', changed_route: CARRY_FRESH_ROUTE } : {}),
      source: { ...LAUNCH, claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim() },
      revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
      captured_at: new Date().toISOString(),
      capture_command: 'bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts',
      launch: { ...LAUNCH, prompt },
    });

    reportSeeded();
    console.log('review-' + CASE + ' captured under ' + recDir);
  } finally {
    consumer.dispose();
  }
}

await main();
