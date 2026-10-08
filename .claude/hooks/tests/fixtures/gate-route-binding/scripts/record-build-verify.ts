#!/usr/bin/env bun
/**
 * gate-route-binding build-verify recording driver (U4, criterion 4/11).
 *
 * Captures one real 'claude -p' session: the parent invokes dev-build-astro
 * with a route: 'build-verify' handoff; the forked child runs
 * phases/build-verify (production build) and phases/post-build-gate (reads
 * verification-gates.json and runs the enabled route-bound gates in order),
 * then the posttool-skill hook replays the same bound list.
 *
 * Usage:
 *   bun .claude/hooks/tests/fixtures/gate-route-binding/scripts/record-build-verify.ts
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
// Lane-dedicated copy of the trusted proof-34b consumer: the shared
// consumer is evicted mid-run by concurrent proof lanes, so this lane records
// against its own trusted copy (copied wholesale, then trust re-accepted).
const CONSUMER = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer-u4';
const FIXTURE = path.join(ROOT, '.claude/hooks/tests/fixtures/gate-route-binding');
const REC = path.join(FIXTURE, 'recordings', 'build-verify');
const PROJECT_SRC = path.join(ROOT, '.claude/skills/dev-build-astro/test/mpa-navigation');
// Consumer-root lane dir, NOT .temp: concurrent proof lanes wipe foreign
// .temp/* subdirs mid-run; a root-level sibling survives them.
const LANE_REL = 'gate-route-binding.lane';
const PROJECT_REL = LANE_REL + '/project';
const HANDOFF_REL = LANE_REL + '/handoff.json';
const PROJECT = path.join(CONSUMER, PROJECT_REL);
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'medium', skipPermissions: false } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

function fail(msg: string): never {
  console.error('record-build-verify: ' + msg);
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
// recorded run sees this worktree's skill docs and hooks, not the live
// checkout's. settings.json is consumer-owned; never overwrite it.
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
  // Clear stale orchestration residue left by earlier proof lanes: the
  // session lease plus pending-log / pending-gate entries in every
  // workspace-scoped hook state file would block or misread this launch.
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
  // Older sessions' hook captures would be misattributed by the launcher's
  // capture collection; clear them so only this session's files exist.
  const captureDir = path.join(CONSUMER, '.temp', 'hook-capture');
  if (fs.existsSync(captureDir)) {
    for (const name of fs.readdirSync(captureDir)) {
      fs.rmSync(path.join(captureDir, name), { force: true });
    }
  }
}

// Stage the mpa-navigation fixture project inside the consumer and produce
// one real build so dist-mpa/, .build-origin.json and .build-published.json
// exist before the dispatch opens.
function stageProject(): void {
  fs.mkdirSync(PROJECT, { recursive: true });
  const rsync = spawnSync(
    'rsync',
    ['-a', '--delete',
      '--exclude', 'node_modules', '--exclude', 'dist-mpa', '--exclude', 'dist',
      '--exclude', '.env', '--exclude', '.build-published.json', '--exclude', '.page-map.json',
      PROJECT_SRC + '/', PROJECT + '/'],
    { encoding: 'utf8' },
  );
  if (rsync.status !== 0) fail('rsync fixture project failed: ' + rsync.stderr);
  const install = spawnSync('bun', ['install'], { cwd: PROJECT, encoding: 'utf8' });
  if (install.status !== 0) fail('fixture bun install failed: ' + install.stderr);
  fs.writeFileSync(path.join(PROJECT, '.env'), 'SITE=https://mpa-navigation.fixture\n');
  const build = spawnSync('bun', ['run', 'build'], { cwd: PROJECT, encoding: 'utf8' });
  if (build.status !== 0) fail('fixture build failed: ' + build.stdout + build.stderr);
  const published = path.join(PROJECT, '.build-published.json');
  if (!fs.existsSync(published)) fail('build produced no .build-published.json');
}

// .indexability-intent.json is a page-assembly-finalize output (Step 10):
// one entry per stamped nonindexable archetype route, 404 excluded. Seed it
// for the fixture's noindex pages so the archetype-intent gate runs green.
function writeIndexabilityIntent(): void {
  writeJson(path.join(PROJECT, '.indexability-intent.json'), {
    schemaVersion: 1,
    routes: [
      { route: '/thank-you', reason: 'nonindexable-archetype:thank-you' },
      { route: '/form-error', reason: 'nonindexable-archetype:form-error' },
    ],
  });
}

// .page-map.json mirrors verify-page-map.js routeFromFile: dist-mpa routes
// index.html -> '/', x/index.html -> '/x/', x.html -> '/x.html'.
function writePageMap(): void {
  const dist = path.join(PROJECT, 'dist-mpa');
  const htmlFiles: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  };
  walk(dist);
  const routeFromFile = (file: string): string => {
    const rel = path.relative(dist, file).split(path.sep).join('/');
    if (rel === 'index.html') return '/';
    if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
    return '/' + rel;
  };
  const map = htmlFiles.map((file) => ({
    route: routeFromFile(file),
    data_file: null,
    template: null,
    sources: [] as string[],
  }));
  writeJson(path.join(PROJECT, '.page-map.json'), map);
  console.log('page-map routes: ' + map.map((e) => e.route).join(', '));
}

interface TranscriptToolUse { name?: string; input?: { command?: string } }
interface TranscriptEntryShape {
  type?: string;
  agentId?: string;
  sessionId?: string;
  message?: { model?: string; content?: TranscriptToolUse[] };
}

function transcriptEntries(transcriptAbs: string): TranscriptEntryShape[] {
  return fs.readFileSync(transcriptAbs, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntryShape);
}

// Ordered verify-* script invocations with resolved argv, derived from Bash
// tool_use commands in the child transcript (commands.json is metadata; the
// replay test re-derives the same list from the transcript).
function extractVerifyCommands(entries: TranscriptEntryShape[]): { command: string; script: string; argv: string[] }[] {
  // Invocation shape: 'bun' or 'node' followed by a verify-* script path —
  // grep/read mentions of a script path are not invocations. The path may
  // arrive via a shell variable ($S/verify-404.js), so match any verify-*
  // basename after the runner and normalize to scripts/<basename> for
  // comparison with the gate list.
  const pattern = /(?:^|[\s;&|"'\x60]|\$\()(?:bun|bunx|node)\s+(\S*?(verify-[\w.-]+\.(?:js|ts)))/g;
  const rows: { command: string; script: string; argv: string[] }[] = [];
  for (const entry of entries) {
    if (entry.type !== 'assistant') continue;
    for (const part of entry.message?.content ?? []) {
      if (part.name !== 'Bash') continue;
      const command = part.input?.command ?? '';
      for (const match of command.matchAll(pattern)) {
        const script = 'scripts/' + match[2];
        // Argv tail stops at the first shell separator or redirection so
        // pipes (| tail) and redirects (2>&1, > out) never enter argv.
        const tail = (command.slice(match.index + match[0].length).split(/[\n;&|]/)[0] ?? '')
          .replace(/\s+\d*>>?&?\S*/g, '');
        rows.push({ command, script, argv: [match[1], ...tail.trim().split(/\s+/).filter(Boolean)] });
      }
    }
  }
  return rows;
}

// The recorded skill child must run the required stage model. The real
// dev-build-astro frontmatter pins claude-opus-5-5, so the trusted consumer's
// copy is overridden post-sync — the launcher's --model flag selects the
// parent only. Idempotent; asserted by the replay test against meta.json.
const CHILD_MODEL = 'claude-sonnet-5-5';
function pinChildModel(): void {
  const skillMd = path.join(CONSUMER, '.claude', 'skills', 'dev-build-astro', 'SKILL.md');
  const text = fs.readFileSync(skillMd, 'utf8');
  const pinned = text.replace(/^model: .+$/m, 'model: ' + CHILD_MODEL);
  if (pinned === text) fail('consumer SKILL.md has no model: frontmatter line to override');
  fs.writeFileSync(skillMd, pinned);
}

async function main(): Promise<void> {
  syncConsumer();
  pinChildModel();
  stageProject();
  writePageMap();
  writeIndexabilityIntent();

  fs.rmSync(REC, { recursive: true, force: true });
  fs.mkdirSync(REC, { recursive: true });

  // Handoff paths stay consumer-relative: resolveRepoPath treats absolute
  // args as repo-rooted and schema validation requires repo-relative paths.
  // output_path is a required skill input (workspace-artifact-root under the
  // copied consumer's active 'trace' workspace); project_path stays the real
  // build root.
  const handoff = {
    $schema: 'handoff-v1',
    id: 'gate-route-binding-build-verify',
    mode: 'direct',
    skill: 'dev-build-astro',
    route: 'build-verify',
    inputs: {
      output_path: 'trace/gate-route-binding-mpa',
      project_name: 'gate-route-binding-mpa',
      project_path: PROJECT_REL,
      composition_maps_path: PROJECT_REL + '/composition-maps',
      component_library_path: PROJECT_REL + '/component-library',
      analytics_config_path: PROJECT_REL + '/analytics-config.yaml',
    },
    verified_inputs: ['output_path', 'project_path', 'composition_maps_path', 'component_library_path', 'analytics_config_path'],
    outputs: {
      // Dated filename: the Write hook enforces [YYYY-MM-DD]-[task].md in
      // .spec log lanes; the date resolves at record time like a real dispatch.
      // Rooted at the consumer's .spec (not the lane project): the schema
      // requires /.spec/ or /.temp/ targets, and .temp lanes get wiped by
      // concurrent proof runs.
      log_path: '.spec/testing/logs/dev-build-astro/' + new Date().toISOString().slice(0, 10) + '-build-verify.md',
    },
    user_confirmation: { proceed: true },
  };
  writeJson(path.join(CONSUMER, HANDOFF_REL), handoff);
  writeJson(path.join(REC, 'handoff.json'), handoff);

  // Skill args must resolve through resolveRepoPath: absolute paths are
  // treated as repo-rooted, so the arg stays consumer-relative.
  const prompt = 'Invoke the Skill tool with skill "dev-build-astro" and args "' + HANDOFF_REL + '". Then stop.';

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
  writeJson(path.join(REC, 'session.json'), session);

  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== 'dev-build-astro') {
    fail('expected exactly one dev-build-astro dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];
  const entries = transcriptEntries(dispatch.child_transcript_path);
  copyFileInto(dispatch.child_transcript_path, path.join(REC, 'child-transcript.jsonl'));

  // The write hooks enforce a dated log filename, so the child may write
  // <YYYY-MM-DD>-build-verify.md beside the declared name; take either.
  const logDir = path.join(CONSUMER, '.spec/testing/logs/dev-build-astro');
  const logCandidates = fs.existsSync(logDir)
    ? fs.readdirSync(logDir).filter((name) => name.endsWith('.md')).sort()
    : [];
  const logPath = logCandidates.length > 0 ? path.join(logDir, logCandidates[0]) : null;
  if (logPath !== null) {
    copyFileInto(logPath, path.join(REC, 'worker.log.md'));
  } else {
    console.error('record-build-verify: no worker log under ' + logDir);
  }

  // Hook state is workspace-scoped; scan both the root and workspace lanes.
  const hookStatePaths = [path.join(CONSUMER, '.spec', 'orchestrator', '.hook-state.json')];
  const wsDir = path.join(CONSUMER, '.spec', 'workspaces');
  if (fs.existsSync(wsDir)) {
    for (const ws of fs.readdirSync(wsDir)) {
      hookStatePaths.push(path.join(wsDir, ws, 'orchestrator', '.hook-state.json'));
    }
  }
  for (const hookStatePath of hookStatePaths) {
    if (!fs.existsSync(hookStatePath)) continue;
    const state = JSON.parse(fs.readFileSync(hookStatePath, 'utf8')) as { pending_verification_gate?: { gateId?: string; output?: string } };
    const pending = state.pending_verification_gate;
    if (pending && typeof pending.output === 'string' && pending.output !== '') {
      fs.writeFileSync(
        path.join(REC, 'gate-output.txt'),
        'pending_verification_gate ' + String(pending.gateId ?? 'unknown') + ':\n' + pending.output + '\n',
      );
      console.error('record-build-verify: pending gate recorded in gate-output.txt');
    }
  }

  const commands = extractVerifyCommands(entries);
  writeJson(path.join(REC, 'commands.json'), commands);

  const childModels = [...new Set(
    entries.filter((e) => e.type === 'assistant' && typeof e.message?.model === 'string')
      .map((e) => e.message?.model as string),
  )];
  writeJson(path.join(REC, 'meta.json'), {
    model: LAUNCH.model,
    child_models: childModels,
    argv: session.argv,
    captured_at: new Date().toISOString(),
    session_id: session.session_id,
    leaf_revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    consumer: CONSUMER,
    project_path: PROJECT,
    handoff_args: HANDOFF_REL,
    worker_log: logPath !== null ? 'worker.log.md' : null,
  });
  console.log('record-build-verify: captured session ' + session.session_id + ' with ' + commands.length + ' verify invocations');
}

await main();
