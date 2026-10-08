#!/usr/bin/env bun
/**
 * schema-spine capture driver (brief-6 D10).
 *
 * Rebuilds the trusted consumer at .temp/proof-34b/consumer-schema-spine from THIS worktree's
 * .claude (buildConsumer shape copied from run-batch-lane-trace.ts:400-412:
 * cp -a .claude, rewriteInjectors, integrations, package.json/bun.lock,
 * bun install), seeds the schema-spine project inputs, then runs four real
 * 'claude -p' sessions through launchSkillSession with skipPermissions:false
 * and the pinned parent launch model sonnet / effort high:
 *
 *   --stage producer-local      test-audit-technical-seo route planning-local
 *   --stage producer-national   test-audit-technical-seo route planning-national
 *   --stage producer-ecommerce  test-audit-technical-seo route planning-ecommerce
 *   --stage worker              dev-assemble-batch on the batch-lane create
 *                               handoff whose items carry injected schema_facts
 *
 * The consumer path is shared across leaf lanes; wrap invocations in
 *   flock /home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-schema-spine.flock
 * so a sibling lane's rebuild cannot wipe the seeded run mid-flight.
 *
 * Producer recordings save session.json + transcript-child.jsonl + captures/ +
 * the written schema-recommendations.md + meta.json. The worker recording adds
 * handoff.json (the emitted batch handoff, verbatim), inputs/ (manifest,
 * assignments, facts, specs, compositions), and output/site (written pages +
 * log). Run producers before --stage worker: the worker facts come from the
 * recorded local plan.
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
import { checkConsumerTrust } from '../../../../../workflow/scripts/lib/context-acceptance-consumer';
import schemaPlan from '../../../../../skills/_shared/libraries/schema-plan/index.js';

const { parseSchemaPlan } = schemaPlan as {
  parseSchemaPlan(markdown: string): { plan?: unknown; error?: { code: string; message: string } };
};

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
const FIXTURE = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'schema-spine');
const FAMILY = path.join(FIXTURE, 'family');
const REC = path.join(FIXTURE, 'recordings');
// The operator-trusted consumer path (brief-6 criterion 2). Trust is keyed by
// the folder path; the whole folder is rebuilt each run.
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer';
const WS = 'schema-spine';
const WS_REL = '.spec/workspaces/' + WS;
const SPINE_TMP = '.temp/schema-spine';
const LAUNCH = { model: 'sonnet', effort: 'high', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const INJECTOR = '.claude/skills/_shared/scripts/inject-schema-facts.ts';
const LOG_DIR = '/.spec/development/logs/dev-assemble-batch';

function fail(msg: string): never {
  console.error('capture: ' + msg);
  process.exit(1);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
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

// Copied from run-batch-lane-trace.ts buildConsumer: SKILL.md injectors embed
// the source-tree toplevel; rewrite them to the consumer path.
function rewriteInjectors(consumer: string): void {
  const skillsDir = path.join(consumer, '.claude', 'skills');
  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
  const replacement = consumer + '/.claude/skills/_shared/scripts/inject-context.ts';
  if (!fs.existsSync(skillsDir)) return;
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const content = fs.readFileSync(skillMd, 'utf8');
    if (!content.includes(needle)) continue;
    fs.writeFileSync(skillMd, content.split(needle).join(replacement), 'utf8');
  }
}

// buildConsumer (run-batch-lane-trace.ts:400-412) applied to the trusted path:
// whole-folder rebuild keeps the worktree's .claude the run's skill docs.
function buildConsumer(): void {
  checkConsumerTrust(CONSUMER);
  fs.rmSync(CONSUMER, { recursive: true, force: true });
  fs.mkdirSync(CONSUMER, { recursive: true });
  execFileSync('cp', ['-a', '.claude', CONSUMER + '/.claude'], { cwd: ROOT });
  rewriteInjectors(CONSUMER);
  execFileSync('cp', ['-a', 'integrations', CONSUMER + '/integrations'], { cwd: ROOT });
  for (const file of ['package.json', 'bun.lock']) {
    fs.copyFileSync(path.join(ROOT, file), path.join(CONSUMER, file));
  }
  const install = spawnSync('bun', ['install', '--silent'], { cwd: CONSUMER, encoding: 'utf8' });
  if (install.status !== 0) fail('consumer bun install failed: ' + install.stderr);
  execFileSync('git', ['init', '-q'], { cwd: CONSUMER });
}

function seedBase(): void {
  // ensureSpecExists() recreates the whole root .spec/ (resetting state.md) when
  // config.md is absent; seed it so the mid-session template copy never fires.
  const specRoot = path.join(CONSUMER, '.spec');
  if (!fs.existsSync(path.join(specRoot, 'config.md')) &&
      fs.existsSync(path.join(CONSUMER, '.claude', 'workflow', '.spec-template'))) {
    copyDir(path.join(CONSUMER, '.claude', 'workflow', '.spec-template'), specRoot);
  }
  writeText(path.join(CONSUMER, '.spec/orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    'last_updated: "' + new Date().toISOString() + '"',
    'workspace: ' + WS,
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join('\n'));
  // The blueprint-phase rules resolve phases through the workspace
  // package; seed the fixture workspace manifest + blueprint.
  copyDir(path.join(FAMILY, 'workspace'), path.join(CONSUMER, '.claude', 'workspaces', 'schema-spine'));
  writeText(path.join(CONSUMER, WS_REL + '/orchestrator/state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    'workflow_state: ready',
    'mode: blueprint',
    'blueprint: schema-spine-test',
    'phase: technical-seo-planning',
    'blocked: false',
    '---',
    '',
    '# Workspace State - ' + WS,
    '',
  ].join('\n'));
  writeText(path.join(CONSUMER, '.spec/shared/business/business/info.md'), [
    '# Business Info',
    '',
    '- business_name: Spine Plumbing Co',
    '- business_type: SAB',
    '- business_schema_type: Plumber',
    '- industry: plumbing',
    '- service_area: Harrison',
    '- summary: Spine Plumbing Co provides scheduled drain, pipe, and fixture service for Harrison homes and shops.',
    '- services: Drain Cleaning, Pipe Repair, Fixture Service',
    '- website: https://spine.example.com',
    '- phone: +1-555-013-4477',
    '- email: dispatch@spine.example.com',
    '- street: 12 Foundry Row',
    '- city: Harrison',
    '- state: OH',
    '- zip: 45030',
    '- latitude: 39.2615',
    '- longitude: -84.8124',
    '- logo_url: https://spine.example.com/logo.png',
    '- price_range: $$',
    '- hours: Mo-Fr 08:00-18:00; Sa 09:00-14:00',
    '- same_as: https://facebook.com/spineplumbingco, https://instagram.com/spineplumbingco',
    '',
  ].join('\n'));
}

function seedWorkspace(rel: string, src: string): void {
  copyFile(src, path.join(CONSUMER, rel));
}

function runBunConsumer(args: string[]): string {
  const r = spawnSync('bun', args, { cwd: CONSUMER, encoding: 'utf8' });
  if (r.status !== 0) fail('bun ' + args.join(' ') + ' failed: ' + r.stderr);
  return r.stdout;
}

function releaseLease(): void {
  const out = runBunConsumer(['.claude/workflow/scripts/release-session-lease.ts']).trim();
  console.log('[capture] ' + out);
}

function seedHookState(): void {
  for (const p of [
    path.join(CONSUMER, '.spec/orchestrator/.hook-state.json'),
    path.join(CONSUMER, WS_REL, 'orchestrator/.hook-state.json'),
  ]) {
    if (fs.existsSync(p)) fs.rmSync(p);
  }
}

function skillPin(skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(CONSUMER, '.claude', 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    fail('skill ' + skill + ' missing model/effort pin');
  }
  return { model: fm.model, effort: fm.effort };
}

function saveCaptures(recDir: string, session: SessionRecord): void {
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  const ids = new Set<string>();
  for (const d of session.dispatches) {
    ids.add('pretool-' + d.tool_use_id + '.json');
    ids.add('posttool-' + d.tool_use_id + '.json');
    ids.add('subagentstop-' + d.agent_id + '.json');
  }
  for (const name of ids) {
    const src = path.join(captureDir, name);
    if (fs.existsSync(src)) copyFile(src, path.join(recDir, 'captures', name));
  }
}

function transcriptEntries(recDir: string): TranscriptEntry[] {
  return fs.readFileSync(path.join(recDir, 'transcript-child.jsonl'), 'utf8')
    .split('\n').filter((l) => l.trim() !== '').map((l) => JSON.parse(l) as TranscriptEntry);
}

function saveMeta(recDir: string, stage: string, skill: string, session: SessionRecord, prompt: string): void {
  writeJson(path.join(recDir, 'meta.json'), {
    stage,
    skill,
    source: 'claude -p skill session via launchSkillSession, trusted consumer ' + CONSUMER,
    framework_revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    date: new Date().toISOString(),
    model: LAUNCH.model + '/' + LAUNCH.effort,
    capture_command: 'bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage ' + stage,
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    session_id: session.session_id,
    launch: { ...LAUNCH, prompt },
  });
}

// The consumer path is shared across parallel leaf lanes. Wait until no
// foreign capture driver or 'claude -p' session is inside it, then proceed;
// foreign drivers are rare, so 60s of consecutive idleness gates the launch.
async function consumerBusy(): Promise<string | null> {
  const out = spawnSync('pgrep', ['-af', 'claude -p'], { encoding: 'utf8' }).stdout ?? '';
  for (const line of out.split('\n').filter(Boolean)) {
    const pid = line.split(' ')[0];
    try {
      if (fs.readlinkSync('/proc/' + pid + '/cwd') === CONSUMER.replace(/\/$/, '')) return 'claude -p ' + pid;
    } catch { /* exited */ }
  }
  // Foreign capture drivers are not hazards here: sibling lanes use their own
  // consumer dirs, and the consumer-schema-spine.flock holder serializes rebuilds against
  // lanes that share this one. Only a live 'claude -p' inside CONSUMER races.
  return null;
}

async function waitConsumerIdle(): Promise<void> {
  const deadline = Date.now() + 30 * 60_000;
  let idleSince = Date.now();
  for (;;) {
    const busy = await consumerBusy();
    if (!busy) {
      if (Date.now() - idleSince >= 60_000) return;
    } else {
      idleSince = Date.now();
      console.log('[capture] consumer busy: ' + busy);
    }
    if (Date.now() > deadline) fail('consumer ' + CONSUMER + ' stayed busy for 30min; re-run the stage');
    await Bun.sleep(20_000);
  }
}

function requireConsumerIntact(): void {
  if (!fs.existsSync(path.join(CONSUMER, '.claude', 'settings.json'))) {
    fail('consumer ' + CONSUMER + ' was wiped mid-session (shared path); re-run the stage');
  }
}

async function runSession(recDir: string, expectedSkill: string, handoffRel: string): Promise<SessionRecord> {
  requireConsumerIntact();
  seedHookState();
  releaseLease();
  const prompt = 'Invoke the Skill tool with skill "' + expectedSkill + '" and args "' + handoffRel + '". Then stop.';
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
  fs.rmSync(recDir, { recursive: true, force: true });
  writeJson(path.join(recDir, 'session.json'), session);
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== expectedSkill) {
    fail('expected exactly one ' + expectedSkill + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  requireConsumerIntact();
  copyFile(dispatch.child_transcript_path, path.join(recDir, 'transcript-child.jsonl'));
  const tier = checkChildTier(dispatch,
    { path: dispatch.child_transcript_path, entries: transcriptEntries(recDir) },
    skillPin(expectedSkill));
  if (!tier.pass) fail('checkChildTier failed: ' + tier.failure);
  saveCaptures(recDir, session);
  saveMeta(recDir, path.basename(recDir), expectedSkill, session, prompt);
  return session;
}

interface ProducerStage { stage: string; route: string; ia: string; businessType: string; businessSchemaType?: string; project: string }
const PRODUCERS: Record<string, ProducerStage> = {
  'producer-local': { stage: 'producer-local', route: 'planning-local', ia: 'local.md', businessType: 'SAB', businessSchemaType: 'Plumber', project: 'spine-local' },
  'producer-national': { stage: 'producer-national', route: 'planning-national', ia: 'national.md', businessType: 'B2B', project: 'spine-national' },
  'producer-ecommerce': { stage: 'producer-ecommerce', route: 'planning-ecommerce', ia: 'ecommerce.md', businessType: 'D2C', project: 'spine-ecommerce' },
};

async function producerStage(def: ProducerStage): Promise<void> {
  // Shared-path discipline: wait for foreign drivers, then seed + emit the
  // handoff immediately before launch so a foreign rebuild cannot wipe them.
  await waitConsumerIdle();
  seedBase();
  const iaRel = WS_REL + '/deliverables/architecture/' + def.project + '-ia/ia.md';
  seedWorkspace(iaRel, path.join(FAMILY, 'ia', def.ia));
  const deliverableRel = '/' + WS_REL + '/deliverables/testing/seo-planning/' + def.project;
  const handoffRel = '/' + WS_REL + '/orchestrator/handoffs/' + def.stage + '.json';
  const handoff = {
    $schema: 'handoff-v1',
    id: 'schema-spine-' + def.stage,
    mode: 'direct',
    skill: 'test-audit-technical-seo',
    route: def.route,
    blueprint: null,
    phase: null,
    objective: 'Run ' + def.route + ' schema and meta planning for the ' + def.project + ' IA. Write schema-recommendations.md and meta-mapping.md (and content-cluster-map.md when the route declares it) into ' + deliverableRel + '/. In the marked machine plan, stamp every route tokens map with the fully resolved site-url and page-url values so downstream checks never see a bracket literal.',
    inputs: {
      scope: 'planning',
      ia_path: '/' + iaRel,
      business_name: def.project === 'spine-local' ? 'Spine Plumbing Co' : def.project === 'spine-national' ? 'Spine Cloud Systems' : 'Spine Outfitters',
      business_type: def.businessType,
      business_scope: def.stage === 'producer-local' ? 'LOCAL' : def.stage === 'producer-national' ? 'NATIONAL' : 'ECOMMERCE',
      has_ecommerce: false,
      ...(def.businessSchemaType ? { business_schema_type: def.businessSchemaType } : {}),
    },
    verified_inputs: ['scope', 'ia_path', 'business_name', 'business_type'],
    outputs: {
      deliverable_dir: deliverableRel + '/',
      log_path: '/' + WS_REL + '/logs/testing/test-audit-technical-seo/' + new Date().toISOString().slice(0, 10) + '-' + def.stage + '.md',
    },
    user_confirmation: { proceed: true },
    session_run: { model: LAUNCH.model, effort: LAUNCH.effort },
  };
  writeJson(path.join(CONSUMER, handoffRel.slice(1)), handoff);

  const recDir = path.join(REC, def.stage);
  const session = await runSession(recDir, 'test-audit-technical-seo', handoffRel);

  const deliverableAbs = path.join(CONSUMER, deliverableRel.slice(1));
  const schemaMd = path.join(deliverableAbs, 'schema-recommendations.md');
  let mdForCheck = fs.existsSync(schemaMd) ? fs.readFileSync(schemaMd, 'utf8') : '';
  if (!fs.existsSync(schemaMd)) {
    // The leaf subroutine docs name only the artifact file; if the run wrote it
    // elsewhere in the workspace, locate it as evidence rather than guessing.
    const wsDir = path.join(CONSUMER, WS_REL);
    const found: string[] = [];
    const walk = (dir: string): void => {
      if (!fs.existsSync(dir)) return;
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.name === 'schema-recommendations.md') found.push(p);
      }
    };
    walk(wsDir);
    if (found.length !== 1) fail('producer wrote no unique schema-recommendations.md (found: ' + found.join(', ') + ')');
    copyFile(found[0], path.join(recDir, 'output', 'schema-recommendations.md'));
    mdForCheck = fs.readFileSync(found[0], 'utf8');
  } else {
    copyFile(schemaMd, path.join(recDir, 'output', 'schema-recommendations.md'));
  }
  // The recording is only valid if the emitted artifact parses under THIS
  // worktree's reader; a stale-shape plan means the session saw another
  // lane's docs (shared consumer rebuild) and the stage must be re-run.
  const planCheck = parseSchemaPlan(mdForCheck);
  if (planCheck.error) fail('recorded plan does not parse under this worktree reader: ' + planCheck.error.code + ' ' + planCheck.error.message);
  for (const extra of ['meta-mapping.md', 'content-cluster-map.md']) {
    const p = path.join(deliverableAbs, extra);
    if (fs.existsSync(p)) copyFile(p, path.join(recDir, 'output', extra));
  }
  const logPath = path.join(CONSUMER, (handoff.outputs.log_path as string).slice(1));
  if (fs.existsSync(logPath)) copyFile(logPath, path.join(recDir, 'output', 'log.md'));
  writeJson(path.join(recDir, 'handoff.json'), handoff);
  // The verifier resolves token facts from a facts.json beside the plan file;
  // keep the exact facts file with the recorded plan for the spine stage.
  if (def.stage === 'producer-local') {
    copyFile(path.join(FAMILY, 'facts.json'), path.join(recDir, 'output', 'facts.json'));
  }
  console.log(def.stage + ' captured (session ' + session.session_id + ')');
}

async function workerStage(): Promise<void> {
  const localMd = path.join(REC, 'producer-local', 'output', 'schema-recommendations.md');
  if (!fs.existsSync(localMd)) fail('run --stage producer-local first: ' + localMd + ' missing');
  await waitConsumerIdle();
  requireConsumerIntact();
  seedBase();

  // Seed the site skeleton (fixture-site) and per-unit inputs into the consumer.
  const siteRel = SPINE_TMP + '/site';
  copyDir(path.join(FIXTURE, 'fixture-site'), path.join(CONSUMER, siteRel));
  copyDir(path.join(FAMILY, 'specs'), path.join(CONSUMER, SPINE_TMP, 'specs'));
  copyDir(path.join(FAMILY, 'compositions'), path.join(CONSUMER, SPINE_TMP, 'compositions'));
  copyFile(path.join(FAMILY, 'objective.md'), path.join(CONSUMER, SPINE_TMP, 'objective.md'));
  copyFile(path.join(FAMILY, 'facts.json'), path.join(CONSUMER, SPINE_TMP, 'facts.json'));
  copyFile(localMd, path.join(CONSUMER, SPINE_TMP, 'schema-recommendations.md'));

  // Real injection: schema_facts map for the recorded local plan.
  // The injector reads paths literally (no repo-relative resolution), unlike
  // batch-lane; give it absolute consumer paths.
  const factsOut = runBunConsumer([INJECTOR, path.join(CONSUMER, SPINE_TMP, 'schema-recommendations.md'), path.join(CONSUMER, SPINE_TMP, 'facts.json')]);
  const facts = JSON.parse(factsOut) as Record<string, Record<string, unknown>>;
  const planned = Object.keys(facts);
  console.log('[capture] injected facts for routes: ' + planned.join(', '));

  const ROUTE_UNIT: Record<string, { unit: string; slug: string; file: string }> = {
    '/': { unit: 'home', slug: 'home', file: 'src/pages/index.astro' },
    '/services/drain-cleaning/': { unit: 'drain-cleaning', slug: 'drain-cleaning', file: 'src/pages/services/drain-cleaning.astro' },
    '/contact/': { unit: 'contact', slug: 'contact', file: 'src/pages/contact.astro' },
    '/thank-you/': { unit: 'thank-you', slug: 'thank-you', file: 'src/pages/thank-you.astro' },
  };
  const rows: string[] = [];
  for (const rawRoute of planned.sort()) {
    const route = rawRoute.endsWith('/') || rawRoute === '/' ? rawRoute : rawRoute + '/';
    const meta = ROUTE_UNIT[route];
    if (!meta) fail('plan binds unmapped route ' + rawRoute + '; extend ROUTE_UNIT and the fixture IA');
    rows.push([
      '  - unit_id: ' + meta.unit,
      '    unit_type: page',
      '    path: ' + meta.file,
      '    status: pending',
      '    spec_path: /' + SPINE_TMP + '/specs/' + meta.slug + '.yaml',
      '    composition_path: /' + SPINE_TMP + '/compositions/' + meta.slug + '.json',
      '    data_files:',
      '      - /' + siteRel + '/src/data/pages/' + meta.slug + '.json',
      '    schema_facts:',
      '      ' + JSON.stringify(facts[rawRoute]).replace(/\n/g, '\n      '),
    ].join('\n'));
  }
  const ids = planned.sort().map((r) => ROUTE_UNIT[r.endsWith('/') || r === '/' ? r : r + '/'].unit);
  const manifest = 'blueprint: schema-spine-test\nskill: dev-build-astro\nstatus: in_progress\noutput_dir: /' + siteRel + '\nschema_unit_ids: [' + ids.join(', ') + ']\nunits:\n' + rows.join('\n') + '\n';
  writeText(path.join(CONSUMER, SPINE_TMP, 'manifest.yaml'), manifest);
  writeText(path.join(CONSUMER, SPINE_TMP, '_batch-assignments.yaml'),
    'config:\n  units_per_agent_per_round: 8\nbatches:\n  - batch_id: 1\n    unit_ids: [' + ids.join(', ') + ']\n');

  const createOut = runBunConsumer([
    BATCH_LANE, 'create',
    '/' + SPINE_TMP + '/manifest.yaml', '/' + SPINE_TMP + '/_batch-assignments.yaml',
    '/' + WS_REL + '/orchestrator/handoffs', 'schema-spine-assembly', '1',
    '/' + SPINE_TMP + '/objective.md', LOG_DIR, 'development-page-assembly', 'dev-assemble-batch',
  ]);
  console.log(createOut.trim());
  const batchFiles = createOut.split('\n').map((l) => l.trim()).filter((l) => /\.json \d+$/.test(l)).map((l) => l.split(' ')[0]);
  if (batchFiles.length !== 1) fail('batch-lane create emitted ' + batchFiles.length + ' handoffs, expected 1');
  const handoffAbs = batchFiles[0];
  const batchHandoff = JSON.parse(fs.readFileSync(handoffAbs, 'utf8')) as { work?: { items?: { unit_id?: string; schema_facts?: unknown }[] } };
  const items = batchHandoff.work?.items ?? [];
  for (const item of items) {
    if (item.schema_facts === undefined) fail('emitted item ' + item.unit_id + ' lacks schema_facts');
  }

  // The producer ran outside this blueprint's phase sequence (direct-mode
  // handoff), so the phase-sequence gate has no DONE log for
  // technical-seo-planning. The sanctioned bypass is the handoff's
  // skipped_phases field; orchestrator-side, patch it in before dispatch.
  batchHandoff.skipped_phases = ['technical-seo-planning'];
  // The phase declares business_data_path; batch-lane does not emit inputs for
  // it, so attach it here the way the real blueprint binding would.
  (batchHandoff.inputs as Record<string, unknown>).business_data_path = '/.spec/shared/business/';
  fs.writeFileSync(handoffAbs, JSON.stringify(batchHandoff, null, 2) + '\n');
  const handoffRel = '/' + path.relative(CONSUMER, handoffAbs).split(path.sep).join('/');
  const recDir = path.join(REC, 'worker');
  const session = await runSession(recDir, 'dev-assemble-batch', handoffRel);

  copyFile(handoffAbs, path.join(recDir, 'handoff.json'));
  for (const rel of ['manifest.yaml', '_batch-assignments.yaml', 'facts.json', 'schema-recommendations.md']) {
    copyFile(path.join(CONSUMER, SPINE_TMP, rel), path.join(recDir, 'inputs', rel));
  }
  copyDir(path.join(CONSUMER, SPINE_TMP, 'specs'), path.join(recDir, 'inputs', 'specs'));
  copyDir(path.join(CONSUMER, SPINE_TMP, 'compositions'), path.join(recDir, 'inputs', 'compositions'));
  copyDir(path.join(CONSUMER, siteRel), path.join(recDir, 'output', 'site'));
  console.log('worker captured (session ' + session.session_id + ')');
}

const stage = process.argv[process.argv.indexOf('--stage') + 1];
if (stage === undefined) fail('usage: capture.ts --stage ' + [...Object.keys(PRODUCERS), 'worker'].join('|'));
// Always rebuild inside the consumer.flock: sibling lanes rebuild this shared
// path from their own (older) HEADs under the same lock, so a stale copy is
// guaranteed content unless this lane rebuilds it first.
buildConsumer();
seedBase();
if (stage === 'all' || stage in PRODUCERS) {
  for (const key of stage === 'all' ? Object.keys(PRODUCERS) : [stage]) {
    await producerStage(PRODUCERS[key]);
  }
}
if (stage === 'all' || stage === 'worker') {
  await workerStage();
}
