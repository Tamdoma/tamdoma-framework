#!/usr/bin/env bun
/**
 * writer-proof capture driver (agent-content-extraction B/F6).
 *
 * Records the locked real-writer proof: one write-batch run under the new
 * free-structure guidance, then one dev-extract-batch run over its output.
 * Mirrors composition-spine/scripts/capture.ts session mechanics
 * (launchSkillSession, skipPermissions: false, parent claude-sonnet-5-5 /
 * effort medium, --allowedTools Skill, lane consumer-u4). The lane consumer
 * is built from this worktree's committed HEAD per run via
 * createAcceptanceConsumer and deleted when the run ends.
 *
 * Usage (in order):
 *   bun .claude/hooks/tests/fixtures/writer-proof/scripts/capture-writer-proof.ts --writer
 *   # ... author inputs/composition-<unit>.json from the recorded sections ...
 *   bun .claude/hooks/tests/fixtures/writer-proof/scripts/capture-writer-proof.ts --extract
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
const PROOF_REL = '.claude/hooks/tests/fixtures/writer-proof';
const SPINE_FAMILY = '.claude/hooks/tests/fixtures/composition-spine/family';
const TMP = '.temp/proof-34b/writer-proof';
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-u4';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

const UNITS = [
  { unit_id: 'water-heater-repair', unit_type: 'service-page', spec: 'writer-spec-repair.yaml' },
  { unit_id: 'water-heater-plans', unit_type: 'core-pricing', spec: 'writer-spec-plans.yaml' },
];

function fail(msg: string): never {
  throw new Error('capture-writer-proof: ' + msg);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function copyFile(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

// Build the lane consumer from this worktree's committed HEAD; the builder
// owns the read-only trust check, the .claude sync, injector rewrite, git
// init and bun install, and empties the consumer on dispose.
async function syncConsumer(): Promise<AcceptanceConsumer> {
  const consumer = await createAcceptanceConsumer({ root: ROOT, consumerRoot: CONSUMER });
  try {
    fs.rmSync(path.join(consumer.root, '.spec'), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, TMP), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, '.temp', 'hook-capture'), { recursive: true, force: true });
    fs.rmSync(path.join(consumer.root, '.temp', 'gate-route-binding'), { recursive: true, force: true });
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

function writeMeta(recordingDir: string, stage: string, skill: string, prompt: string): void {
  writeJson(path.join(recordingDir, 'meta.json'), {
    stage,
    skill,
    captured_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    revision_hint: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    launch: { ...LAUNCH, prompt },
  });
}

async function writer(): Promise<void> {
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, PROOF_REL, 'recordings', 'writer');
    fs.rmSync(recDir, { recursive: true, force: true });
    fs.mkdirSync(recDir, { recursive: true });
    const outDirRel = TMP + '/out-writer';
    const logRel = TMP + '/logs/write-batch-b1.log.md';
    const items = UNITS.map((unit) => ({
      unit_id: unit.unit_id,
      unit_type: unit.unit_type,
      spec_path: PROOF_REL + '/inputs/' + unit.spec,
      output_path: outDirRel + '/' + unit.unit_id + '.md',
    }));
    const handoff = {
      $schema: 'handoff-v1',
      id: 'writer-proof-b1',
      mode: 'direct',
      skill: 'write-batch',
      objective: [
        'Write one page per unit for the writer-proof fixture (water-heater-repair service page, water-heater-plans pricing page).',
        'Cover varied content: upfront service prices, feature highlights, a small spec comparison, two captioned project photos, and a booking call to action.',
        'Use exactly the link targets from each unit spec internal_links (including /contact/ for the booking action).',
        'Reference project images under /public/ paths (project media convention).',
        'Choose the markdown structure each section content needs; the wireframe role is a hint. Use section markers, frontmatter, and the METADATA boundary per the kit.',
        'Record per-unit results in the log frontmatter units[].',
      ].join(' '),
      inputs: { batch_id: 1, output_path: outDirRel + '/' },
      verified_inputs: ['output_path'],
      outputs: { deliverable_dir: outDirRel + '/', log_path: logRel },
      work: { batchId: 'b1', parallel_max: 1, items },
      user_confirmation: { proceed: true },
    };
    const handoffRel = TMP + '/handoffs/write.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);

    const prompt = 'Invoke the Skill tool with skill "write-batch" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'write-batch');

    for (const unit of UNITS) {
      const produced = path.join(CONSUMER, outDirRel, unit.unit_id + '.md');
      if (!fs.existsSync(produced)) fail('worker did not write ' + produced);
      copyFile(produced, path.join(recDir, 'output', unit.unit_id + '.md'));
    }
    const log = path.join(CONSUMER, logRel);
    if (!fs.existsSync(log)) fail('worker did not write log ' + log);
    copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeMeta(recDir, 'writer-proof/writer', 'write-batch', prompt);
    console.log('writer-proof writer captured: ' + path.join(recDir, 'output'));
  } finally {
    consumer.dispose();
  }
}

async function extract(): Promise<void> {
  for (const unit of UNITS) {
    const composition = path.join(ROOT, PROOF_REL, 'inputs', 'compositions', unit.unit_id + '.json');
    if (!fs.existsSync(composition)) {
      fail(`missing ${composition}: author it from the recorded writer sections first`);
    }
  }
  const writerOut = path.join(ROOT, PROOF_REL, 'recordings', 'writer', 'output');
  for (const unit of UNITS) {
    if (!fs.existsSync(path.join(writerOut, unit.unit_id + '.md'))) {
      fail('writer output missing; run --writer first');
    }
  }
  const consumer = await syncConsumer();
  try {
    const recDir = path.join(ROOT, PROOF_REL, 'recordings', 'extract');
    fs.rmSync(recDir, { recursive: true, force: true });
    fs.mkdirSync(recDir, { recursive: true });
    const outDirRel = TMP + '/out-extract';
    const logRel = TMP + '/logs/dev-extract-batch-b1.log.md';
    const componentMapRel = SPINE_FAMILY + '/component-library/_component-map.json';
    const componentRels = [
      SPINE_FAMILY + '/component-library/sections/SectionContent.astro',
      SPINE_FAMILY + '/component-library/sections/SectionStats.astro',
      SPINE_FAMILY + '/component-library/sections/SectionCta.astro',
    ];
    const items = UNITS.map((unit) => ({
      unit_id: unit.unit_id,
      unit_type: 'page',
      spec_path: PROOF_REL + '/recordings/writer/output/' + unit.unit_id + '.md',
      path: outDirRel + '/' + unit.unit_id + '.json',
      output_path: outDirRel + '/' + unit.unit_id + '.json',
      context_paths: [
        PROOF_REL + '/inputs/compositions/' + unit.unit_id + '.json',
        componentMapRel,
        ...componentRels,
      ],
    }));
    writeJson(path.join(recDir, 'inputs', 'manifest.json'), {
      blueprint: 'writer-proof',
      units: items.map((u) => ({ unit_id: u.unit_id, path: u.path, spec_path: u.spec_path })),
    });
    const handoff = {
      $schema: 'handoff-v1',
      id: 'writer-proof-extract-b1',
      mode: 'direct',
      skill: 'dev-extract-batch',
      objective: [
        'Extract page-local content for the writer-proof fixture (water-heater-repair, water-heater-plans).',
        'Write one JSON page-data file per unit with CUSTOM entries under a top-level sections map keyed by consumer ID.',
        'Every entry carries sectionId (the consumer ID), parseStatus "structured", component (the composition comp-* id), and a blocks array (possibly empty).',
        'Parse each listed writer source separately keeping heading and unit boundaries; truncate writer files at the METADATA boundary; project the ordered groups into one entry per consumer.',
        'Preserve structure, never flatten into prose: price tables become items [{service, price}]; feature H3 rows become blocks [{heading, content}]; spec tables become rows [[cell, ...]]; gallery images become images [{src, alt, caption}].',
        'Allowed entry keys: blocks, items, rows, images — exactly the SectionContent Props. Store every H1 and H2 as a block heading; invent no other content keys.',
        'Keep section H2s; HTML comments never enter entries. Record per-unit results in the log frontmatter units[].',
      ].join(' '),
      inputs: { batch_id: 1, output_path: outDirRel + '/' },
      verified_inputs: ['output_path'],
      outputs: { deliverable_dir: outDirRel + '/', log_path: logRel },
      work: { batchId: 'b1', parallel_max: 1, items },
      user_confirmation: { proceed: true },
    };
    const handoffRel = TMP + '/handoffs/extract.json';
    writeJson(path.join(CONSUMER, handoffRel), handoff);
    writeJson(path.join(recDir, 'handoff.json'), handoff);

    const prompt = 'Invoke the Skill tool with skill "dev-extract-batch" and args "' + handoffRel + '". Then stop.';
    await runSession(prompt, recDir, 'dev-extract-batch');

    for (const unit of UNITS) {
      const produced = path.join(CONSUMER, outDirRel, unit.unit_id + '.json');
      if (!fs.existsSync(produced)) fail('worker did not write ' + produced);
      copyFile(produced, path.join(recDir, 'output', 'page-data', unit.unit_id + '.json'));
    }
    const log = path.join(CONSUMER, logRel);
    if (!fs.existsSync(log)) fail('worker did not write log ' + log);
    copyFile(log, path.join(recDir, 'output', 'log.md'));
    writeMeta(recDir, 'writer-proof/extract', 'dev-extract-batch', prompt);
    console.log('writer-proof extract captured: ' + path.join(recDir, 'output', 'page-data'));
  } finally {
    consumer.dispose();
  }
}

const command = process.argv[2];
if (command === '--writer') await writer();
else if (command === '--extract') await extract();
else fail('usage: capture-writer-proof.ts --writer|--extract');
