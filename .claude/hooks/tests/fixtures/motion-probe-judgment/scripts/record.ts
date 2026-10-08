#!/usr/bin/env bun
/**
 * motion-probe-judgment recording driver (U3, criterion 10).
 *
 * Captures two real 'claude -p' sessions against the lane-dedicated trusted
 * consumer .temp/proof-34b/consumer-motion-judge. Each session stages one
 * real fixture page plus its committed probe map, then dispatches the
 * temporary probe skill proof-motion-judge (staged into the consumer's
 * .claude/skills/ only). The forked child reads the shipped
 * rendered-variant-review probe/judge instructions, runs the product probe
 * over the staged page, verifies artifact binding, and judges:
 *   recordings/acceptable/   - every required item reachable -> acceptable
 *   recordings/unacceptable/ - pricing-table never reachable -> unacceptable
 * The child-generated probe record is copied back into each recording as
 * probe-record.json, so page bytes, probe evidence, and verdict stay bound.
 * Pattern copied from ../gate-route-binding/scripts/record-build-verify.ts.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/motion-probe-judgment/scripts/record.ts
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
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-motion-judge';
const FIXTURE = path.join(ROOT, '.claude/hooks/tests/fixtures/motion-probe-judgment');
const SKILL_SRC = path.join(FIXTURE, 'skill', 'proof-motion-judge');
const SKILL_NAME = 'proof-motion-judge';
// Consumer-root lane dir, NOT .temp: concurrent proof lanes wipe foreign
// .temp/* subdirs mid-run; a root-level sibling survives them.
const LANE_REL = 'motion-judge.lane';
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

interface Case { name: 'acceptable' | 'unacceptable'; page: string; map: string; verdict: 'acceptable' | 'unacceptable' }
const CASES: Case[] = [
  { name: 'acceptable', page: 'acceptable.html', map: 'acceptable-map.json', verdict: 'acceptable' },
  { name: 'unacceptable', page: 'unacceptable.html', map: 'unacceptable-map.json', verdict: 'unacceptable' },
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

// Stage the probe skill and the real fixture pages plus their committed
// probe maps into the consumer lane. The skill lives only here and in the
// fixture; it is never shipped under the repo's .claude/skills/. Probe
// records are generated inside the lane by the judging child, never staged.
function stageLane(): void {
  const skillDest = path.join(CONSUMER, '.claude', 'skills', SKILL_NAME);
  fs.rmSync(skillDest, { recursive: true, force: true });
  fs.mkdirSync(skillDest, { recursive: true });
  fs.copyFileSync(path.join(SKILL_SRC, 'SKILL.md'), path.join(skillDest, 'SKILL.md'));
  for (const c of CASES) {
    const dir = path.join(CONSUMER, LANE_REL, c.name);
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(FIXTURE, 'pages', c.page), path.join(dir, c.page));
    fs.copyFileSync(path.join(FIXTURE, 'maps', c.map), path.join(dir, c.map));
    fs.rmSync(path.join(dir, 'record.json'), { force: true });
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
  const pageRel = LANE_REL + '/' + c.name + '/' + c.page;
  const mapRel = LANE_REL + '/' + c.name + '/' + c.map;
  const recordRel = LANE_REL + '/' + c.name + '/record.json';
  const verdictRel = LANE_REL + '/' + c.name + '/verdict.json';
  const args = pageRel + ' ' + mapRel + ' ' + recordRel + ' ' + verdictRel;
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

  const laneRecord = path.join(CONSUMER, recordRel);
  if (!fs.existsSync(laneRecord)) fail('child ran no probe: missing ' + laneRecord);
  copyFileInto(laneRecord, path.join(rec, 'probe-record.json'));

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
    page: pageRel,
    map: mapRel,
    page_sha256: createHash('sha256').update(fs.readFileSync(path.join(CONSUMER, pageRel))).digest('hex'),
    record: recordRel,
    expected_verdict: c.verdict,
  });
  console.log('record-motion-judge: ' + c.name + ' judged ' + verdict.verdict + ' (session ' + session.session_id + ')');
  fs.writeFileSync(path.join(rec, 'README.md'),
    '# ' + c.name + ' judgment recording\n\n' +
    'Real `claude -p` session judging the committed page `pages/' + c.page + '`\n' +
    'under the shipped rendered-variant-review probe/judge instructions. The\n' +
    'child ran the product probe over the staged page+map, verified artifact\n' +
    'binding, and wrote `verdict.json` (' + c.verdict + ').\n\n' +
    '- `probe-record.json`: the child-generated motion-probe-v1 record.\n' +
    '- `child-transcript.jsonl`: forked skill transcript, verbatim.\n' +
    '- `meta.json`: model, argv, captured_at, leaf_revision, page sha.\n\n' +
    'Re-record wholesale via `scripts/record.ts`; never hand-patch.\n');
}

async function main(): Promise<void> {
  syncConsumer();
  stageLane();
  for (const c of CASES) await runCase(c);
}

await main();
