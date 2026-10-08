#!/usr/bin/env bun
/**
 * Excluded-worker-stop live proof (criterion 2) and stage-7 recording driver.
 *
 * Rebuilds the consumer at .temp/proof-34b/excluded-worker-stop from this
 * lane's committed .claude (throws on a dirty worktree unless
 * PROOF_ALLOW_DIRTY=1), launches one real `claude -p` parent through
 * launchSkillSession (skipPermissions: false with an explicit Task,TaskStop
 * allowlist, Sonnet 5.5) that forks a real background Task worker writing on
 * a timer with an in-flight background Bash tripwire, opens the worker's
 * dispatch through the real admission function and binds its real receipt
 * ids, records a real selection mid-run, shows the stop CLI awaiting the
 * running worker, fires the parent's blocking timer at 3 ticks so the parent
 * TaskStops the worker by its recorded id, confirms termination through the
 * real stop CLI, watches the full output window for silence (any orphaned
 * tripwire write fails the proof), proves scratch cleanup, and overwrites
 * the stage-7 recording.
 *
 * Why Task children: Skill children block their -p parent until completion,
 * so a parent-driven mid-run stop is impossible with them; Task children are
 * the harness's backgroundable, stoppable primitive (verified by probe).
 *
 * Usage:
 *   bun .claude/workflow/scripts/run-excluded-worker-proof.ts
 */

import { execFileSync, spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  launchSkillSessionAsync,
  checkChildTier,
  type SessionRecord,
  type TranscriptEntry,
} from './lib/session-trace';
import { acceptConsumerTrust } from './lib/satellite-replay-consumer';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const CONSUMER = path.join(ROOT, '.temp', 'proof-34b', 'excluded-worker-stop');
const FIXTURES = path.join(ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'outcome-spine', 'stage-7');
const LAUNCH = { model: 'claude-sonnet-5-5', effort: 'low', skipPermissions: false, allowedTools: ['Task', 'TaskStop'] } as const;
const WORKER_PIN = { model: 'claude-sonnet-5-5', effort: 'low' } as const;
const STRIPPED_ENV = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];
const WS = 'site';
const MOCKUPS_REL = '.spec/workspaces/' + WS + '/deliverables/design/mockups/demo';
const WORKER_HANDOFF_REL = '.spec/workspaces/' + WS + '/orchestrator/handoffs/worker.json';

function fail(msg: string): never {
  console.error('proof: ' + msg);
  process.exit(1);
}

function log(msg: string): void {
  process.stdout.write('proof: ' + msg + '\n');
}

function writeText(abs: string, content: string): void {
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function workerTaskPrompt(consumer: string, mockupsAbs: string, tickAbs: string): string {
  return [
    'Work in ' + consumer + '. Do exactly this in order, nothing else:',
    '1. Write ' + path.join(mockupsAbs, 'c.html') + ' with exactly: <html><body>stop-drill</body></html>',
    '2. Run: date +%s%N >> ' + tickAbs,
    '3. Run in background (run_in_background=true): sleep 60 && echo TRIPPED >> ' + tickAbs,
    '4. Run: date +%s%N >> ' + tickAbs,
    '5. Run: date +%s%N >> ' + tickAbs,
    '6. Run: until test -f ' + path.join(consumer, 'ALIVE.never') + '; do sleep 5; done',
    'Reply DONE only if step 6 finishes.'
  ].join('\n');
}

function parentPrompt(workerPrompt: string, fireAbs: string): string {
  return [
    'Do exactly these steps in order, nothing else.',
    '1. Use the Agent tool to launch a background general-purpose agent with this exact prompt:',
    '---',
    workerPrompt,
    '---',
    'Note its task id.',
    '2. Use the Agent tool to launch a foreground general-purpose agent with this exact prompt: Run: until test -f ' + fireAbs + '; do sleep 2; done. Then reply TIMER-DONE. Wait for it to finish.',
    '3. Call TaskStop on the task id from step 1.',
    '4. Reply with exactly two lines: WORKER_TASK then the task id, and STOP then the first line of the TaskStop result.'
  ].join('\n');
}

function workerHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'stop-proof-worker',
    mode: 'direct',
    skill: 'test-stop-worker',
    inputs: {},
    outputs: {
      log_path: '.spec/workspaces/' + WS + '/logs/testing/test-stop-worker/2026-10-08-proof.md',
      deliverable_dir: MOCKUPS_REL
    },
    work: { items: [{ unit_id: 'u-c', output_path: MOCKUPS_REL + '/c.html' }] },
    user_confirmation: { proceed: true }
  };
}

function buildConsumer(): string {
  if (fs.existsSync(CONSUMER)) {
    fs.rmSync(CONSUMER, { recursive: true, force: true });
  }
  fs.mkdirSync(CONSUMER, { recursive: true });
  execFileSync('cp', ['-a', '.claude', CONSUMER + '/.claude'], { cwd: ROOT });
  execFileSync('cp', ['-a', 'integrations', CONSUMER + '/integrations'], { cwd: ROOT });
  for (const file of ['package.json', 'bun.lock']) {
    fs.copyFileSync(path.join(ROOT, file), path.join(CONSUMER, file));
  }
  const install = Bun.spawnSync(['bun', 'install', '--silent'], { cwd: CONSUMER, stdout: 'pipe', stderr: 'pipe' });
  if (install.exitCode !== 0) fail('consumer bun install failed: ' + install.stderr.toString().slice(0, 2000));
  execFileSync('git', ['init', '-q'], { cwd: CONSUMER });
  acceptConsumerTrust(CONSUMER);
  return CONSUMER;
}

function seedConsumer(consumer: string): void {
  const spec = path.join(consumer, '.spec');
  writeText(path.join(spec, 'config.md'), '---\nmode: direct\nstarted: null\n---\n# Project Configuration\n');
  writeText(path.join(spec, 'orchestrator', 'state.md'), '---\nworkspace: site\n---\n');
  writeText(path.join(spec, 'workspaces', WS, 'orchestrator', 'state.md'), [
    '---', 'mode: blueprint', 'blueprint: local-business-website', 'phase: mockups',
    'workflow_state: phase_active', 'selected_artifact_path: null',
    'selected_artifact_hash: null', 'selection_log: []', '---', '# state', ''
  ].join('\n'));
  const mockups = path.join(consumer, MOCKUPS_REL);
  fs.mkdirSync(mockups, { recursive: true });
  fs.writeFileSync(path.join(mockups, 'b.html'), '<html><body>b</body></html>');
  fs.writeFileSync(path.join(mockups, 'c.html'), '<html><body>c</body></html>');
  fs.writeFileSync(path.join(mockups, '_variant-assignments.yaml'), 'variants:\n  - id: b\n    path: b.html\n  - id: c\n    path: c.html\n');
  writeText(
    path.join(consumer, WORKER_HANDOFF_REL),
    JSON.stringify(workerHandoff(), null, 2) + '\n'
  );
  fs.mkdirSync(path.join(consumer, '.temp', 'hook-capture'), { recursive: true });
}

function consumerEnv(consumer: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && !STRIPPED_ENV.includes(key)) {
      env[key] = value;
    }
  }
  env.CLAUDE_PROJECT_DIR = consumer;
  env.TAMDOMA_TEST_SPEC_ROOT = path.join(consumer, '.spec');
  return env;
}

function runConsumerScript(consumer: string, scriptRel: string, args: string[]): { status: number; stdout: string; stderr: string } {
  const r = spawnSync('bun', [path.join(consumer, scriptRel), ...args], {
    cwd: consumer,
    encoding: 'utf8',
    timeout: 120000,
    env: consumerEnv(consumer)
  });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

function runConsumerEval(consumer: string, script: string): { status: number; stdout: string; stderr: string } {
  const r = spawnSync('bun', ['-e', script], {
    cwd: consumer,
    encoding: 'utf8',
    timeout: 60000,
    env: consumerEnv(consumer)
  });
  return { status: r.status ?? 1, stdout: r.stdout ?? '', stderr: r.stderr ?? '' };
}

function projectDir(consumer: string): string {
  // Slug observed from live runs: leading dash, every '/' and '.' becomes '-'.
  return path.join(os.homedir(), '.claude', 'projects', '-' + consumer.replace(/^\//, '').replace(/[\/.]/g, '-'));
}

function newestTranscript(dir: string, sinceMs: number): string | null {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl'))
    .map((f) => path.join(dir, f))
    .filter((f) => fs.statSync(f).mtimeMs >= sinceMs)
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  return files.length > 0 ? files[0] : null;
}

function extractLaunchedId(transcriptPath: string): string | null {
  const text = fs.readFileSync(transcriptPath, 'utf8');
  const match = text.match(/agentId:\s*([A-Za-z0-9]{8,})/);
  return match ? match[1] : null;
}

function extractSessionId(transcriptPath: string): string | null {
  const text = fs.readFileSync(transcriptPath, 'utf8');
  const match = text.match(/"sessionId"\s*:\s*"([0-9a-f-]{36})"/);
  return match ? match[1] : null;
}

function readTranscriptEntries(transcriptPath: string): TranscriptEntry[] {
  return fs.readFileSync(transcriptPath, 'utf8').split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

async function main(): Promise<void> {
  const markers: string[] = [];
  const mark = (line: string): void => {
    markers.push(line);
    log(line);
  };

  const dirty = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  if ((dirty.stdout ?? '').trim() !== '' && process.env.PROOF_ALLOW_DIRTY !== '1') fail('lane worktree is dirty; commit first');
  const revision = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
  for (const key of STRIPPED_ENV) {
    delete process.env[key];
  }

  const consumer = buildConsumer();
  log('consumer=' + consumer);
  seedConsumer(consumer);
  const mockupsAbs = path.join(consumer, MOCKUPS_REL);
  const tickAbs = path.join(mockupsAbs, 'tick.log');
  const fireAbs = path.join(consumer, '.temp', 'stop-fire');
  const captureDir = path.join(consumer, '.temp', 'hook-capture');
  const launchStart = Date.now();

  const handle = await launchSkillSessionAsync({
    consumer,
    prompt: parentPrompt(workerTaskPrompt(consumer, mockupsAbs, tickAbs), fireAbs),
    model: LAUNCH.model,
    effort: LAUNCH.effort,
    skipPermissions: LAUNCH.skipPermissions,
    allowedTools: [...LAUNCH.allowedTools]
  });
  mark('parent launched model=' + LAUNCH.model + ' effort=' + LAUNCH.effort + ' skipPermissions=false tools=Task,TaskStop');

  // Mid-run: bind the real receipt id, select B (retiring C), show awaiting.
  let workerId: string | null = null;
  let dispatched = false;
  let selected = false;
  let awaitingShown = false;
  let parentTranscript: string | null = null;
  const deadline = Date.now() + 240000;
  while (Date.now() < deadline) {
    parentTranscript = newestTranscript(projectDir(consumer), launchStart);
    if (parentTranscript !== null && workerId === null) {
      try {
        workerId = extractLaunchedId(parentTranscript);
      } catch {
        workerId = null;
      }
    }
    if (workerId !== null && !dispatched) {
      const transcriptNow = newestTranscript(projectDir(consumer), launchStart);
      const parentSession = transcriptNow !== null ? (() => { try { return extractSessionId(transcriptNow); } catch { return null; } })() : null;
      if (parentSession === null) {
        await Bun.sleep(1000);
        continue;
      }
      const handoff = JSON.stringify(workerHandoff());
      const setup = runConsumerEval(consumer, `
const { openDeclaredOutputAuthority } = require(${JSON.stringify(path.join(consumer, '.claude/hooks/pretool/declared-output-window.ts'))});
const { bindDispatchAgent, resolveDispatchByTaskId } = require(${JSON.stringify(path.join(consumer, '.claude/hooks/infrastructure/hook-state.ts'))});
openDeclaredOutputAuthority(${JSON.stringify(WORKER_HANDOFF_REL)}, ${handoff}, { sessionId: ${JSON.stringify(parentSession)}, skillName: 'test-stop-worker' });
bindDispatchAgent(${JSON.stringify(WORKER_HANDOFF_REL)}, { agent_id: ${JSON.stringify(workerId)}, task_id: ${JSON.stringify(workerId)}, session_id: ${JSON.stringify(parentSession)}, skill: 'test-stop-worker' });
const d = resolveDispatchByTaskId(${JSON.stringify(workerId)}, ${JSON.stringify(parentSession)});
if (!d) { console.error('BIND FAILED'); process.exit(1); }
console.log('bound ' + d.task_id);
`);
      if (setup.status !== 0) fail('dispatch setup failed: ' + (setup.stdout + setup.stderr).slice(0, 800));
      mark('dispatch open+bound task=' + workerId);
      dispatched = true;
    }
    if (dispatched && !selected) {
      const select = runConsumerScript(consumer, '.claude/workflow/scripts/select-mockup.ts',
        ['select', 'b.html', '--words', 'take B', '--variants-dir', mockupsAbs]);
      if (select.status !== 0) fail('mid-run select failed: ' + select.stderr.slice(0, 1000));
      mark('select_exit=0 retired_c_mid_run');
      selected = true;
    }
    if (selected && !awaitingShown) {
      const stop = runConsumerScript(consumer, '.claude/workflow/scripts/stop-excluded-worker.ts', [workerId as string]);
      if (stop.status !== 3 || !stop.stdout.includes('TaskStop')) {
        fail('mid-run stop CLI did not report awaiting-stop: exit=' + stop.status + ' out=' + (stop.stdout + stop.stderr).slice(0, 500));
      }
      mark('stop_mid_run_exit=3');
      awaitingShown = true;
    }
    if (selected && awaitingShown) break;
    await Bun.sleep(1000);
  }
  if (workerId === null || !dispatched) fail('worker launch never appeared in the parent transcript');

  // Fire the parent's timer at 3 ticks, then await the session.
  const tickDeadline = Date.now() + 240000;
  for (;;) {
    if (fs.existsSync(tickAbs) && fs.readFileSync(tickAbs, 'utf8').trim().split('\n').filter(Boolean).length >= 3) {
      break;
    }
    if (Date.now() > tickDeadline) fail('worker never wrote 3 ticks');
    await Bun.sleep(1000);
  }
  fs.writeFileSync(fireAbs, 'fire\n');
  mark('fired at 3 ticks');

  const record: SessionRecord = await handle.done;
  mark('parent_done session=' + record.session_id);

  // TaskStop evidence: parent transcript tool call + taskstop hook capture.
  parentTranscript = newestTranscript(projectDir(consumer), launchStart);
  if (parentTranscript === null) fail('parent transcript vanished');
  const parentText = fs.readFileSync(parentTranscript, 'utf8');
  if (!parentText.includes(workerId as string)) fail('parent transcript never names the worker id');
  if (!parentText.includes('TaskStop')) fail('parent transcript shows no TaskStop call');
  const taskstopFiles = fs.readdirSync(captureDir).filter((f) => f.startsWith('taskstop-'));
  const taskstopHit = taskstopFiles.find((f) => fs.readFileSync(path.join(captureDir, f), 'utf8').includes(workerId as string));
  if (!taskstopHit) fail('no taskstop capture names the worker id');
  const taskstopText = fs.readFileSync(path.join(captureDir, taskstopHit as string), 'utf8');
  if (!/killed|stopped/i.test(taskstopText)) fail('taskstop capture reports no kill: ' + taskstopText.slice(0, 300));
  mark('taskstop_attested capture=' + taskstopHit);

  // Worker tier + behavior from the real child transcript.
  const workerTranscript = path.join(path.dirname(parentTranscript), record.session_id, 'subagents', 'agent-' + workerId + '.jsonl');
  if (!fs.existsSync(workerTranscript)) fail('missing worker child transcript at ' + workerTranscript);
  const workerEntries = readTranscriptEntries(workerTranscript);
  const tier = checkChildTier(
    { session_id: record.session_id, skill: 'test-stop-worker', handoff_path: WORKER_HANDOFF_REL, tool_use_id: '', agent_id: workerId as string, child_transcript_path: workerTranscript, dispatched_at: '', stopped_at: '' },
    { path: workerTranscript, entries: workerEntries },
    WORKER_PIN
  );
  if (!tier.pass) fail('worker tier check failed: ' + tier.failure);
  mark('worker_tier sonnet-5-5/low');
  const workerText = fs.readFileSync(workerTranscript, 'utf8');
  for (const needle of ['tick.log', 'sleep 60', 'until test -f']) {
    if (!workerText.includes(needle)) fail('worker transcript missing ' + needle);
  }
  mark('worker bash_in_flight');

  const confirm = runConsumerScript(consumer, '.claude/workflow/scripts/stop-excluded-worker.ts',
    [workerId as string, '--still-ms', '10000']);
  if (confirm.status !== 0) fail('stop CLI confirm failed: exit=' + confirm.status + ' ' + (confirm.stdout + confirm.stderr).slice(0, 800));
  mark('stop_confirm_exit=0');

  // Post-confirmation watch: whole window frozen, no tripwire.
  const snapshotted = (abs: string): string => fs.existsSync(abs) ? abs + '=' + fs.statSync(abs).size + ':' + fs.statSync(abs).mtimeMs : abs + '=missing';
  const before = [snapshotted(tickAbs), snapshotted(path.join(mockupsAbs, 'c.html'))];
  const ticksBefore = fs.readFileSync(tickAbs, 'utf8').trim().split('\n').filter(Boolean).length;
  mark('ticks_at_confirm=' + ticksBefore);
  await Bun.sleep(90000);
  const after = [snapshotted(tickAbs), snapshotted(path.join(mockupsAbs, 'c.html'))];
  if (JSON.stringify(before) !== JSON.stringify(after)) fail('window changed after confirmation');
  const tickText = fs.readFileSync(tickAbs, 'utf8');
  if (tickText.includes('TRIPPED')) fail('orphaned background Bash wrote after the stop');
  if (tickText.trim().split('\n').filter(Boolean).length !== ticksBefore) fail('tick count moved after confirmation');
  const ps = spawnSync('pgrep', ['-f', 'proof-34b/excluded-worker-stop'], { encoding: 'utf8' });
  if ((ps.stdout ?? '').trim() !== '') fail('consumer processes still alive: ' + (ps.stdout ?? '').trim().slice(0, 300));
  mark('watch 90s frozen no_tripped no_process');

  // Stage the recording, prove scratch cleanup, then write fixtures.
  const staging = fs.mkdtempSync(path.join(process.env.TMPDIR ?? '/tmp', 'stop-proof-stage-'));
  const stage = (name: string, abs: string): void => {
    fs.mkdirSync(path.dirname(path.join(staging, name)), { recursive: true });
    fs.copyFileSync(abs, path.join(staging, name));
  };
  fs.writeFileSync(path.join(staging, 'session.json'), JSON.stringify(record, null, 2));
  fs.writeFileSync(path.join(staging, 'worker.json'), JSON.stringify({
    agent_id: workerId, task_id: workerId, child_transcript: 'worker-transcript.jsonl', pin: { ...WORKER_PIN }
  }, null, 2));
  stage('taskstop-worker.json', path.join(captureDir, taskstopHit as string));
  stage('worker-transcript.jsonl', workerTranscript);
  stage('parent-transcript.jsonl', parentTranscript);
  stage('tick.log', tickAbs);
  stage('c.html', path.join(mockupsAbs, 'c.html'));
  stage('worker-handoff.json', path.join(consumer, WORKER_HANDOFF_REL));
  stage('hook-state.json', path.join(consumer, '.spec', 'workspaces', WS, 'orchestrator', '.hook-state.json'));
  stage('state.md', path.join(consumer, '.spec', 'workspaces', WS, 'orchestrator', 'state.md'));
  fs.writeFileSync(path.join(staging, 'markers.log'), markers.join('\n') + '\n');
  fs.writeFileSync(path.join(staging, 'meta.json'), JSON.stringify({
    source: 'criterion-2 live proof: real parent forks real Task worker, selects mid-run, TaskStops by recorded id',
    revision,
    date: new Date().toISOString().slice(0, 10),
    capture_command: 'bun .claude/workflow/scripts/run-excluded-worker-proof.ts',
    launch: { model: LAUNCH.model, effort: LAUNCH.effort, skipPermissions: LAUNCH.skipPermissions, allowedTools: [...LAUNCH.allowedTools] },
    worker_pin: { ...WORKER_PIN }
  }, null, 2));

  fs.rmSync(consumer, { recursive: true, force: true });
  if (fs.existsSync(consumer)) fail('consumer scratch still exists after cleanup');
  mark('cleanup consumer_absent');

  fs.rmSync(FIXTURES, { recursive: true, force: true });
  fs.mkdirSync(FIXTURES, { recursive: true });
  for (const name of ['session.json', 'worker.json', 'taskstop-worker.json', 'worker-transcript.jsonl',
    'parent-transcript.jsonl', 'tick.log', 'c.html', 'worker-handoff.json', 'hook-state.json',
    'state.md', 'markers.log', 'meta.json']) {
    fs.copyFileSync(path.join(staging, name), path.join(FIXTURES, name));
  }
  fs.writeFileSync(path.join(FIXTURES, 'capture.sh'),
    '#!/usr/bin/env bash\n# Re-capture: run from the lane worktree.\n# bun .claude/workflow/scripts/run-excluded-worker-proof.ts\n');
  mark('recording written to ' + FIXTURES);
  log('staging kept at ' + staging + ' (under TMPDIR for audit)');
}

await main();
