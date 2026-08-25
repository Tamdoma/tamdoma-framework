import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { IssuesConfig } from '../lifecycle/lifecycle-model';
import { readConfig } from '../lifecycle/config-state-codec';
import {
  QUALITY_MAINTAINER_BUILD_PATHS,
  QUALITY_MAINTAINER_DOCS_PATHS,
  QUALITY_MAINTAINER_FORMAT_PATHS,
  QUALITY_MAINTAINER_SELF_TEST_PATHS,
  QUALITY_PRETTIER_ARGS
} from './quality-contract';
import { withGateMemo } from './gate-memo';
import { runWithHangRetry } from './quality-command';

// The maintainer chain reads beyond the analyzed scopes: the maintainer format chunk checks docs and
// README.md, the doc-budget lint reads every skill contract, and the dependency-cruiser self-test
// cruises with the repository-root config. Those surfaces join the digest so a certificate cannot
// survive an edit the chain would have seen.
const MAINTAINER_EXTRA_SCOPES = ['docs', 'README.md', 'skills', 'dependency-cruiser.config.cjs'];

// Mirrors the package.json sub-scripts so each stage keeps its own name in failure output; the
// scripts themselves stay the single definition of what each stage runs. package.json is inside the
// analyzed scripts scope, so editing a stage definition invalidates existing certificates.
export const MAINTAINER_CHAIN = [
  'quality',
  'quality:chunk:maintainer',
  'test',
  'test:self:maintainer',
  'build:maintainer'
];

// What each stage reads beyond the analyzed scopes, so its certificate is keyed by its own inputs
// rather than the whole chain's union: an edit under docs reruns the stages that read docs and
// nothing else. A stage whose read set is uncertain stays keyed broad.
const MAINTAINER_STEP_SCOPES: Record<string, readonly string[]> = {
  quality: ['dependency-cruiser.config.cjs'],
  'quality:chunk:maintainer': ['docs', 'README.md', 'skills'],
  test: [],
  'test:self:maintainer': ['docs', 'README.md', 'skills', 'dependency-cruiser.config.cjs'],
  'build:maintainer': ['skills']
};

// A stage that produces nothing for this long is hung, not slow: the whole chain finishes well
// inside this ceiling on a healthy machine, and the hang-retry policy kills and retries once
// before raising for an environmental block.
const MAINTAINER_STEP_TIMEOUT_MS = 1_800_000;

// The same contract `planMaintainerStep` applies to its operand list, applied to whole stages: the
// stage list is canonical, the repository is not. A consumer receives the gate but not every surface
// the canonical repository runs it over — `tests/` carries no payload files and the repository-root
// dependency-cruiser config is canonical-only — so a stage whose own input is absent records the
// skip and continues instead of failing a chain over content the consumer was never given.
function absentStepInputs(request: { repoRoot: string; scriptsDir: string }, script: string): string[] {
  const hasTestFiles = (directory: string): boolean =>
    fs.existsSync(directory) && fs.readdirSync(directory).some((entry) => entry.includes('.test.'));
  const required: Record<string, readonly { present: boolean; path: string }[]> = {
    test: [
      {
        present: hasTestFiles(path.join(request.scriptsDir, 'tests')),
        path: path.join(request.scriptsDir, 'tests')
      }
    ],
    'test:self:maintainer': [
      {
        present: fs.existsSync(path.join(request.repoRoot, 'dependency-cruiser.config.cjs')),
        path: path.join(request.repoRoot, 'dependency-cruiser.config.cjs')
      }
    ]
  };
  return (required[script] ?? [])
    .filter((entry) => !entry.present)
    .map((entry) => path.relative(request.repoRoot, entry.path).replace(/\\/g, '/'));
}

// Only the quality stage selects lane-scoped findings against main; every other stage is a pure
// function of its content scopes, so its certificate survives unrelated commits to main.
function runMaintainerStep(
  request: { repoRoot: string; scriptsDir: string; scopes: readonly string[] },
  script: string
): Promise<void> {
  return withGateMemo({
    repoRoot: request.repoRoot,
    check: `maintainer:${script}`,
    scopes: [...request.scopes, ...MAINTAINER_STEP_SCOPES[script]],
    anchored: script === 'quality',
    run: () => {
      // Named rather than silent, matching `runMaintainerStepCli`: a stage that quietly covers
      // nothing must not read as a stage that ran and passed.
      const absent = absentStepInputs(request, script);
      if (absent.length !== 0) {
        console.log(`maintainer:${script}: skipped absent ${absent.join(' ')}`);
        return Promise.resolve();
      }
      runWithHangRetry({
        label: `maintainer:${script}`,
        operation: 'bun',
        args: ['run', script],
        cwd: request.scriptsDir,
        timeoutMs: MAINTAINER_STEP_TIMEOUT_MS
      });
      return Promise.resolve();
    }
  });
}

// The outer whole-chain certificate stays anchored: its quality stage is, and an adoption here must
// never survive an anchor move that stage would have seen.
export async function runMaintainerGate(request: {
  repoRoot: string;
  scriptsDir: string;
  scopes: readonly string[];
}): Promise<void> {
  await withGateMemo({
    repoRoot: request.repoRoot,
    check: 'maintainer',
    scopes: [...request.scopes, ...MAINTAINER_EXTRA_SCOPES],
    run: async () => {
      for (const script of MAINTAINER_CHAIN) await runMaintainerStep(request, script);
    }
  });
}

// The analyzed scopes as the gate keys them, normalized to posix form so a certificate recorded
// from any invocation shape resolves identically.
export function maintainerAnalyzedScopes(config: IssuesConfig): string[] {
  return [config.scripts_dir, ...(config.quality?.analyzed_scopes ?? [])].map((scope) =>
    path.posix.normalize(scope.replace(/\\/g, '/'))
  );
}

// The outer whole-chain certificate's exact scope set, shared with the lifecycle preflight verb so
// replay adoption keys its store lookup precisely as the recording run did.
export function maintainerGateOuterScopes(config: IssuesConfig): string[] {
  return [...maintainerAnalyzedScopes(config), ...MAINTAINER_EXTRA_SCOPES];
}

// Walk up to the nearest initialized repository root: two levels for a live issues/.scripts
// checkout, further for the payload copy nested under skills/init-issues/payload/.
export function resolveInitializedRepoRoot(startDir: string): string {
  let repoRoot = startDir;
  while (!fs.existsSync(path.join(repoRoot, 'issues', 'config.yaml'))) {
    const parent = path.dirname(repoRoot);
    if (parent === repoRoot) throw new Error(`No issues/config.yaml above ${startDir}`);
    repoRoot = parent;
  }
  return repoRoot;
}

// One command over the whole surviving operand list, or one command per operand: prettier and
// `bun build` take every target in a single invocation, while the doc-budget lint and the external
// self-tests are separate programs that happen to share a step.
type MaintainerStepShape = 'single' | 'per-target';

interface MaintainerStepDefinition {
  paths: readonly string[];
  shape: MaintainerStepShape;
  // Built from the surviving targets only, so a step never receives an operand the repository lacks.
  command: (targets: readonly string[], scriptsDir: string) => { operation: string; args: string[] };
}

const MAINTAINER_STEP_DEFINITIONS: Record<string, MaintainerStepDefinition> = {
  format: {
    paths: QUALITY_MAINTAINER_FORMAT_PATHS,
    shape: 'single',
    command: (targets, scriptsDir) => ({
      operation: path.join(scriptsDir, 'node_modules', '.bin', 'prettier'),
      args: [...QUALITY_PRETTIER_ARGS, '--check', ...targets]
    })
  },
  docs: {
    paths: QUALITY_MAINTAINER_DOCS_PATHS,
    shape: 'per-target',
    command: (targets) => ({ operation: 'bun', args: ['--no-install', ...targets] })
  },
  'self-test': {
    paths: QUALITY_MAINTAINER_SELF_TEST_PATHS,
    shape: 'per-target',
    command: (targets) => ({ operation: 'bun', args: ['--no-install', ...targets, '--self-test'] })
  },
  build: {
    paths: QUALITY_MAINTAINER_BUILD_PATHS,
    shape: 'single',
    command: (targets) => ({
      operation: 'bun',
      args: ['build', ...targets, '--target', 'bun', '--outdir', 'issues/run/quality/maintainer-build']
    })
  }
};

// Derived from the runtime table rather than declared beside it, so a step can never be named in the
// type and absent from what actually runs.
export const MAINTAINER_STEP_NAMES = Object.keys(MAINTAINER_STEP_DEFINITIONS);

interface MaintainerStepPlan {
  targets: string[];
  skipped: string[];
  commands: { operation: string; args: string[] }[];
}

// The whole point of the verb: the operand list is canonical, the repository is not. A consumer that
// never received README.md or the skills tree runs the same step over whatever it does have. Pure, so
// the filtering, the batching and the refusal are all provable without spawning anything.
export function planMaintainerStep(repoRoot: string, scriptsDir: string, step: string): MaintainerStepPlan {
  const definition = MAINTAINER_STEP_DEFINITIONS[step];
  if (definition === undefined)
    throw new Error(`Usage: quality.ts maintainer-step <${MAINTAINER_STEP_NAMES.join('|')}>`);
  const targets = definition.paths.filter((target) => fs.existsSync(path.join(repoRoot, target)));
  const skipped = definition.paths.filter((target) => !targets.includes(target));
  const batches = targets.length === 0 ? [] : definition.shape === 'single' ? [targets] : targets.map((one) => [one]);
  return { targets, skipped, commands: batches.map((batch) => definition.command(batch, scriptsDir)) };
}

export function runMaintainerStepCli(step: string): void {
  const repoRoot = resolveInitializedRepoRoot(path.resolve(import.meta.dir, '..'));
  const config = readConfig(repoRoot);
  const scriptsDir = path.join(repoRoot, ...config.scripts_dir.split('/'));
  const plan = planMaintainerStep(repoRoot, scriptsDir, step);
  // Named rather than silent: a step that quietly covers less than its list reads as a pass over the
  // whole surface, which is how a consumer gate ends up green without checking anything.
  if (plan.skipped.length !== 0) console.log(`maintainer-step ${step}: skipped absent ${plan.skipped.join(' ')}`);
  if (plan.commands.length === 0) {
    console.log(`maintainer-step ${step}: no targets present`);
    return;
  }
  for (const { operation, args } of plan.commands) {
    runWithHangRetry({
      label: `maintainer-step:${step}:${args.join(' ')}`,
      operation,
      args,
      cwd: repoRoot,
      timeoutMs: MAINTAINER_STEP_TIMEOUT_MS
    });
  }
}

function writeFixtureTarget(root: string, relative: string): void {
  const absolute = path.join(root, relative);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, '\n');
}

// A misspelled operand must name the verb's own step list rather than resolving to an empty plan,
// which would read as a step that ran and found nothing.
function assertUnknownMaintainerStepRefused(root: string, scriptsDir: string): void {
  try {
    planMaintainerStep(root, scriptsDir, 'formatt');
    throw new Error('maintainer-step self-test: unknown step accepted');
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes(`maintainer-step <${MAINTAINER_STEP_NAMES.join('|')}>`))
      throw error;
  }
}

// The guarantee is that a canonical operand the repository lacks never reaches a command line, so the
// fixture repository holds a deliberate subset of each step's declared list and the plan is read
// rather than run. The refusal case is here too: an unnamed step must print the verb's own usage.
export function runMaintainerStepSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'maintainer-step-self-test-'));
  try {
    const scriptsDir = path.join(root, 'issues', '.scripts');
    fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
    writeFixtureTarget(root, 'README.md');
    const format = planMaintainerStep(root, scriptsDir, 'format');
    if (format.targets.join('|') !== 'docs|README.md' || format.skipped.join('|') !== 'issues/config.yaml')
      throw new Error('maintainer-step self-test: absent operand not filtered and named');
    if (format.commands.length !== 1 || format.commands[0].args.slice(-2).join('|') !== 'docs|README.md')
      throw new Error('maintainer-step self-test: single shape must pass every target in one command');

    // Read before the build operands exist, and against a `single` step: a `per-target` step batches
    // to nothing on its own, so only this shape can tell the zero-target return from a command that
    // would have run with an empty operand list.
    const empty = planMaintainerStep(root, scriptsDir, 'build');
    if (empty.commands.length !== 0 || empty.skipped.join('|') !== QUALITY_MAINTAINER_BUILD_PATHS.join('|'))
      throw new Error('maintainer-step self-test: zero surviving targets must spawn nothing');

    writeFixtureTarget(root, 'issues/.scripts/merge-branch.ts');
    writeFixtureTarget(root, 'herdr/plugin.ts');
    const perTarget = planMaintainerStep(root, scriptsDir, 'self-test');
    if (
      perTarget.commands.length !== 2 ||
      perTarget.commands.map((command) => command.args.join(' ')).join('|') !==
        '--no-install issues/.scripts/merge-branch.ts --self-test|--no-install herdr/plugin.ts --self-test'
    ) {
      throw new Error('maintainer-step self-test: per-target shape must spawn one command per target');
    }

    assertUnknownMaintainerStepRefused(root, scriptsDir);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export async function runMaintainerGateCli(): Promise<void> {
  const repoRoot = resolveInitializedRepoRoot(path.resolve(import.meta.dir, '..'));
  const config = readConfig(repoRoot);
  const scopes = maintainerAnalyzedScopes(config);
  await runMaintainerGate({
    repoRoot,
    scriptsDir: path.join(repoRoot, ...config.scripts_dir.split('/')),
    scopes
  });
}
