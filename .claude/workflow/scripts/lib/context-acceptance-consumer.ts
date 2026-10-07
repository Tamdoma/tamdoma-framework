/**
 * context-acceptance-consumer — trusted consumer builder for the scripted
 * context-acceptance run driver (plan D3/D6).
 *
 * Materializes the committed lane HEAD into the FIXED trusted path
 * .temp/proof-34b/consumer under the main framework checkout: the whole
 * consumer folder is deleted first (never .spec alone — the framework deny
 * rule and hook block that path, and trust is keyed by the consumer path so
 * it survives the rebuild), then git archive HEAD is extracted, scratch
 * assets are materialized under .claude/skills, SKILL.md injectors are
 * rewritten to the consumer path, the consumer gets its own git init, and
 * 'bun install --frozen-lockfile' runs.
 *
 * Trust is read-only: checkConsumerTrust reads projects[] in ~/.claude.json
 * and throws when the consumer path is not trusted, telling the operator to
 * accept the trust dialog there (proof 35a). This module NEVER writes the
 * trust store and never passes a permission-skip flag.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';

// Fixed trusted path per design 36a. Trust was accepted by the operator once;
// path-keyed, it holds across whole-folder rebuilds.
export const CONSUMER_ROOT = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer';

const LIB_DIR = __dirname;
const FRAMEWORK_ROOT = path.resolve(LIB_DIR, '..', '..', '..', '..');
const FIXTURE_ROOT = path.join(FRAMEWORK_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'context-acceptance');
const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

// Skill folders materialized under the consumer's .claude/skills plus the
// scratch-hook script landing under .temp/context-acceptance/.
const SCRATCH_SKILLS = ['test-context-probe', 'test-context-probe-batch'];
const SCRATCH_HOOK_REL = path.join('.temp', 'context-acceptance', 'scratch-hook.ts');

export class DirtyWorktreeError extends Error {
  constructor(status: string) {
    super('dirty-worktree: refusing to build the acceptance consumer from an uncommitted tree:\n' + status);
    this.name = 'dirty-worktree';
  }
}

// The whole-folder rebuild is destructive to any other run against the same
// consumer, so the build is serialized on a PID lock beside the consumer,
// held until process exit: a concurrent run waits for the holder's session
// to finish instead of wiping the consumer mid-session (and this process's
// own rebuild likewise waits on a live run).
let mutexLock: string | null = null;

function pidAlive(lock: string): boolean {
  const pidFile = path.join(lock, 'pid');
  if (!fs.existsSync(pidFile)) return false;
  const pid = Number(fs.readFileSync(pidFile, 'utf8').trim());
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function acquireConsumerMutex(consumerRoot: string): void {
  const lock = consumerRoot + '.lock';
  fs.mkdirSync(path.dirname(lock), { recursive: true });
  for (;;) {
    try {
      fs.mkdirSync(lock);
      fs.writeFileSync(path.join(lock, 'pid'), String(process.pid));
      break;
    } catch {
      // EEXIST: wait on a live holder; a stale or half-created lock is
      // removed only after a grace re-read lets a just-created lock write
      // its pid.
      if (pidAlive(lock)) {
        Bun.sleepSync(5000);
        continue;
      }
      Bun.sleepSync(2000);
      if (pidAlive(lock)) continue;
      fs.rmSync(lock, { recursive: true, force: true });
    }
  }
  mutexLock = lock;
  process.once('exit', () => {
    if (mutexLock === lock) fs.rmSync(lock, { recursive: true, force: true });
  });
}

export class ConsumerTrustError extends Error {
  constructor(consumerRoot: string, detail: string) {
    super(
      'consumer-trust: ' + consumerRoot + ' is not trusted (' + detail + ').\n'
      + 'Operator action: run claude once at that path and accept the trust dialog (proof 35a), then rerun.'
      + ' This builder never writes the trust store.'
    );
    this.name = 'consumer-trust';
  }
}

export interface AcceptanceConsumer {
  root: string;
  revision: string;
  env: Record<string, string>;
}

export interface AcceptanceConsumerOptions {
  root?: string;          // source repo; default: this framework worktree
  env?: Record<string, string | undefined>; // base env; default: process.env
  claudeJsonPath?: string;                  // trust store; default: ~/.claude.json
  consumerRoot?: string;                    // default: CONSUMER_ROOT
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

// Read-only trust check against the claude trust store. projects[root] must
// carry hasTrustDialogAccepted:true; anything else (missing entry, missing
// file, parse failure) stops the run with the operator action.
export function checkConsumerTrust(consumerRoot: string, claudeJsonPath?: string): void {
  const store = claudeJsonPath ?? path.join(os.homedir(), '.claude.json');
  if (!fs.existsSync(store)) {
    throw new ConsumerTrustError(consumerRoot, 'no trust store at ' + store);
  }
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(fs.readFileSync(store, 'utf8')) as Record<string, unknown>;
  } catch (error) {
    throw new ConsumerTrustError(consumerRoot, 'cannot parse ' + store + ': ' + (error as Error).message);
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new ConsumerTrustError(consumerRoot, store + ' holds no JSON object');
  }
  const projects = data.projects as Record<string, unknown> | undefined;
  const entry = projects?.[consumerRoot] as Record<string, unknown> | undefined;
  if (entry?.hasTrustDialogAccepted !== true) {
    throw new ConsumerTrustError(consumerRoot, 'projects[] entry missing or hasTrustDialogAccepted not true');
  }
}

// Copied SKILL.md injectors embed the source-tree toplevel via git rev-parse;
// rewrite them to the consumer path so inject lines resolve inside the
// consumer (same rewrite as satellite-replay-consumer / run-batch-lane-trace).
function rewriteInjectors(consumer: string): void {
  const skillsDir = path.join(consumer, '.claude', 'skills');
  const needle = '$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts';
  const replacement = consumer + '/.claude/skills/_shared/scripts/inject-context.ts';
  if (!fs.existsSync(skillsDir)) return;
  for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) continue;
    const content = fs.readFileSync(skillMd, 'utf8');
    if (!content.includes(needle)) continue;
    fs.writeFileSync(skillMd, content.split(needle).join(replacement), 'utf8');
  }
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

// Plan D6: scratch assets live only in the rebuilt consumer. The probe skills
// land under .claude/skills (the skill registry scans that tree); the scratch
// hook script lands under .temp/context-acceptance/ and is wired into
// settings.local.json by the run driver for the page-failure case only.
function materializeScratchAssets(consumerRoot: string): void {
  for (const skill of SCRATCH_SKILLS) {
    const src = path.join(FIXTURE_ROOT, skill);
    if (!fs.existsSync(src)) throw new Error('context-acceptance-consumer: missing fixture skill ' + src);
    copyDir(src, path.join(consumerRoot, '.claude', 'skills', skill));
  }
  const hookSrc = path.join(FIXTURE_ROOT, 'scratch-hook.ts');
  if (!fs.existsSync(hookSrc)) throw new Error('context-acceptance-consumer: missing fixture hook ' + hookSrc);
  const hookDest = path.join(consumerRoot, SCRATCH_HOOK_REL);
  fs.mkdirSync(path.dirname(hookDest), { recursive: true });
  fs.copyFileSync(hookSrc, hookDest);
}

export async function createAcceptanceConsumer(options: AcceptanceConsumerOptions = {}): Promise<AcceptanceConsumer> {
  const sourceRoot = options.root ?? FRAMEWORK_ROOT;
  const consumerRoot = options.consumerRoot ?? CONSUMER_ROOT;
  const status = runGit(['status', '--porcelain'], sourceRoot);
  if (status !== '') throw new DirtyWorktreeError(status);
  const revision = runGit(['rev-parse', 'HEAD'], sourceRoot);

  // Trust check BEFORE touching the folder: absent trust is a hard stop with
  // the operator action, not a deleted consumer.
  checkConsumerTrust(consumerRoot, options.claudeJsonPath);

  // Whole-folder delete, serialized on the PID lock. Never '.spec' alone:
  // the consumer's own deny rules block it and trust is keyed by the folder
  // path, so a full rebuild is safe.
  acquireConsumerMutex(consumerRoot);
  fs.rmSync(consumerRoot, { recursive: true, force: true });
  fs.mkdirSync(consumerRoot, { recursive: true });

  const archivePath = path.join(os.tmpdir(), 'context-acceptance-head-' + revision.slice(0, 12) + '.tar');
  runGit(['archive', '-o', archivePath, 'HEAD'], sourceRoot);
  try {
    execFileSync('tar', ['-xf', archivePath, '-C', consumerRoot]);
  } finally {
    fs.rmSync(archivePath, { force: true });
  }

  materializeScratchAssets(consumerRoot);
  rewriteInjectors(consumerRoot);
  runGit(['init', '-q'], consumerRoot);

  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(options.env ?? process.env)) {
    if (value !== undefined) env[key] = value;
  }
  for (const key of STRIPPED_ENV_VARS) delete env[key];

  const install = Bun.spawnSync(['bun', 'install', '--frozen-lockfile'], {
    cwd: consumerRoot,
    env,
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (install.exitCode !== 0) {
    throw new Error('context-acceptance-consumer: bun install --frozen-lockfile failed (exit ' + install.exitCode + '): ' + install.stderr.toString());
  }

  return { root: consumerRoot, revision, env };
}
