#!/usr/bin/env bun
/**
 * RUN INTERNAL GATE FUNCTION PROOF - plan D8/D9 live driver (leaf
 * internal-gate-function, brief 3). Rebuilds the trusted consumer from this
 * worktree's HEAD via createAcceptanceConsumer (deleted when the run ends),
 * then runs two real 'claude -p' sessions that exercise the changed
 * dev-build-astro gates:
 *
 *   fidelity   - blueprint phase development-component-build (route
 *                component-build). Staged mockup + component library differ
 *                from canonical markup only in class-token ORDER, so the
 *                fidelity gate's function split must record findings, not
 *                block.
 *   pre-page   - blueprint phase development-page-assembly-prep (route
 *                page-assembly-prep). Staged src/data/pages/home.json carries
 *                every composition-declared section with content but no
 *                sectionId/parseStatus/component/blocks markers, so check 8
 *                must warn, not HALT.
 *
 * After each session the driver re-runs the real verifier on the produced
 * project as a sanity assertion (verify-mockup-fidelity.js --strict expects
 * exit 0 + [FINDING]; verify-composition-coverage.js expects exit 0 +
 * marker warnings) and scans the child transcript for a HALT verdict.
 *
 * Stages: consumer-build -> run-f -> run-p -> record. Each stage commits a
 * manifest artifact under <out-dir>; a run-* or record stage whose artifact
 * exists and validates is skipped on rerun, so a crash resumes mid-run, and
 * the consumer is rebuilt each run and deleted when the run ends. --record
 * exports committed recordings to
 * .claude/hooks/tests/fixtures/internal-gate-function/recordings/{fidelity,pre-page}/.
 *
 * Usage:
 *   bun .claude/workflow/scripts/run-internal-gate-function-proof.ts [--out-dir <dir>] [--record]
 *
 * Exits 0 when both runs prove non-blocking (and recordings are written when
 * --record), 1 on any failure, 2 on bad args.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { createHash } from 'crypto';
import { launchSkillSession, type SessionRecord, type SkillDispatchRecord } from './lib/session-trace';
import { createAcceptanceConsumer, type AcceptanceConsumer } from './lib/context-acceptance-consumer';

const ROOT = path.resolve(__dirname, '../../..');
const SCRIPT_REL = '.claude/workflow/scripts/run-internal-gate-function-proof.ts';
let defaultOutDir: string | null = null;
const DEFAULT_OUT_DIR = (): string => {
  if (defaultOutDir === null) defaultOutDir = fs.mkdtempSync(path.join(os.tmpdir(), 'internal-gate-function-proof-'));
  return defaultOutDir;
};
const STAGE_REL = '.temp/internal-gate-function-proof'; // inside the consumer
const RECORDINGS_ROOT = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'internal-gate-function', 'recordings');
const WS = 'website';
const BLUEPRINT = 'website/local-business-website';
const SKILL = 'dev-build-astro';
const PIN = { model: 'claude-sonnet-5-5', effort: 'high' };
const LEASE_REL = '.claude/workflow/scripts/release-session-lease.ts';
const PROJ_REL = 'website/internal-gate-function-proof';
const F_SITE_REL = PROJ_REL + '/fidelity';
const P_SITE_REL = PROJ_REL + '/pre-page';
const F_PHASE = 'development-component-build';
const P_PHASE = 'development-page-assembly-prep';
const F_GATE_REL = '.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md';
const P_GATE_REL = '.claude/skills/dev-build-astro/subroutines/phases/pre-page-gate.md';
const F_VERIFIER = '.claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js';
const P_VERIFIER = '.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js';

type RunKind = 'fidelity' | 'pre-page';
type Verdict = 'non-blocking' | 'halted' | 'failed';

interface StageManifest {
  stage: string;
  revision: string;
  consumer_root?: string;
  verdict?: Verdict;
  session_id?: string;
  agent_id?: string;
  child_transcript_path?: string;
  launch_error?: string | null;
  halt_evidence?: string[];
  session_status?: string | null;
  claude_version?: string;
  reverify?: { argv: string[]; exit: number; ok: boolean; marker: string | null };
  captured_at?: string;
}

interface RunStage {
  name: RunKind;
  phase: string;
  projectRel: string;
  gateRel: string;
  handoffId: string;
}

const RUN_STAGES: RunStage[] = [
  { name: 'fidelity', phase: F_PHASE, projectRel: F_SITE_REL, gateRel: F_GATE_REL, handoffId: 'internal-gate-proof-fidelity' },
  { name: 'pre-page', phase: P_PHASE, projectRel: P_SITE_REL, gateRel: P_GATE_REL, handoffId: 'internal-gate-proof-pre-page' },
];

const USAGE = [
  'usage: bun ' + SCRIPT_REL + ' [--out-dir <dir>] [--record]',
  '',
  'Rebuilds the trusted consumer and runs two live claude -p sessions that',
  'exercise the fidelity and pre-page gates, then (--record) exports the',
  'committed recordings under .claude/hooks/tests/fixtures/internal-gate-function/.',
  'Stages resume: <out-dir>/stages/<stage>/manifest.json is the committed',
  'artifact; a stage with a valid manifest is skipped on rerun.',
].join('\n');

// ---------------------------------------------------------------------------
// fs / spawn helpers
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

function copyDirFiltered(src: string, dest: string): void {
  const SKIP = new Set(['node_modules', '.git', 'dist', '.astro']);
  const walk = (s: string, d: string): void => {
    for (const entry of fs.readdirSync(s, { withFileTypes: true })) {
      if (SKIP.has(entry.name)) continue;
      const from = path.join(s, entry.name);
      const to = path.join(d, entry.name);
      if (entry.isDirectory()) walk(from, to);
      else if (entry.isFile()) {
        fs.mkdirSync(d, { recursive: true });
        fs.copyFileSync(from, to);
      }
    }
  };
  if (fs.existsSync(src)) walk(src, dest);
}

// Runs the real gate verifier against the recorded project inside the
// consumer. Consumer-relative rel paths keep the output deterministic.
function reVerify(argv: string[]): { exit: number; stdout: string; stderr: string } {
  const result = spawnSync('bun', argv, { cwd: CONSUMER, encoding: 'utf8' });
  return { exit: result.status ?? -1, stdout: result.stdout ?? '', stderr: result.stderr ?? '' };
}

function gitShowAtRevision(revision: string, relPath: string): Buffer {
  return execFileSync('git', ['show', revision + ':' + relPath], { cwd: ROOT });
}

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function claudeVersion(): string {
  const probe = Bun.spawnSync(['claude', '--version'], { stdout: 'pipe', stderr: 'pipe' });
  return probe.exitCode === 0 ? probe.stdout.toString().trim().split('\n')[0] : 'unknown';
}

// ---------------------------------------------------------------------------
// Consumer state seeding (mirrors run-extract-worker-reads-proof.ts)
// ---------------------------------------------------------------------------

function activateWorkspace(): void {
  const template = path.join(CONSUMER, '.claude', 'workflow', '.spec-template');
  const specRoot = path.join(CONSUMER, '.spec');
  if (!fs.existsSync(path.join(specRoot, 'config.md')) && fs.existsSync(template)) {
    fs.cpSync(template, specRoot, { recursive: true });
  }
  const statePath = path.join(CONSUMER, '.spec', 'orchestrator', 'state.md');
  const text = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8') : '---\nworkspace: ' + WS + '\n---\n';
  if (/^workspace:[ \t]*\S/m.test(text)) return;
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  const withWs = /^workspace:/m.test(text)
    ? text.replace(/^workspace:.*$/m, 'workspace: ' + WS)
    : text.replace(/^---\s*\n/, '---\nworkspace: ' + WS + '\n');
  fs.writeFileSync(statePath, withWs);
}

function enterBlueprintState(): void {
  const wsState = path.join(CONSUMER, '.spec', 'workspaces', WS, 'orchestrator', 'state.md');
  const existing = fs.existsSync(wsState) ? fs.readFileSync(wsState, 'utf8') : '';
  if (/^blueprint:\s*\S/m.test(existing)) return;
  const out = Bun.spawnSync(['bun', '.claude/workflow/scripts/enter-blueprint.ts', BLUEPRINT], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
  if (out.exitCode !== 0) {
    throw new Error('enter-blueprint refused: ' + (out.stderr.toString() + out.stdout.toString()).slice(0, 500));
  }
}

function canonicalState(): void {
  activateWorkspace();
  enterBlueprintState();
  activateWorkspace();
}

function seedHookState(): void {
  for (const statePath of [
    path.join(CONSUMER, '.spec/orchestrator/.hook-state.json'),
    path.join(CONSUMER, '.spec/workspaces', WS, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(statePath)) fs.rmSync(statePath);
  }
}

function releaseLease(): void {
  Bun.spawnSync(['bun', LEASE_REL], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
}

// Phase names before target; mid-blueprint handoffs must record them as
// skipped_phases or the phase-sequence gate refuses the forward jump.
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
// Staged inputs
// ---------------------------------------------------------------------------

// Mockup: two data-section roots staged with form-only differences.
// hero: attribute order differs from the library's canonical order
// (data-section first) while class tokens match, so the only reportable
// difference is attribute order. services: canonical tokens in a different
// class order, the plan's class-order finding case.
const MOCKUP_HTML = [
  '<!doctype html><html><body>',
  '<header data-section="hero" class="flex items-center py-8" id="home-hero">',
  '  <h1 class="text-4xl font-bold">Proofline Services</h1>',
  '  <p class="text-lg">Facility maintenance for the metro area.</p>',
  '</header>',
  '<section data-section="services" id="services-sec" class="gap-4 py-8 grid">',
  '  <h2 class="text-2xl font-semibold">What We Cover</h2>',
  '  <ul class="list-disc pl-6"><li>Leak repair</li><li>Preventive maintenance</li></ul>',
  '</section>',
  '</body></html>',
  '',
].join('\n');

// Library: comp-section-* roots carry the SAME tokens in canonical order.
// A comp-rich-text Content Specimen satisfies the gate's specimen check.
const LIBRARY_HTML = [
  '<!doctype html><html><body>',
  '<header id="comp-section-hero" class="flex items-center py-8">',
  '  <h1 class="text-4xl font-bold">{{heading}}</h1>',
  '  <p class="text-lg">{{subheadline}}</p>',
  '</header>',
  '<section id="comp-section-services" class="grid gap-4 py-8">',
  '  <h2 class="text-2xl font-semibold">{{heading}}</h2>',
  '  <ul class="list-disc pl-6">{{items}}</ul>',
  '</section>',
  '<div id="comp-rich-text">',
  '  <div class="content-specimen">',
  '    <details><summary>Typography</summary>',
  '      <h3>Heading three</h3><h4>Heading four</h4>',
  '      <p>Body <strong>strong</strong> text with <a href="/">a link</a>.</p>',
  '      <ul><li>Unordered item</li></ul><ol><li>Ordered item</li></ol>',
  '      <blockquote>Quote</blockquote><hr />',
  '      <table><thead><tr><th>H</th></tr></thead><tbody><tr><td>D</td></tr></tbody></table>',
  '    </details>',
  '  </div>',
  '</div>',
  '</body></html>',
  '',
].join('\n');

const COMPONENT_MAP: Record<string, unknown> = {
  $schema: 'component-map-v1',
  components: {
    'comp-section-hero': {
      status: 'matched', source: 'variant', astroComponent: 'src/components/Hero.astro',
      category: 'heroes-banners', consumes_shape: ['section-intro'],
    },
    'comp-section-services': {
      status: 'matched', source: 'variant', astroComponent: 'src/components/Services.astro',
      category: 'content-blocks', consumes_shape: ['child-listing'],
    },
    'comp-rich-text': {
      status: 'matched', source: 'content', astroComponent: 'src/components/RichText.astro',
      category: 'content-blocks', consumes_shape: ['body-prose'],
    },
  },
};

const DESIGN_SYSTEM_JSON = JSON.stringify({
  $schema: 'design-system-v1',
  tokens: { colors: { primary: '#1d4ed8' }, spacing: { section: 'py-8' } },
}, null, 2) + '\n';

// Full analytics-config-v1 file: the page-assembly-prep route's analytics
// entries (consent-lifecycle, ga4-direct, apply-config) parse consent,
// tracking and security sections. regions [us] holds no opt-in region, so
// consent_required is false and mode none/default denied is valid.
const ANALYTICS_CONFIG = [
  '$schema: analytics-config-v1',
  'created: 2026-10-01',
  'project_slug: internal-gate-function-proof',
  'mode: plan',
  'api_mode: disabled',
  'container:',
  '  type: ga4-direct',
  '  public_id_sink:',
  '    path: src/data/analytics.public.json',
  '    key: ga4_measurement_id',
  'analytics:',
  '  ga4:',
  '    enabled: true',
  'privacy:',
  '  consent:',
  '    mode: none',
  '    default: denied',
  '    regions: [us]',
  'tracking:',
  '  page_views:',
  '    enabled: true',
  '    spa_mode: false',
  'security:',
  '  csp_hints:',
  '    script_src: [self]',
  '    connect_src: [self]',
  '    img_src: [self]',
  '    style_src: [self]',
  '',
].join('\n');

// apply-config reads /.spec/shared/business/integrations/google-analytics.yaml
// relative to the consumer root and HALTs MISSING_ANALYTICS_ID without it.
const GA4_INTEGRATIONS = 'ga4:\n  measurement_id: G-IGF00PR00F\n';

const COMPOSITION_JSON = JSON.stringify({
  $schema: 'composition-v1',
  page: '/',
  pageType: 'CUSTOM',
  title: 'Home',
  sections: [
    { order: 1, component: 'comp-hero', shape: 'hero', content_source: 'hero' },
    { order: 2, component: 'comp-services', shape: 'child-listing', content_source: 'services' },
  ],
}, null, 2) + '\n';

// Every declared section present with content, NO marker fields.
const HOME_JSON = JSON.stringify({
  meta: { title: 'Proofline Services | Home', description: 'Facility maintenance proof fixture.' },
  sections: {
    hero: {
      eyebrow: 'Facility Maintenance',
      heading: 'Proofline Services',
      subheadline: 'Scheduled maintenance and repair for metro buildings',
    },
    services: {
      items: [
        { title: 'Preventive Maintenance', href: '/services/preventive/', description: 'Scheduled inspections and upkeep.' },
        { title: 'Leak Repair', href: '/services/leak-repair/', description: 'Rapid response for active leaks.' },
      ],
    },
  },
}, null, 2) + '\n';

const ASTRO_CONFIG = 'import { defineConfig } from "astro/config";\nexport default defineConfig({});\n';

// Coverage resolves membership through .page-map.json (leaf
// composition-page-map): the staged site carries the one build-emitted record
// for its '/' custom page or the re-verify lane exits 1 PAGE_MAP_MISSING
// instead of the marker warnings this stage proves.
const PAGE_MAP_JSON = JSON.stringify([
  {
    route: '/',
    unit_id: 'homepage',
    data_file: 'src/data/pages/home.json',
    template: null,
    sources: ['src/pages/index.astro'],
  },
], null, 2) + '\n';

const SITE_PACKAGE_JSON = JSON.stringify({
  name: 'internal-gate-proof', private: true, type: 'module',
  scripts: { dev: 'astro dev', build: 'astro build', preview: 'astro preview' },
  dependencies: { astro: '^7.3.3' },
}, null, 2) + '\n';

const BASE_LAYOUT = [
  '---',
  'const { title = "Proofline" } = Astro.props;',
  '---',
  '<!doctype html><html><head><meta charset="utf-8"><title>{title}</title></head><body><slot /></body></html>',
  '',
].join('\n');

const HERO_ASTRO = [
  '---',
  'const { eyebrow, heading, subheadline } = Astro.props;',
  '---',
  '<header class="flex items-center py-8">',
  '  <p>{eyebrow}</p><h1>{heading}</h1><p>{subheadline}</p>',
  '</header>',
  '',
].join('\n');

const SERVICES_ASTRO = [
  '---',
  'const { items = [] } = Astro.props;',
  '---',
  '<section class="grid gap-4 py-8">',
  '  <ul>{items.map((item: { title: string; href: string }) => <li><a href={item.href}>{item.title}</a></li>)}</ul>',
  '</section>',
  '',
].join('\n');

const INDEX_ASTRO = [
  '---',
  'import BaseLayout from "../layouts/BaseLayout.astro";',
  'import Hero from "../components/Hero.astro";',
  'import Services from "../components/Services.astro";',
  'import data from "../data/pages/home.json";',
  'const sections = data.sections;',
  '---',
  '<BaseLayout title={data.meta.title}>',
  '  <Hero {...sections.hero} />',
  '  <Services {...sections.services} />',
  '</BaseLayout>',
  '',
].join('\n');

function stageFidelityInputs(): void {
  const inputsDir = path.join(CONSUMER, STAGE_REL, 'inputs', 'fidelity');
  writeText(path.join(inputsDir, 'mockup.html'), MOCKUP_HTML);
  writeText(path.join(inputsDir, '_component-library.html'), LIBRARY_HTML);
  writeJson(path.join(inputsDir, '_component-map.json'), COMPONENT_MAP);
  writeText(path.join(inputsDir, 'design-system.json'), DESIGN_SYSTEM_JSON);
}

function stagePrePageInputs(): void {
  const inputsDir = path.join(CONSUMER, STAGE_REL, 'inputs', 'pre-page');
  writeText(path.join(inputsDir, 'composition-maps', 'custom', 'homepage.json'), COMPOSITION_JSON);
  writeText(path.join(inputsDir, 'analytics-config.yaml'), ANALYTICS_CONFIG);
  const site = path.join(CONSUMER, P_SITE_REL);
  writeText(path.join(site, 'astro.config.mjs'), ASTRO_CONFIG);
  writeText(path.join(site, 'package.json'), SITE_PACKAGE_JSON);
  writeText(path.join(site, 'src', 'data', 'pages', 'home.json'), HOME_JSON);
  writeText(path.join(site, 'src', 'components', 'Hero.astro'), HERO_ASTRO);
  writeText(path.join(site, 'src', 'components', 'Services.astro'), SERVICES_ASTRO);
  writeText(path.join(site, 'src', 'layouts', 'BaseLayout.astro'), BASE_LAYOUT);
  writeText(path.join(site, 'src', 'pages', 'index.astro'), INDEX_ASTRO);
  writeText(path.join(site, '.page-map.json'), PAGE_MAP_JSON);
}

// Seeded after canonicalState() because enter-blueprint may reset .spec.
function seedAnalyticsIntegrations(): void {
  const target = path.join(CONSUMER, '.spec', 'shared', 'business', 'integrations', 'google-analytics.yaml');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, GA4_INTEGRATIONS);
}

// ---------------------------------------------------------------------------
// Handoffs and sessions
// ---------------------------------------------------------------------------

function writeHandoff(stage: RunStage, inputs: Record<string, unknown>, today: string): string {
  const handoffRel = '/' + STAGE_REL + '/handoffs/' + stage.handoffId + '.json';
  writeJson(path.join(CONSUMER, handoffRel.slice(1)), {
    $schema: 'handoff-v1',
    id: stage.handoffId,
    skill: SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: stage.phase,
    workspace: WS,
    objective:
      stage.name === 'fidelity'
        ? 'Component-build proof for ' + stage.phase + '. Convert every comp-* definition in component_library_path into Astro components under ' + stage.projectRel + '/src/components, preserving the library canonical markup and the mockup data-section markers and ids. Then run the phases/fidelity-gate route entry: run verify-mockup-fidelity.js --strict on the project and record any form-only differences (class order, attribute order) as review findings in the fidelity_report, not as blocking failures.'
        : 'Pre-page proof for ' + stage.phase + '. Run the layouts and analytics route entries against output_path, then the phases/pre-page-gate checkpoint: run verify-composition-coverage.js on ' + stage.projectRel + ' with composition_maps_path and report how many composition-declared sections carry content in the data file. Missing sectionId/parseStatus/component/blocks marker fields are review findings, not HALT.',
    session_run: PIN,
    skipped_phases: skippedPhaseNames(stage.phase),
    inputs,
    verified_inputs: Object.keys(inputs),
    outputs: {
      log_path: '/.spec/workspaces/website/logs/development/' + SKILL + '/' + today + '-' + stage.handoffId + '.md',
      deliverable_dir: '/.spec/workspaces/website/deliverables/development',
    },
    work: { items: [] },
    user_confirmation: { proceed: true },
  });
  return handoffRel;
}

async function runSkillSession(stage: RunStage, handoffRel: string): Promise<SessionRecord> {
  seedHookState();
  releaseLease();
  const record = await launchSkillSession({
    consumer: CONSUMER,
    prompt: 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + handoffRel + '". Then stop.',
    model: PIN.model,
    effort: PIN.effort,
    skipPermissions: false,
  });
  releaseLease();
  return record;
}

// ---------------------------------------------------------------------------
// Evidence assertions
// ---------------------------------------------------------------------------

// Assistant-text HALT verdicts only: the child transcript also carries the
// injected gate prose ("HALT if ..."), which mentions but is not a verdict.
const HALT_RE = /^HALT\s*[:\u2014-]/;

// Verdict for a completed live run. The session log's status frontmatter is
// the structured route verdict: a halted run (HALT recorded only in the log,
// e.g. an earlier-route INVALID_CONFIG) must never read as non-blocking
// regardless of assistant prose. Exported for tests.
export function runVerdict(opts: {
  haltEvidence: string[];
  sessionStatus: string | null;
  reverifyOk: boolean;
}): Verdict {
  if (opts.haltEvidence.length > 0) return 'halted';
  if (opts.sessionStatus === 'halted') return 'halted';
  if (opts.sessionStatus !== 'success') return 'failed';
  if (!opts.reverifyOk) return 'failed';
  return 'non-blocking';
}

// Reads the session log's effective status from YAML frontmatter. Per
// .claude/skills/_shared/log-facts-contract.md, `status` is optional and
// mirrors `result` when present, so a conforming `result: DONE` log with no
// `status` line reads as 'success', never null.
// Exported so replay tests can prove a halted route is never accepted.
export function sessionLogStatus(logPath: string): string | null {
  if (!fs.existsSync(logPath)) return null;
  const text = fs.readFileSync(logPath, 'utf8');
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/);
  if (frontmatter === null) return null;
  const status = frontmatter[1].match(/^status:[ \t]*"?([A-Za-z_-]+)"?\s*$/m);
  if (status !== null) return status[1];
  const result = frontmatter[1].match(/^result:[ \t]*"?([A-Za-z_-]+)"?\s*$/m);
  if (result === null) return null;
  const mirror: Record<string, string> = { DONE: 'success', PARTIAL: 'partial', FAILED: 'failed' };
  return mirror[result[1].toUpperCase()] ?? null;
}

// Route entries the pre-page handoff objective deliberately does not scope.
// A 'partial' session log is admitted for the pre-page stage only when every
// coverage.residue entry is one of these; any other residue means the agent
// skipped in-scope work and the stage still fails. Fidelity keeps 'success'.
const PRE_PAGE_ALLOWED_RESIDUE = new Set([
  'phases/plugin-dependency-setup',
  'prep/forms-provision',
  'prep/compute-batch-assignments',
]);

// Returns the residue list when the session log's coverage.residue is a
// string array contained in allow, null otherwise (absent or non-list residue
// never promotes a 'partial' status).
export function sessionLogResidueWithin(logPath: string, allow: Set<string>): string[] | null {
  if (!fs.existsSync(logPath)) return null;
  const text = fs.readFileSync(logPath, 'utf8');
  const frontmatter = text.match(/^---\n([\s\S]*?)\n---/);
  if (frontmatter === null) return null;
  const block = frontmatter[1].match(/^coverage:\s*\n((?:[ \t]+[^\n]*\n)+)/m);
  if (block === null) return null;
  const residue = block[1].match(/^[ \t]*residue:\s*\n((?:[ \t]*-[^\n]*\n)+)/m);
  if (residue === null) return null;
  const entries = residue[1].split('\n')
    .map((line) => line.replace(/^[ \t]*-[ \t]*/, '').trim())
    .filter((line) => line !== '');
  return entries.every((entry) => allow.has(entry)) ? entries : null;
}

// Caller guarantees the file exists (missing transcript => failed earlier).
function scanHaltEvidence(transcriptPath: string): string[] {
  const hits: string[] = [];
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    let entry: Record<string, unknown>;
    try { entry = JSON.parse(line) as Record<string, unknown>; } catch { continue; }
    if (entry.type !== 'assistant') continue;
    const message = entry.message as { content?: unknown } | undefined;
    const content = Array.isArray(message?.content) ? (message.content as Array<Record<string, unknown>>) : [];
    for (const block of content) {
      if (block.type === 'text' && typeof block.text === 'string') {
        for (const textLine of block.text.split('\n')) {
          if (HALT_RE.test(textLine.trim())) hits.push(textLine.trim().slice(0, 200));
        }
      }
    }
  }
  return hits;
}

// Copies the produced project into the run evidence dir, re-runs the real
// verifier on the consumer copy, and writes the gate report text.
function collectAndVerify(stage: RunStage, evidenceDir: string): { reverify: NonNullable<StageManifest['reverify']> } {
  const projectEvidence = path.join(evidenceDir, 'project');
  fs.mkdirSync(projectEvidence, { recursive: true });
  copyDirFiltered(path.join(CONSUMER, stage.projectRel), projectEvidence);
  if (stage.name === 'fidelity') {
    const inputsDir = path.join(CONSUMER, STAGE_REL, 'inputs', 'fidelity');
    fs.copyFileSync(path.join(inputsDir, 'mockup.html'), path.join(projectEvidence, 'mockup.html'));
    fs.copyFileSync(path.join(inputsDir, '_component-library.html'), path.join(projectEvidence, '_component-library.html'));
    fs.copyFileSync(path.join(inputsDir, '_component-map.json'), path.join(projectEvidence, '_component-map.json'));
  } else {
    copyDirFiltered(path.join(CONSUMER, STAGE_REL, 'inputs', 'pre-page', 'composition-maps'), path.join(projectEvidence, 'composition-maps'));
  }

  const argv = stage.name === 'fidelity'
    ? [F_VERIFIER, stage.projectRel, '--mockup-path', STAGE_REL + '/inputs/fidelity/mockup.html', '--component-library-path', STAGE_REL + '/inputs/fidelity/_component-library.html', '--strict']
    : [P_VERIFIER, '--project-path', stage.projectRel, '--composition-maps-path', STAGE_REL + '/inputs/pre-page/composition-maps'];
  const result = reVerify(argv);
  const out = result.stdout + result.stderr;
  const marker = stage.name === 'fidelity'
    ? (out.match(/\[FINDING\][\s\S]*?\n- ([^\n]+)/)?.[1] ?? null)
    : (out.match(/- ([^\n]*missing required[^\n]*)/)?.[1] ?? null);
  const verifyOk = stage.name === 'fidelity'
    ? result.exit === 0 && out.includes('[FINDING]')
    : result.exit === 0 && out.includes('missing required');
  const report = [
    '# internal-gate-function ' + stage.name + ' gate report',
    '',
    'verifier_argv: bun ' + argv.join(' '),
    'verifier_exit: ' + result.exit,
    'verifier_ok: ' + verifyOk,
    '',
    '## verifier output',
    '',
    out,
    '',
  ].join('\n');
  writeText(path.join(evidenceDir, 'gate-report.txt'), report);
  return { reverify: { argv: ['bun', ...argv], exit: result.exit, ok: verifyOk, marker } };
}

// ---------------------------------------------------------------------------
// Stage machinery: <out-dir>/stages/<name>/manifest.json is the committed
// artifact; a valid manifest means the stage's outputs are reused as-is.
// ---------------------------------------------------------------------------

function manifestPath(outDir: string, stage: string): string {
  return path.join(outDir, 'stages', stage, 'manifest.json');
}

function readManifest(outDir: string, stage: string): StageManifest | null {
  const file = manifestPath(outDir, stage);
  if (!fs.existsSync(file)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as StageManifest;
    return parsed.stage === stage ? parsed : null;
  } catch {
    return null;
  }
}

export function runStageValid(outDir: string, stage: RunStage): StageManifest | null {
  const manifest = readManifest(outDir, 'run-' + stage.name);
  if (manifest === null || manifest.revision !== headRevision() || manifest.verdict !== 'non-blocking') return null;
  const evidenceDir = path.join(outDir, 'stages', 'run-' + stage.name, 'evidence');
  if (!fs.existsSync(path.join(evidenceDir, 'child-transcript.jsonl'))) return null;
  if (!fs.existsSync(path.join(evidenceDir, 'gate-report.txt'))) return null;
  if (!fs.existsSync(path.join(evidenceDir, 'project'))) return null;
  return manifest;
}

async function runStage(outDir: string, stage: RunStage, today: string): Promise<StageManifest> {
  const cached = runStageValid(outDir, stage);
  if (cached !== null) return cached;

  const stageDir = path.join(outDir, 'stages', 'run-' + stage.name);
  const evidenceDir = path.join(stageDir, 'evidence');
  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(evidenceDir, { recursive: true });

  const manifest: StageManifest = { stage: 'run-' + stage.name, revision: headRevision() };
  const finish = (): StageManifest => {
    writeJson(manifestPath(outDir, 'run-' + stage.name), manifest);
    return manifest;
  };

  if (!fs.existsSync(path.join(CONSUMER, '.claude'))) {
    manifest.verdict = 'failed';
    manifest.launch_error = 'consumer root missing at ' + CONSUMER;
    return finish();
  }

  if (stage.name === 'fidelity') stageFidelityInputs(); else stagePrePageInputs();
  canonicalState();
  if (stage.name === 'pre-page') seedAnalyticsIntegrations();
  const inputs: Record<string, unknown> = stage.name === 'fidelity'
    ? {
        mockup_path: STAGE_REL + '/inputs/fidelity/mockup.html',
        component_library_path: STAGE_REL + '/inputs/fidelity/_component-library.html',
        component_map: STAGE_REL + '/inputs/fidelity/_component-map.json',
        design_system_path: STAGE_REL + '/inputs/fidelity/design-system.json',
        batch: ['comp-section-hero', 'comp-section-services', 'comp-rich-text'],
        output_path: stage.projectRel,
        project_name: 'internal-gate-proof-' + stage.name,
      }
    : {
        project_path: stage.projectRel,
        output_path: stage.projectRel,
        // forms-provision anchors its form-keys.yaml outputs_written to
        // [workspace]/[project_name]; without both the handoff-schema hook
        // blocks the Skill dispatch as placeholder-unresolved.
        workspace: WS,
        project_name: 'internal-gate-proof-' + stage.name,
        business_data_path: '.spec/shared/business/',
        composition_maps_path: STAGE_REL + '/inputs/pre-page/composition-maps',
        analytics_config_path: STAGE_REL + '/inputs/pre-page/analytics-config.yaml',
      };
  const handoffRel = writeHandoff(stage, inputs, today);

  let record: SessionRecord;
  try {
    record = await runSkillSession(stage, handoffRel);
  } catch (error) {
    manifest.verdict = 'failed';
    manifest.launch_error = (error as Error).message;
    return finish();
  }
  manifest.session_id = record.session_id;

  const wantedRel = handoffRel.replace(/^\/+/, '');
  const dispatch: SkillDispatchRecord | undefined = record.dispatches.find(
    (d) => d.skill === SKILL && d.handoff_path.replace(/^\/+/, '') === wantedRel,
  );
  if (dispatch === undefined) {
    manifest.verdict = 'failed';
    manifest.launch_error = 'no ' + SKILL + ' dispatch captured for ' + handoffRel
      + '; dispatches=' + JSON.stringify(record.dispatches.map((d) => d.skill + '@' + d.handoff_path));
    return finish();
  }
  manifest.agent_id = dispatch.agent_id;
  manifest.child_transcript_path = dispatch.child_transcript_path;
  if (fs.existsSync(dispatch.child_transcript_path)) {
    fs.copyFileSync(dispatch.child_transcript_path, path.join(evidenceDir, 'child-transcript.jsonl'));
  }
  writeJson(path.join(evidenceDir, 'session-record.json'), record);

  // "any fidelity_report artifact": fidelity_report lives in the phase log;
  // copy it plus any fidelity_report* artifact written under the project.
  const logAbs = path.join(CONSUMER, '.spec', 'workspaces', WS, 'logs', 'development', SKILL, today + '-' + stage.handoffId + '.md');
  const sessionStatus = sessionLogStatus(logAbs);
  manifest.session_status = sessionStatus;
  if (fs.existsSync(logAbs)) fs.copyFileSync(logAbs, path.join(evidenceDir, 'session-log.md'));
  const siteAbs = path.join(CONSUMER, stage.projectRel);
  if (fs.existsSync(siteAbs)) {
    for (const candidate of fs.readdirSync(siteAbs)) {
      if (/fidelity/i.test(candidate)) {
        const src = path.join(siteAbs, candidate);
        if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(evidenceDir, candidate));
      }
    }
  }

  const collected = collectAndVerify(stage, evidenceDir);
  manifest.reverify = collected.reverify;
  manifest.claude_version = claudeVersion();
  manifest.captured_at = new Date().toISOString();
  if (!fs.existsSync(dispatch.child_transcript_path)) {
    manifest.verdict = 'failed';
    manifest.launch_error = 'child transcript missing at ' + dispatch.child_transcript_path;
    return finish();
  }
  manifest.halt_evidence = scanHaltEvidence(dispatch.child_transcript_path);
  // Operator decision (leaf composition-page-map check.fix): the pre-page
  // objective scopes a subset of the route, so an honest 'partial' log is
  // the expected status when the residue is exactly the unscored entries.
  const residue = sessionStatus === 'partial' && stage.name === 'pre-page'
    ? sessionLogResidueWithin(logAbs, PRE_PAGE_ALLOWED_RESIDUE)
    : null;
  const effectiveStatus = residue !== null ? 'success' : sessionStatus;
  manifest.verdict = runVerdict({
    haltEvidence: manifest.halt_evidence,
    sessionStatus: effectiveStatus,
    reverifyOk: collected.reverify.ok,
  });
  if (manifest.verdict === 'failed' && effectiveStatus !== 'success') {
    manifest.launch_error = 'session log status is ' + JSON.stringify(sessionStatus) + ', expected success'
      + (sessionStatus === 'partial' ? ' (residue outside allowed set or unparseable)' : '');
  }
  return finish();
}

// ---------------------------------------------------------------------------
// Record stage
// ---------------------------------------------------------------------------

const RECORDING_REQUIRED_FILES = ['meta.json', 'gate_report.txt', 'child-transcript.jsonl'];

function recordingDirValid(dir: string): boolean {
  if (!fs.existsSync(dir)) return false;
  for (const file of RECORDING_REQUIRED_FILES) {
    if (!fs.existsSync(path.join(dir, file))) return false;
  }
  return fs.existsSync(path.join(dir, 'project'));
}

function writeRecordings(outDir: string, consumerRevision: string, argvArgs: string[]): void {
  const recordedMarker = manifestPath(outDir, 'record');
  const existing = readManifest(outDir, 'record');
  if (
    existing !== null
    && existing.revision === consumerRevision
    && RUN_STAGES.every((stage) => recordingDirValid(path.join(RECORDINGS_ROOT, stage.name)))
  ) {
    return; // committed recordings already satisfy the contract
  }

  const captureCommand = ['bun', SCRIPT_REL, ...argvArgs];
  const capturedAt = new Date().toISOString();
  const index: { recordings: Array<Record<string, unknown>> } = { recordings: [] };
  const indexPath = path.join(RECORDINGS_ROOT, 'recordings.json');
  if (fs.existsSync(indexPath)) {
    try {
      const prior = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as { recordings?: Array<Record<string, unknown>> };
      if (Array.isArray(prior.recordings)) index.recordings = prior.recordings;
    } catch { /* malformed index is rewritten wholesale */ }
  }

  for (const stage of RUN_STAGES) {
    const manifest = readManifest(outDir, 'run-' + stage.name);
    if (manifest === null || manifest.revision !== consumerRevision || manifest.verdict !== 'non-blocking') {
      throw new Error('record refused: run-' + stage.name + ' revision=' + manifest?.revision
        + ' verdict=' + manifest?.verdict + '; expected revision=' + consumerRevision + ' verdict=non-blocking');
    }
    const evidenceDir = path.join(outDir, 'stages', 'run-' + stage.name, 'evidence');
    const destDir = path.join(RECORDINGS_ROOT, stage.name);
    fs.rmSync(destDir, { recursive: true, force: true });
    fs.mkdirSync(destDir, { recursive: true });
    copyDirFiltered(path.join(evidenceDir, 'project'), path.join(destDir, 'project'));
    fs.copyFileSync(path.join(evidenceDir, 'gate-report.txt'), path.join(destDir, 'gate_report.txt'));
    fs.copyFileSync(path.join(evidenceDir, 'child-transcript.jsonl'), path.join(destDir, 'child-transcript.jsonl'));

    const meta: Record<string, unknown> = {
      recording_kind: stage.name,
      capture_command: captureCommand,
      claude_version: manifest.claude_version ?? 'unknown',
      captured_at: manifest.captured_at ?? capturedAt,
      model: PIN.model,
      effort: PIN.effort,
      source_revision: manifest.revision,
      gate_text_sha256: sha256(gitShowAtRevision(manifest.revision, stage.gateRel)),
      gate_file: stage.gateRel,
      expected_verdict: 'non-blocking',
      replay: stage.name === 'fidelity'
        ? { argv: ['bun', F_VERIFIER, 'project', '--mockup-path', 'project/mockup.html', '--component-library-path', 'project/_component-library.html', '--strict'], expect_exit: 0, expect_marker: '[FINDING]' }
        : { argv: ['bun', P_VERIFIER, '--project-path', 'project', '--composition-maps-path', 'project/composition-maps'], expect_exit: 0, expect_marker: 'missing required' },
    };
    if (typeof manifest.agent_id === 'string') meta.agent_id = manifest.agent_id;
    if (typeof manifest.session_id === 'string') meta.session_id = manifest.session_id;
    writeJson(path.join(destDir, 'meta.json'), meta);
    index.recordings = index.recordings.filter((entry) => entry.recording !== stage.name);
    index.recordings.push({
      recording: stage.name,
      dir: stage.name,
      kind: stage.name,
      expected_verdict: 'non-blocking',
      claude_version: meta.claude_version,
      source_revision: consumerRevision,
      gate_text_sha256: meta.gate_text_sha256,
    });
  }
  index.recordings.sort((a, b) => String(a.recording).localeCompare(String(b.recording)));
  writeJson(indexPath, index);
  writeJson(recordedMarker, { stage: 'record', revision: consumerRevision, captured_at: capturedAt });
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

function headRevision(): string {
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
}

async function main(): Promise<number> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    return 0;
  }
  const record = args.includes('--record');
  let outArg: string | null = null;
  const unknown: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--record') continue;
    if (arg === '--out-dir') {
      const value = args[i + 1];
      if (value === undefined || value.startsWith('--')) { unknown.push(arg); continue; }
      outArg = value;
      i++;
      continue;
    }
    unknown.push(arg);
  }
  if (unknown.length > 0) {
    process.stderr.write(USAGE + '\n');
    return 2;
  }
  const outDir = path.resolve(outArg ?? DEFAULT_OUT_DIR());
  fs.mkdirSync(outDir, { recursive: true });

  // Scrub launcher-affecting vars so every spawned child inherits a clean env.
  delete process.env.CLAUDE_PROJECT_DIR;
  delete process.env.TAMDOMA_TEST_SPEC_ROOT;
  delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
  delete process.env.ANTHROPIC_API_KEY;

  const revision = headRevision();
  const today = new Date().toISOString().slice(0, 10);

  // consumer-build stage always rebuilds (the consumer is deleted at run
  // end); only run-* and record stage artifacts are reused.
  let consumer: AcceptanceConsumer;
  try {
    consumer = await createAcceptanceConsumer({ env: process.env });
  } catch (error) {
    console.error('[internal-gate-function-proof] consumer build failed:');
    console.error((error as Error).message);
    return 1;
  }
  try {
    CONSUMER = consumer.root;
    writeJson(manifestPath(outDir, 'consumer-build'), {
      stage: 'consumer-build',
      revision: consumer.revision,
      consumer_root: consumer.root,
    });
    const manifests: StageManifest[] = [];
    for (const stage of RUN_STAGES) {
      manifests.push(await runStage(outDir, stage, today));
    }

    let recordError: string | null = null;
    if (record) {
      try {
        writeRecordings(outDir, consumer.revision, args);
      } catch (error) {
        recordError = (error as Error).message;
      }
    }

    const reportLines = [
      '# internal-gate-function proof report',
      '',
      '- out_dir: ' + outDir,
      '- consumer: ' + consumer.root,
      '- consumer_revision: ' + consumer.revision,
      '- pin: ' + PIN.model + ' / ' + PIN.effort + ' (skipPermissions: false)',
      '',
    ];
    let allNonBlocking = true;
    for (const manifest of manifests) {
      const ok = manifest.verdict === 'non-blocking';
      if (!ok) allNonBlocking = false;
      reportLines.push('## ' + manifest.stage);
      reportLines.push('- verdict: ' + String(manifest.verdict));
      if (manifest.launch_error) reportLines.push('- launch_error: ' + JSON.stringify(manifest.launch_error));
      if (manifest.session_id) reportLines.push('- session_id: ' + manifest.session_id);
      if (manifest.reverify) {
        reportLines.push('- reverify: exit=' + manifest.reverify.exit + ' ok=' + manifest.reverify.ok
          + (manifest.reverify.marker !== null ? ' marker=' + JSON.stringify(manifest.reverify.marker) : ''));
      }
      if (manifest.halt_evidence && manifest.halt_evidence.length > 0) {
        for (const line of manifest.halt_evidence) reportLines.push('- halt: ' + JSON.stringify(line));
      }
      reportLines.push('');
    }
    if (record) reportLines.push('record: ' + (recordError === null ? 'written under ' + RECORDINGS_ROOT : 'FAILED: ' + recordError));
    writeText(path.join(outDir, 'report.md'), reportLines.join('\n'));

    if (!allNonBlocking || recordError !== null) {
      console.log('[internal-gate-function-proof] FAIL report: ' + path.join(outDir, 'report.md'));
      if (recordError !== null) console.error(recordError);
      return 1;
    }
    console.log('[internal-gate-function-proof] PASS report: ' + path.join(outDir, 'report.md'));
    return 0;
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  main()
    .then((code) => process.exit(code))
    .catch((error: unknown) => {
      console.error('[internal-gate-function-proof] fatal: ' + ((error as Error).message ?? String(error)));
      process.exit(1);
    });
}
