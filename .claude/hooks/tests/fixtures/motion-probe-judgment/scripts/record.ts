#!/usr/bin/env bun
/**
 * motion-probe-judgment recording driver (U3, criterion 10).
 *
 * Captures two real 'claude -p' sessions against the lane-dedicated trusted
 * consumer .temp/proof-34b/consumer-motion-judge. Each session dispatches the
 * temporary probe skill proof-motion-judge (staged into the consumer's
 * .claude/skills/ only) on one fixture motion-probe-v1 record:
 *   recordings/acceptable/   - every required item reachable -> acceptable
 *   recordings/unacceptable/ - pricing-table never reachable -> unacceptable
 * The forked child reads the record, writes verdict.json, replies the verdict
 * word. Pattern copied from ../gate-route-binding/scripts/record-build-verify.ts.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts
 */
import { execFileSync, spawnSync } from 'node:child_process';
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
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-motion-judge';
const FIXTURE = path.join(ROOT, '.claude/hooks/tests/fixtures/motion-probe-judgment');
const SKILL_SRC = path.join(FIXTURE, 'skill', 'proof-motion-judge');
const SKILL_NAME = 'proof-motion-judge';
// Consumer-root lane dir, NOT .temp: concurrent proof lanes wipe foreign
// .temp/* subdirs mid-run; a root-level sibling survives them.
const LANE_REL = 'motion-judge.lane';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

interface Case { name: 'acceptable' | 'unacceptable'; record: string; verdict: 'acceptable' | 'unacceptable' }
const CASES: Case[] = [
  { name: 'acceptable', record: 'acceptable-record.json', verdict: 'acceptable' },
  { name: 'unacceptable', record: 'unacceptable-record.json', verdict: 'unacceptable' },
];

function fail(msg: string): never {
  console.error('record-motion-judge: ' + msg);
  process.exit(1);
}

function writeJson(abs: string, v: unknown): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, JSON.stringify(v, null, 2) + '\n');
}

function copyFileInto(src: string, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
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
    if (dirty) fs.writeFileSync(stateFile, JSON.stringify(state, null, 2) + '\n');
  }
}

// Stage the probe skill and the fixture records into the consumer lane. The
// skill lives only here and in the fixture; it is never shipped under the
// repo's .claude/skills/.
function stageLane(): void {
  const skillDest = path.join(CONSUMER, '.claude', 'skills', SKILL_NAME);
  fs.rmSync(skillDest, { recursive: true, force: true });
  fs.mkdirSync(skillDest, { recursive: true });
  fs.copyFileSync(path.join(SKILL_SRC, 'SKILL.md'), path.join(skillDest, 'SKILL.md'));
  for (const c of CASES) {
    const dir = path.join(CONSUMER, LANE_REL, c.name);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(FIXTURE, 'records', c.record), path.join(dir, 'record.json'));
    fs.rmSync(path.join(dir, 'verdict.json'), { force: true });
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

interface VerdictFile { verdict?: unknown; reasons?: unknown }

function readVerdict(abs: string): VerdictFile {
  if (!fs.existsSync(abs)) fail('child wrote no verdict.json at ' + abs);
  const v = JSON.parse(fs.readFileSync(abs, 'utf8')) as VerdictFile;
  if (v.verdict !== 'acceptable' && v.verdict !== 'unacceptable') {
    fail('verdict.json at ' + abs + ' has no verdict field: ' + JSON.stringify(v));
  }
  return v;
}

async function runCase(c: Case): Promise<void> {
  const rec = path.join(FIXTURE, 'recordings', c.name);
  fs.rmSync(rec, { recursive: true, force: true });
  fs.mkdirSync(rec, { recursive: true });

  // Skill args are consumer-relative: the forked child resolves them against
  // the consumer root.
  const recordRel = LANE_REL + '/' + c.name + '/record.json';
  const verdictRel = LANE_REL + '/' + c.name + '/verdict.json';
  const args = recordRel + ' ' + verdictRel;
  const prompt = 'Invoke the Skill tool with skill "' + SKILL_NAME + '" and args "' + args + '". Then stop.';
  writeJson(path.join(rec, 'handoff.json'), {
    $schema: 'motion-judge-prompt-v1',
    case: c.name,
    expected_verdict: c.verdict,
    skill: SKILL_NAME,
    args,
    prompt,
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

  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SKILL_NAME) {
    fail('expected exactly one ' + SKILL_NAME + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  copyFileInto(dispatch.child_transcript_path, path.join(rec, 'child-transcript.jsonl'));

  const verdict = readVerdict(path.join(CONSUMER, verdictRel));
  if (verdict.verdict !== c.verdict) {
    fail(c.name + ' case judged ' + verdict.verdict + ', expected ' + c.verdict);
  }
  writeJson(path.join(rec, 'verdict.json'), verdict);

  const entries = fs.readFileSync(dispatch.child_transcript_path, 'utf8')
    .split('\n').filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as { type?: string; message?: { model?: string } });
  const childModels = [...new Set(
    entries.filter((e) => e.type === 'assistant' && typeof e.message?.model === 'string')
      .map((e) => e.message?.model as string),
  )];
  writeJson(path.join(rec, 'meta.json'), {
    model: LAUNCH.model,
    effort: LAUNCH.effort,
    child_models: childModels,
    argv: session.argv,
    captured_at: new Date().toISOString(),
    session_id: session.session_id,
    leaf_revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    consumer: CONSUMER,
    record: recordRel,
    expected_verdict: c.verdict,
  });
  console.log('record-motion-judge: ' + c.name + ' judged ' + verdict.verdict + ' (session ' + session.session_id + ')');
}

async function main(): Promise<void> {
  syncConsumer();
  stageLane();
  for (const c of CASES) await runCase(c);
}

await main();
