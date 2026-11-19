#!/usr/bin/env bun
/**
 * Composition-spine recording driver (brief-4 D8).
 *
 * The trusted consumer is rebuilt per stage with createAcceptanceConsumer:
 * git-archive of this worktree's committed HEAD into
 * .temp/proof-34b/consumer-action, so the run's skill docs match this lane
 * exactly. A dirty worktree stops the build — commit first, including staged
 * stage-10 inputs (they are staged under the committed recordings dir only
 * after the build's clean-tree check). The consumer is emptied in each
 * stage's finally once its session work ends. One real 'claude -p' session
 * per recorded stage runs through launchSkillSession (skipPermissions:
 * false, parent model claude-sonnet-5-5, effort medium).
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 2
 *   bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 6
 *   bun .claude/hooks/tests/fixtures/composition-spine/scripts/capture.ts --stage 10
 *   (run --stage 2 before --stage 6; stage 6 consumes the stage-2 output.
 *    run --stage 6 before --stage 10; stage 10 consumes the stage-6 output)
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
import {
  createAcceptanceConsumer,
  type AcceptanceConsumer,
} from '../../../../../workflow/scripts/lib/context-acceptance-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// The brief's trusted consumer dir pattern resolved to this lane's sibling:
// the shared proof-34b consumer is raced by concurrent lanes on
// .temp/hook-capture, so this lane captures through consumer-action. Trust is
// keyed by the folder path and was accepted once by the operator;
// createAcceptanceConsumer verifies it read-only on every build.
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-action';
const FAMILY_REL = '.claude/hooks/tests/fixtures/composition-spine/family';
const REC_REL = '.claude/hooks/tests/fixtures/composition-spine/recordings';
const SPINE_TMP = '.temp/proof-34b/spine';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

// Throws (never exits) so the stage's consumer.dispose in finally runs on
// every failure path.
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

// Build the trusted consumer from this worktree's committed HEAD so the
// recorded run sees exactly this lane's skill docs and hooks (committed-tree
// requirement: the builder refuses a dirty worktree). The caller's finally
// empties the consumer once the stage's session work ends.
async function buildConsumer(): Promise<AcceptanceConsumer> {
  const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER });
  try {
    // Fresh capture state (acceptance-consumer precedent): wipe runtime
    // .spec (hook state, leases), prior spine
    // logs/outputs (log-collision DONE logs), and stale
    // hook captures.
    fs.rmSync(path.join(consumer.root, '.spec'), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, SPINE_TMP), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, '.temp', 'hook-capture'), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, '.temp', 'gate-route-binding'), { recursive: true, force: true });
  } catch (error) {
    consumer.dispose();
    throw error;
  }
  return consumer;
}

// Stage-10's session inputs land under the committed recordings dir because
// the handoff names them as REC_REL/stage-10/inputs/... paths. The wipe and
// restage must run only after the consumer build's clean-tree check — this
// dir holds committed recordings. Exported for recording-driver-inputs.test.
export function stage10Inputs(root: string): void {
  const recDir = path.join(root, REC_REL, 'stage-10');
  fs.rmSync(recDir, { recursive: true, force: true });
  fs.mkdirSync(recDir, { recursive: true });
  fs.cpSync(path.join(root, REC_REL, 'stage-6', 'output', 'page-data', 'services'), path.join(recDir, 'inputs', 'page-data', 'services'), { recursive: true });
  copyFile(path.join(root, REC_REL, 'stage-2', 'output', 'templates', 'service.json'), path.join(recDir, 'inputs', 'composition.json'));
  const familyAbs = path.join(root, FAMILY_REL);
  copyFile(path.join(familyAbs, 'assembly', 'manifest.yaml'), path.join(recDir, 'inputs', 'manifest.yaml'));
  copyFile(path.join(familyAbs, 'assembly', '_batch-assignments.yaml'), path.join(recDir, 'inputs', '_batch-assignments.yaml'));
  copyFile(path.join(familyAbs, 'assembly', 'unit-specs', 'service-template.yaml'), path.join(recDir, 'inputs', 'service-template.spec.yaml'));
}

// The committed HEAD archive already carries these inputs; this copy seeds
// the just-staged ones into the consumer so the run's REC_REL/stage-10/inputs
// handoff paths resolve even before the restage is committed. Exported for
// recording-driver-inputs.test.
export function seedStage10Consumer(root: string, consumer: string): void {
  fs.cpSync(path.join(root, REC_REL, 'stage-10', 'inputs'), path.join(consumer, REC_REL, 'stage-10', 'inputs'), { recursive: true });
}

// The committed HEAD archive excludes the fixture tree; the family inputs
// the stages' FAMILY_REL handoff paths name must be copied from the driver
// checkout after the build. Exported for recording-driver-inputs.test.
export function seedFamilyConsumer(root: string, consumer: string): void {
  copyDir(path.join(root, FAMILY_REL), path.join(consumer, FAMILY_REL));
}

// Stage-6's handoff adds the recorded stage-2 composition under REC_REL on
// top of the same FAMILY_REL inputs. Exported for
// recording-driver-inputs.test.
export function seedStage6Consumer(root: string, consumer: string): void {
  seedFamilyConsumer(root, consumer);
  copyFile(
    path.join(root, REC_REL, 'stage-2', 'output', 'templates', 'service.json'),
    path.join(consumer, REC_REL, 'stage-2', 'output', 'templates', 'service.json'),
  );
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

async function stage2(): Promise<void> {
  const consumer = await buildConsumer();
  try {
    seedFamilyConsumer(ROOT, CONSUMER);
    const recDir = path.join(ROOT, REC_REL, 'stage-2');
    fs.rmSync(recDir, { recursive: true, force: true });
    const outDirRel = SPINE_TMP + '/out-composer';
    fs.mkdirSync(path.join(CONSUMER, outDirRel), { recursive: true });

    const handoff = {
      $schema: 'handoff-v1',
      id: 'spine-composer',
      skill: 'design-create-compositions',
      mode: 'direct',
      route: 'default',
      objective: [
        'Produce the SERVICE template composition for the composition-spine fixture family (pages: plumbing, drain-cleaning; write templates/service.json).',
        'Authority declarations must exercise every form:',
        '- one section joining the writer sections intro + detail as content_mapping ["intro", "detail"] with consumer "service-body"',
        '- one props-only stats section: content_mapping "props" with consumer "trust-stats" and resolved props.stats[]',
        '- one conditional combined section joining extras + promise with consumer "service-extras" and conditional true',
        '- one plain single-source section: content_mapping "cta"',
        'Order the sections as the approved design evidence shows them: service-body, trust-stats, service-extras, then cta last (the approved evidence places the cta there; no terminal rule applies).',
        'Every content-area section must carry a binding object per the skill contract (kit/contracts.md "Candidate Binding"): { consumer_id, sources, component, props: { <prop>: { "ref": "<source-id>" | "<source-id>#<h3-slug>" | ["<source-id-or-slice>", ...] } | { "literal": <value> } }, shown: string[] }, with consumer_id equal to the resolved consumer ID, sources the normalized writer-source list (empty for props-only sections), and shown the props the design renders.',
        'Every source listed in binding.sources must be claimed by refs on that section\u2019s binding.props. binding.props carries exactly one key per real prop the target component renders — never invent extra prop keys just to claim a source. When one prop consumes several sources, express it as an ordered ref list, e.g. "blocks": { "ref": ["intro", "detail"] }. The stub components in this fixture render only these prop names: comp-section-content renders blocks (string[]); comp-section-stats renders stats (array of {value, label}) plus optional heading; comp-section-cta renders headline, body, ctaText, ctaHref. binding.shown entries must come from the target component\u2019s renderable prop names.',
        'Keep templateType service and pages [plumbing, drain-cleaning].',
      ].join(' '),
      inputs: {
        output_path: outDirRel,
        component_library_path: FAMILY_REL + '/component-library',
        component_map: FAMILY_REL + '/component-library/_component-map.json',
        content_path: FAMILY_REL + '/content',
        ia_path: FAMILY_REL + '/ia/architecture.md',
        page_plan_path: FAMILY_REL + '/ia/page-plan.yaml',
        ia_pages: FAMILY_REL + '/ia/architecture.md',
        design_system_path: FAMILY_REL + '/design-system',
      },
      verified_inputs: ['output_path', 'component_library_path', 'component_map', 'content_path', 'ia_path', 'page_plan_path', 'ia_pages', 'design_system_path'],
      outputs: { deliverable_dir: outDirRel + '/', log_path: SPINE_TMP + '/logs/composer.log.md' },
      user_confirmation: { proceed: true },
    };
    const handoffRel = SPINE_TMP + '/handoffs/composer.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);

    const prompt = 'Invoke the Skill tool with skill "design-create-compositions" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'design-create-compositions');

    const produced = path.join(CONSUMER, outDirRel, 'templates', 'service.json');
    if (!fs.existsSync(produced)) {
      fail('composer did not write ' + produced + ' (check session output)');
    }
    copyFile(produced, path.join(recDir, 'output', 'templates', 'service.json'));
    copyDir(path.join(CONSUMER, outDirRel), path.join(recDir, 'output'));
    const log = path.join(CONSUMER, SPINE_TMP, 'logs', 'composer.log.md');
    if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'log.md'));
    writeJson(path.join(recDir, 'meta.json'), {
      stage: 2,
      skill: 'design-create-compositions',
      captured_at: new Date().toISOString(),
      claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
      revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
      launch: { ...LAUNCH, prompt },
    });
    console.log('stage-2 captured: ' + path.join(recDir, 'output', 'templates', 'service.json'));
  } finally {
    consumer.dispose();
  }
}

async function stage6(): Promise<void> {
  const stage2Out = path.join(ROOT, REC_REL, 'stage-2', 'output', 'templates', 'service.json');
  if (!fs.existsSync(stage2Out)) fail('stage-2 output missing; run --stage 2 first');
  const consumer = await buildConsumer();
  try {
    seedStage6Consumer(ROOT, CONSUMER);
    const recDir = path.join(ROOT, REC_REL, 'stage-6');
    fs.rmSync(recDir, { recursive: true, force: true });
    fs.mkdirSync(recDir, { recursive: true });

    const compositionRel = REC_REL + '/stage-2/output/templates/service.json';
    const componentMapRel = FAMILY_REL + '/component-library/_component-map.json';
    const componentRels = [
      FAMILY_REL + '/component-library/sections/SectionContent.astro',
      FAMILY_REL + '/component-library/sections/SectionStats.astro',
      FAMILY_REL + '/component-library/sections/SectionCta.astro',
    ];
    const outDirRel = SPINE_TMP + '/out-extract';
    const logRel = SPINE_TMP + '/logs/dev-extract-batch-b1.log.md';
    const units = ['plumbing', 'drain-cleaning'].map((slug) => ({
      unit_id: slug,
      unit_type: 'page',
      path: outDirRel + '/services/' + slug + '.json',
      output_path: outDirRel + '/services/' + slug + '.json',
      spec_path: FAMILY_REL + '/content/writer/service-pages/' + slug + '.md',
      context_paths: [compositionRel, componentMapRel, ...componentRels],
    }));
    // Dispatch manifest in JSON (valid YAML on the wire): the stage-7 check
    // reads it with the same YAML loader as production manifests.
    writeJson(path.join(recDir, 'inputs', 'manifest.json'), {
      blueprint: 'composition-spine',
      units: units.map((u) => ({ unit_id: u.unit_id, path: u.path, spec_path: u.spec_path })),
    });

    const handoff = {
      $schema: 'handoff-v1',
      id: 'spine-extract-b1',
      mode: 'direct',
      skill: 'dev-extract-batch',
      objective: [
        'Extract page-local content for the composition-spine fixture family (plumbing, drain-cleaning).',
        'Write one JSON page-data file per unit keyed by consumer ID (service-body, trust-stats, service-extras, cta).',
        'Every entry carries sectionId (the consumer ID), parseStatus "structured", component (the composition comp-* id), and a blocks array (possibly empty).',
        'Parse each listed writer source separately keeping heading and unit boundaries; truncate writer files at the METADATA boundary; project the ordered groups into one entry per consumer.',
        'Preserve structure, never flatten into prose: price tables become items [{service, price}]; feature H3 rows become blocks [{heading, content}]; spec tables become rows [[cell, ...]]; gallery images become images [{slot, src, alt, source, caption}] in the canonical SectionImage shape (slot names the image role in the section, source is "composition").',
        'Allowed entry keys per consumer: service-body and service-extras use blocks, items, rows, images; trust-stats uses stats (copy the composition resolved props.stats verbatim); cta uses headline, body, ctaText, ctaHref (the section H2 maps to headline and each H3 plus its body maps to blocks [{heading, content}]). Use no other content keys.',
        'service-extras is conditional: emit it only for plumbing (drain-cleaning has no extras/promise sources). Keep section H2s; HTML comments never enter entries.',
        'Record per-unit results in the log frontmatter units[] (result done/failed/not_run with findings).',
      ].join(' '),
      inputs: { batch_id: 1, output_path: outDirRel + '/' },
      verified_inputs: ['output_path'],
      outputs: { deliverable_dir: outDirRel + '/', log_path: logRel },
      work: { batchId: 'b1', parallel_max: 1, items: units },
      user_confirmation: { proceed: true },
    };
    const handoffRel = SPINE_TMP + '/handoffs/extract.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);

    const prompt = 'Invoke the Skill tool with skill "dev-extract-batch" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'dev-extract-batch');

    for (const slug of ['plumbing', 'drain-cleaning']) {
      const produced = path.join(CONSUMER, outDirRel, 'services', slug + '.json');
      if (!fs.existsSync(produced)) fail('worker did not write ' + produced);
      copyFile(produced, path.join(recDir, 'output', 'page-data', 'services', slug + '.json'));
    }
    const log = path.join(CONSUMER, logRel);
    if (!fs.existsSync(log)) fail('worker did not write log ' + log);
    copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeJson(path.join(recDir, 'meta.json'), {
      stage: 6,
      skill: 'dev-extract-batch',
      captured_at: new Date().toISOString(),
      claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
      revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
      launch: { ...LAUNCH, prompt },
    });
    console.log('stage-6 captured: ' + path.join(recDir, 'output', 'page-data'));
  } finally {
    consumer.dispose();
  }
}

async function stage10(): Promise<void> {
  const recDir = path.join(ROOT, REC_REL, 'stage-10');
  const stage2Out = path.join(ROOT, REC_REL, 'stage-2', 'output', 'templates', 'service.json');
  if (!fs.existsSync(stage2Out)) fail('stage-2 output missing; run --stage 2 first');

  // Stage-6 recorded input: page-data produced by the real extraction run
  // over the recorded stage-2 composition + fixture writer markdown.
  const stage6Data = path.join(ROOT, REC_REL, 'stage-6', 'output', 'page-data', 'services');
  if (!fs.existsSync(path.join(stage6Data, 'plumbing.json')) ||
      !fs.existsSync(path.join(stage6Data, 'drain-cleaning.json'))) {
    fail('stage-6 output missing; run --stage 6 first');
  }
  const consumer = await buildConsumer();
  try {
    stage10Inputs(ROOT);
    // The build's committed-HEAD archive predates this restage; seed the
    // just-staged inputs into the consumer so its REC_REL/stage-10/inputs
    // handoff paths resolve.
    seedStage10Consumer(ROOT, CONSUMER);

    const outPageRel = SPINE_TMP + '/site/src/pages/[...service].astro';
    const logRel = SPINE_TMP + '/logs/dev-assemble-batch-b1.log.md';
    const item = {
      unit_id: 'service-template',
      unit_type: 'page',
      spec_path: REC_REL + '/stage-10/inputs/service-template.spec.yaml',
      path: outPageRel,
      output_path: outPageRel,
      composition_path: REC_REL + '/stage-10/inputs/composition.json',
      data_files: [
        REC_REL + '/stage-10/inputs/page-data/services/plumbing.json',
        REC_REL + '/stage-10/inputs/page-data/services/drain-cleaning.json',
      ],
    };
    const handoff = {
      $schema: 'handoff-v1',
      id: 'spine-assembly-b1',
      mode: 'direct',
      skill: 'dev-assemble-batch',
      objective: 'Assemble the SERVICE family\'s root rest route file for the composition-spine fixture family. Emit each member at its route from the spec\'s members list (the writer-manifest routes). Page-data entries are keyed by consumer ID (service-body, trust-stats, service-extras, cta): place each entry in its declared composition section by joining data[consumerId], and gate service-extras behind a presence check (drain-cleaning has no service-extras entry). Render every entry field as visible markup with no silent omissions: blocks headings and content, items service/price pairs, table rows cells, gallery images as figure/img/figcaption elements showing their captions, stats value/label pairs, and all CTA fields (headline, body, ctaText, ctaHref). Render stored entry fields directly; never substitute a derived helper for a stored field. Inline the resolved member list inside getStaticPaths (no shared module-level constants); the route must survive astro build code-splitting. Read each member page-data JSON directly (import statements against ../data/_approved/services/<slug>.json, never astro:content getCollection — the project has no content collections). Wrap the route in BaseLayout from ../layouts/BaseLayout.astro and render each section through the matching component in ../components/sections/ (SectionContent, SectionStats, SectionCta).',
      inputs: {
        batch_id: 1,
        manifest_path: REC_REL + '/stage-10/inputs/manifest.yaml',
        batch_assignments_path: REC_REL + '/stage-10/inputs/_batch-assignments.yaml',
        output_path: SPINE_TMP + '/site/',
      },
      verified_inputs: ['manifest_path', 'batch_assignments_path', 'output_path'],
      outputs: { deliverable_dir: SPINE_TMP + '/site/', log_path: logRel },
      work: { batchId: 'b1', parallel_max: 1, items: [item] },
      user_confirmation: { proceed: true },
    };
    const handoffRel = SPINE_TMP + '/handoffs/assemble.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);

    const prompt = 'Invoke the Skill tool with skill "dev-assemble-batch" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'dev-assemble-batch');

    const produced = path.join(CONSUMER, outPageRel);
    if (!fs.existsSync(produced)) fail('worker did not write ' + produced);
    copyFile(produced, path.join(recDir, 'output', 'site', 'src', 'pages', '[...service].astro'));
    const log = path.join(CONSUMER, logRel);
    if (fs.existsSync(log)) copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeJson(path.join(recDir, 'meta.json'), {
      stage: 10,
      skill: 'dev-assemble-batch',
      captured_at: new Date().toISOString(),
      claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
      revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
      launch: { ...LAUNCH, prompt },
    });
    console.log('stage-10 captured: ' + path.join(recDir, 'output', 'site', 'src', 'pages', '[...service].astro'));
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  const stage = process.argv[process.argv.indexOf('--stage') + 1];
  try {
    if (stage === '2') await stage2();
    else if (stage === '6') await stage6();
    else if (stage === '10') await stage10();
    else fail('usage: capture.ts --stage 2|6|10');
  } catch (error) {
    console.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    process.exit(1);
  }
}
