import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { gateInputDigest, gateRunStoreDir } from './gate-memo.ts';
import { formatEntryExecutionLine } from './entry-execution.ts';
import { runGuardedEntry, runZeroAssertionGuardSelfTest } from './zero-assertion-guard.ts';
import { staticClosure } from './quality-size-audit.ts';
import { QualityCommandError, spawnSyncCommand, type CommandRequest, type CommandRunner } from './quality-command.ts';
import type { GateStep, QualityReport } from './quality-contract.ts';

// Per-entrypoint certificates for the self-test tiers: an entry whose static import closure hashed
// identical to its last green run adopts that result instead of spawning, so a rerun after one red
// pays only for the red and the invalidated. The policy is deliberately fail-closed and bounded:
// an unattributable closure never certifies, certificates expire, each run live-executes a sampled
// canary from the adopted set (a canary red under a standing certificate is a keying alarm, not a
// flake), and a repeatedly red entry is quarantined out of adoption until it proves itself twice.

const SELF_TEST_STEPS: readonly GateStep[] = ['test-self-unit', 'test-self-full'];
// M1: a stitched certificate is evidence with a shelf life; past it the entry runs live again.
const CERT_TTL_MS = 24 * 60 * 60 * 1000;
const CERT_STORE_LIMIT = 400;
const LEDGER_LIMIT = 500;
// M7/M8: at this many recorded reds the entry is quarantined and a seed is filed.
const FLAKE_THRESHOLD = 3;
const QUARANTINE_EXIT_GREENS = 2;
// M2: live-run this many sampled adopted entries per process, to catch under-keyed certificates.
const CANARY_QUOTA = 2;
const CANARY_RATE = 0.2;
// M9: failure text that names the machine rather than the assertion.
const ENVIRONMENTAL_PATTERN = /ETIMEDOUT|EAGAIN|EBUSY|hung at \d+ms/;

interface SelfTestCertificate {
  readonly entry: string;
  readonly digest: string;
  readonly recordedAt: string;
}

interface FlakeRow {
  readonly entry: string;
  readonly red: boolean;
  readonly kind: 'environmental' | 'assertion' | 'recovery';
  readonly at: string;
}

function storeFile(repoRoot: string, name: string): string {
  return path.join(gateRunStoreDir(repoRoot), name);
}

function readRows<T>(file: string): readonly T[] {
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => line.length !== 0)
    .map((line) => JSON.parse(line) as T);
}

function writeRows<T>(file: string, rows: readonly T[], limit: number): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    `${rows
      .slice(-limit)
      .map((row) => JSON.stringify(row))
      .join('\n')}\n`
  );
}

// M4: the closure is the certificate's whole input set, so a closure the repository cannot express
// as tracked pathspecs — any file outside the repository root — certifies nothing.
export function closureScopes(repoRoot: string, entryAbs: string): readonly string[] | undefined {
  const scopes = staticClosure(entryAbs).map((file) => path.relative(repoRoot, file).replace(/\\/g, '/'));
  return scopes.some((scope) => scope.startsWith('..')) ? undefined : [...scopes].sort();
}

// M9: an environmental red is the machine failing the suite; an assertion red is the suite failing
// the code. Only the taxonomy is decided here — nothing in this layer retries either kind.
export function classifyRedKind(message: string): 'environmental' | 'assertion' {
  return ENVIRONMENTAL_PATTERN.test(message) ? 'environmental' : 'assertion';
}

export interface FlakeState {
  readonly reds: number;
  readonly trailingGreens: number;
}

export function flakeState(rows: readonly FlakeRow[], entry: string): FlakeState {
  const own = rows.filter((row) => row.entry === entry);
  let trailingGreens = 0;
  for (let index = own.length - 1; index >= 0 && !own[index].red; index -= 1) trailingGreens += 1;
  return { reds: own.filter((row) => row.red).length, trailingGreens };
}

// M8: a quarantined entry's certificates stop being currency until it passes live twice in a row.
export function certificateAdoptable(request: {
  certificate: SelfTestCertificate | undefined;
  flake: FlakeState;
  nowMs: number;
}): boolean {
  return (
    request.certificate !== undefined &&
    request.nowMs - Date.parse(request.certificate.recordedAt) < CERT_TTL_MS &&
    (request.flake.reds < FLAKE_THRESHOLD || request.flake.trailingGreens >= QUARANTINE_EXIT_GREENS)
  );
}

function flakeSeedPath(repoRoot: string, entry: string): string {
  return path.join(repoRoot, 'issues', 'open', `self-test-flake-${path.basename(entry, '.ts')}.md`);
}

// M7: crossing the threshold files a portable seed once; the ledger keeps counting either way.
function maybeFileFlakeSeed(repoRoot: string, entry: string, rows: readonly FlakeRow[]): void {
  const own = rows.filter((row) => row.entry === entry && row.red);
  const seedPath = flakeSeedPath(repoRoot, entry);
  if (own.length < FLAKE_THRESHOLD || fs.existsSync(seedPath)) return;
  const kinds = [...new Set(own.map((row) => row.kind))].join(', ');
  fs.mkdirSync(path.dirname(seedPath), { recursive: true });
  fs.writeFileSync(
    seedPath,
    `# Self-test flake: ${entry}\n\nFiled mechanically by the quality gate flake ledger.\n\n` +
      `What happened: \`${entry}\` red ${own.length} times in gate runs (kinds: ${kinds}; last ${own[own.length - 1].at}).\n\n` +
      `What should happen: the suite passes deterministically under gate load, or its environmental sensitivity is isolated.\n\n` +
      `Standing effect: the entry is quarantined — its certificates are not adopted until two consecutive live greens.\n`
  );
}

export interface SelfTestMemoOptions {
  readonly repoRoot: string;
  readonly runner: CommandRunner;
  readonly report: QualityReport;
  readonly now?: () => number;
  readonly random?: () => number;
}

interface MemoStores {
  readonly certPath: string;
  readonly ledgerPath: string;
}

function recordGreen(request: {
  stores: MemoStores;
  repoRoot: string;
  entry: string;
  scopes: readonly string[];
  digest: string;
  hadReds: boolean;
  at: string;
}): void {
  // The torn-observation guard withGateMemo uses: certify only what one unmoved tree produced.
  if (gateInputDigest({ repoRoot: request.repoRoot, scopes: request.scopes, anchored: false }) === request.digest) {
    const rows = readRows<SelfTestCertificate>(request.stores.certPath).filter((row) => row.entry !== request.entry);
    writeRows(
      request.stores.certPath,
      [...rows, { entry: request.entry, digest: request.digest, recordedAt: request.at }],
      CERT_STORE_LIMIT
    );
  }
  if (request.hadReds) {
    const ledger = readRows<FlakeRow>(request.stores.ledgerPath);
    writeRows(
      request.stores.ledgerPath,
      [...ledger, { entry: request.entry, red: false, kind: 'recovery', at: request.at }],
      LEDGER_LIMIT
    );
  }
}

function recordRed(request: {
  stores: MemoStores;
  repoRoot: string;
  entry: string;
  message: string;
  at: string;
}): void {
  const ledger = [
    ...readRows<FlakeRow>(request.stores.ledgerPath),
    { entry: request.entry, red: true, kind: classifyRedKind(request.message), at: request.at }
  ];
  writeRows(request.stores.ledgerPath, ledger, LEDGER_LIMIT);
  maybeFileFlakeSeed(request.repoRoot, request.entry, ledger);
}

function dropCertificates(stores: MemoStores, entry: string): void {
  writeRows(
    stores.certPath,
    readRows<SelfTestCertificate>(stores.certPath).filter((row) => row.entry !== entry),
    CERT_STORE_LIMIT
  );
}

// M2: a canary red while its certificate stood is not a flake — it is the memo adopting something
// reality disagrees with. The certificate is dropped and the failure renamed so it cannot be read
// as an ordinary suite red.
function keyingAlarm(entry: string, cause: Error): Error {
  return new Error(
    `quality self-test certificate keying alarm: ${entry} red while a standing certificate matched its closure digest; certificate dropped, attribution needs investigation. cause: ${cause.message}`,
    { cause }
  );
}

async function runLive(request: {
  options: SelfTestMemoOptions;
  stores: MemoStores;
  command: CommandRequest;
  entry: string;
  scopes: readonly string[];
  digest: string;
  hadReds: boolean;
  canary: boolean;
}): ReturnType<CommandRunner> {
  const at = new Date((request.options.now ?? Date.now)()).toISOString();
  try {
    const result = await runGuardedEntry(request.options.runner, request.command, request.options.report);
    recordGreen({
      stores: request.stores,
      repoRoot: request.options.repoRoot,
      entry: request.entry,
      scopes: request.scopes,
      digest: request.digest,
      hadReds: request.hadReds,
      at
    });
    return result;
  } catch (error) {
    if (!(error instanceof QualityCommandError)) throw error;
    recordRed({
      stores: request.stores,
      repoRoot: request.options.repoRoot,
      entry: request.entry,
      message: error.message,
      at
    });
    if (request.canary) {
      dropCertificates(request.stores, request.entry);
      throw keyingAlarm(request.entry, error);
    }
    throw error;
  }
}

function memoBypassed(command: CommandRequest): boolean {
  return (
    !SELF_TEST_STEPS.includes(command.step) ||
    process.env.QUALITY_GATE_MEMO === 'off' ||
    process.env.QUALITY_SELF_TEST_MEMO === 'off'
  );
}

// Past the memo but not past the guard: a self-test entry forced live still reports its execution.
function unmemoizedRun(options: SelfTestMemoOptions, command: CommandRequest): ReturnType<CommandRunner> {
  return SELF_TEST_STEPS.includes(command.step)
    ? runGuardedEntry(options.runner, command, options.report)
    : options.runner(command);
}

// The memoizing decorator over the gate's command runner. Only self-test tier requests are touched;
// everything else passes through. QUALITY_GATE_MEMO=off or QUALITY_SELF_TEST_MEMO=off forces every
// entry live, which is also how the parity and count self-tests see an undecorated world. Every
// live self-test entry, memoized or forced, runs under the zero-assertion guard.
export function memoizedSelfTestRunner(options: SelfTestMemoOptions): CommandRunner {
  const stores: MemoStores = {
    certPath: storeFile(options.repoRoot, 'self-test-certificates.jsonl'),
    ledgerPath: storeFile(options.repoRoot, 'self-test-flake-ledger.jsonl')
  };
  let canaryQuota = CANARY_QUOTA;
  return async (command) => {
    if (memoBypassed(command) || command.entry === undefined) return unmemoizedRun(options, command);
    const entryAbs = command.args[1];
    const scopes = closureScopes(options.repoRoot, entryAbs);
    if (scopes === undefined) {
      options.report(command.step, `quality: step=${command.step} self-test-memo=fail-closed entry=${command.entry}`);
      return runGuardedEntry(options.runner, command, options.report);
    }
    const digest = gateInputDigest({ repoRoot: options.repoRoot, scopes, anchored: false });
    const certificate = readRows<SelfTestCertificate>(stores.certPath).findLast(
      (row) => row.entry === command.entry && row.digest === digest
    );
    const flake = flakeState(readRows<FlakeRow>(stores.ledgerPath), command.entry);
    const nowMs = (options.now ?? Date.now)();
    const live = {
      options,
      stores,
      command,
      entry: command.entry,
      scopes,
      digest,
      hadReds: flake.reds > 0
    };
    if (!certificateAdoptable({ certificate, flake, nowMs })) return runLive({ ...live, canary: false });
    if (canaryQuota > 0 && (options.random ?? Math.random)() < CANARY_RATE) {
      canaryQuota -= 1;
      options.report(command.step, `quality: step=${command.step} self-test-memo=canary entry=${command.entry}`);
      return runLive({ ...live, canary: true });
    }
    options.report(
      command.step,
      `quality: step=${command.step} self-test-memo=adopted entry=${command.entry} recordedAt=${certificate?.recordedAt}`
    );
    return { status: 0, signal: null, stdout: '', stderr: '' };
  };
}

function assertMemoTest(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality self-test memo self-test: ${message}`);
}

interface MemoFixture {
  readonly root: string;
  readonly command: CommandRequest;
  runs: number;
  redMessage: string | undefined;
  runner: CommandRunner;
}

function createSelfTestMemoFixture(parent: string): MemoFixture {
  const root = path.join(parent, 'repo');
  fs.mkdirSync(root, { recursive: true });
  const git = (args: readonly string[]): void => {
    const outcome = spawnSyncCommand({
      label: `memo fixture git ${args[0]}`,
      operation: 'git',
      args: ['-C', root, ...args],
      cwd: root,
      timeoutMs: 120_000,
      capture: true
    });
    if (outcome.status !== 0) throw new Error(`quality self-test memo self-test: git ${args.join(' ')} failed`);
  };
  fs.writeFileSync(path.join(root, 'entry.ts'), "import './dep.ts';\n");
  fs.writeFileSync(path.join(root, 'dep.ts'), 'export const dep = 1;\n');
  fs.writeFileSync(path.join(root, 'unrelated.ts'), 'export const unrelated = 1;\n');
  git(['init', '-b', 'main']);
  git(['config', 'user.email', 'memo@fixture']);
  git(['config', 'user.name', 'memo fixture']);
  git(['add', '.']);
  git(['commit', '-m', 'seed']);
  const fixture: MemoFixture = {
    root,
    command: {
      step: 'test-self-full',
      operation: 'bun',
      args: ['--no-install', path.join(root, 'entry.ts'), '--self-test'],
      cwd: root,
      entry: 'entry.ts'
    },
    runs: 0,
    redMessage: undefined,
    runner: (request) => {
      fixture.runs += 1;
      if (fixture.redMessage !== undefined) {
        const result = { status: 1, signal: null, stdout: '', stderr: fixture.redMessage };
        return Promise.reject(
          new QualityCommandError(result, `Quality command failed: ${JSON.stringify({ ...request, ...result })}`)
        );
      }
      return Promise.resolve({ status: 0, signal: null, stdout: `${formatEntryExecutionLine(1)}\n`, stderr: '' });
    }
  };
  return fixture;
}

function memoRunnerFor(fixture: MemoFixture, overrides?: Partial<SelfTestMemoOptions>): CommandRunner {
  return memoizedSelfTestRunner({
    repoRoot: fixture.root,
    runner: fixture.runner,
    report: () => {},
    random: () => 1,
    ...overrides
  });
}

async function runMemoMutationSelfTest(fixture: MemoFixture): Promise<void> {
  const memo = memoRunnerFor(fixture);
  await memo(fixture.command);
  assertMemoTest(fixture.runs === 1, 'the first run executes live and certifies');
  await memo(fixture.command);
  assertMemoTest(fixture.runs === 1, 'an unchanged closure adopts the certificate');
  fs.writeFileSync(path.join(fixture.root, 'dep.ts'), 'export const dep = 2;\n');
  await memo(fixture.command);
  assertMemoTest(fixture.runs === 2, 'a mutation inside the closure invalidates the certificate');
  fs.writeFileSync(path.join(fixture.root, 'unrelated.ts'), 'export const unrelated = 2;\n');
  await memo(fixture.command);
  assertMemoTest(fixture.runs === 2, 'a mutation outside the closure leaves the certificate standing');
  const off = memoRunnerFor(fixture);
  process.env.QUALITY_SELF_TEST_MEMO = 'off';
  try {
    await off(fixture.command);
  } finally {
    delete process.env.QUALITY_SELF_TEST_MEMO;
  }
  assertMemoTest(fixture.runs === 3, 'the off switch forces a live run past a standing certificate');
}

async function runMemoTtlSelfTest(fixture: MemoFixture): Promise<void> {
  const certPath = storeFile(fixture.root, 'self-test-certificates.jsonl');
  const backdated = readRows<SelfTestCertificate>(certPath).map((row) =>
    row.entry === 'entry.ts' ? { ...row, recordedAt: new Date(Date.now() - CERT_TTL_MS - 60_000).toISOString() } : row
  );
  writeRows(certPath, backdated, CERT_STORE_LIMIT);
  const before = fixture.runs;
  await memoRunnerFor(fixture)(fixture.command);
  assertMemoTest(fixture.runs === before + 1, 'an expired certificate runs live');
  await memoRunnerFor(fixture)(fixture.command);
  assertMemoTest(fixture.runs === before + 1, 'the live rerun re-certifies and adopts again');
}

async function runMemoCanaryAlarmSelfTest(fixture: MemoFixture): Promise<void> {
  const canary = memoRunnerFor(fixture, { random: () => 0 });
  fixture.redMessage = 'expected certificate world to match reality';
  const outcome = await canary(fixture.command).then(
    () => undefined,
    (error: unknown) => (error instanceof Error ? error : new Error(String(error)))
  );
  fixture.redMessage = undefined;
  assertMemoTest(
    outcome !== undefined && outcome.message.includes('certificate keying alarm'),
    'a canary red under a standing certificate raises the keying alarm'
  );
  const before = fixture.runs;
  await memoRunnerFor(fixture)(fixture.command);
  assertMemoTest(fixture.runs === before + 1, 'the alarm drops the certificate so the next run is live');
}

async function runMemoQuarantineSelfTest(fixture: MemoFixture): Promise<void> {
  fixture.redMessage = 'spawnSync git ETIMEDOUT under load';
  for (let round = 0; round < FLAKE_THRESHOLD - 1; round += 1) {
    fs.writeFileSync(path.join(fixture.root, 'dep.ts'), `export const dep = ${10 + round};\n`);
    await memoRunnerFor(fixture)(fixture.command).catch(() => {});
  }
  fixture.redMessage = undefined;
  const seedPath = flakeSeedPath(fixture.root, 'entry.ts');
  assertMemoTest(fs.existsSync(seedPath), 'crossing the flake threshold files a seed');
  assertMemoTest(fs.readFileSync(seedPath, 'utf8').includes('environmental'), 'the seed names the failure kind');
  const before = fixture.runs;
  await memoRunnerFor(fixture)(fixture.command);
  await memoRunnerFor(fixture)(fixture.command);
  assertMemoTest(fixture.runs === before + 2, 'a quarantined entry runs live even with a fresh certificate');
  await memoRunnerFor(fixture)(fixture.command);
  assertMemoTest(fixture.runs === before + 2, 'two consecutive live greens release the quarantine');
}

async function runMemoFailClosedSelfTest(parent: string, fixture: MemoFixture): Promise<void> {
  fs.writeFileSync(path.join(parent, 'outside.ts'), 'export const outside = 1;\n');
  fs.writeFileSync(path.join(fixture.root, 'escaping.ts'), "import '../outside.ts';\n");
  assertMemoTest(
    closureScopes(fixture.root, path.join(fixture.root, 'escaping.ts')) === undefined,
    'a closure escaping the repository is unattributable'
  );
  const command: CommandRequest = {
    ...fixture.command,
    args: ['--no-install', path.join(fixture.root, 'escaping.ts'), '--self-test'],
    entry: 'escaping.ts'
  };
  const memo = memoRunnerFor(fixture);
  const before = fixture.runs;
  await memo(command);
  await memo(command);
  assertMemoTest(fixture.runs === before + 2, 'an unattributable entry never adopts');
}

export async function runSelfTestMemoSelfTest(): Promise<void> {
  assertMemoTest(
    classifyRedKind('spawnSync git ETIMEDOUT: {...}') === 'environmental',
    'timeout text is environmental'
  );
  assertMemoTest(
    classifyRedKind('gate: fixture hung at 5ms; killed') === 'environmental',
    'hang text is environmental'
  );
  assertMemoTest(classifyRedKind('expected 1 to equal 2') === 'assertion', 'assertion text is an assertion red');
  await runZeroAssertionGuardSelfTest();
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-self-test-memo-'));
  // The suite tests the memo itself, so it runs with the ambient off switches cleared.
  const previousGate = process.env.QUALITY_GATE_MEMO;
  const previousSelf = process.env.QUALITY_SELF_TEST_MEMO;
  delete process.env.QUALITY_GATE_MEMO;
  delete process.env.QUALITY_SELF_TEST_MEMO;
  try {
    const fixture = createSelfTestMemoFixture(parent);
    await runMemoMutationSelfTest(fixture);
    await runMemoTtlSelfTest(fixture);
    await runMemoCanaryAlarmSelfTest(fixture);
    await runMemoQuarantineSelfTest(fixture);
    await runMemoFailClosedSelfTest(parent, fixture);
    console.log('quality self-test memo: self-test ok');
  } finally {
    if (previousGate !== undefined) process.env.QUALITY_GATE_MEMO = previousGate;
    if (previousSelf !== undefined) process.env.QUALITY_SELF_TEST_MEMO = previousSelf;
    fs.rmSync(parent, { recursive: true, force: true });
  }
}
