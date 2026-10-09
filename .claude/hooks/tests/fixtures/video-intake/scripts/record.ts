#!/usr/bin/env bun
/**
 * video-intake recording driver (U3, criterion 10).
 *
 * Captures three real 'claude -p' sessions against the lane-dedicated trusted
 * consumer .temp/proof-34b/consumer-video-intake, proving the leaf's two
 * model stages (plan D15):
 *   recordings/role-run/            - a child reads the fixture brief and
 *     writes role-record.json: the muted decorative loop -> background, the
 *     spoken interview -> content, the unresolved promo -> uncertain.
 *   recordings/quality-acceptable/  - a child extracts frames from the
 *     recipe output and its source with the consumer's project ffmpeg and
 *     judges the comparison acceptable.
 *   recordings/quality-degraded/    - same source re-encoded at CRF 45
 *     judged unacceptable.
 * Both judge recordings carry a child-written judgment-record.json binding
 * source/output path+sha256 and the compared frames. Source and output mp4
 * bytes are generated at record time by the consumer's ffmpeg-static binary
 * and never committed; meta.json and judgment-record.json bind them by
 * sha256. Pattern copied from ../motion-probe-judgment/scripts/record.ts.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/video-intake/scripts/record.ts
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  launchSkillSession,
  type SessionRecord,
} from '../../../../../workflow/scripts/lib/session-trace';
import { acceptConsumerTrust } from '../../../../../workflow/scripts/lib/satellite-replay-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..', '..', '..');
// Lane-dedicated copy of the trusted proof-34b consumer: the shared consumer is
// evicted mid-run by concurrent proof lanes, so this lane records against its
// own trusted copy (copied wholesale, then trust re-accepted).
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-video-intake';
const FIXTURE = path.join(ROOT, '.claude/hooks/tests/fixtures/video-intake');
const ROLE_SKILL_SRC = path.join(FIXTURE, 'skill', 'proof-video-role');
const JUDGE_SKILL_SRC = path.join(FIXTURE, 'skill', 'proof-video-judge');
const ROLE_SKILL = 'proof-video-role';
const JUDGE_SKILL = 'proof-video-judge';
// Consumer-root lane dir, NOT .temp: concurrent proof lanes wipe foreign
// .temp/* subdirs mid-run; a root-level sibling survives them.
const LANE_REL = 'video-intake.lane';
const FFMPEG_REL = 'node_modules/ffmpeg-static/ffmpeg';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

const ROLE_RECORD_REL = LANE_REL + '/role/role-record.json';
const BRIEF_REL = LANE_REL + '/role/fixture-brief.md';
const SOURCE_REL = LANE_REL + '/source.mp4';
const OUTPUT_ACCEPTABLE_REL = LANE_REL + '/output-acceptable.mp4';
const OUTPUT_DEGRADED_REL = LANE_REL + '/output-degraded.mp4';
const EXPECTED_ROLES = { 'use-hero-loop': 'background', 'use-owner-interview': 'content', 'use-promo': 'uncertain' } as const;

// D6 content/uncertain recipe for the acceptable output: audio copied, CRF 20
// slow; the degraded output is the same source at CRF 45.
const CLIP_COMMANDS = {
  source: ['-f', 'lavfi', '-i', 'testsrc2=duration=3:size=640x360:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart'],
  acceptable: ['-i', SOURCE_REL, '-map', '0:v:0', '-map', '0:a:0', '-vf', 'scale=iw:-2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '20', '-preset', 'slow', '-c:a', 'copy', '-movflags', '+faststart'],
  degraded: ['-i', SOURCE_REL, '-map', '0:v:0', '-map', '0:a:0', '-vf', 'scale=iw:-2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-crf', '45', '-preset', 'slow', '-c:a', 'copy', '-movflags', '+faststart'],
} as const;

const NL = String.fromCharCode(10);

function fail(msg: string): never {
  console.error('record-video-intake: ' + msg);
  process.exit(1);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + NL);
}

function copyFileInto(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function sha256File(abs: string): string {
  return createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
}

// Sync the lane's changed .claude surfaces into the trusted consumer so the
// recorded run sees this worktree's hooks, not the live checkout's.
// settings.json is consumer-owned; never overwrite it.
function syncConsumer(): void {
  if (!fs.existsSync(path.join(CONSUMER, '.claude', 'settings.json'))) {
    const source = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer';
    if (!fs.existsSync(source)) fail('trusted consumer missing: ' + source);
    fs.mkdirSync(path.dirname(CONSUMER), { recursive: true });
    const copy = spawnSync('cp', ['-a', source, CONSUMER], { encoding: 'utf8' });
    if (copy.status !== 0) fail('consumer copy failed: ' + copy.stderr);
    acceptConsumerTrust(CONSUMER);
  }
  for (const dir of ['skills', 'hooks', 'workflow', 'scripts', 'schemas', 'docs', 'guides', 'agents', 'workspaces']) {
    const src = path.join(ROOT, '.claude', dir);
    if (!fs.existsSync(src)) continue;
    const rsync = spawnSync(
      'rsync',
      ['-a', '--exclude', 'settings.json', '--exclude', 'settings.local.json', src + '/', path.join(CONSUMER, '.claude', dir) + '/'],
      { encoding: 'utf8' },
    );
    if (rsync.status !== 0) fail('rsync .claude/' + dir + ' failed: ' + rsync.stderr);
  }
  for (const rel of ['package.json', 'bun.lock', 'bunfig.toml', 'biome.json']) {
    fs.copyFileSync(path.join(ROOT, rel), path.join(CONSUMER, rel));
  }
  const install = spawnSync('bun', ['install', '--frozen-lockfile'], { cwd: CONSUMER, encoding: 'utf8' });
  if (install.status !== 0) fail('consumer bun install failed: ' + install.stderr);
  // Clear stale orchestration residue left by earlier proof lanes: the session
  // lease plus pending-log / pending-gate entries in every workspace-scoped
  // hook state file would block or misread this launch.
  fs.rmSync(path.join(CONSUMER, '.spec', 'orchestrator', 'session-lease.json'), { force: true });
  const hookStateRoots = [path.join(CONSUMER, '.spec', 'orchestrator', '.hook-state.json')];
  const wsRoot = path.join(CONSUMER, '.spec', 'workspaces');
  if (fs.existsSync(wsRoot)) {
    for (const ws of fs.readdirSync(wsRoot)) {
      hookStateRoots.push(path.join(wsRoot, ws, 'orchestrator', '.hook-state.json'));
    }
  }
  for (const stateFile of hookStateRoots) {
    if (!fs.existsSync(stateFile)) continue;
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as Record<string, unknown>;
    let dirty = false;
    for (const key of ['pending_log_reads', 'pending_log_read', 'pending_verification_gate']) {
      if (key in state) { delete state[key]; dirty = true; }
    }
    if (dirty) fs.writeFileSync(stateFile, JSON.stringify(state, null, 2) + NL);
  }
}

// Stage both proof skills into the consumer's .claude/skills/ (they live only
// here and in the fixture, never shipped), rebuild the lane dir clean, copy
// the fixture brief, and generate the source clip plus the two judged outputs
// with the consumer's project ffmpeg. The lane wipe also clears stale
// extracted frames from prior runs.
function stageLane(): void {
  for (const [skillSrc, name] of [[ROLE_SKILL_SRC, ROLE_SKILL], [JUDGE_SKILL_SRC, JUDGE_SKILL]] as const) {
    const skillDest = path.join(CONSUMER, '.claude', 'skills', name);
    fs.rmSync(skillDest, { recursive: true, force: true });
    fs.mkdirSync(skillDest, { recursive: true });
    fs.copyFileSync(path.join(skillSrc, 'SKILL.md'), path.join(skillDest, 'SKILL.md'));
  }
  const laneAbs = path.join(CONSUMER, LANE_REL);
  fs.rmSync(laneAbs, { recursive: true, force: true });
  fs.mkdirSync(path.join(laneAbs, 'role'), { recursive: true });
  fs.copyFileSync(path.join(FIXTURE, 'briefs', 'fixture-brief.md'), path.join(CONSUMER, BRIEF_REL));

  const ffmpeg = path.join(CONSUMER, FFMPEG_REL);
  if (!fs.existsSync(ffmpeg)) fail('consumer ffmpeg-static binary missing after install: ' + ffmpeg);
  const outputs: Record<string, string> = { source: SOURCE_REL, acceptable: OUTPUT_ACCEPTABLE_REL, degraded: OUTPUT_DEGRADED_REL };
  for (const [name, args] of Object.entries(CLIP_COMMANDS)) {
    const run = spawnSync(ffmpeg, [...args, '-y', outputs[name]], { cwd: CONSUMER, encoding: 'utf8' });
    if (run.status !== 0) fail('ffmpeg clip generation failed (' + name + '): ' + run.stderr);
  }
}

// The launcher collects dispatch receipts from the consumer's hook captures;
// clear files from earlier sessions so only this session's records exist.
function clearCaptures(): void {
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  if (!fs.existsSync(captureDir)) return;
  for (const name of fs.readdirSync(captureDir)) {
    fs.rmSync(path.join(captureDir, name), { force: true });
  }
}

interface CapturedSession {
  session: SessionRecord;
  childModels: string[];
}

// Runs one launched session for one case: handoff.json first, then the
// session, session.json, the one-dispatch check, transcript copy, child
// model extraction. Per-case artifact checks happen in the case runners.
async function runSession(rec: string, skill: string, args: string, extraHandoff: Record<string, unknown>): Promise<CapturedSession> {
  const prompt = 'Invoke the Skill tool with skill "' + skill + '" and args "' + args + '". Then stop.';
  writeJson(path.join(rec, 'handoff.json'), {
    $schema: 'video-intake-prompt-v1',
    skill,
    args,
    prompt,
    ...extraHandoff,
  });

  clearCaptures();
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
    for (const [key, value] of Object.entries(saved)) process.env[key] = value;
  }
  writeJson(path.join(rec, 'session.json'), session);

  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== skill) {
    fail('expected exactly one ' + skill + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  copyFileInto(dispatch.child_transcript_path, path.join(rec, 'child-transcript.jsonl'));

  const entries = fs.readFileSync(dispatch.child_transcript_path, 'utf8')
    .split(NL).filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as { type?: string; message?: { model?: string } });
  const childModels = [...new Set(
    entries.filter((e) => e.type === 'assistant' && typeof e.message?.model === 'string')
      .map((e) => e.message?.model as string),
  )];
  return { session, childModels };
}

function metaBase(session: SessionRecord, childModels: string[]): Record<string, unknown> {
  return {
    model: LAUNCH.model,
    effort: LAUNCH.effort,
    child_models: childModels,
    argv: session.argv,
    captured_at: new Date().toISOString(),
    session_id: session.session_id,
    leaf_revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    consumer: CONSUMER,
  };
}

interface RoleUse { use_id?: unknown; role?: unknown }

async function runRoleCase(): Promise<void> {
  const rec = path.join(FIXTURE, 'recordings', 'role-run');
  fs.rmSync(rec, { recursive: true, force: true });
  fs.mkdirSync(rec, { recursive: true });

  const args = BRIEF_REL + ' ' + ROLE_RECORD_REL;
  const { session, childModels } = await runSession(rec, ROLE_SKILL, args, { case: 'role-run', expected_roles: EXPECTED_ROLES });

  const recordAbs = path.join(CONSUMER, ROLE_RECORD_REL);
  if (!fs.existsSync(recordAbs)) fail('child wrote no role-record.json at ' + recordAbs);
  const record = JSON.parse(fs.readFileSync(recordAbs, 'utf8')) as { uses?: RoleUse[] };
  const uses = Array.isArray(record.uses) ? record.uses : [];
  if (uses.length !== Object.keys(EXPECTED_ROLES).length) {
    fail('role-record.json has ' + uses.length + ' uses, expected ' + Object.keys(EXPECTED_ROLES).length + ': ' + JSON.stringify(record));
  }
  const got = new Map<string, string>();
  for (const u of uses) {
    if (typeof u.use_id !== 'string' || typeof u.role !== 'string') fail('role-record.json use entry malformed: ' + JSON.stringify(u));
    if (got.has(u.use_id)) fail('role-record.json repeats use ' + u.use_id);
    got.set(u.use_id, u.role);
  }
  for (const [useId, role] of Object.entries(EXPECTED_ROLES)) {
    if (got.get(useId) !== role) {
      fail('role for ' + useId + ' is ' + got.get(useId) + ', expected ' + role);
    }
  }
  copyFileInto(recordAbs, path.join(rec, 'role-record.json'));

  writeJson(path.join(rec, 'meta.json'), {
    ...metaBase(session, childModels),
    brief: BRIEF_REL,
    brief_sha256: sha256File(path.join(CONSUMER, BRIEF_REL)),
    role_record: ROLE_RECORD_REL,
    expected_roles: EXPECTED_ROLES,
  });
  console.log('record-video-intake: role-run recorded ' + [...got.entries()].map(([id, r]) => id + '=' + r).join(', ') + ' (session ' + session.session_id + ')');
  fs.writeFileSync(path.join(rec, 'README.md'), [
    '# role-run recording',
    '',
    'Real claude -p session running the temporary fork skill',
    'proof-video-role: the child read the committed fixture brief',
    '(briefs/fixture-brief.md, staged at ' + BRIEF_REL + ') and wrote',
    'role-record.json recording each declared use role: use-hero-loop',
    'background (muted decorative loop), use-owner-interview content (spoken',
    'audio carries meaning), use-promo uncertain (brief leaves the role',
    'unresolved). Uncertain keeps the audio-keeping recipe at intake.',
    '',
    '- role-record.json: the child-written role record.',
    '- child-transcript.jsonl: forked skill transcript, verbatim.',
    '- meta.json: model, argv, captured_at, leaf_revision, brief sha.',
    '',
    'Re-record wholesale via scripts/record.ts; never hand-patch.',
    '',
  ].join(NL));
}

interface VerdictFile { verdict?: unknown; reasons?: unknown }
interface JudgmentRecord {
  compared?: { source?: { path?: unknown; sha256?: unknown }; output?: { path?: unknown; sha256?: unknown } };
  method?: unknown;
  frames?: { timestamp?: unknown; source_frame?: unknown; output_frame?: unknown }[];
  verdict?: unknown;
  reasons?: unknown;
}

async function runJudgeCase(name: 'quality-acceptable' | 'quality-degraded', outputRel: string, expected: 'acceptable' | 'unacceptable'): Promise<void> {
  const rec = path.join(FIXTURE, 'recordings', name);
  fs.rmSync(rec, { recursive: true, force: true });
  fs.mkdirSync(rec, { recursive: true });

  const verdictRel = LANE_REL + '/' + name + '/verdict.json';
  const recordRel = LANE_REL + '/' + name + '/judgment-record.json';
  const args = SOURCE_REL + ' ' + outputRel + ' ' + verdictRel + ' ' + recordRel;
  const { session, childModels } = await runSession(rec, JUDGE_SKILL, args, { case: name, expected_verdict: expected });

  const verdictAbs = path.join(CONSUMER, verdictRel);
  if (!fs.existsSync(verdictAbs)) fail('child wrote no verdict.json at ' + verdictAbs);
  const verdict = JSON.parse(fs.readFileSync(verdictAbs, 'utf8')) as VerdictFile;
  if (verdict.verdict !== 'acceptable' && verdict.verdict !== 'unacceptable') {
    fail('verdict.json at ' + verdictAbs + ' has no verdict field: ' + JSON.stringify(verdict));
  }
  if (verdict.verdict !== expected) {
    fail(name + ' judged ' + verdict.verdict + ', expected ' + expected);
  }
  copyFileInto(verdictAbs, path.join(rec, 'verdict.json'));

  const recordAbs = path.join(CONSUMER, recordRel);
  if (!fs.existsSync(recordAbs)) fail('child wrote no judgment-record.json at ' + recordAbs);
  const jr = JSON.parse(fs.readFileSync(recordAbs, 'utf8')) as JudgmentRecord;
  const sourceSha = sha256File(path.join(CONSUMER, SOURCE_REL));
  const outputSha = sha256File(path.join(CONSUMER, outputRel));
  if (jr.compared?.source?.path !== SOURCE_REL || jr.compared.source.sha256 !== sourceSha) {
    fail('judgment-record.json source binding wrong: ' + JSON.stringify(jr.compared?.source));
  }
  if (jr.compared?.output?.path !== outputRel || jr.compared.output.sha256 !== outputSha) {
    fail('judgment-record.json output binding wrong: ' + JSON.stringify(jr.compared?.output));
  }
  if (jr.verdict !== expected || !Array.isArray(jr.reasons) || jr.reasons.length === 0) {
    fail('judgment-record.json verdict/reasons wrong: ' + JSON.stringify({ verdict: jr.verdict, reasons: jr.reasons }));
  }
  const frames = Array.isArray(jr.frames) ? jr.frames : [];
  if (frames.length === 0 || frames.some((f) => typeof f.timestamp !== 'number' || typeof f.source_frame !== 'string' || typeof f.output_frame !== 'string')) {
    fail('judgment-record.json frames missing or malformed: ' + JSON.stringify(jr.frames));
  }
  if (typeof jr.method !== 'string' || jr.method === '') fail('judgment-record.json method missing');
  copyFileInto(recordAbs, path.join(rec, 'judgment-record.json'));

  writeJson(path.join(rec, 'meta.json'), {
    ...metaBase(session, childModels),
    source: SOURCE_REL,
    source_sha256: sourceSha,
    output: outputRel,
    output_sha256: outputSha,
    clip_command: ['ffmpeg', ...(name === 'quality-acceptable' ? CLIP_COMMANDS.acceptable : CLIP_COMMANDS.degraded), outputRel],
    expected_verdict: expected,
  });
  console.log('record-video-intake: ' + name + ' judged ' + verdict.verdict + ' (session ' + session.session_id + ')');
  fs.writeFileSync(path.join(rec, 'README.md'), [
    '# ' + name + ' judgment recording',
    '',
    'Real claude -p session running the temporary fork skill',
    'proof-video-judge: the child hashed the source clip and the judged',
    'output, extracted frames at fixed timestamps with the consumer',
    'project ffmpeg (' + FFMPEG_REL + '), compared them, and wrote',
    'verdict.json (' + expected + ') plus a binding judgment-record.json.',
    '',
    '- judgment-record.json: source/output path+sha256 binding, method,',
    '  compared frame list, verdict and reasons.',
    '- child-transcript.jsonl: forked skill transcript, verbatim.',
    '- meta.json: model, argv, captured_at, leaf_revision, clip command,',
    '  source/output sha256.',
    '',
    'The mp4 bytes are generated at record time and never committed;',
    'bindings are by sha256. Re-record wholesale via scripts/record.ts.',
    '',
  ].join(NL));
}

async function main(): Promise<void> {
  syncConsumer();
  stageLane();
  await runRoleCase();
  // Child sessions are slow; run them serially, never in parallel.
  await runJudgeCase('quality-acceptable', OUTPUT_ACCEPTABLE_REL, 'acceptable');
  await runJudgeCase('quality-degraded', OUTPUT_DEGRADED_REL, 'unacceptable');
}

await main();
