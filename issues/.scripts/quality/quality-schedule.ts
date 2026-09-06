import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH,
  readDependencyCruiserSoftenedEdgeCensus
} from '../assert-dependency-cruiser-analysis.ts';
import {
  GATE_EXTRA_STEPS,
  GATE_STEPS,
  QUALITY_STEPS,
  type GateExtraStep,
  type GateStep,
  type QualityContext,
  type QualityReport,
  type QualityStep
} from './quality-contract.ts';
import { runEvidenceDigestSelfTest, runEvidenceDigestStep } from './evidence-digest.ts';
import { runLintHangMarkerSelfTest } from './diff-gate-hang-checks.ts';
import { runGateMemoEvidenceSelfTest } from './gate-memo-evidence-checks.ts';
import { runSecretsStep, runSecretsStepSelfTest, SECRETS_SCANNER } from './secrets-step.ts';
import { buildEntries, repoPath, selfTestPlan } from './quality-discovery.ts';
import { countFixtureWorld } from './quality-count-fixtures.ts';
import {
  QualityAggregateError,
  QualityCommandError,
  type CommandRequest,
  type CommandRunner
} from './quality-command.ts';

export type QualityRunners = Record<QualityStep, (context: QualityContext) => Promise<void>>;

// The gate-only steps run beside the runner steps inside the aggregate and nowhere else.
const GATE_EXTRA_RUNNERS: Record<GateExtraStep, (context: QualityContext) => Promise<void>> = {
  secrets: runSecretsStep,
  'evidence-digest': runEvidenceDigestStep
};

// Reports are collected per step and rendered in contract order once the run settles: the aggregate
// gate overlaps independent commands, so completion order is a property of the machine while the
// observable order stays the step contract's.
export function createReportSink(): { report: QualityReport; flush: () => void } {
  const lines = new Map<GateStep, string[]>();
  return {
    report: (step, line) => {
      const collected = lines.get(step);
      if (collected === undefined) lines.set(step, [line]);
      else collected.push(line);
    },
    flush: () => {
      for (const step of GATE_STEPS) for (const line of lines.get(step) ?? []) console.log(line);
    }
  };
}

function asError(reason: unknown): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

function settledFailures(outcomes: readonly PromiseSettledResult<unknown>[]): Error[] {
  return outcomes.flatMap((outcome) => (outcome.status === 'rejected' ? [asError(outcome.reason)] : []));
}

// Every started entry settles before a step reports: a concurrent failure must not cancel the
// siblings whose evidence the reader needs, and the entries are raised in their discovered order.
export async function settleEntries(
  context: QualityContext,
  step: QualityStep,
  requests: readonly CommandRequest[]
): Promise<void> {
  const failures = settledFailures(await Promise.allSettled(requests.map((request) => context.runCommand(request))));
  if (failures.length > 0) throw failures.length === 1 ? failures[0] : new QualityAggregateError(failures);
  context.report(step, `quality: step=${step} completed=${requests.length}`);
}

// The aggregate gate: every step the generated contract names is started, every started step
// settles, and the failures are raised together in contract order so the exit result is the first
// one the contract names rather than the first the machine happened to finish.
export async function runGate(context: QualityContext, runners: QualityRunners): Promise<void> {
  const failures = settledFailures(
    await Promise.allSettled([
      ...QUALITY_STEPS.map((step) => runners[step](context)),
      ...GATE_EXTRA_STEPS.map((step) => GATE_EXTRA_RUNNERS[step](context))
    ])
  );
  if (failures.length > 0) throw new QualityAggregateError(failures);
}

function writeSimulatedArtifact(request: CommandRequest): void {
  const write = (file: string, body: string): void => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, body);
  };
  const valueAfter = (flag: string): string => request.args[request.args.indexOf(flag) + 1];
  if (request.step === 'architecture') {
    write(path.join(request.cwd, '.dependency-cruiser-known-violations.json'), '[]');
    write(path.join(request.cwd, DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH), '1\n');
    const softenedEdgeCount = readDependencyCruiserSoftenedEdgeCensus(
      path.join(request.cwd, DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH)
    );
    write(
      path.resolve(request.cwd, valueAfter('--output-to')),
      JSON.stringify({
        summary: { totalCruised: 1, error: 0, ignore: 0, violations: [] },
        modules: Array.from({ length: softenedEdgeCount }, () => ({
          dependencies: [{ rules: [{ name: 'fixture-softened-edge', severity: 'ignore' }] }]
        }))
      })
    );
  }
  if (request.step === 'duplication') {
    write(path.join(valueAfter('--output'), 'jscpd-report.json'), '{"statistics":{"total":{"sources":1}}}');
  }
  if (request.step === 'build') write(valueAfter('--outfile'), '');
}

// The gate-only steps read answers rather than artifacts: the scanner resolves to a fixture home
// reporting the fixture config's pin, the checkout sits on a non-item branch, and git sees no diff.
function simulatedStdout(request: CommandRequest): string {
  if (request.step === 'lint') return '[{}]';
  if (request.step === 'secrets' && request.operation === 'mise') return `${path.join(request.cwd, 'scanner-home')}\n`;
  if (request.step === 'secrets' && request.args[0] === '--version') return `${SECRETS_SCANNER} 0.0.0-fixture\n`;
  if (request.step === 'evidence-digest') return 'main\n';
  return '';
}

// A recorded stand-in for the analyzers: it produces the minimum artifact each step reads back, so
// the parity comparison measures what the gate schedules rather than what the machine can run.
interface FailureFixture {
  readonly step: GateStep;
  readonly entry: string;
  readonly status: number;
  readonly stdout: string;
  readonly stderr: string;
  readonly delayMs: number;
}

function recordingRunner(records: CommandRequest[], failing: readonly FailureFixture[]): CommandRunner {
  return async (request) => {
    records.push(request);
    const failure = failing.find((candidate) => candidate.step === request.step && candidate.entry === request.entry);
    if (failure !== undefined) {
      await Bun.sleep(failure.delayMs);
      const result = {
        status: failure.status,
        signal: null,
        stdout: failure.stdout,
        stderr: failure.stderr
      };
      throw new QualityCommandError(result, `Quality command failed: ${JSON.stringify({ ...request, ...result })}`);
    }
    writeSimulatedArtifact(request);
    return { status: 0, signal: null, stdout: simulatedStdout(request), stderr: '' };
  };
}

function probeContext(
  base: QualityContext,
  records: CommandRequest[],
  failing: readonly FailureFixture[]
): QualityContext {
  return { ...base, report: () => {}, runCommand: recordingRunner(records, failing) };
}

// The suite a run executes, independent of the order the machine finished it in: every command the
// gate issued, identified by the step it belongs to, the entry it targets, and the exact invocation.
function suiteFingerprint(records: readonly CommandRequest[]): string {
  return JSON.stringify(
    records
      .map((request) => ({
        step: request.step,
        entry: request.entry ?? null,
        operation: request.operation,
        args: request.args,
        cwd: request.cwd
      }))
      .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
  );
}

async function assertOneChildFailsTheAggregate(base: QualityContext, runners: QualityRunners): Promise<void> {
  const plan = selfTestPlan(base);
  const failing: FailureFixture = {
    step: 'test-self-unit',
    entry: repoPath(base, plan.unit[0]),
    status: 1,
    stdout: 'single stdout',
    stderr: 'single stderr',
    delayMs: 0
  };
  const records: CommandRequest[] = [];
  const outcome = await runGate(probeContext(base, records, [failing]), runners).then(
    () => undefined,
    (error: unknown) => asError(error)
  );
  if (!(outcome instanceof QualityAggregateError)) {
    throw new Error('quality self-test: one failing child must fail the aggregate');
  }
  const unitAt = outcome.message.indexOf('"step":"test-self-unit"');
  const buildAt = outcome.message.indexOf('"step":"build"');
  const settled = records.filter((request) => request.entry !== undefined).length;
  if (
    unitAt === -1 ||
    !outcome.message.includes(`"entry":"${failing.entry}"`) ||
    (buildAt !== -1 && unitAt > buildAt) ||
    settled !== plan.unit.length + plan.full.length + buildEntries(base).length
  ) {
    throw new Error(`quality self-test: aggregate failure evidence: ${outcome.message}`);
  }
}

async function assertConcurrentFailureEvidence(base: QualityContext, runners: QualityRunners): Promise<void> {
  const unitEntry = repoPath(base, selfTestPlan(base).unit[0]);
  const buildEntry = repoPath(base, buildEntries(base)[0]);
  const failures: readonly FailureFixture[] = [
    {
      step: 'test-self-unit',
      entry: unitEntry,
      status: 3,
      stdout: 'unit stdout evidence',
      stderr: 'unit stderr evidence',
      delayMs: 2
    },
    {
      step: 'build',
      entry: buildEntry,
      status: 5,
      stdout: 'build stdout evidence',
      stderr: 'build stderr evidence',
      delayMs: 0
    }
  ];
  const records: CommandRequest[] = [];
  const outcome = await runGate(probeContext(base, records, failures), runners).then(
    () => undefined,
    (error: unknown) => asError(error)
  );
  if (!(outcome instanceof QualityAggregateError)) {
    throw new Error('quality self-test: concurrent failures must fail the aggregate');
  }
  const unitAt = outcome.message.indexOf(`"entry":"${unitEntry}"`);
  const buildAt = outcome.message.indexOf(`"entry":"${buildEntry}"`);
  if (
    unitAt === -1 ||
    buildAt === -1 ||
    unitAt > buildAt ||
    !outcome.message.includes('unit stdout evidence') ||
    !outcome.message.includes('unit stderr evidence') ||
    !outcome.message.includes('build stdout evidence') ||
    !outcome.message.includes('build stderr evidence')
  ) {
    throw new Error(`quality self-test: concurrent failure evidence: ${outcome.message}`);
  }
}

// Suite parity: the aggregate gate runs the identical suite the direct step contract runs — the
// same steps, the same discovered self-test entries in each coverage tier, and the same build
// entries — and one failing child fails the whole aggregate with its step and entry named in
// contract order. Both sides are derived from the generated contract, never from a list written
// here, and both run against one fixture repository so the comparison measures scheduling.
export async function runSuiteParitySelfTest(runners: QualityRunners): Promise<void> {
  runLintHangMarkerSelfTest();
  await runSecretsStepSelfTest();
  await runEvidenceDigestSelfTest();
  await runGateMemoEvidenceSelfTest();
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-suite-parity-'));
  try {
    const { positive } = countFixtureWorld(root);
    if (Object.keys(runners).sort().join('|') !== [...QUALITY_STEPS].sort().join('|')) {
      throw new Error(
        `quality self-test: runner map differs from the step contract: ${Object.keys(runners).join('|')}`
      );
    }
    const stepRecords: CommandRequest[] = [];
    const stepContext = probeContext(positive, stepRecords, []);
    for (const step of QUALITY_STEPS) await runners[step](stepContext);
    for (const step of GATE_EXTRA_STEPS) await GATE_EXTRA_RUNNERS[step](stepContext);
    if (stepRecords.map((request) => request.step).join('|') !== stepModeContractOrder(stepRecords)) {
      throw new Error('quality self-test: step-mode records are not in contract order');
    }
    const gateRecords: CommandRequest[] = [];
    await runGate(probeContext(positive, gateRecords, []), runners);
    if (suiteFingerprint(stepRecords) !== suiteFingerprint(gateRecords)) {
      throw new Error(
        `quality self-test: aggregate suite differs from the step contract: ${JSON.stringify({
          steps: stepRecords.map((request) => `${request.step}:${request.entry ?? ''}`),
          gate: gateRecords.map((request) => `${request.step}:${request.entry ?? ''}`)
        })}`
      );
    }
    await assertOneChildFailsTheAggregate(positive, runners);
    await assertConcurrentFailureEvidence(positive, runners);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

// Step mode runs one step at a time, so its commands must appear grouped and in contract order.
// The gate's completion order is deliberately not asserted: overlap is the point, and parity is
// asserted on the order-independent fingerprint instead.
function stepModeContractOrder(records: readonly CommandRequest[]): string {
  const present = GATE_STEPS.filter((step) => records.some((request) => request.step === step));
  return present.flatMap((step) => records.filter((request) => request.step === step).map(() => step)).join('|');
}
