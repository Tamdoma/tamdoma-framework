// record-topic-ownership.test.ts: theme-owned-research-plan done-criterion 5.
//
// The committed recording's receipt holds the argv buildArgv built for the
// one paid session (claude-opus-5-5, medium, --max-budget-usd 4, the granted
// tools, no permission skip), the session subtype and total_cost_usd (or
// "unknown"), and the recorder's own absence check of the consumer folder and
// its trust entry. The free cases run the real recorder with the consumer and
// the session mocked (no model call) and prove the same cleanup and receipt
// on a failed setup and on a session the budget stopped.

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, expect, test } from 'bun:test';

const repo: string = path.resolve(import.meta.dir, '../../..');
const recorderRel: string = '.claude/workflow/scripts/record-topic-ownership.ts';
const receiptPath: string = path.join(repo, '.claude/workspaces/seo/satellite-network/test/three-theme-network/recording/receipt.json');
const GRANTED_TOOLS: string[] = ['Read', 'Write', 'Bash', 'WebSearch', 'WebFetch'];
const roots: string[] = [];

interface Receipt {
  argv: string[];
  outcome: string;
  subtype: string;
  total_cost_usd: number | 'unknown';
  consumer_absent: boolean;
  trust_entry_absent: boolean;
}

afterEach(() => {
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function flagValue(argv: string[], flag: string): string | undefined {
  const at = argv.indexOf(flag);
  return at < 0 ? undefined : argv[at + 1];
}

function expectLaunchArgv(argv: string[], model: string): void {
  expect(argv.slice(0, 2)).toEqual(['claude', '-p']);
  expect(flagValue(argv, '--model')).toBe(model);
  expect(flagValue(argv, '--effort')).toBe('medium');
  expect(flagValue(argv, '--max-budget-usd')).toBe('4');
  const tools = argv.slice(argv.indexOf('--allowedTools') + 1);
  expect(argv.includes('--allowedTools')).toBe(true);
  expect(tools).toEqual(GRANTED_TOOLS);
  expect(argv).not.toContain('--dangerously-skip-permissions');
}

test('criterion 5: the committed recording receipt holds the built argv, the session subtype and cost, and the absence check', () => {
  expect(fs.existsSync(receiptPath), 'the recording receipt exists').toBe(true);
  const receipt: Receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as Receipt;
  expectLaunchArgv(receipt.argv, 'claude-opus-5-5');
  expect(typeof receipt.subtype).toBe('string');
  expect(receipt.subtype.length).toBeGreaterThan(0);
  expect(typeof receipt.total_cost_usd === 'number' || receipt.total_cost_usd === 'unknown').toBe(true);
  expect(receipt.consumer_absent).toBe(true);
  expect(receipt.trust_entry_absent).toBe(true);
});

function fixture(): string {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), 'topic-ownership-recorder-'));
  roots.push(root);
  const scripts: string = path.join(root, '.claude/workflow/scripts');
  fs.mkdirSync(scripts, { recursive: true });
  fs.copyFileSync(path.join(repo, recorderRel), path.join(root, recorderRel));
  fs.symlinkSync(path.join(repo, '.claude/workflow/scripts/lib'), path.join(scripts, 'lib'));
  fs.symlinkSync(path.join(repo, '.claude/skills'), path.join(root, '.claude/skills'));
  fs.symlinkSync(path.join(repo, '.claude/workspaces'), path.join(root, '.claude/workspaces'));
  fs.symlinkSync(path.join(repo, '.claude/hooks'), path.join(root, '.claude/hooks'));
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(root, 'node_modules'));
  fs.writeFileSync(path.join(root, '.claude.json'), JSON.stringify({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } }));
  fs.writeFileSync(path.join(root, 'preload.ts'), `
import { mock } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
const root: string = ${JSON.stringify(root)};
const repo: string = ${JSON.stringify(repo)};
const os = await import('os');
mock.module('os', () => ({ ...os, homedir: () => root }));
const consumerModule = await import(path.join(repo, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/lib/satellite-replay-consumer.ts'), () => ({
  ...consumerModule,
  createReplayConsumer: async (evidenceDir: string) => {
    const consumer: string = path.join(evidenceDir, 'consumer');
    fs.mkdirSync(path.join(consumer, '.claude'), { recursive: true });
    consumerModule.acceptConsumerTrust(consumer, path.join(root, '.claude.json'));
    if (process.env.RECORDER_TEST_FAILURE === 'setup') throw new Error('fixture setup failure');
    return { root: consumer, revision: 'fixture', env: {}, trap_log_path: '', trap_preload_flag: '', tracked_bytes: [] };
  },
}));
const trace = await import(path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts'));
mock.module(path.join(repo, '.claude/workflow/scripts/lib/session-trace.ts'), () => ({
  ...trace,
  launchSkillSession: async () => {
    throw new trace.SessionExitError('fixture session failure', 1, false, { known: true, subtype: 'error_max_budget_usd', total_cost_usd: 4.12 });
  },
}));
`);
  return root;
}

function run(root: string, args: string[], failure: string): { code: number; stderr: string; stdout: string } {
  const result = Bun.spawnSync({
    cmd: [process.execPath, '--preload', path.join(root, 'preload.ts'), path.join(root, recorderRel), ...args],
    cwd: root,
    env: { ...process.env, RECORDER_TEST_FAILURE: failure },
    stdout: 'pipe', stderr: 'pipe',
  });
  return { code: result.exitCode, stderr: result.stderr.toString(), stdout: result.stdout.toString() };
}

function loggedEvidenceDir(stdout: string): string {
  return stdout.match(/^.*evidence dir: (\S+)/m)?.[1] ?? '';
}

const GRANT_ARGS: string[] = ['--grant', 'fixture approval words', '--max-budget-usd', '4'];

for (const args of [[], ['--grant', 'fixture approval words'], ['--grant', 'fixture approval words', '--max-budget-usd', '5']]) {
  test(`criterion 5: usage refusal for ${args.join(' ') || '(no args)'} exits 2 and builds no consumer`, () => {
    const root: string = fixture();
    const result = run(root, args, 'none');
    expect(result.code).toBe(2);
    expect(fs.existsSync(path.join(root, '.temp/record-topic-ownership'))).toBe(false);
    expect(JSON.parse(fs.readFileSync(path.join(root, '.claude.json'), 'utf8'))).toEqual({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } });
  });
}

test('criterion 5: a failed consumer setup removes the consumer folder and its trust entry and keeps every other entry', () => {
  const root: string = fixture();
  const result = run(root, GRANT_ARGS, 'setup');
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('fixture setup failure');
  const evidence: string = loggedEvidenceDir(result.stdout);
  expect(evidence.startsWith(path.join(root, '.temp/record-topic-ownership') + path.sep)).toBe(true);
  expect(fs.existsSync(path.join(evidence, 'consumer'))).toBe(false);
  expect(JSON.parse(fs.readFileSync(path.join(root, '.claude.json'), 'utf8'))).toEqual({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } });
});

test('criterion 5: a budget-stopped session leaves a receipt with the built argv, subtype and cost, and removes the consumer folder and trust entry', () => {
  const root: string = fixture();
  const result = run(root, GRANT_ARGS, 'session');
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('fixture session failure');
  const evidence: string = loggedEvidenceDir(result.stdout);
  expect(fs.existsSync(path.join(evidence, 'consumer'))).toBe(false);
  expect(JSON.parse(fs.readFileSync(path.join(root, '.claude.json'), 'utf8'))).toEqual({ projects: { '/unrelated': { hasTrustDialogAccepted: true } } });
  const receipt: Receipt = JSON.parse(fs.readFileSync(path.join(evidence, 'receipt.json'), 'utf8')) as Receipt;
  expectLaunchArgv(receipt.argv, 'claude-opus-5-6');
  expect(receipt.outcome).toBe('cap-stop');
  expect(receipt.subtype).toBe('error_max_budget_usd');
  expect(receipt.total_cost_usd).toBe(4.12);
  expect(receipt.consumer_absent).toBe(true);
  expect(receipt.trust_entry_absent).toBe(true);
});
