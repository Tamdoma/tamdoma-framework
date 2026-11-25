#!/usr/bin/env bun
/**
 * Declared-surfaces recording driver (brief-6).
 *
 * Builds the trusted consumer at
 * .temp/proof-34b/consumer-declared-surfaces from this worktree's committed
 * HEAD per run (createAcceptanceConsumer; deleted when the run ends) so the
 * run's skill docs match this lane, then runs one real 'claude -p' session
 * per recorded stage through launchSkillSession (skipPermissions: false,
 * parent model claude-sonnet-5-5, effort medium).
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage design-system
 *   bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage composer
 *   bun .claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts --stage components
 *   (run --stage design-system first: it refreshes family/design-system/, the
 *   declared-backgrounds tokens.yaml the composer and components stages consume)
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
import { stampPlan } from '../../../../../skills/arch-create-ia/scripts/stamp-page-plan';
import { dump as dumpYaml, load as loadYaml } from 'js-yaml';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// Private consumer for this lane: the brief's trusted consumer dir pattern at a
// lane-specific sibling, so concurrent proof lanes do not collide on
// .temp/hook-capture or .spec state. Trust was accepted once at this path;
// the builder only reads the trust store.
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-declared-surfaces';
const FAMILY_REL = '.claude/hooks/tests/fixtures/declared-surfaces/family';
const REC_REL = '.claude/hooks/tests/fixtures/declared-surfaces/recordings';
const CAPTURE_REL = '.claude/hooks/tests/fixtures/declared-surfaces/scripts/capture.ts';
const DS_TMP = '.temp/proof-34b/declared-surfaces';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

function fail(msg: string): never {
  throw new Error('capture: ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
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
    fs.rmSync(path.join(consumer.root, '.spec', 'orchestrator', '.hook-state.json'), { force: true });
  } catch (error) {
    consumer.dispose();
    throw error;
  }
  return consumer;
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

async function runSession(prompt: string, recordingDir: string, expectedSkill: string): Promise<SessionRecord> {
  // launchSkillSession spawns inherit process.env; strip launcher-affecting
  // vars (same list as the acceptance consumer) for the session duration.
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

function writeMeta(recDir: string, stage: string, skill: string, prompt: string): void {
  writeJson(path.join(recDir, 'meta.json'), {
    stage,
    skill,
    captured_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    launch: { ...LAUNCH, prompt },
    capture_command: 'bun ' + CAPTURE_REL + ' --stage ' + stage,
  });
}

// Declared background names from the family's seeded tokens.yaml (refreshed by
// the design-system stage's recorded output).
function declaredBackgrounds(): string[] {
  const tokensPath = path.join(ROOT, FAMILY_REL, 'design-system', 'tokens.yaml');
  if (!fs.existsSync(tokensPath)) {
    fail('family/design-system/tokens.yaml missing; run --stage design-system first');
  }
  const parsed = loadYaml(fs.readFileSync(tokensPath, 'utf8')) as Record<string, unknown>;
  const surface = (parsed as { semantic?: { colors?: { light?: { surface?: Record<string, unknown> } } } })
    ?.semantic?.colors?.light?.surface;
  const names = Object.keys(surface ?? {}).sort();
  if (names.length === 0) fail('family/design-system/tokens.yaml declares no backgrounds');
  return names;
}

async function stageDesignSystem(): Promise<void> {
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, REC_REL, 'design-system');
    fs.rmSync(recDir, { recursive: true, force: true });
    const outDirRel = DS_TMP + '/out-design-system';
    fs.mkdirSync(path.join(CONSUMER, outDirRel), { recursive: true });

    const handoff = {
      $schema: 'handoff-v1',
      id: 'ds-declared-surfaces',
      skill: 'design-create-design-system',
      mode: 'direct',
      route: 'default',
      objective: [
        'Produce the brand design system for Northlight Painting Co per the brief at ' + FAMILY_REL + '/brief.yaml.',
        'The approved design declares exactly four named backgrounds, emitted as bg-surface-<name>:',
        '"canvas" (default page surface, near-white), "paper" (warm tinted card surface),',
        '"ink" (deep dark surface for contrast sections; light foreground roles), and',
        '"hero" (saturated brand surface for banner sections; light foreground roles).',
        'Declare all four in semantic.colors.<scheme>.surface and give each a complete',
        'surface_foreground role map (body, heading, muted, link, inverse) that passes WCAG AA',
        '4.5:1 -- dark backgrounds pair light roles. Stamp tokens.yaml with',
        'verify-token-contrast.ts --stamp and write design-system.md beside it.',
      ].join(' '),
      inputs: {
        output_path: outDirRel,
        business_name: 'Northlight Painting Co',
        business_type: 'painting contractor',
        brand_colors: { primary: '#1E5B8E', secondary: '#3D7A5F', accent: '#D97706' },
        logo: 'text logo',
        brief_path: FAMILY_REL + '/brief.yaml',
      },
      verified_inputs: ['output_path', 'business_name', 'business_type', 'brand_colors', 'logo', 'brief_path'],
      outputs: { deliverable_dir: outDirRel + '/', log_path: DS_TMP + '/logs/design-system.log.md' },
      user_confirmation: { proceed: true },
    };
    const handoffRel = DS_TMP + '/handoffs/design-system.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);
    copyFile(path.join(ROOT, FAMILY_REL, 'brief.yaml'), path.join(recDir, 'inputs', 'brief.yaml'));

    const prompt = 'Invoke the Skill tool with skill "design-create-design-system" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'design-create-design-system');

    const tokensProduced = path.join(CONSUMER, outDirRel, 'tokens.yaml');
    const docProduced = path.join(CONSUMER, outDirRel, 'design-system.md');
    for (const produced of [tokensProduced, docProduced]) {
      if (!fs.existsSync(produced)) fail('design system did not write ' + produced);
    }
    const verify = spawnSync('bun', [
      path.join(ROOT, '.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts'),
      '--verify', tokensProduced,
    ], { cwd: ROOT, encoding: 'utf8' });
    if (verify.status !== 0) fail('recorded tokens.yaml failed contrast verify: ' + verify.stdout + verify.stderr);
    copyDir(path.join(CONSUMER, outDirRel), path.join(recDir, 'output'));
    const log = path.join(CONSUMER, DS_TMP, 'logs', 'design-system.log.md');
    if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'output', 'log.md'));
    // Refresh the family seed the composer/components stages consume so the
    // declared names downstream records resolve come from the real recorded run.
    copyFile(tokensProduced, path.join(ROOT, FAMILY_REL, 'design-system', 'tokens.yaml'));
    copyFile(docProduced, path.join(ROOT, FAMILY_REL, 'design-system', 'design-system.md'));
    writeMeta(recDir, 'design-system', 'design-create-design-system', prompt);
    console.log('design-system captured: ' + path.join(recDir, 'output', 'tokens.yaml'));
  } finally {
    consumer.dispose();
  }
}

async function stageComposer(): Promise<void> {
  const names = declaredBackgrounds();
  const declaredName = names.includes('paper') ? 'paper' : names[names.length - 1];
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, REC_REL, 'composer');
    fs.rmSync(recDir, { recursive: true, force: true });
    const outDirRel = DS_TMP + '/out-composer';
    const componentLibraryRel: string = FAMILY_REL + '/component-library';
    fs.mkdirSync(path.join(CONSUMER, outDirRel), { recursive: true });

    const handoff = {
      $schema: 'handoff-v1',
      id: 'ds-composer',
      skill: 'design-create-compositions',
      mode: 'direct',
      route: 'default',
      objective: [
        'Produce the CUSTOM homepage composition for the declared-surfaces fixture family (write the composition JSON under ' + outDirRel + ').',
        'The homepage has writer sections hero, stats, body, cta; use a single composition covering all four.',
        'Section background declarations must exercise all three contract states:',
        '- the hero section inherits the page surface (omit background or use "")',
        '- the body section uses the declared background name "' + declaredName + '"',
        '- the stats section is component-owned: {"component_owned": {"component": "comp-section-stats", "variant": "banded"}}',
        '- the cta section may use any valid state; the highest-order section must remain a cta section.',
        'bodyBackground must name a background the design system declares (declared names in ' + FAMILY_REL + '/design-system/tokens.yaml: ' + names.join(', ') + ').',
      ].join(' '),
      inputs: {
        output_path: outDirRel,
        component_library_path: componentLibraryRel,
        component_map: componentLibraryRel + '/_component-map.json',
        component_root: componentLibraryRel,
        content_path: FAMILY_REL + '/content',
        ia_path: FAMILY_REL + '/ia/architecture.md',
        ia_pages: FAMILY_REL + '/ia/architecture.md',
        page_plan_path: FAMILY_REL + '/ia/page-plan.yaml',
        design_system_path: FAMILY_REL + '/design-system',
        business_data_path: '.spec/shared/business/',
      },
      verified_inputs: ['output_path', 'component_library_path', 'component_map', 'component_root', 'content_path', 'ia_path', 'ia_pages', 'page_plan_path', 'design_system_path', 'business_data_path'],
      outputs: { deliverable_dir: outDirRel + '/', log_path: DS_TMP + '/logs/composer.log.md' },
      user_confirmation: { proceed: true },
    };
    // The consumer archive excludes fixtures. Stage only this route's inputs.
    const { inputs } = handoff;
    for (const rel of [inputs.component_library_path, inputs.content_path, inputs.design_system_path]) {
      fs.cpSync(path.join(ROOT, rel), path.join(consumer.root, rel), { recursive: true });
    }
    const iaAbs: string = path.join(consumer.root, inputs.ia_path);
    copyFile(path.join(ROOT, inputs.ia_path), iaAbs);
    const route: string = '/';
    const ia: string = fs.readFileSync(iaAbs, 'utf8').replace(/^## Site Tree$/m, '## Page Hierarchy');
    const pagePlanAbs: string = path.join(consumer.root, inputs.page_plan_path);
    fs.writeFileSync(pagePlanAbs, dumpYaml(stampPlan(ia, { routes: [{ route }] })));

    // The family-membership gate needs the fixture writer's slug and route in its manifest.
    const contentAbs: string = path.join(consumer.root, inputs.content_path);
    const manifestAbs: string = path.join(contentAbs, 'manifest.yaml');
    const manifest = loadYaml(fs.readFileSync(manifestAbs, 'utf8')) as {
      units: [{ path: string; unit_type: string; page_type: string }];
    };
    const [home] = manifest.units;
    fs.writeFileSync(manifestAbs, dumpYaml({ ...manifest, units: [{ ...home, unit_id: 'home', route }] }));
    fs.mkdirSync(path.join(consumer.root, inputs.business_data_path), { recursive: true });
    fs.mkdirSync(path.join(consumer.root, path.dirname(handoff.outputs.log_path)), { recursive: true });

    const handoffRel = DS_TMP + '/handoffs/composer.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);
    // Snapshot the exact input surfaces the run consumed.
    copyFile(path.join(ROOT, FAMILY_REL, 'component-library', '_component-map.json'), path.join(recDir, 'inputs', '_component-map.json'));
    copyFile(iaAbs, path.join(recDir, 'inputs', 'architecture.md'));
    copyFile(pagePlanAbs, path.join(recDir, 'inputs', 'page-plan.yaml'));
    copyDir(contentAbs, path.join(recDir, 'inputs', 'content'));
    copyFile(path.join(ROOT, FAMILY_REL, 'design-system', 'tokens.yaml'), path.join(recDir, 'inputs', 'tokens.yaml'));

    const prompt = 'Invoke the Skill tool with skill "design-create-compositions" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'design-create-compositions');

    const outAbs = path.join(CONSUMER, outDirRel);
    const producedJson = fs.existsSync(outAbs)
      ? fs.readdirSync(outAbs, { recursive: true }).map(String).filter((f) => f.endsWith('.json'))
      : [];
    if (producedJson.length === 0) fail('composer wrote no composition JSON under ' + outAbs);
    copyDir(outAbs, path.join(recDir, 'output'));
    // Wave-4 seed needs the composition inputs beside the produced output.
    copyDir(path.join(ROOT, FAMILY_REL, 'component-library'), path.join(recDir, 'output', 'component-library'));
    copyDir(path.join(ROOT, FAMILY_REL, 'design-system'), path.join(recDir, 'output', 'design-system'));
    const log = path.join(CONSUMER, DS_TMP, 'logs', 'composer.log.md');
    if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeMeta(recDir, 'composer', 'design-create-compositions', prompt);
    console.log('composer captured: ' + path.join(recDir, 'output'));
  } finally {
    consumer.dispose();
  }
}

async function stageComponents(): Promise<void> {
  declaredBackgrounds();
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, REC_REL, 'components');
    fs.rmSync(recDir, { recursive: true, force: true });
    const outDirRel = DS_TMP + '/out-components';
    fs.mkdirSync(path.join(CONSUMER, outDirRel), { recursive: true });

    const handoff = {
      $schema: 'handoff-v1',
      id: 'ds-components',
      skill: 'design-create-components',
      mode: 'direct',
      route: 'default',
      objective: [
        'Extract the component library for the declared-surfaces fixture family from the chosen variant at ' + FAMILY_REL + '/mockup/variant.html.',
        "The variant stats section paints its own gradient surface (no bg-surface-* class): record it as a component-owned background --",
        'component_owned: {component: "<comp-*>", variant: "<variant>"} per the three-state contract -- and note in the component docs that the component paints its own surface.',
        'Other sections use declared background names from ' + FAMILY_REL + '/design-system/tokens.yaml or inherit.',
      ].join(' '),
      inputs: {
        output_path: outDirRel,
        chosen_variant_path: FAMILY_REL + '/mockup/variant.html',
        design_system_path: FAMILY_REL + '/design-system',
        content_path: FAMILY_REL + '/content',
        ia_path: FAMILY_REL + '/ia/architecture.md',
        pages: [{ contentPath: 'writer/homepage.md', pageType: 'CUSTOM', url: '/' }],
      },
      verified_inputs: ['output_path', 'chosen_variant_path', 'design_system_path', 'content_path', 'ia_path', 'pages'],
      outputs: { deliverable_dir: outDirRel + '/', log_path: DS_TMP + '/logs/components.log.md' },
      user_confirmation: { proceed: true },
    };
    const handoffRel = DS_TMP + '/handoffs/components.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);
    copyFile(path.join(ROOT, FAMILY_REL, 'mockup', 'variant.html'), path.join(recDir, 'inputs', 'variant.html'));
    copyFile(path.join(ROOT, FAMILY_REL, 'design-system', 'tokens.yaml'), path.join(recDir, 'inputs', 'tokens.yaml'));
    copyDir(path.join(ROOT, FAMILY_REL, 'content'), path.join(recDir, 'inputs', 'content'));

    const prompt = 'Invoke the Skill tool with skill "design-create-components" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'design-create-components');

    const outAbs = path.join(CONSUMER, outDirRel);
    if (!fs.existsSync(path.join(outAbs, '_component-map.json'))) {
      fail('components did not write _component-map.json under ' + outAbs);
    }
    copyDir(outAbs, path.join(recDir, 'output'));
    const log = path.join(CONSUMER, DS_TMP, 'logs', 'components.log.md');
    if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeMeta(recDir, 'components', 'design-create-components', prompt);
    console.log('components captured: ' + path.join(recDir, 'output'));
  } finally {
    consumer.dispose();
  }
}

const stage = process.argv[process.argv.indexOf('--stage') + 1];
if (stage === 'design-system') await stageDesignSystem();
else if (stage === 'composer') await stageComposer();
else if (stage === 'components') await stageComponents();
else fail('usage: capture.ts --stage design-system|composer|components');
