#!/usr/bin/env bun
/**
 * Finished-site-review recording driver (brief-4 D9).
 *
 * Records one real 'claude -p' session through launchSkillSession
 * (skipPermissions: false, parent model claude-sonnet-5-5, effort medium,
 * --allowedTools Skill) dispatching Skill: test-verify over the committed
 * 'unacceptable' built-site fixture. The consumer at
 * .temp/proof-34b/consumer-site-review is rsynced from this worktree first so
 * the run's skill docs match this lane.
 *
 * The producer side is fabricated under the consumer's
 * .temp/proof-34b/site-review/: a dev-assemble-batch handoff naming a
 * manifest/assignments pair (page-unit derivation), a design-compose-batch
 * handoff (previous phase), a project root carrying .build-published.json +
 * .page-map.json + src/data + page sources, and the approved design inputs
 * (tokens, component map, composition maps, writer markdown) the review
 * judges against. The same tree is snapshotted into the recording's inputs/
 * so replay can materialize every cited path verbatim.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts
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
import { acceptConsumerTrust } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// Private consumer for this lane (see composition-spine capture.ts): trusted
// dir under the registered repo's .temp/, never inside the worktree's .git.
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-site-review';
const KIT_FIXTURE_REL = '.claude/skills/test-verify/kit/fixtures/finished-site-review';
const REC_REL = '.claude/hooks/tests/fixtures/finished-site-review/recordings/review-unacceptable';
const LANE_REL = '.temp/proof-34b/site-review';
const LANE_ABS = path.join(CONSUMER, LANE_REL);
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

const SEEDED = [
  { judgment: 'colors', routes: ['/', '/services/drain-clearing'] },
  { judgment: 'missing-action', routes: ['/services/drain-clearing'] },
  { judgment: 'shape-fit', routes: ['/services/drain-clearing'] },
] as const;

function fail(msg: string): never {
  console.error('capture: ' + msg);
  process.exit(1);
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

// Sync the lane's .claude + dependency manifests into the consumer so the
// recorded run sees exactly this worktree's skill docs and hooks.
function syncConsumer(): void {
  if (!fs.existsSync(path.join(CONSUMER, '.claude', 'settings.json'))) {
    fs.mkdirSync(path.join(CONSUMER, '.claude'), { recursive: true });
    acceptConsumerTrust(CONSUMER);
    execFileSync('git', ['init', '-q'], { cwd: CONSUMER });
  }
  for (const dir of ['.claude', 'integrations', 'shared']) {
    const src = path.join(ROOT, dir);
    if (!fs.existsSync(src)) continue;
    const rsync = spawnSync(
      'rsync',
      ['-a', '--exclude', 'settings.local.json', src + '/', CONSUMER + '/' + dir + '/'],
      { encoding: 'utf8' },
    );
    if (rsync.status !== 0) fail('rsync ' + dir + ' failed: ' + rsync.stderr);
  }
  for (const rel of ['package.json', 'bun.lock', 'bunfig.toml', 'biome.json', 'tsconfig.base.json', 'tsconfig.hooks.json', 'tsconfig.skills.json']) {
    const src = path.join(ROOT, rel);
    if (fs.existsSync(src)) fs.copyFileSync(src, path.join(CONSUMER, rel));
  }
  const install = spawnSync('bun', ['install', '--frozen-lockfile'], { cwd: CONSUMER, encoding: 'utf8' });
  if (install.status !== 0) fail('consumer bun install failed: ' + install.stderr);
  // Clear stale orchestration leases left by earlier crashed sessions.
  fs.rmSync(path.join(CONSUMER, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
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

const SLUGS = [
  { unit_id: 'index', page: 'src/pages/index.astro', spec: 'index', content: 'index', route: '/' },
  { unit_id: 'services-drain-clearing', page: 'src/pages/services-drain-clearing.astro', spec: 'services-drain-clearing', content: 'drain-clearing', route: '/services/drain-clearing' },
  { unit_id: 'thank-you', page: 'src/pages/thank-you.astro', spec: 'thank-you', content: 'thank-you', route: '/thank-you' },
  { unit_id: '404.html', page: 'src/pages/404.astro', spec: '404.html', content: '404', route: '/404.html' },
] as const;

const DESIGN_REL = LANE_REL + '/design';
const ASSEMBLY_REL = LANE_REL + '/assembly';
const PROJECT_REL = LANE_REL + '/project';
const CONTENT_REL = LANE_REL + '/content';
const RUN_REL = LANE_REL + '/run';
const DIST_ROOT_INPUT = '/' + KIT_FIXTURE_REL + '/unacceptable/dist';

function fabricateProducerTree(): void {
  fs.rmSync(LANE_ABS, { recursive: true, force: true });
  fs.mkdirSync(path.join(LANE_ABS, 'run'), { recursive: true });

  // Project root: the review's assertSiteDistRoot binds dist_root to
  // .build-published.json here; render-coverage reads .page-map.json +
  // src/data from the same root.
  const fixturePublished = path.join(ROOT, KIT_FIXTURE_REL, 'unacceptable', 'project', '.build-published.json');
  copyFile(fixturePublished, path.join(LANE_ABS, 'project', '.build-published.json'));
  writeJson(path.join(LANE_ABS, 'project', '.page-map.json'),
    SLUGS.map((s) => ({ route: s.route, data_file: null, template: s.page, sources: [] })));
  writeText(path.join(LANE_ABS, 'project', 'src', 'data', '.gitkeep'), '');
  for (const s of SLUGS) {
    writeText(path.join(LANE_ABS, 'project', s.page),
      '---\n// ' + s.unit_id + ' page assembly output (fixture)\n---\n<html><body>' + s.unit_id + '</body></html>\n');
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
      'comp-section-prices': { astroComponent: 'sections/SectionPrices.astro', status: 'matched', source: 'content', category: 'content-blocks' },
      'comp-section-cta': { astroComponent: 'sections/SectionCta.astro', status: 'matched', source: 'content', category: 'content-blocks' },
      'comp-header-main': { astroComponent: 'chrome/HeaderMain.astro', status: 'matched', source: 'chrome', category: 'chrome' },
      'comp-footer-main': { astroComponent: 'chrome/FooterMain.astro', status: 'matched', source: 'chrome', category: 'chrome' },
    },
  });

  const compositions: Record<string, unknown> = {
    index: {
      $schema: 'template-composition-v1',
      page: '/',
      contentArea: { sections: [
        { order: 1, component: 'comp-section-hero', content_mapping: 'hero', surface: 'brand', actions: [{ label: 'See drain clearing', href: '/services/drain-clearing' }] },
        { order: 2, component: 'comp-section-content', content_mapping: 'services', surface: 'light' },
      ] },
    },
    'services-drain-clearing': {
      $schema: 'template-composition-v1',
      page: '/services/drain-clearing',
      contentArea: { sections: [
        { order: 1, component: 'comp-section-content', content_mapping: 'service-detail', surface: 'light' },
        { order: 2, component: 'comp-section-prices', content_mapping: 'prices', surface: 'light', shape: 'list' },
        { order: 3, component: 'comp-section-cta', content_mapping: 'contact', surface: 'brand', actions: [{ label: 'Book a drain survey', href: '/thank-you' }] },
      ] },
    },
    'thank-you': {
      $schema: 'template-composition-v1',
      page: '/thank-you',
      contentArea: { sections: [
        { order: 1, component: 'comp-section-content', content_mapping: 'confirmation', surface: 'light' },
      ] },
    },
    '404': {
      $schema: 'template-composition-v1',
      page: '/404.html',
      contentArea: { sections: [
        { order: 1, component: 'comp-section-content', content_mapping: 'not-found', surface: 'light' },
      ] },
    },
  };
  for (const [slug, doc] of Object.entries(compositions)) {
    writeJson(path.join(LANE_ABS, 'design', 'compositions', 'custom', slug + '.json'), doc);
  }
  // Hedge: the derivation can name the home unit 'home' instead of 'index'.
  copyFile(
    path.join(LANE_ABS, 'design', 'compositions', 'custom', 'index.json'),
    path.join(LANE_ABS, 'design', 'compositions', 'custom', 'home.json'),
  );

  // Writer markdown: the drain-clearing prices are a structured list in the
  // approved copy, flattened into paragraphs on the delivered page.
  writeText(path.join(LANE_ABS, 'content', 'drain-clearing.md'), [
    '---',
    'unit_id: services-drain-clearing',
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
  writeText(path.join(LANE_ABS, 'content', 'index.md'), [
    '---',
    'unit_id: index',
    'title: Acme Drains',
    '---',
    '# Blocked drain? Cleared today.',
    '',
    'Acme Drains unblocks, repairs and surveys drains for homes and shops.',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'content', 'thank-you.md'), [
    '---',
    'unit_id: thank-you',
    'title: Thank you',
    '---',
    'Your request reached Acme Drains. We reply within one working hour.',
    '',
  ].join('\n'));
  writeText(path.join(LANE_ABS, 'content', '404.md'), [
    '---',
    'unit_id: 404.html',
    'title: Page not found',
    '---',
    'That page has moved or never existed. Try the drain clearing page.',
    '',
  ].join('\n'));

  // Assembly manifest: one unit per delivered route. The rendered-review
  // derivation matches a finding's route slug on unit_id or the stem of path;
  // unit_id equals the derivation slug for every route.
  const unitLines = SLUGS.map((s) => [
    '  - unit_id: ' + s.unit_id,
    '    unit_type: page',
    '    path: ' + s.page,
    '    spec_path: /' + ASSEMBLY_REL + '/unit-specs/' + s.spec + '.yaml',
    '    content_files: [/' + CONTENT_REL + '/' + s.content + '.md]',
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
      manifest_path: '/' + ASSEMBLY_REL + '/manifest.yaml',
      batch_assignments_path: '/' + ASSEMBLY_REL + '/_batch-assignments.yaml',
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

function buildHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'fsr-test-verify',
    mode: 'direct',
    skill: 'test-verify',
    // Direct dispatch: inject-context resolves handoff.route only when
    // handoff.blueprint is absent, so blueprint stays null and the phase name
    // travels in phase + the objective for the findings epilogue.
    route: 'render-minimal',
    blueprint: null,
    phase: 'development-render-verify',
    objective: [
      'Run the render-minimal verification route over the published Acme Drains fixture build.',
      'The verified phase is development-render-verify of blueprint local-business-website.',
      'Judge every route in dist_root/.build-origin.json against the approved design inputs.',
      'This direct handoff carries no blueprint field; findings.json must still record',
      'blueprint "local-business-website" and route "development-render-verify" per the',
      'Step 4 repairs epilogue.',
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
    session = await launchSkillSession({ consumer: CONSUMER, prompt, ...LAUNCH });
  } finally {
    for (const [k, v] of Object.entries(saved)) process.env[k] = v;
  }
  writeJson(path.join(recordingDir, 'session.json'), session);
  verifyDispatches(recordingDir, session, expectedSkill);
  saveCaptureSnapshot(recordingDir, session);
  return session;
}

// findings.json entries carry the route inside items[] ('route: <path>'),
// not as a top-level field.
interface Finding { items?: string[]; judgment?: string; producer?: string }

function reportSeeded(): void {
  const runDir = path.join(CONSUMER, RUN_REL);
  const findingsPath = path.join(runDir, 'findings.json');
  const siteReviewPath = path.join(runDir, 'site-review', 'site-review.json');
  const findings = fs.existsSync(findingsPath)
    ? (((readJson(findingsPath) as { findings?: Finding[] }).findings) ?? [])
    : [];
  const routeOf = (f: Finding): string =>
    (f.items ?? []).find((i) => i.startsWith('route: '))?.slice(7).trim() ?? '';
  const missing = SEEDED.filter((s) =>
    !findings.some((f) => f.judgment === s.judgment && (s.routes as readonly string[]).includes(routeOf(f))));
  for (const m of missing) {
    console.error('capture: MISSING seeded judgment ' + m.judgment + ' on ' + m.routes.join(' '));
  }
  if (!fs.existsSync(siteReviewPath)) {
    console.error('capture: site-review.json missing at ' + siteReviewPath);
  }
  if (missing.length > 0) {
    console.error('capture: recorded findings: ' + JSON.stringify(findings));
  }
}

async function main(): Promise<void> {
  syncConsumer();
  const recDir = path.join(ROOT, REC_REL);
  fs.rmSync(recDir, { recursive: true, force: true });

  fabricateProducerTree();
  const handoff = buildHandoff();
  const handoffRel = LANE_REL + '/handoffs/test-verify.json';
  writeJson(path.join(CONSUMER, handoffRel), handoff);
  preflight(handoffRel);
  writeJson(path.join(recDir, 'handoff.json'), handoff);
  // Snapshot the fabricated producer inputs for provenance and replay
  // materialization (findings cite these consumer-relative /.temp paths).
  copyDir(LANE_ABS, path.join(recDir, 'inputs'));

  const prompt = 'Invoke the Skill tool with skill "test-verify" and args "' + handoffRel + '". Then stop.';
  await runSession(prompt, recDir, 'test-verify');

  const runDir = path.join(CONSUMER, RUN_REL);
  const logPath = path.join(runDir, 'test-verify.log.md');
  if (fs.existsSync(logPath)) copyFile(logPath, path.join(recDir, 'log.md'));
  else console.error('capture: gate log missing at ' + logPath);
  copyDir(runDir, path.join(recDir, 'output'));
  if (!fs.existsSync(path.join(recDir, 'output', 'findings.json'))) {
    console.error('capture: findings.json missing under ' + path.join(recDir, 'output'));
  }
  if (!fs.existsSync(path.join(recDir, 'output', 'repairs.json'))) {
    console.error('capture: repairs.json missing under ' + path.join(recDir, 'output'));
  }

  writeJson(path.join(recDir, 'meta.json'), {
    skill: 'test-verify',
    route: 'render-minimal',
    phase: 'development-render-verify',
    source: { ...LAUNCH, claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim() },
    revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    captured_at: new Date().toISOString(),
    capture_command: 'bun .claude/hooks/tests/fixtures/finished-site-review/scripts/capture.ts',
    launch: { ...LAUNCH, prompt },
  });

  reportSeeded();
  console.log('review-unacceptable captured under ' + recDir);
}

await main();
