/**
 * context-acceptance-consumer — trusted consumer builder for the scripted
 * context-acceptance run driver (plan D3/D6).
 *
 * Materializes the committed lane HEAD into the FIXED trusted path
 * .temp/proof-34b/consumer under the main framework checkout: the whole
 * consumer folder is deleted first (never .spec alone — the framework deny
 * rule and hook block that path, and trust is keyed by the consumer path so
 * it survives the rebuild), then git archive HEAD — minus the shared
 * CONSUMER_ARCHIVE_PATHSPECS exclusions — is extracted, scratch assets
 * are materialized under .claude/skills, SKILL.md injectors are rewritten
 * to the consumer path, the consumer gets its own git init, and
 * 'bun install --frozen-lockfile' runs.
 *
 * The returned consumer carries dispose(): it empties the folder contents
 * (the folder and its sibling .flock stay put) and releases the lane lock.
 * A failed build empties the folder and releases the lock the same way.
 * sweepAbandonedLanes runs at builder start over the consumer's parent dir
 * and empties sibling lane dirs whose .flock is free; a lane whose lock a
 * live process holds is left alone.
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
import { dlopen, FFIType, read, type Library, type Pointer } from 'bun:ffi';
import { getSystemErrorName } from 'util';
import { CONSUMER_ARCHIVE_PATHSPECS } from './consumer-exclusions';

// Fixed trusted path per design 36a. Trust was accepted by the operator once;
// path-keyed, it holds across whole-folder rebuilds.
export const CONSUMER_ROOT = '/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer';

const LIB_DIR = __dirname;
const FRAMEWORK_ROOT = path.resolve(LIB_DIR, '..', '..', '..', '..');
const FIXTURE_ROOT = path.join(FRAMEWORK_ROOT, '.claude', 'hooks', 'tests', 'fixtures', 'context-acceptance');
const STRIPPED_ENV_VARS = ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL'];

// Skill folders materialized under the consumer's .claude/skills plus the
// scratch-hook script landing under .temp/context-acceptance/.
const SCRATCH_SKILLS = ['test-context-probe', 'test-context-probe-batch', 'test-context-probe-batch-sonnet'];
const SCRATCH_HOOK_REL = path.join('.temp', 'context-acceptance', 'scratch-hook.ts');

export class DirtyWorktreeError extends Error {
  constructor(status: string) {
    super('dirty-worktree: refusing to build the acceptance consumer from an uncommitted tree:\n' + status);
    this.name = 'dirty-worktree';
  }
}

type ConsumerLockApi = Library<{
  flock: { args: [FFIType.i32, FFIType.i32]; returns: FFIType.i32 };
  __errno_location: { args: []; returns: FFIType.ptr };
}>;

interface LaneLock { release(): void }

interface ConsumerEntry { dispose(): void; releaseLock(): void }

const consumerDisposals = new Map<string, ConsumerEntry>();

// Releases only the lane flock; the consumer root keeps its contents. The
// mutex exists to free a lane for the NEXT consumer build, not to destroy
// this consumer's evidence — full teardown is consumer.dispose().
export function releaseConsumerMutex(consumerRoot: string): void {
  const entry = consumerDisposals.get(consumerRoot);
  if (entry !== undefined) entry.releaseLock();
}

// Wraps an already-materialized consumer root in the same disposal
// lifecycle createAcceptanceConsumer returns: an idempotent dispose that
// empties the root and releases its lane lock. Reused pool roots must not
// bypass disposal — that leaks the lock and the sibling .flock.
export function adoptReusedConsumer(consumerRoot: string, revision: string, env: Record<string, string>): AcceptanceConsumer {
  const lockPath = consumerRoot + '.flock';
  const lock: LaneLock = acquireLaneLock(lockPath);
  let disposed: boolean = false;
  let lockReleased: boolean = false;
  const releaseLock = (): void => {
    if (lockReleased) return;
    lock.release();
    lockReleased = true;
  };
  const dispose = (): void => {
    if (disposed) return;
    emptyDirContents(consumerRoot);
    releaseLock();
    disposed = true;
    consumerDisposals.delete(consumerRoot);
  };
  consumerDisposals.set(consumerRoot, { dispose, releaseLock });
  return { root: consumerRoot, revision, env, dispose };
}

function openLaneLockFd(lockPath: string, flag: number): LaneLock | null {
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  const descriptor: number = fs.openSync(lockPath, 'a', 0o600);
  const native: ConsumerLockApi = dlopen('libc.so.6', {
    flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 },
    __errno_location: { args: [], returns: FFIType.ptr },
  });
  const result: number = native.symbols.flock(descriptor, flag);
  const errorCode: number = result === 0 ? 0 : read.i32(native.symbols.__errno_location() as Pointer);
  native.close();
  if (result !== 0) {
    fs.closeSync(descriptor);
    if (errorCode === 11) return null; // EWOULDBLOCK/EAGAIN: the lock is held elsewhere
    throw new Error('consumer-lock: flock failed for ' + lockPath + ': ' + getSystemErrorName(-errorCode));
  }
  let released: boolean = false;
  const release = (): void => {
    if (released) return;
    released = true;
    fs.closeSync(descriptor);
  };
  // Keep the inode and descriptor for the full run; the kernel releases on exit, including SIGKILL.
  process.once('exit', release);
  return { release };
}

function acquireLaneLock(lockPath: string): LaneLock {
  const lock: LaneLock | null = openLaneLockFd(lockPath, 2); // LOCK_EX, blocking
  if (lock === null) throw new Error('consumer-lock: blocking flock reported held for ' + lockPath);
  return lock;
}

function tryLaneLock(lockPath: string): LaneLock | null {
  return openLaneLockFd(lockPath, 2 | 4); // LOCK_EX | LOCK_NB
}

// Removes every entry inside dir; the dir itself stays. No-op when absent.
function emptyDirContents(dir: string): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
  }
}

// Empties sibling lanes whose .flock is free. Iterates *.flock only — a lane
// always carries its .flock before any build, so directories without one are
// never treated as lanes. Returns the names of lanes that held files (a
// re-swept empty lane is not reported again).
export function sweepAbandonedLanes(parentDir: string): string[] {
  if (!fs.existsSync(parentDir)) return [];
  const emptied: string[] = [];
  for (const entry of fs.readdirSync(parentDir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.flock')) continue;
    const name: string = entry.name.slice(0, -'.flock'.length);
    const lock: LaneLock | null = tryLaneLock(path.join(parentDir, entry.name));
    if (lock === null) continue;
    const laneDir: string = path.join(parentDir, name);
    if (fs.existsSync(laneDir) && fs.readdirSync(laneDir).length > 0) {
      emptyDirContents(laneDir);
      emptied.push(name);
    }
    lock.release();
  }
  return emptied;
}

const heldMutexes: Set<string> = new Set();

export function acquireConsumerMutex(consumerRoot: string): void {
  const lock: string = consumerRoot + '.flock';
  if (heldMutexes.has(lock)) return;
  acquireLaneLock(lock);
  heldMutexes.add(lock);
}

export interface ConsumerScratch {
  abs: string;   // fixed consumer-relative alias path (the symlink)
  root: string | null; // current mkdtemp target, null before the first reset
  reset(): void; // re-point the alias at a fresh mkdtemp, removing the previous root
}

// Scratch-alias lifecycle for consumers whose contract path stays fixed
// (e.g. .temp/mockup-bundle in recorded handoffs) while the backing bytes
// live in a per-run mkdtemp outside the consumer. Registers exit cleanup
// once: the mkdtemp root and the symlink itself are removed on process exit,
// including signal exits (SIGINT/SIGTERM route through process.exit so the
// 'exit' handler still runs). The link is removed only when it still points
// at this run's root — a link left by, or stolen by, a foreign writer is not
// this run's to delete. Callers serialize runs with acquireConsumerMutex
// before reset(); the symlink stays shared by contract, never per-run.
export function claimConsumerScratch(consumerRoot: string, scratchRel: string, tmpPrefix: string): ConsumerScratch {
  const scratch: ConsumerScratch = {
    abs: path.join(consumerRoot, scratchRel),
    root: null,
    reset(): void {
      if (scratch.root !== null) fs.rmSync(scratch.root, { recursive: true, force: true });
      scratch.root = fs.mkdtempSync(path.join(os.tmpdir(), tmpPrefix));
      fs.rmSync(scratch.abs, { recursive: true, force: true });
      fs.mkdirSync(path.dirname(scratch.abs), { recursive: true });
      fs.symlinkSync(scratch.root, scratch.abs, 'dir');
    },
  };
  const cleanup = (): void => {
    if (scratch.root !== null) fs.rmSync(scratch.root, { recursive: true, force: true });
    try {
      if (fs.lstatSync(scratch.abs).isSymbolicLink() && fs.readlinkSync(scratch.abs) === scratch.root) {
        fs.rmSync(scratch.abs);
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  };
  process.once('exit', cleanup);
  process.once('SIGINT', (): void => process.exit(128 + 2));
  process.once('SIGTERM', (): void => process.exit(128 + 15));
  return scratch;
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
  dispose(): void;              // empties root contents, releases lane lock, idempotent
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

  sweepAbandonedLanes(path.dirname(consumerRoot));

  const status = runGit(['status', '--porcelain'], sourceRoot);
  if (status !== '') throw new DirtyWorktreeError(status);
  const revision = runGit(['rev-parse', 'HEAD'], sourceRoot);

  // Trust check BEFORE touching the folder: absent trust is a hard stop with
  // the operator action, not a deleted consumer.
  checkConsumerTrust(consumerRoot, options.claudeJsonPath);

  // Whole-folder delete, serialized on the OS lock. Never '.spec' alone:
  // the consumer's own deny rules block it and trust is keyed by the folder
  // path, so a full rebuild is safe.
  const lock: LaneLock = acquireLaneLock(consumerRoot + '.flock');
  try {
    fs.rmSync(consumerRoot, { recursive: true, force: true });
    fs.mkdirSync(consumerRoot, { recursive: true });

    const archiveDir: string = fs.mkdtempSync(path.join(os.tmpdir(), 'context-acceptance-head-'));
    const archivePath: string = path.join(archiveDir, 'head.tar');
    try {
      runGit(['archive', '-o', archivePath, 'HEAD', ...CONSUMER_ARCHIVE_PATHSPECS], sourceRoot);
      execFileSync('tar', ['-xf', archivePath, '-C', consumerRoot]);
    } finally {
      fs.rmSync(archiveDir, { recursive: true, force: true });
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

    let disposed: boolean = false;
    let lockReleased: boolean = false;
    const releaseLock = (): void => {
      if (lockReleased) return;
      lock.release();
      lockReleased = true;
    };
    const dispose = (): void => {
      if (disposed) return;
      emptyDirContents(consumerRoot);
      releaseLock();
      disposed = true;
      consumerDisposals.delete(consumerRoot);
    };
    consumerDisposals.set(consumerRoot, { dispose, releaseLock });
    return { root: consumerRoot, revision, env, dispose };
  } catch (error) {
    emptyDirContents(consumerRoot);
    lock.release();
    throw error;
  }
}
