#!/usr/bin/env bun
/**
 * technical-pack-selection recording driver (plan U4, recording rule).
 *
 * Builds one replay consumer from this worktree's committed HEAD
 * (createReplayConsumer, fresh os.tmpdir evidence dir; refuses a dirty
 * tree), stages the committed mdconsultingny-com Screaming Frog crawl
 * fixture into the consumer's .temp, then runs one real 'claude -p'
 * session through launchSkillSession dispatching test-audit-technical-seo
 * on route analysis (validation/spider-findings-ingest +
 * validation/spider-findings-triage).
 *
 * The produced [deliverable_dir]/findings.json is collected verbatim and
 * asserted to carry provenance.target_host === "mdconsultingny.com"; a
 * run that omits it fails here and records nothing. Recording lands at
 * .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/
 * technical-pack-selection/, the file every pack leg of
 * test-audit-backlink-portfolio/test/pack-selection.test.ts reads.
 *
 * Usage: bun <this file>
 * The worktree must be clean; the consumer archives HEAD.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  checkChildTier,
  launchSkillSession,
  type SessionRecord,
  type TranscriptEntry,
} from '../../../../../../../workflow/scripts/lib/session-trace';
import { createReplayConsumer, type ReplayConsumer } from '../../../../../../../workflow/scripts/lib/satellite-replay-consumer';
import { extractFrontmatter } from '../../../../../../../hooks/infrastructure/frontmatter-utils';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..', '..', '..');
const SKILL = 'test-audit-technical-seo';
const SITE_SLUG = 'mdconsultingny-com';
const EXPECTED_HOST = 'mdconsultingny.com';
const CRAWL_ID = '2026.08.11.04.53.58';
const RECORDING = path.join(ROOT, '.claude', 'skills', SKILL, 'kit', 'fixtures', 'recordings', 'technical-pack-selection');
const CRAWL_SOURCE = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'technical-seo-crawl', SITE_SLUG);
const SCRATCH = '.temp/pack-selection-capture';
const MANIFEST_REL = SCRATCH + '/crawl/' + SITE_SLUG + '/crawls/' + CRAWL_ID + '/manifest.json';
const DELIVERABLE_REL = '.spec/workspaces/seo/deliverables/seo/technical-seo-audit/' + SITE_SLUG;
const FINDINGS_REL = DELIVERABLE_REL + '/findings.json';
const LOG_REL = SCRATCH + '/analysis.log.md';
const HANDOFF_REL = SCRATCH + '/handoff.json';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false, allowedTools: ['Skill'] } as const;
const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL', 'BUN_OPTIONS'];
// The consumer archives HEAD, so it ships the replay test that judges this
// recording plus any earlier recording bytes; delete both before launch and
// scan the child transcript for reads of them (learnings:
// 2026-10-08-capture-child-reads-replay-test).
const CONSUMER_PURGE = [
  '.claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts',
  '.claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection',
];
const TRANSCRIPT_FORBIDDEN = ['pack-selection.test', 'recordings/technical-pack-selection'];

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
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

// Apply the consumer env (no ANTHROPIC_API_KEY, no launcher-affecting vars)
// plus an outright delete of the stripped names, so a launcher that had them
// set cannot leak them into the session. Returns a restore function.
function applySessionEnv(env: Record<string, string>): () => void {
  const saved: Record<string, string | undefined> = {};
  const touched = new Set([...Object.keys(env), ...STRIPPED_ENV_VARS]);
  for (const key of touched) saved[key] = process.env[key];
  for (const [k, v] of Object.entries(env)) process.env[k] = v;
  for (const key of STRIPPED_ENV_VARS) delete process.env[key];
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

function cleanRecordingArtifacts(): void {
  for (const rel of [
    'output',
    'captures',
    'debug',
    'session.json',
    'handoff.json',
    'transcript-child.jsonl',
    'log.md',
    'meta.json',
    'README.md',
  ]) {
    fs.rmSync(path.join(RECORDING, rel), { recursive: true, force: true });
  }
}

function copyCaptures(consumerRoot: string, session: SessionRecord, destDir: string): void {
  const captureDir = path.join(consumerRoot, '.temp', 'hook-capture');
  for (const dispatch of session.dispatches) {
    for (const name of [
      'pretool-' + dispatch.tool_use_id + '.json',
      'posttool-' + dispatch.tool_use_id + '.json',
      'subagentstop-' + dispatch.agent_id + '.json',
    ]) {
      const src = path.join(captureDir, name);
      if (fs.existsSync(src)) copyFile(src, path.join(destDir, name));
    }
  }
}

function dumpDebugCaptures(consumerRoot: string): void {
  const captureDir = path.join(consumerRoot, '.temp', 'hook-capture');
  if (!fs.existsSync(captureDir)) return;
  for (const name of fs.readdirSync(captureDir)) {
    copyFile(path.join(captureDir, name), path.join(RECORDING, 'debug', name));
  }
}

function verifySession(consumer: ReplayConsumer, session: SessionRecord, out: string): void {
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
  copyFile(transcriptAbs, path.join(out, 'transcript-child.jsonl'));

  const transcriptText = fs.readFileSync(transcriptAbs, 'utf8');
  for (const needle of TRANSCRIPT_FORBIDDEN) {
    if (transcriptText.includes(needle)) {
      fail('child transcript read replay-test material (' + needle + '); recording would be contaminated');
    }
  }
}

function collectFindings(consumer: ReplayConsumer, out: string): void {
  const produced = path.join(consumer.root, FINDINGS_REL);
  if (!fs.existsSync(produced)) {
    fail('skill did not write ' + FINDINGS_REL + ' (check session output and log)');
  }
  const parsed = JSON.parse(fs.readFileSync(produced, 'utf8')) as { provenance?: { target_host?: unknown } };
  if (parsed.provenance?.target_host !== EXPECTED_HOST) {
    fail('findings.json provenance.target_host is ' + JSON.stringify(parsed.provenance?.target_host)
      + ', expected ' + EXPECTED_HOST + '; refusing to record a writer output that misses the ingest contract');
  }
  copyFile(produced, path.join(out, 'output', 'findings.json'));
}

function writeMetaAndReadme(consumer: ReplayConsumer, prompt: string, out: string): void {
  writeJson(path.join(out, 'meta.json'), {
    source: {
      skill: SKILL,
      route: 'analysis',
      route_entries: ['validation/spider-findings-ingest', 'validation/spider-findings-triage'],
      crawl_fixture: '.claude/hooks/tests/fixtures/technical-seo-crawl/' + SITE_SLUG + '/crawls/' + CRAWL_ID + '/manifest.json',
    },
    revision_hint: consumer.revision,
    captured_at: new Date().toISOString(),
    claude_version: spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim(),
    launch: { model: LAUNCH.model, effort: LAUNCH.effort, skipPermissions: LAUNCH.skipPermissions, allowedTools: [...LAUNCH.allowedTools], prompt },
    command: 'bun .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/scripts/capture.ts',
    deliverable_dir: DELIVERABLE_REL,
  });
  fs.writeFileSync(path.join(out, 'README.md'), [
    '# technical-pack-selection recording',
    '',
    'Live claude -p capture of skill ' + SKILL + ' route analysis',
    '(validation/spider-findings-ingest, then validation/spider-findings-triage)',
    'over the committed real crawl input',
    '.claude/hooks/tests/fixtures/technical-seo-crawl/' + SITE_SLUG + '/',
    '(crawl ' + CRAWL_ID + ').',
    '',
    '## Layout',
    '',
    '- output/findings.json: verbatim ingest output; root',
    '  provenance.target_host is ' + EXPECTED_HOST + '. Never hand-edit;',
    '  recapture instead.',
    '- session.json: SessionRecord (argv, session_id, dispatches).',
    '- handoff.json: the handoff JSON dispatched into the consumer.',
    '- transcript-child.jsonl: child worker transcript.',
    '- captures/: hook stdin captures (pretool/posttool/subagentstop).',
    '- log.md: child execution log, when the run produced one.',
    '- meta.json: source, revision_hint, captured_at, claude_version, launch.',
    '- scripts/capture.ts: this driver; rebuilds a replay consumer from the',
    '  worktree HEAD and reruns the session.',
    '',
    'Consumed by .claude/skills/test-audit-backlink-portfolio/test/pack-selection.test.ts.',
    '',
    '## Recapture',
    '',
    'The worktree must be clean (createReplayConsumer refuses dirty trees):',
    '',
    '    bun .claude/skills/test-audit-technical-seo/kit/fixtures/recordings/technical-pack-selection/scripts/capture.ts',
    '',
  ].join('\n'));
}

async function main(): Promise<void> {
  // Untracked leftovers from a failed run would trip the dirty-tree refusal;
  // clear them. Committed recordings stay put: the consumer archives HEAD,
  // and its dirty-tree refusal must see the recording dir untouched.
  const recRel = path.relative(ROOT, RECORDING);
  const recStatus = execFileSync('git', ['status', '--porcelain', '--', recRel], { cwd: ROOT, encoding: 'utf8' }).trim();
  if (recStatus !== '') {
    const lines = recStatus.split('\n');
    const untracked = lines.filter((l) => l.startsWith('??')).map((l) => l.slice(3).trim());
    if (untracked.length < lines.length) fail('recording tree has staged/modified files; commit or revert first');
    for (const rel of untracked) {
      fs.rmSync(path.join(ROOT, rel), { recursive: true, force: true });
    }
  }

  const evidenceDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pack-selection-capture-'));
  // New evidence stages under evidenceDir; committed artifacts are replaced
  // only after collectFindings validates the produced findings.json.
  const pending = path.join(evidenceDir, 'recording');
  let consumer: ReplayConsumer | null = null;
  try {
    consumer = await createReplayConsumer(evidenceDir, { root: ROOT });

    // Stale orchestration leases left by earlier crashed sessions block the
    // Skill dispatch; clear before launching.
    fs.rmSync(path.join(consumer.root, '.spec', 'orchestrator', 'session-lease.json'), { force: true });

    // The consumer starts with an empty .spec; name the seo workspace so
    // deliverable_dir resolution and artifact paths have their sentinel.
    const stateMd = path.join(consumer.root, '.spec', 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(stateMd), { recursive: true });
    fs.writeFileSync(stateMd, '---\nworkspace: seo\n---\n');

    // Stage the committed crawl fixture into the consumer scratch so the
    // ingest reads it from inside the consumer.
    copyDir(CRAWL_SOURCE, path.join(consumer.root, SCRATCH, 'crawl', SITE_SLUG));

    for (const rel of CONSUMER_PURGE) {
      fs.rmSync(path.join(consumer.root, rel), { recursive: true, force: true });
    }

    const handoff = {
      $schema: 'handoff-v1',
      id: 'technical-pack-selection-analysis',
      skill: SKILL,
      mode: 'direct',
      route: 'analysis',
      objective: [
        'Execute route analysis for the staged mdconsultingny-com Screaming Frog crawl:',
        'run validation/spider-findings-ingest over the manifest at inputs.manifest_path',
        'to write findings.json under inputs.deliverable_dir per the ingest Finding Model,',
        'then run validation/spider-findings-triage over findings_path to write',
        'remediation-plan.md in the same deliverable directory.',
      ].join(' '),
      inputs: {
        manifest_path: MANIFEST_REL,
        site_slug: SITE_SLUG,
        deliverable_dir: DELIVERABLE_REL,
        findings_path: FINDINGS_REL,
      },
      verified_inputs: ['manifest_path', 'site_slug', 'deliverable_dir', 'findings_path'],
      outputs: { log_path: LOG_REL, deliverable_dir: DELIVERABLE_REL },
      user_confirmation: { proceed: true },
    };
    writeJson(path.join(consumer.root, HANDOFF_REL), handoff);
    writeJson(path.join(pending, 'handoff.json'), handoff);

    const prompt = 'Invoke the Skill tool with skill "' + SKILL + '" and args "' + HANDOFF_REL + '". Then stop.';
    console.log('capture: launching session');
    const restore = applySessionEnv(consumer.env);
    let session: SessionRecord;
    try {
      session = await launchSkillSession({ consumer: consumer.root, prompt, ...LAUNCH });
    } catch (error) {
      dumpDebugCaptures(consumer.root);
      throw error;
    } finally {
      restore();
    }
    writeJson(path.join(pending, 'session.json'), session);
    verifySession(consumer, session, pending);
    copyCaptures(consumer.root, session, path.join(pending, 'captures'));

    collectFindings(consumer, pending);

    const producedLog = path.join(consumer.root, LOG_REL);
    if (fs.existsSync(producedLog)) copyFile(producedLog, path.join(pending, 'log.md'));

    writeMetaAndReadme(consumer, prompt, pending);

    // Validated: swap the staged recording into place over the old evidence.
    cleanRecordingArtifacts();
    copyDir(pending, RECORDING);
    console.log('capture: recorded ' + path.join(RECORDING, 'output', 'findings.json'));
  } finally {
    if (consumer !== null) removeTrustKey(consumer.root);
    fs.rmSync(evidenceDir, { recursive: true, force: true });
  }
}

await main();
