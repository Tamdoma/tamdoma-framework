#!/usr/bin/env bun
/**
 * RUN EXTRACT WORKER READS PROOF - plan D6 live driver. Proves the
 * extract-worker-reads criteria end-to-end on the trusted consumer: a real
 * data-extraction-prep run writes context_paths on manifest units,
 * batch-lane create emits them in work.items, and one dev-extract-batch
 * worker (through sonnet-group slot meta-batch-slot-6, skipPermissions:
 * false) writes page data matching its composition and meta-lookup.json.
 *
 * Usage:
 *   bun run-extract-worker-reads-proof.ts [--evidence-dir <dir>]
 *   bun run-extract-worker-reads-proof.ts --help
 *
 * Evidence lands in <evidence-dir>/evidence.json (default
 * .temp/extract-worker-reads-proof). Exits 0 when every assertion passes,
 * 1 on the first failed assertion (named), 2 on bad args. The live run is
 * the integrator's step; this script only needs a clean source worktree.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { launchSkillSession, type SessionRecord } from './lib/session-trace';
import { createAcceptanceConsumer, type AcceptanceConsumer } from './lib/context-acceptance-consumer';

const ROOT = path.resolve(__dirname, '../../..');
const DEFAULT_EVIDENCE_DIR = path.join(ROOT, '.temp', 'extract-worker-reads-proof');
const FIXTURE_REL = '.temp/extract-worker-reads-proof';
const WS = 'website';
const BLUEPRINT = 'website/local-business-website';
const PREP_PHASE = 'development-data-extraction-prep';
const EXEC_PHASE = 'development-data-extraction';
const PREP_SKILL = 'dev-build-astro';
const WORKER_SKILL = 'dev-extract-batch';
const SLOT_SKILL = 'meta-batch-slot-6';
const LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'high' };
const PROJECT = 'extract-proof';
const SITE_REL = 'website/extract-proof-site';
const BUSINESS = 'Proofline Services';
const BATCH_LANE_REL = '.claude/skills/_shared/scripts/batch-lane.ts';
const LEASE_REL = '.claude/workflow/scripts/release-session-lease.ts';

const USAGE = [
  'usage: run-extract-worker-reads-proof.ts [--evidence-dir <dir>]',
  '       run-extract-worker-reads-proof.ts --help',
  '',
  'Drives the extract-worker-reads live proof against the trusted consumer:',
  'data-extraction-prep -> context_paths on manifest units -> batch-lane',
  'create -> one meta-batch-slot-6 worker writes the home page data file.',
  'Evidence: <evidence-dir>/evidence.json (default .temp/extract-worker-reads-proof).',
].join('\n');

// ---------------------------------------------------------------------------
// Helpers (mirrored from run-context-acceptance.ts / run-batch-lane-trace.ts)
// ---------------------------------------------------------------------------

let CONSUMER = '';

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

interface SpawnResult { code: number; stdout: string; stderr: string }

function spawnBun(argv: string[], cwd: string): SpawnResult {
  const result = Bun.spawnSync(['bun', ...argv], { cwd, stdout: 'pipe', stderr: 'pipe' });
  return { code: result.exitCode ?? -1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

function releaseLease(): void {
  spawnBun([LEASE_REL], CONSUMER);
}

function seedHookState(): void {
  for (const statePath of [
    path.join(CONSUMER, '.spec/orchestrator/.hook-state.json'),
    path.join(CONSUMER, '.spec/workspaces', WS, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

const ROOT_STATE = () => path.join(CONSUMER, '.spec', 'orchestrator', 'state.md');
const WS_STATE = () => path.join(CONSUMER, '.spec', 'workspaces', WS, 'orchestrator', 'state.md');

// admin-activate-workspace step 3 equivalent: the root sentinel names the
// active workspace; the workspace-scoped execution state is written by
// enter-blueprint after it.
function activateWorkspace(): void {
  const template = path.join(CONSUMER, '.claude', 'workflow', '.spec-template');
  const specRoot = path.join(CONSUMER, '.spec');
  if (!fs.existsSync(path.join(specRoot, 'config.md')) && fs.existsSync(template)) {
    fs.cpSync(template, specRoot, { recursive: true });
  }
  const statePath = ROOT_STATE();
  const text = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : '---\nworkspace: ' + WS + '\n---\n';
  if (/^workspace:[ \t]*\S/m.test(text)) return;
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const withWs = /^workspace:/m.test(text)
    ? text.replace(/^workspace:.*$/m, 'workspace: ' + WS)
    : text.replace(/^---\s*\n/, '---\nworkspace: ' + WS + '\n');
  fs.writeFileSync(statePath, withWs);
}

function enterBlueprintState(): void {
  const existing = fs.existsSync(WS_STATE()) ? fs.readFileSync(WS_STATE(), 'utf8') : '';
  if (/^blueprint:\s*\S/m.test(existing)) return; // already in blueprint mode
  const out = Bun.spawnSync(['bun', '.claude/workflow/scripts/enter-blueprint.ts', BLUEPRINT], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    throw new Error('enter-blueprint refused: ' + (out.stderr.toString() + out.stdout.toString()).slice(0, 500));
  }
}

function canonicalState(): void {
  activateWorkspace();
  enterBlueprintState();
  // enter-blueprint resets the root sentinel; the active workspace must be
  // re-asserted for workspace-artifact-root inputs.
  activateWorkspace();
}

// Phase names before target in the consumer's blueprint; mid-blueprint
// handoffs must record them as skipped_phases or the phase-sequence gate refuses.
function skippedPhaseNames(target: string): string[] {
  const script = 'import { readEffectivePhases } from ' + JSON.stringify(path.join(CONSUMER, '.claude/hooks/infrastructure/phase-actor.ts')) + ';\n'
    + 'const r = readEffectivePhases();\n'
    + 'if (r.status !== "resolved") { console.error(JSON.stringify(r)); process.exit(1); }\n'
    + 'const names = r.phases.map((p: { name: string }) => p.name);\n'
    + 'console.log(JSON.stringify(names.slice(0, names.indexOf(' + JSON.stringify(target) + '))));';
  const out = Bun.spawnSync(['bun', '-e', script], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) throw new Error('phase list failed: ' + out.stderr.toString().slice(0, 300));
  return JSON.parse(out.stdout.toString().trim()) as string[];
}

// ---------------------------------------------------------------------------
// Fixture seeding (self-contained: every input is generated inside the consumer)
// ---------------------------------------------------------------------------

// Family name is `services` everywhere so the manifest review-unit path
// (`src/data/services/<slug>.json`) matches extract-template-family's
// output dir (`src/data/<family>/`).
const PAGES: { slug: string; dir: string; type: string; route: string; title: string }[] = [
  { slug: 'home', dir: 'core-pages', type: 'core', route: '/', title: 'Proofline Services | Facility Maintenance' },
  { slug: 'plumbing', dir: 'service-pages', type: 'services', route: '/services/plumbing/', title: 'Plumbing | Proofline Services' },
  { slug: 'drain', dir: 'service-pages', type: 'services', route: '/services/drain/', title: 'Drain Service | Proofline Services' },
  { slug: 'privacy', dir: 'legal-pages', type: 'legal', route: '/privacy/', title: 'Privacy Policy | Proofline Services' },
];

function metaDescription(slug: string): string {
  return BUSINESS + ' fixture meta description for the ' + slug + ' page.';
}

function writerPage(page: (typeof PAGES)[number]): string {
  // CUSTOM (composition-v1) keys entries by content_source; TEMPLATE pages key
  // by content_mapping. Home maps 'intro', the service template maps
  // 'service-intro' — the writer marker must match its page's composition key.
  const introKey = page.type === 'services' ? 'service-intro' : 'intro';
  const hero = [
    '# ' + page.title + ' in Riverton',
    '',
    '<!-- section: hero -->',
    '',
    BUSINESS + ' delivers the ' + page.slug + ' page promise for proof fixtures.',
    '',
    'Same-week appointments across Riverton and nearby towns.',
    '',
  ].join('\n');
  const intro = [
    '<!-- section: ' + introKey + ' -->',
    '',
    '## What We Cover',
    '',
    '### First Coverage',
    'Coverage detail one for the ' + page.slug + ' fixture page.',
    '',
    '### Second Coverage',
    'Coverage detail two for the ' + page.slug + ' fixture page.',
    '',
  ].join('\n');
  const tail = [
    '<!-- METADATA -->',
    '',
    '## Handoff Notes',
    '',
    '- Completed: all sections',
    '',
  ].join('\n');
  const frontmatter = [
    '---',
    'created: ' + new Date().toISOString().slice(0, 10),
    'skill: write-content',
    'status: approved',
    'business: ' + BUSINESS,
    'page_type: ' + page.type,
    'slug: ' + page.slug,
    'route: ' + page.route,
    '---',
    '',
  ].join('\n');
  // Service pages carry the cta section the template composition maps.
  const cta = page.type === 'services'
    ? ['<!-- section: cta -->', '', '## Ready When You Are', '', '### Schedule Service', '', 'Call today for same-week appointments.', '', '[Book service](/contact/)', '', ''].join('\n')
    : '';
  return frontmatter + hero + intro + cta + tail;
}

function seedFixture(): void {
  const fix = path.join(CONSUMER, FIXTURE_REL);

  writeText(path.join(fix, 'composition-maps', 'custom', 'home.json'), JSON.stringify({
    '$schema': 'composition-v1',
    page: '/',
    pageType: 'CUSTOM',
    title: 'Home',
    sections: [
      { order: 1, component: 'comp-hero', variant: 'base', content_source: 'hero' },
      { order: 2, component: 'comp-section-intro', variant: 'base', content_source: 'intro' },
    ],
  }, null, 2) + '\n');

  writeText(path.join(fix, 'composition-maps', 'templates', 'services.json'), JSON.stringify({
    '$schema': 'template-composition-v1',
    templateType: 'services',
    contentArea: {
      sections: [
        { order: 1, component: 'comp-hero-service', shape: 'hero', content_mapping: 'hero', props: { eyebrow: BUSINESS } },
        {
          order: 2,
          component: 'comp-section-intro',
          content_mapping: 'service-intro',
          content_atoms: [
            { role: 'section-intro', atom: 'comp-block-section-label', condition: 'always' },
            { role: 'body-prose', atom: 'comp-section-content-body', condition: 'always' },
          ],
        },
        { order: 3, component: 'comp-section-cta', shape: 'cta', content_mapping: 'cta', props: { eyebrow: 'Same-week appointments' } },
        { order: 4, component: 'comp-section-faq', shape: 'faq', content_mapping: 'faq', conditional: true },
      ],
    },
  }, null, 2) + '\n');

  writeText(path.join(fix, 'composition-maps', '_navigation-spec.json'), JSON.stringify({
    '$schema': 'navigation-spec-v1',
    desktop: {
      items: [
        { type: 'link', label: 'Home', href: '/' },
        { type: 'link', label: 'Services', href: '/services/' },
        { type: 'link', label: 'Privacy', href: '/privacy/' },
      ],
    },
    mobile: { strategy: 'accordion' },
    footer: { columns: [] },
  }, null, 2) + '\n');

  writeText(path.join(fix, 'composition-maps', '_vocabulary-manifest.json'), JSON.stringify({
    version: 2,
    sections: {
      hero: { canonicalDataKey: 'hero', pages: ['home'], source: 'wireframe' },
      intro: { canonicalDataKey: 'intro', pages: ['home'], source: 'wireframe' },
    },
  }, null, 2) + '\n');

  writeText(path.join(fix, 'component-map', '_component-map.json'), JSON.stringify({ components: {} }, null, 2) + '\n');

  const metaRows = PAGES.map((p) => '| ' + p.route + ' | ' + p.title + ' | ' + metaDescription(p.slug) + ' |');
  writeText(path.join(fix, 'meta-mapping.md'), [
    '# Meta Mapping - ' + PROJECT,
    '',
    '## Quick Reference Table',
    '',
    '| Page URL | Title Tag | Meta Description |',
    '| --- | --- | --- |',
    ...metaRows,
    '',
  ].join('\n'));

  const units = PAGES.map((p) => [
    '  - unit_id: ' + p.slug,
    '    unit_type: ' + p.type,
    '    page_type: ' + p.type,
    '    path: ' + p.dir + '/' + p.slug + '.md',
    '    route: ' + p.route,
    '    title: "' + p.title.replace(/"/g, '\\"') + '"',
    '    status: complete',
  ].join('\n'));
  writeText(path.join(fix, 'writer-content', 'manifest.yaml'), [
    'blueprint: ' + BLUEPRINT,
    'project: ' + PROJECT,
    'created: "' + new Date().toISOString().slice(0, 10) + '"',
    'skill: write-content',
    'status: complete',
    'units:',
    ...units,
    '',
  ].join('\n'));

  for (const page of PAGES) {
    writeText(path.join(fix, 'writer-content', page.dir, page.slug + '.md'), writerPage(page));
  }
}

// ---------------------------------------------------------------------------
// Assertions
// ---------------------------------------------------------------------------

interface CheckResult { name: string; pass: boolean; detail: string }
const results: CheckResult[] = [];

function check(name: string, pass: boolean, detail: string): void {
  results.push({ name, pass, detail });
  console.log((pass ? 'PASS ' : 'FAIL ') + name + ' - ' + detail);
}

function normPath(p: unknown): string {
  return typeof p === 'string' ? p.replace(/^\/+/, '') : '';
}

type JsonRecord = Record<string, unknown>;
const isRecord = (v: unknown): v is JsonRecord => typeof v === 'object' && v !== null && !Array.isArray(v);

function metaLookupRel(): string {
  return SITE_REL + '/src/data/shared/meta-lookup.json';
}

async function readDataFile(absPath: string): Promise<JsonRecord> {
  if (absPath.endsWith('.json')) {
    return JSON.parse(fs.readFileSync(absPath, 'utf8')) as JsonRecord;
  }
  const mod = (await import(absPath)) as JsonRecord;
  if (isRecord(mod.default)) return mod.default;
  for (const value of Object.values(mod)) {
    if (isRecord(value) && isRecord(value.meta)) return value;
  }
  throw new Error('unparseable data module: ' + absPath);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return 0;
  }
  let evidenceArg: string | null = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--evidence-dir' && args[i + 1] !== undefined && !args[i + 1].startsWith('--')) {
      evidenceArg = args[++i];
      continue;
    }
    console.error(USAGE);
    return 2;
  }
  const evidenceDir = path.resolve(evidenceArg ?? DEFAULT_EVIDENCE_DIR);

  // Scrub launcher-affecting vars so every spawned child inherits a clean env.
  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  delete process.env.CLAUDE_CODE_EFFORT_LEVEL;

  const wallStart = Date.now();
  const liveCalls: { name: string; seconds: number }[] = [];
  const timed = async <T>(name: string, fn: () => Promise<T>): Promise<T> => {
    const start = Date.now();
    try {
      return await fn();
    } finally {
      liveCalls.push({ name, seconds: Math.round((Date.now() - start) / 100) / 10 });
    }
  };

  const claudeProbe = Bun.spawnSync(['claude', '--version'], { stdout: 'pipe', stderr: 'pipe' });
  const claudeVersion = claudeProbe.exitCode === 0 ? claudeProbe.stdout.toString().trim().split('\n')[0] : 'unknown';

  const consumer: AcceptanceConsumer = await timed('createAcceptanceConsumer', () =>
    createAcceptanceConsumer({ root: ROOT }));
  CONSUMER = consumer.root;

  try {
    seedFixture();
    canonicalState();
    fs.mkdirSync(path.join(CONSUMER, SITE_REL), { recursive: true });
    seedHookState();

    // --- Prep dispatch --------------------------------------------------------
    const inputs: Record<string, unknown> = {
      component_map: FIXTURE_REL + '/component-map/_component-map.json',
      composition_maps_path: FIXTURE_REL + '/composition-maps',
      writer_content_path: FIXTURE_REL + '/writer-content',
      meta_mapping_path: FIXTURE_REL + '/meta-mapping.md',
      output_path: SITE_REL,
      project_path: SITE_REL,
      project_name: PROJECT,
      site_url: 'https://example.com',
      workspace: WS,
    };
    const prepHandoff = {
      $schema: 'handoff-v1',
      id: 'extract-worker-reads-prep',
      skill: PREP_SKILL,
      mode: 'blueprint',
      blueprint: BLUEPRINT,
      phase: PREP_PHASE,
      workspace: WS,
      objective: 'Fresh-site scaffold through ' + PREP_PHASE + ' for the extract-worker-reads proof. Run the shared-data prepass (write src/data/shared/meta-lookup.json from meta_mapping_path) and prep/compute-content-batch-assignments — stage the candidate, run batch-lane fit, and publish _content-batch-assignments.yaml before ending. Skip steps whose declared inputs are absent from this handoff (font_delivery_path, analytics_config_path, media manifests): those inputs are not provided and their steps are out of scope for this proof.',
      skipped_phases: skippedPhaseNames(PREP_PHASE),
      inputs,
      verified_inputs: Object.keys(inputs),
      outputs: {
        log_path: '/.spec/workspaces/website/logs/development/dev-build-astro/' + new Date().toISOString().slice(0, 10) + '-extract-worker-reads-prep.md',
        deliverable_dir: '/.spec/workspaces/website/deliverables/development',
      },
      work: { items: [] },
      user_confirmation: { proceed: true },
    };
    const prepHandoffRel = '/' + FIXTURE_REL + '/handoffs/extract-worker-reads-prep.json';
    writeJson(path.join(CONSUMER, prepHandoffRel.slice(1)), prepHandoff);

    const prepSession = await timed('prep session (' + PREP_SKILL + ')', () => launchSkillSession({
      consumer: consumer.root,
      prompt: 'Invoke the Skill tool with skill "' + PREP_SKILL + '" and args "' + prepHandoffRel + '". Then stop.',
      model: LAUNCH_PIN.model,
      effort: LAUNCH_PIN.effort,
      skipPermissions: false,
    }));
    releaseLease();

    const manifestRel = '.spec/workspaces/' + WS + '/context/development/' + PROJECT + '/manifest.yaml';
    const manifestAbs = path.join(CONSUMER, manifestRel);
    const assignmentsRel = '.spec/workspaces/' + WS + '/context/development/' + PROJECT + '/_content-batch-assignments.yaml';
    const metaLookupAbs = path.join(CONSUMER, metaLookupRel());

    check('prep-session-dispatch',
      prepSession.dispatches.some((d) => d.skill === PREP_SKILL && normPath(d.handoff_path) === prepHandoffRel.replace(/^\//, '')),
      'dispatches=' + JSON.stringify(prepSession.dispatches.map((d) => ({ skill: d.skill, handoff: d.handoff_path }))));
    if (!fs.existsSync(manifestAbs)) {
      throw new Error('prep session did not write ' + manifestRel);
    }
    const manifest = yaml.load(fs.readFileSync(manifestAbs, 'utf8')) as JsonRecord;
    check('manifest-output-dir',
      manifest.output_dir === '/' + SITE_REL,
      'output_dir=' + JSON.stringify(manifest.output_dir) + ' manifestRel=' + manifestRel);
    const units = (Array.isArray(manifest.units) ? manifest.units : []) as JsonRecord[];
    const byId = new Map(units.map((u) => [String(u.unit_id), u]));
    const contextPathsOf = (unit: JsonRecord): string[] =>
      (Array.isArray(unit.context_paths) ? unit.context_paths : []).map(normPath);
    const homeUnit = byId.get('home');
    const serviceRep = units.find((u) => u.review_only === true);
    const secondaryUnit = byId.get('privacy');

    check('manifest-unit-home-custom',
      homeUnit !== undefined && contextPathsOf(homeUnit).some((p) => p.endsWith('composition-maps/custom/home.json')),
      homeUnit === undefined ? 'no home unit' : 'context_paths=' + JSON.stringify(homeUnit.context_paths));
    check('manifest-unit-service-family',
      serviceRep !== undefined && contextPathsOf(serviceRep).some((p) => p.endsWith('composition-maps/templates/services.json')),
      serviceRep === undefined ? 'no review_only unit' : 'unit=' + String(serviceRep.unit_id) + ' context_paths=' + JSON.stringify(serviceRep.context_paths));
    check('manifest-unit-secondary',
      secondaryUnit !== undefined && 'context_paths' in secondaryUnit
        && !contextPathsOf(secondaryUnit).some((p) => p.includes('composition-maps/')),
      secondaryUnit === undefined ? 'no privacy unit' : 'context_paths=' + JSON.stringify(secondaryUnit.context_paths));
    for (const unit of units) {
      check('manifest-meta-lookup:' + String(unit.unit_id),
        contextPathsOf(unit).includes(metaLookupRel()),
        'context_paths=' + JSON.stringify(unit.context_paths));
    }
    if (!fs.existsSync(metaLookupAbs)) {
      throw new Error('meta-lookup missing at ' + metaLookupRel());
    }
    const metaLookup = JSON.parse(fs.readFileSync(metaLookupAbs, 'utf8')) as Record<string, { title?: string; description?: string }>;
    check('meta-lookup-root-entry',
      metaLookup['/']?.title === PAGES[0].title && metaLookup['/']?.description === metaDescription('home'),
      'meta-lookup[/]=' + JSON.stringify(metaLookup['/']));
    check('assignments-published', fs.existsSync(path.join(CONSUMER, assignmentsRel)), assignmentsRel);

    // --- script families (Step 3 order: before agent batches) ------------------
    // The family representative's review-mode `path` is the script-written data
    // file; batch-lane create's check-batch-reads validates it, so the family
    // script must have run first (compute-content-batch-assignments Step 3).
    const familyStart = Date.now();
    const familyRun = spawnBun([
      '.claude/skills/dev-build-astro/scripts/extract-template-family.ts',
      '--family', 'services',
      '--composition', FIXTURE_REL + '/composition-maps/templates/services.json',
      '--writer', FIXTURE_REL + '/writer-content',
      '--out', SITE_REL,
      '--meta-lookup', metaLookupRel(),
    ], CONSUMER);
    liveCalls.push({ name: 'extract-template-family services', seconds: Math.round((Date.now() - familyStart) / 100) / 10 });
    check('extract-template-family-services',
      familyRun.code === 0 && fs.existsSync(path.join(CONSUMER, SITE_REL, 'src/data/services/plumbing.json')),
      'exit=' + familyRun.code + ' stderr=' + (familyRun.stderr + familyRun.stdout).slice(0, 400));
    if (familyRun.code !== 0) {
      throw new Error('extract-template-family services failed: ' + (familyRun.stderr + familyRun.stdout).slice(0, 500));
    }

    // --- batch-lane create ----------------------------------------------------
    const handoffDirRel = '/.spec/workspaces/' + WS + '/orchestrator/handoffs';
    const objectiveRel = '.spec/workspaces/' + WS + '/context/development/' + PROJECT + '/objective.md';
    writeText(path.join(CONSUMER, objectiveRel), 'Extract every unit the batch handoff carries.\n');
    const logDirRel = '/.spec/development/logs/dev-extract-batch';
    const createStart = Date.now();
    const create = spawnBun([
      BATCH_LANE_REL, 'create', '/' + manifestRel, '/' + assignmentsRel, handoffDirRel,
      'extract-worker-reads', '1', '/' + objectiveRel, logDirRel, EXEC_PHASE, WORKER_SKILL,
    ], CONSUMER);
    liveCalls.push({ name: 'batch-lane create', seconds: Math.round((Date.now() - createStart) / 100) / 10 });
    const createOut = create.stdout + create.stderr;
    const handoffFiles = createOut.split('\n')
      .map((line) => line.trim())
      .filter((line) => line.endsWith('.json'))
      .sort();
    check('batch-lane-create', create.code === 0 && handoffFiles.length > 0, 'exit=' + create.code + ' files=' + JSON.stringify(handoffFiles) + (create.code !== 0 ? ' stderr=' + createOut.slice(0, 400) : ''));

    const emitted = handoffFiles.map((file) => JSON.parse(fs.readFileSync(file, 'utf8')) as JsonRecord);
    const emittedJson = emitted.map((h) => JSON.parse(JSON.stringify(h)) as JsonRecord);
    const emittedItems = (h: JsonRecord): JsonRecord[] => {
      const work = isRecord(h.work) ? h.work : {};
      return Array.isArray(work.items) ? (work.items as JsonRecord[]) : [];
    };
    const itemContextPaths = (item: JsonRecord): string[] =>
      (Array.isArray(item.context_paths) ? item.context_paths : []).map(normPath);
    const mismatches = emitted.flatMap((h) =>
      emittedItems(h)
        .map((item) => {
          const unit = byId.get(String(item.unit_id));
          const match = unit !== undefined
            && JSON.stringify(itemContextPaths(item)) === JSON.stringify(contextPathsOf(unit));
          return match ? null : String(item.unit_id);
        })
        .filter((id): id is string => id !== null));
    const homeItem = emitted
      .flatMap((h) => emittedItems(h))
      .find((item) => String(item.unit_id) === 'home');
    check('emitted-items-context-paths', mismatches.length === 0 && emitted.length > 0,
      mismatches.length === 0 ? 'every work.items context_paths equals its manifest unit' : 'mismatch on units: ' + mismatches.join(', '));
    check('emitted-home-item',
      homeItem !== undefined && normPath(homeItem.spec_path).endsWith('writer-content/core-pages/home.md'),
      homeItem === undefined ? 'no home item' : 'spec_path=' + String(homeItem.spec_path));
    if (homeItem === undefined) {
      throw new Error('no emitted batch carries the home unit');
    }
    const homeHandoff = emitted.find((h) =>
      emittedItems(h).some((item) => String(item.unit_id) === 'home'))!;
    // Mid-blueprint dispatch: record the uncovered earlier phases so the
    // phase-sequence gate admits the forward jump (run-context-acceptance does
    // the same for its slot handoff).
    homeHandoff.skipped_phases = skippedPhaseNames(String(homeHandoff.phase ?? ''));
    const homeHandoffAbs = handoffFiles[emitted.indexOf(homeHandoff)];
    writeJson(homeHandoffAbs, homeHandoff);
    const homeHandoffRel = '/' + path.relative(CONSUMER, homeHandoffAbs).split(path.sep).join('/');

    // --- Worker session --------------------------------------------------------
    seedHookState();
    releaseLease();
    const workerSession = await timed('worker session (' + SLOT_SKILL + ')', () => launchSkillSession({
      consumer: consumer.root,
      prompt: 'Invoke the Skill tool with skill "' + SLOT_SKILL + '" and args "' + homeHandoffRel + '". Then stop.',
      model: LAUNCH_PIN.model,
      effort: LAUNCH_PIN.effort,
      skipPermissions: false,
    }));
    releaseLease();

    check('worker-session-dispatch',
      workerSession.dispatches.some((d) => d.skill === SLOT_SKILL && d.handoff_path === homeHandoffRel),
      'dispatches=' + JSON.stringify(workerSession.dispatches.map((d) => ({ skill: d.skill, handoff: d.handoff_path }))));

    const homeOutRel = normPath(homeItem.output_path ?? homeItem.path);
    const homeOutAbs = path.join(CONSUMER, homeOutRel);
    check('home-data-file-written', homeOutRel !== '' && fs.existsSync(homeOutAbs) && fs.statSync(homeOutAbs).isFile(), 'output_path=' + homeOutRel);
    if (homeOutRel === '' || !fs.existsSync(homeOutAbs)) {
      throw new Error('worker wrote no home data file at ' + homeOutRel);
    }
    const data = await readDataFile(homeOutAbs);
    const composition = JSON.parse(fs.readFileSync(path.join(CONSUMER, FIXTURE_REL, 'composition-maps', 'custom', 'home.json'), 'utf8')) as {
      sections: { component: string; content_source?: string; dataSource?: unknown }[];
    };
    const expectedKeys = composition.sections.filter((s) => typeof s.content_source === 'string').map((s) => s.content_source as string);
    const sections = isRecord(data.sections) ? data.sections : {};
    const componentByKey = new Map(composition.sections.filter((s) => typeof s.content_source === 'string').map((s) => [s.content_source as string, s.component]));

    check('home-sections-keys',
      expectedKeys.every((key) => key in sections),
      'expected=' + JSON.stringify(expectedKeys) + ' actual=' + JSON.stringify(Object.keys(sections)));
    check('home-sections-components',
      [...componentByKey.entries()].every(([key, comp]) => isRecord(sections[key]) && sections[key].component === comp),
      'components=' + JSON.stringify(Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, isRecord(v) ? v.component : null]))));
    const meta = isRecord(data.meta) ? data.meta : {};
    check('home-meta-title', meta.title === metaLookup['/'].title, 'title=' + JSON.stringify(meta.title));
    check('home-meta-description', meta.description === metaLookup['/'].description, 'description=' + JSON.stringify(meta.description));

    // --- Evidence --------------------------------------------------------------
    const failed = results.filter((r) => !r.pass);
    const evidence = {
      run: 'extract-worker-reads-proof',
      consumer_revision: consumer.revision,
      consumer_root: consumer.root,
      evidence_dir: evidenceDir,
      argv_captured: {
        model: LAUNCH_PIN.model,
        effort: LAUNCH_PIN.effort,
        date: new Date().toISOString(),
        claude_version: claudeVersion,
        launcher_model: LAUNCH_PIN.model,
        launcher_effort: LAUNCH_PIN.effort,
        worker_slot_skill: SLOT_SKILL,
        worker_pin: { model: 'claude-sonnet-5-5', effort: 'high' },
        capture_command: 'bun .claude/workflow/scripts/run-extract-worker-reads-proof.ts --evidence-dir ' + evidenceDir,
      },
      live_calls: liveCalls,
      wall_seconds_total: Math.round((Date.now() - wallStart) / 100) / 10,
      sessions: [prepSession, workerSession].map((s: SessionRecord) => ({
        session_id: s.session_id,
        argv: s.argv,
        dispatches: s.dispatches,
      })),
      emitted_handoffs: emittedJson,
      manifest_units: units,
      meta_lookup: metaLookup,
      home_data_file: homeOutRel,
      checks: results,
      passed: failed.length === 0,
    };
    writeJson(path.join(evidenceDir, 'evidence.json'), evidence);

    if (failed.length > 0) {
      console.error('FAILED: ' + failed.map((f) => f.name).join(', '));
      return 1;
    }
    console.log('extract-worker-reads-proof: all checks passed; evidence at ' + path.join(evidenceDir, 'evidence.json'));
    return 0;
  } finally {
    consumer.dispose();
  }
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error('extract-worker-reads-proof: ' + (error instanceof Error ? error.message : String(error)));
    process.exit(1);
  });
