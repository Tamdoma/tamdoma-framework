import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { runSpawnSync } from '../child-process';
import { contentDigest } from '../verification/recovery-fingerprint';
import { artifactState, evidenceDirOf, leafDigestsOf, leafOf, parseDigest } from './evidence-digest.ts';
import { readCertificatePath, readGateConfigIfDeclared } from './gate-config.ts';
import { SECRETS_SCANNER } from './secrets-step.ts';

// A green gate run is a fact about the gate's inputs, not about the moment it ran. The memo keys
// that fact by a content digest of everything the gate reads — the tracked index over the analyzed
// scopes, the working-tree overlay of dirty and untracked files, the lifecycle config, the lane
// anchor (the merge base's content under the same scopes, which lane scoping diffs against), and
// the runtime version — so a rerun with an identical digest adopts the recorded result instead of
// re-paying the full run. Only green runs
// are recorded: a red result can come from repo state the digest does not see (process contention,
// transient filesystem errors), and memoizing it would freeze a flake into a wall. The certificate
// store is the tracked file issues/config.yaml names under `gate.certificate_path`, relative to the
// checkout that ran the gate, so a certificate is committed with the item and carries to another
// checkout through git; the gate's other run outputs stay in the gitignored run tree.

export interface GateMemoEntry {
  readonly check: string;
  readonly digest: string;
  readonly recordedAt: string;
  readonly durationMs: number;
}

export interface GateMemoResolution {
  readonly storePath: string;
  readonly digest: string;
  readonly entry: GateMemoEntry | undefined;
}

const GATE_MEMO_ENTRY_LIMIT = 50;

function memoGitText(root: string, args: readonly string[], input?: string): string {
  const result = runSpawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    input
  });
  if (result.status !== 0) {
    throw new Error(
      `quality gate memo git failed: ${JSON.stringify({ root, args, status: result.status, stderr: result.stderr })}`
    );
  }
  return result.stdout;
}

// The lane anchor: lane-scoped findings are selected by diffing the working tree against
// `merge-base main HEAD`, so an anchored certificate is a fact about the base's content under the
// digested scopes — never about main's whole tree. Keying the scoped slice is the path-disjoint
// tolerance: main movement that cannot alter selection or findings (lifecycle bookkeeping, paths
// outside every scope) leaves the slice byte-identical and the certificate stands, with the digest
// itself as the recorded disjointness evidence; movement that touches a scoped path changes the
// slice and still invalidates. No main ref is a legal state (fixture repositories, bare consumers
// before their first branch) and participates in the digest as its own value.
function memoAnchorSlice(root: string, scopes: readonly string[]): string {
  const main = runSpawnSync('git', ['-C', root, 'rev-parse', '--verify', '--quiet', 'main^{commit}'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  if (main.status !== 0) return 'no-main';
  const base = runSpawnSync('git', ['-C', root, 'merge-base', 'main', 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe']
  });
  if (base.status !== 0) return 'no-merge-base';
  return contentDigest(Buffer.from(memoGitScopedText(root, ['ls-tree', '-r', base.stdout.trim()], scopes), 'utf8'));
}

// `status --porcelain -z` entries are NUL-separated `XY path`; rename and copy entries carry the
// original path as one extra NUL-separated field, which is skipped rather than digested twice.
function overlayPaths(statusZ: string): readonly string[] {
  const fields = statusZ.split('\0').filter((field) => field.length !== 0);
  const paths: string[] = [];
  for (let index = 0; index < fields.length; index += 1) {
    const field = fields[index];
    paths.push(field.slice(3));
    if (field.startsWith('R') || field.startsWith('C')) index += 1;
  }
  return paths;
}

// A closure-sized per-file scope list can exceed the Windows 32767-character command line, so
// pathspecs chunk across invocations. The callers read output rows as a set and the chunks are
// disjoint, so concatenated chunk output is equivalent to one call.
const PATHSPEC_CHARACTER_BUDGET = 12_000;

function memoGitScopedText(root: string, args: readonly string[], scopes: readonly string[]): string {
  const chunks: string[][] = [[]];
  let length = 0;
  for (const scope of scopes) {
    if (length > 0 && length + scope.length > PATHSPEC_CHARACTER_BUDGET) {
      chunks.push([]);
      length = 0;
    }
    chunks[chunks.length - 1].push(scope);
    length += scope.length + 3;
  }
  return chunks.map((chunk) => memoGitText(root, [...args, '--', ...chunk])).join('');
}

// Index rows per path, `<mode> <blob> <stage>` joined when a conflict lists several stages.
function memoTrackedEntries(repoRoot: string, scopes: readonly string[]): Map<string, string> {
  const entries = new Map<string, string>();
  for (const line of memoGitScopedText(repoRoot, ['ls-files', '-s', '--full-name'], scopes).split('\n')) {
    if (line.length === 0) continue;
    const [meta, relativePath] = line.split('\t');
    entries.set(relativePath, entries.has(relativePath) ? `${entries.get(relativePath)}|${meta}` : meta);
  }
  return entries;
}

// The blob a commit of the working file would store: `hash-object` applies the same content filters
// the index does, so a dirty or untracked file digests identically before and after it is committed.
// Paths travel over stdin because an overlay can exceed the Windows 32767-character command line
// (a consumer checkout without ignore rules overlays its whole node_modules tree).
const HASH_OBJECT_PATH_CHUNK_SIZE = 10_000;

function hashObjectPathChunks(paths: readonly string[]): readonly (readonly string[])[] {
  const chunks: string[][] = [];
  for (let start = 0; start < paths.length; start += HASH_OBJECT_PATH_CHUNK_SIZE) {
    chunks.push(paths.slice(start, start + HASH_OBJECT_PATH_CHUNK_SIZE));
  }
  return chunks;
}

function memoWorkingBlobs(repoRoot: string, paths: readonly string[]): ReadonlyMap<string, string> {
  const present = paths.filter((relativePath) => fs.existsSync(path.join(repoRoot, ...relativePath.split('/'))));
  if (present.length === 0) return new Map();
  const hashes: string[] = [];
  for (const chunk of hashObjectPathChunks(present)) {
    hashes.push(
      ...memoGitText(repoRoot, ['hash-object', '--stdin-paths'], `${chunk.join('\n')}\n`)
        .trim()
        .split('\n')
    );
  }
  return new Map(present.map((relativePath, index) => [relativePath, hashes[index]]));
}

// `anchored` opts a check into the main anchor: only checks whose selection actually diffs against
// main pay it, so every other certificate survives unrelated commits to main — including commits
// landed by overlapping issues whose content never touched this check's inputs. The manifest is the
// effective content: index rows overridden by working-tree state, keyed so that committing unchanged
// content leaves the digest unmoved.
// What the whole gate's two extra steps read beyond the code scopes (round-1 F11): the leaf's
// evidence digests with the measured state of every artifact they name, and the installed scanner
// as the pin resolves it. A certificate recorded with an artifact present does not stand in a
// checkout without it, and a removed or replaced scanner re-keys the gate.
export type ScannerProbe = (repoRoot: string, pin: string) => string;

function probeOutput(operation: string, args: readonly string[], cwd: string): string {
  const result = runSpawnSync(operation, [...args], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  return result.status === 0 ? result.stdout.trim() : `${operation} status=${result.status ?? 'none'}`;
}

export const liveScannerProbe: ScannerProbe = (repoRoot, pin) => {
  const home = probeOutput('mise', ['where', `${SECRETS_SCANNER}@${pin}`], repoRoot);
  return path.isAbsolute(home) ? probeOutput(path.join(home, SECRETS_SCANNER), ['--version'], repoRoot) : home;
};

// The certificates that stand in for the whole gate (round-2 F11): the gate's own, the maintainer
// chain's outer and diff certificates, and every maintainer stage's. Any of them adopting green
// skips the aggregate gate, so every one of them is keyed by the gate's extra inputs.
export function gateCheckInputsApply(check: string | undefined): boolean {
  return check !== undefined && /^(gate|maintainer)(:.+|-diff)?$/.test(check);
}

export function gateCheckInputs(repoRoot: string, probe: ScannerProbe): string {
  const config = readGateConfigIfDeclared(repoRoot);
  if (config === undefined) return 'no-gate-config';
  const leaf = leafOf(memoGitText(repoRoot, ['rev-parse', '--abbrev-ref', 'HEAD']).trim(), config.branchPrefix);
  const evidenceDir = evidenceDirOf(repoRoot);
  const digests = leafDigestsOf(repoRoot, config.issuesRoot, leaf).map((digestPath) => {
    const raw = fs.readFileSync(digestPath, 'utf8');
    const record = parseDigest(raw);
    return [
      path.relative(repoRoot, digestPath).replace(/\\/g, '/'),
      contentDigest(Buffer.from(raw, 'utf8')),
      record === undefined ? 'unparsed' : artifactState(evidenceDir, record.path)
    ];
  });
  return JSON.stringify({ leaf: leaf ?? null, digests, scanner: probe(repoRoot, config.secretsScannerVersion) });
}

export function gateInputDigest(request: {
  repoRoot: string;
  scopes: readonly string[];
  anchored?: boolean;
  check?: string;
}): string {
  const { repoRoot, scopes } = request;
  const entries = memoTrackedEntries(repoRoot, scopes);
  const statusZ = memoGitScopedText(repoRoot, ['status', '--porcelain', '-z', '--untracked-files=all'], scopes);
  const overlay = [...new Set(overlayPaths(statusZ))];
  const blobs = memoWorkingBlobs(repoRoot, overlay);
  for (const relativePath of overlay) {
    const blob = blobs.get(relativePath);
    if (blob === undefined) entries.delete(relativePath);
    else entries.set(relativePath, `${entries.get(relativePath)?.split(' ')[0] ?? '100644'} ${blob} 0`);
  }
  const configPath = path.join(repoRoot, 'issues', 'config.yaml');
  const manifest = JSON.stringify([
    [...entries.entries()].sort(([left], [right]) => left.localeCompare(right)),
    request.anchored === false ? 'unanchored' : memoAnchorSlice(repoRoot, scopes),
    fs.existsSync(configPath) ? contentDigest(fs.readFileSync(configPath)) : 'no-config',
    Bun.version,
    gateCheckInputsApply(request.check) ? gateCheckInputs(repoRoot, liveScannerProbe) : 'no-check-inputs'
  ]);
  return contentDigest(Buffer.from(manifest, 'utf8'));
}

// The tracked certificate store of this checkout, at the config-held path leaf 4's proof engine reads.
export function gateMemoStorePath(repoRoot: string): string {
  return path.join(repoRoot, ...readCertificatePath(repoRoot).split('/'));
}

// The per-repository run store, shared by every worktree: the common git dir names the control
// checkout, and the directory sits in its gitignored run tree next to the other gate outputs.
export function gateRunStoreDir(repoRoot: string): string {
  const commonDir = memoGitText(repoRoot, ['rev-parse', '--path-format=absolute', '--git-common-dir']).trim();
  return path.join(path.dirname(commonDir), 'issues', 'run', 'quality');
}

// Entries written before check identity existed are all quality-gate certificates.
function readGateMemoEntries(storePath: string): readonly GateMemoEntry[] {
  if (!fs.existsSync(storePath)) return [];
  return fs
    .readFileSync(storePath, 'utf8')
    .split('\n')
    .filter((line) => line.length !== 0)
    .map((line) => ({ check: 'gate', ...(JSON.parse(line) as Omit<GateMemoEntry, 'check'>) }));
}

export function recordGateMemoEntry(request: { storePath: string; entry: GateMemoEntry }): void {
  const entries = [...readGateMemoEntries(request.storePath), request.entry].slice(-GATE_MEMO_ENTRY_LIMIT);
  fs.mkdirSync(path.dirname(request.storePath), { recursive: true });
  fs.writeFileSync(request.storePath, `${entries.map((entry) => JSON.stringify(entry)).join('\n')}\n`);
}

export function mergeGateMemoStore(storePath: string, savedPath: string): void {
  const entries: readonly GateMemoEntry[] = [...readGateMemoEntries(storePath), ...readGateMemoEntries(savedPath)];
  const unique: readonly string[] = [...new Set(entries.map((entry) => JSON.stringify(entry)))].slice(
    -GATE_MEMO_ENTRY_LIMIT
  );
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, `${unique.join('\n')}\n`);
}

export function resolveGateMemo(request: {
  repoRoot: string;
  check: string;
  scopes: readonly string[];
  anchored?: boolean;
}): GateMemoResolution | undefined {
  if (process.env.QUALITY_GATE_MEMO === 'off') return undefined;
  const storePath = gateMemoStorePath(request.repoRoot);
  const digest = gateInputDigest({
    repoRoot: request.repoRoot,
    scopes: request.scopes,
    anchored: request.anchored,
    check: request.check
  });
  // Last match wins without Array.prototype.findLast: consumer repos type-check this stamped file
  // under their own tsconfigs, which may sit below the ES2023 lib that method requires.
  const entry = [...readGateMemoEntries(storePath)]
    .reverse()
    .find((candidate) => candidate.check === request.check && candidate.digest === digest);
  return { storePath, digest, entry };
}

// Wraps one gate run in adopt-or-record: adoption prints the certificate and skips the run; a green
// run records only when the inputs did not move while it ran, because a certificate for a torn
// observation would let the next run adopt a result no single tree ever produced.
export async function withGateMemo(request: {
  repoRoot: string;
  check: string;
  scopes: readonly string[];
  anchored?: boolean;
  run: () => Promise<void>;
}): Promise<void> {
  const { repoRoot, check, scopes, anchored } = request;
  const memo = resolveGateMemo({ repoRoot, check, scopes, anchored });
  if (memo?.entry !== undefined) {
    console.log(
      `quality ${request.check}: adopted green certificate from ${memo.entry.recordedAt} (inputs unchanged, saved ~${Math.round(memo.entry.durationMs / 1000)}s)`
    );
    return;
  }
  const startedAt = performance.now();
  await request.run();
  if (memo !== undefined && gateInputDigest({ repoRoot, scopes, anchored, check }) === memo.digest) {
    recordGateMemoEntry({
      storePath: memo.storePath,
      entry: {
        check: request.check,
        digest: memo.digest,
        recordedAt: new Date().toISOString(),
        durationMs: Math.round(performance.now() - startedAt)
      }
    });
  }
}

export function assertMemo(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality gate memo self-test: ${message}`);
}

const MEMO_FIXTURE_CONFIG =
  'issues_root: issues\nbranch_prefix: worktree-\ngate:\n  secrets_scanner_version: 0.0.0-fixture\n  certificate_path: issues/certificates/gate.jsonl\n';

export function memoFixtureGit(root: string, args: readonly string[]): void {
  memoGitText(root, args);
}

export function createMemoFixture(root: string): void {
  memoFixtureGit(root, ['init', '-b', 'work']);
  memoFixtureGit(root, ['config', 'user.email', 'memo@fixture']);
  memoFixtureGit(root, ['config', 'user.name', 'memo fixture']);
  fs.mkdirSync(path.join(root, 'scope'), { recursive: true });
  fs.mkdirSync(path.join(root, 'other'), { recursive: true });
  fs.mkdirSync(path.join(root, 'issues'), { recursive: true });
  fs.writeFileSync(path.join(root, 'issues', 'config.yaml'), MEMO_FIXTURE_CONFIG);
  fs.writeFileSync(path.join(root, 'scope', 'a.ts'), 'export const a = 1;\n');
  fs.writeFileSync(path.join(root, 'other', 'c.ts'), 'export const c = 1;\n');
  memoFixtureGit(root, ['add', '.']);
  memoFixtureGit(root, ['commit', '-m', 'seed']);
}

function runMemoDigestSelfTest(root: string): void {
  const scoped = { repoRoot: root, scopes: ['scope'] };
  const initial = gateInputDigest(scoped);
  assertMemo(gateInputDigest(scoped) === initial, 'digest is stable across reads');
  fs.writeFileSync(path.join(root, 'scope', 'a.ts'), 'export const a = 2;\n');
  const dirty = gateInputDigest(scoped);
  assertMemo(dirty !== initial, 'working-tree edit changes the digest');
  memoFixtureGit(root, ['add', '.']);
  memoFixtureGit(root, ['commit', '-m', 'edit']);
  const committed = gateInputDigest(scoped);
  assertMemo(committed !== initial, 'committed edit changes the digest');
  assertMemo(committed === dirty, 'committing a dirty edit leaves the digest unmoved');
  fs.writeFileSync(path.join(root, 'scope', 'b.ts'), 'export const b = 1;\n');
  const withUntracked = gateInputDigest(scoped);
  assertMemo(withUntracked !== committed, 'untracked scope file changes the digest');
  memoFixtureGit(root, ['add', 'scope/b.ts']);
  memoFixtureGit(root, ['commit', '-m', 'add b']);
  assertMemo(gateInputDigest(scoped) === withUntracked, 'committing an untracked file leaves the digest unmoved');
  memoFixtureGit(root, ['rm', 'scope/b.ts']);
  memoFixtureGit(root, ['commit', '-m', 'remove b']);
  assertMemo(gateInputDigest(scoped) === committed, 'removing the file restores the digest');
  fs.writeFileSync(path.join(root, 'other', 'c.ts'), 'export const c = 2;\n');
  assertMemo(gateInputDigest(scoped) === committed, 'out-of-scope edit leaves the digest unchanged');
  const unanchored = gateInputDigest({ ...scoped, anchored: false });
  memoFixtureGit(root, ['branch', 'main']);
  assertMemo(gateInputDigest(scoped) !== committed, 'a main anchor appearing changes the digest');
  assertMemo(
    gateInputDigest({ ...scoped, anchored: false }) === unanchored,
    'an anchor-free digest ignores the main anchor'
  );
  const anchoredAtMain = gateInputDigest(scoped);
  memoFixtureGit(root, ['branch', '-f', 'main', 'HEAD~1']);
  assertMemo(gateInputDigest(scoped) !== anchoredAtMain, 'a main move re-keys an anchored digest');
  assertMemo(
    gateInputDigest({ ...scoped, anchored: false }) === unanchored,
    'a main move leaves anchor-free digests unmoved, so per-step certificates survive a mid-gate main advance'
  );
  memoFixtureGit(root, ['branch', '-f', 'main', 'HEAD']);
  assertMemo(gateInputDigest(scoped) === anchoredAtMain, 'restoring main restores the anchored digest');
  memoFixtureGit(root, ['add', 'other/c.ts']);
  memoFixtureGit(root, ['commit', '-m', 'out-of-scope edit']);
  memoFixtureGit(root, ['branch', '-f', 'main', 'HEAD']);
  assertMemo(
    gateInputDigest(scoped) === anchoredAtMain,
    'a main advance disjoint from the scopes leaves the anchored digest unmoved'
  );
}

// Regression: an overlay wide enough that argv-borne paths would exceed the Windows 32767-character
// command line must still digest, because the paths travel to `hash-object` over stdin.
function runMemoWidePathSelfTest(root: string): void {
  const wide = path.join(root, 'wide');
  fs.mkdirSync(wide, { recursive: true });
  const stem = 'x'.repeat(60);
  for (let index = 0; index < 600; index += 1) {
    fs.writeFileSync(path.join(wide, `${stem}-${index}.ts`), `export const wide${index} = 1;\n`);
  }
  const scoped = { repoRoot: root, scopes: ['wide'] };
  const initial = gateInputDigest(scoped);
  assertMemo(gateInputDigest(scoped) === initial, 'a wide untracked overlay digests stably');
  // ~41k characters of pathspecs — over the Windows command line in one invocation.
  const perFile = Array.from({ length: 600 }, (_, index) => `wide/${stem}-${index}.ts`);
  assertMemo(
    gateInputDigest({ repoRoot: root, scopes: perFile }) === initial,
    'a per-file scope list longer than one command line digests identically to its directory'
  );
  const outputChunks = hashObjectPathChunks(
    Array.from({ length: HASH_OBJECT_PATH_CHUNK_SIZE * 2 + 1 }, (_, index) => `wide/output-${index}.ts`)
  );
  assertMemo(
    outputChunks.length === 3 && outputChunks[0].length === HASH_OBJECT_PATH_CHUNK_SIZE && outputChunks[2].length === 1,
    'hash-object paths chunk before stdout can exceed the synchronous process buffer'
  );
}

// Convergence without locks: the store is resolved at call time, so a certificate another agent
// recorded after this process last looked is adopted rather than re-run.
async function runMemoConvergenceSelfTest(root: string): Promise<void> {
  let runs = 0;
  const call = (): Promise<void> =>
    withGateMemo({
      repoRoot: root,
      check: 'converge',
      scopes: ['scope'],
      run: () => {
        runs += 1;
        return Promise.resolve();
      }
    });
  await call();
  assertMemo(runs === 1, 'the first convergence call runs live');
  const resolved = resolveGateMemo({ repoRoot: root, check: 'converge-peer', scopes: ['scope'] });
  assertMemo(resolved !== undefined, 'convergence resolution is available');
  if (resolved === undefined) return;
  recordGateMemoEntry({
    storePath: resolved.storePath,
    entry: { check: 'converge-peer', digest: resolved.digest, recordedAt: '2026-01-01T00:00:00.000Z', durationMs: 3 }
  });
  await withGateMemo({
    repoRoot: root,
    check: 'converge-peer',
    scopes: ['scope'],
    run: () => Promise.reject(new Error('quality gate memo self-test: a peer-recorded certificate must be adopted'))
  });
  await call();
  assertMemo(runs === 1, 'a repeated convergence call adopts its own certificate');
}

// An anchor-free certificate carries across checkouts through git: recorded and committed from one
// checkout, adopted from a worktree of that commit whose content is identical, because the store is
// a tracked file and the digest sees only content.
function runMemoCarryOverSelfTest(root: string): void {
  const resolved = resolveGateMemo({ repoRoot: root, check: 'carry', scopes: ['scope'], anchored: false });
  assertMemo(resolved !== undefined, 'carry-over resolution is available');
  if (resolved === undefined) return;
  recordGateMemoEntry({
    storePath: resolved.storePath,
    entry: { check: 'carry', digest: resolved.digest, recordedAt: '2026-01-01T00:00:00.000Z', durationMs: 7 }
  });
  memoFixtureGit(root, ['add', path.relative(root, resolved.storePath)]);
  memoFixtureGit(root, ['commit', '-m', 'certificate']);
  memoFixtureGit(root, ['branch', '-f', 'main', 'HEAD']);
  const worktree = `${root}-carry-wt`;
  memoFixtureGit(root, ['worktree', 'add', worktree, 'main']);
  try {
    const adopted = resolveGateMemo({ repoRoot: worktree, check: 'carry', scopes: ['scope'], anchored: false });
    assertMemo(
      adopted?.entry?.durationMs === 7,
      'an identical-content checkout in another worktree adopts the anchor-free certificate'
    );
  } finally {
    memoFixtureGit(root, ['worktree', 'remove', '--force', worktree]);
  }
}

function runMemoStoreSelfTest(root: string): void {
  const storePath = gateMemoStorePath(root);
  assertMemo(
    storePath === path.join(root, 'issues', 'certificates', 'gate.jsonl'),
    'store resolves to the configured tracked certificate path'
  );
  assertMemo(
    gateRunStoreDir(root) === path.join(root, 'issues', 'run', 'quality'),
    'the run store resolves into the control checkout run tree'
  );
  const entry: GateMemoEntry = { check: 'gate', digest: 'd-1', recordedAt: '2026-01-01T00:00:00.000Z', durationMs: 5 };
  recordGateMemoEntry({ storePath, entry });
  const resolved = resolveGateMemo({ repoRoot: root, check: 'gate', scopes: ['scope'] });
  assertMemo(resolved !== undefined && resolved.entry === undefined, 'foreign digest resolves no entry');
  const digest = resolved === undefined ? '' : resolved.digest;
  recordGateMemoEntry({ storePath, entry: { ...entry, digest } });
  const adopted = resolveGateMemo({ repoRoot: root, check: 'gate', scopes: ['scope'] });
  assertMemo(adopted !== undefined && adopted.entry !== undefined, 'matching digest resolves the recorded entry');
  const foreignCheck = resolveGateMemo({ repoRoot: root, check: 'maintainer', scopes: ['scope'] });
  assertMemo(
    foreignCheck !== undefined && foreignCheck.entry === undefined,
    'a certificate never crosses check identity'
  );
  fs.appendFileSync(storePath, `${JSON.stringify({ digest, recordedAt: entry.recordedAt, durationMs: 9 })}\n`);
  const legacy = resolveGateMemo({ repoRoot: root, check: 'gate', scopes: ['scope'] });
  assertMemo(legacy?.entry?.durationMs === 9, 'a pre-identity line resolves as a gate certificate');
  for (let index = 0; index < GATE_MEMO_ENTRY_LIMIT + 5; index += 1) {
    recordGateMemoEntry({ storePath, entry: { ...entry, digest: `d-cap-${index}` } });
  }
  assertMemo(readGateMemoEntries(storePath).length === GATE_MEMO_ENTRY_LIMIT, 'the store keeps the newest entries');
}

function runMemoDisableSelfTest(root: string): void {
  const previous = process.env.QUALITY_GATE_MEMO;
  process.env.QUALITY_GATE_MEMO = 'off';
  try {
    assertMemo(
      resolveGateMemo({ repoRoot: root, check: 'gate', scopes: ['scope'] }) === undefined,
      'off switch disables the memo'
    );
  } finally {
    if (previous === undefined) delete process.env.QUALITY_GATE_MEMO;
    else process.env.QUALITY_GATE_MEMO = previous;
  }
}

export async function runGateMemoSelfTest(): Promise<void> {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-gate-memo-'));
  // An ambient QUALITY_GATE_MEMO=off (a forced-live gate run) would disable resolveGateMemo for
  // every assertion below; the suite tests the memo itself, so it runs with the switch cleared
  // and runMemoDisableSelfTest sets it explicitly.
  const previous = process.env.QUALITY_GATE_MEMO;
  delete process.env.QUALITY_GATE_MEMO;
  try {
    createMemoFixture(root);
    runMemoDigestSelfTest(root);
    runMemoWidePathSelfTest(root);
    runMemoStoreSelfTest(root);
    runMemoDisableSelfTest(root);
    await runMemoConvergenceSelfTest(root);
    runMemoCarryOverSelfTest(root);
  } finally {
    if (previous !== undefined) process.env.QUALITY_GATE_MEMO = previous;
    fs.rmSync(root, { recursive: true, force: true });
  }
}
