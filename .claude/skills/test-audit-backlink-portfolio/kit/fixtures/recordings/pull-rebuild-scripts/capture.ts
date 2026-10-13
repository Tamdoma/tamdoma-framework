#!/usr/bin/env bun
/**
 * pull-rebuild-scripts recording driver (review C3, standing-design rule).
 *
 * Builds a replay consumer from this worktree's committed HEAD
 * (createReplayConsumer, under a fresh os.tmpdir evidence dir; refuses a
 * dirty tree), seeds the kit pull-slice run into the consumer, then runs one
 * real 'claude -p' session through launchSkillSession that dispatches
 * test-audit-backlink-portfolio on the csv-normalise route entry. The child
 * reads subroutines/data/csv-normalise.md and invokes
 * scripts/rebuild-analysis-inputs.ts itself.
 *
 * The produced classification.csv, cluster.csv, analysis/shares.json and
 * analysis/clustered-anchors.json are copied into csv-normalise/output/ and
 * asserted byte-equal against a direct rebuild() of the same seeded input —
 * the proof the stage's live call produced the committed contract. The
 * consumer dir and its ~/.claude.json trust entry are removed at the end.
 *
 * Usage: bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/capture.ts
 * The worktree must be clean; the consumer archives HEAD.
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../../../../workflow/scripts/lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { extractFrontmatter } from '../../../../../../hooks/infrastructure/frontmatter-utils';
import { rebuild, writeTargetOutputs } from '../../../../scripts/lib/pull-rebuild';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..', '..');
const SKILL = 'test-audit-backlink-portfolio';
const FIXTURE = path.join(ROOT, '.claude', 'skills', SKILL, 'kit', 'fixtures', 'pull-slice');
const REC_DIR = path.join(ROOT, '.claude', 'skills', SKILL, 'kit', 'fixtures', 'recordings', 'pull-rebuild-scripts', 'csv-normalise');
const SITE = 'fixture-heating.test';
const RUN_ID = '2026-10-13T00-00-00Z';
const RUN_REL = path.join('seo', SITE, 'backlink-pulls', RUN_ID);
const SEED_FILES = [
  'manifest.json',
  'raw/anchors.csv',
  'raw/referring-domains.csv',
  'raw/backlinks.csv',
  'raw/competitors/fixture-rival-test/manifest.json',
  'raw/competitors/fixture-rival-test/anchors.csv',
  'raw/competitors/fixture-rival-test/referring-domains.csv',
  'raw/competitors/fixture-rival-test/backlinks.csv',
];
const OUT_FILES = [
  'classification.csv',
  'cluster.csv',
  'analysis/shares.json',
  'analysis/clustered-anchors.json',
  'raw/competitors/fixture-rival-test/classification.csv',
  'raw/competitors/fixture-rival-test/cluster.csv',
  'raw/competitors/fixture-rival-test/analysis/shares.json',
  'raw/competitors/fixture-rival-test/analysis/clustered-anchors.json',
];
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;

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

// The run script applies consumer.env onto process.env before any
// launchSkillSession call so session spawns inherit it (satellite-replay
// consumer contract).
function applyEnv(env: Record<string, string>): () => void {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) {
    saved[k] = process.env[k];
    process.env[k] = v;
  }
  return () => {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  };
}

function removeTrustKey(consumerRoot: string): void {
  const store = path.join(os.homedir(), '.claude.json');
  if (!fs.existsSync(store)) return;
  const data = JSON.parse(fs.readFileSync(store, 'utf8')) as Record<string, unknown>;
  const projects = (data.projects ?? {}) as Record<string, unknown>;
  if (!(consumerRoot in projects)) return;
  delete projects[consumerRoot];
  data.projects = projects;
  fs.writeFileSync(store, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

function skillPin(consumerRoot: string, skill: string): { model: string; effort: string } {
  const md = fs.readFileSync(path.join(consumerRoot, '.claude', 'skills', skill, 'SKILL.md'), 'utf8');
  const fm = extractFrontmatter(md) as { model?: unknown; effort?: unknown };
  if (typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    fail('skill ' + skill + ' missing model/effort pin');
  }
  return { model: fm.model, effort: fm.effort };
}

async function main(): Promise<void> {
  // A failed earlier run leaves a partial (untracked) recording which would
  // trip the consumer's dirty-tree refusal; clear it first. A committed
  // recording is left in place for git archive and removed after the build.
  const recRel = path.relative(ROOT, REC_DIR);
  const recStatus = execFileSync('git', ['status', '--porcelain', '--', recRel], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (recStatus !== '' && recStatus.split('\n').every((l) => l.startsWith('??'))) {
    fs.rmSync(REC_DIR, { recursive: true, force: true });
  }
  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pull-rebuild-capture-'));
  let consumer: ReplayConsumer | null = null;
  try {
    consumer = await createReplayConsumer(evidenceDir, { root: ROOT });
    const runDir = path.join(consumer.root, RUN_REL);
    for (const rel of SEED_FILES) {
      copyFile(path.join(FIXTURE, rel), path.join(runDir, rel));
    }

    // deliverable_dir may target the active named workspace artifact root
    // derived from .spec/orchestrator/state.md; name the seo workspace so
    // seo/<site>/backlink-pulls/<run>/ passes output-path policy.
    const stateMd = path.join(consumer.root, '.spec', 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(stateMd), { recursive: true });
    fs.writeFileSync(stateMd, '---\nworkspace: seo\n---\n');

    const manifestRel = path.join(RUN_REL, 'manifest.json');
    const handoffRel = path.join('.temp', 'pull-rebuild-capture', 'handoff.json');
    const logRel = path.join('.temp', 'pull-rebuild-capture', 'csv-normalise.log.md');
    const handoff = {
      $schema: 'handoff-v1',
      id: 'pull-rebuild-csv-normalise',
      skill: SKILL,
      mode: 'direct',
      route: 'csv-normalise',
      objective: 'Run the data/csv-normalise subroutine once for the seeded pull-slice run: invoke the rebuild entry on the manifest, consume its RebuildResult stdout, and log DONE.',
      inputs: {
        scope: 'pull',
        manifest_path: manifestRel,
        site_slug: SITE,
        run_id: RUN_ID,
      },
      verified_inputs: ['scope', 'manifest_path', 'site_slug', 'run_id'],
      // The handoff validator requires deliverable_dir to cover the route's
      // outputs_written — the run dir under the seo workspace is exactly that.
      outputs: { log_path: logRel, deliverable_dir: RUN_REL },
      user_confirmation: { proceed: true },
    };
    writeJson(path.join(consumer.root, handoffRel), handoff);
    writeJson(path.join(REC_DIR, 'handoff.json'), handoff);

    fs.rmSync(REC_DIR, { recursive: true, force: true });
    const prompt = 'Invoke the Skill tool with skill "test-audit-backlink-portfolio" and args "' + handoffRel + '". Then stop.';
    const restore = applyEnv(consumer.env);
    let session: SessionRecord;
    try {
      session = await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
    } catch (error) {
      // Preserve the hook captures so a failed session can be diagnosed after
      // the consumer dir is removed.
      const captureDir = path.join(consumer.root, '.temp', 'hook-capture');
      if (fs.existsSync(captureDir)) {
        for (const name of fs.readdirSync(captureDir)) {
          copyFile(path.join(captureDir, name), path.join(REC_DIR, 'debug', name));
        }
      }
      throw error;
    } finally {
      restore();
    }
    for (const rel of SEED_FILES) {
      copyFile(path.join(FIXTURE, rel), path.join(REC_DIR, 'input', rel));
    }
    writeJson(path.join(REC_DIR, 'handoff.json'), handoff);
    writeJson(path.join(REC_DIR, 'session.json'), session);

    if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL) {
      fail('expected exactly one ' + SKILL + ' dispatch, got ' + JSON.stringify(session.dispatches));
    }
    const dispatch = session.dispatches[0];
    const transcriptAbs = dispatch.child_transcript_path;
    const entries = fs.readFileSync(transcriptAbs, 'utf8')
      .split('\n')
      .filter((l) => l.trim() !== '')
      .map((l) => JSON.parse(l) as TranscriptEntry);
    const tier = checkChildTier(dispatch, { path: transcriptAbs, entries }, skillPin(consumer.root, SKILL));
    if (!tier.pass) fail('checkChildTier failed: ' + tier.failure);
    copyFile(transcriptAbs, path.join(REC_DIR, 'transcript-child.jsonl'));

    const transcriptText = fs.readFileSync(transcriptAbs, 'utf8');
    if (!transcriptText.includes('rebuild-analysis-inputs.ts')) {
      fail('child transcript never invoked rebuild-analysis-inputs.ts');
    }

    const captureDir = path.join(consumer.root, '.temp', 'hook-capture');
    for (const name of [
      'pretool-' + dispatch.tool_use_id + '.json',
      'posttool-' + dispatch.tool_use_id + '.json',
      'subagentstop-' + dispatch.agent_id + '.json',
    ]) {
      const src = path.join(captureDir, name);
      if (fs.existsSync(src)) copyFile(src, path.join(REC_DIR, 'captures', name));
    }

    for (const rel of OUT_FILES) {
      const produced = path.join(runDir, rel);
      if (!fs.existsSync(produced)) fail('stage produced no ' + rel);
      copyFile(produced, path.join(REC_DIR, 'output', rel));
    }

    // The live stage output must equal the committed code's output on the
    // same seeded input; divergence means the child ran something else.
    const replayDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pull-rebuild-replay-'));
    try {
      const replayRun = path.join(replayDir, 'run');
      for (const rel of SEED_FILES) copyFile(path.join(FIXTURE, rel), path.join(replayRun, rel));
      writeTargetOutputs(replayRun, rebuild(path.join(replayRun, 'manifest.json')));
      for (const rel of OUT_FILES) {
        const a = fs.readFileSync(path.join(replayRun, rel), 'utf8');
        const b = fs.readFileSync(path.join(REC_DIR, 'output', rel), 'utf8');
        if (a !== b) fail('live stage output diverges from committed rebuild(): ' + rel);
      }
    } finally {
      fs.rmSync(replayDir, { recursive: true, force: true });
    }

    writeJson(path.join(REC_DIR, 'meta.json'), {
      source: 'live claude -p session, skill dispatch test-audit-backlink-portfolio route csv-normalise',
      revision_hint: consumer.revision,
      captured_at: new Date().toISOString(),
      command: 'bun .claude/skills/test-audit-backlink-portfolio/kit/fixtures/recordings/pull-rebuild-scripts/capture.ts',
      consumer_root: consumer.root,
    });
    console.log('capture: recording written to ' + REC_DIR);
  } finally {
    if (consumer !== null) removeTrustKey(consumer.root);
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
}

await main();
