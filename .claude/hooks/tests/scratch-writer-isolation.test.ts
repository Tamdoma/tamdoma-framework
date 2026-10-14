/**
 * scratch-writer-isolation Test
 *
 * review-B F5 proofs for the writers whose scratch roots moved to os.tmpdir():
 *
 *  - Route/absent cases: each named writer runs as a real child (bun test or
 *    bun <script>) under a private TMPDIR. Every owned root must sit inside
 *    that TMPDIR with the writer's prefix, be observed mid-run, and be absent
 *    after the process exits. The checkout's .temp must be unchanged.
 *
 *  - Kept-evidence cases: writers whose default output is a caller-visible
 *    evidence/consumer holder keep that holder after exit; the case asserts
 *    the holder landed inside the private TMPDIR (route) instead of absence.
 *
 *  - Same-writer pair cases: two overlapping invocations of one fixture
 *    helper (site/site and network/network) must get disjoint roots, keep
 *    each other's files intact through one run's completion, and leave both
 *    roots absent. Same real-helper boundary as the cross-writer pair.
 *
 * Pinned leaks (report-only per repair brief; writer repair is out of scope):
 *  - apply-change-routes-* module tmpRoot has no cleanup call.
 *  - tamdoma-spec-setter-* roots in spec-sandbox-paths setter tests.
 *  - shutdown-site-* teardown work copies under TMPDIR: written by
 *    teardown-core (an unmoved writer), outside this leaf's prefix scope.
 *
 * Live-boundary writers (not spawnable without a live session or seeded
 * network; covered by code inspection, mapped in the leaf report):
 *  capture-landing/local/research/review/verify/website/stage-4-pitch,
 *  record-mockup-bundle, record-mockup-video, run-batch-lane-trace success
 *  path, run-effort-guard-live live session path (its stub-claude path is
 *  proven in scratch-writer-cleanup.test.ts), verify-network halt
 *  tempFindings (needs a seeded satellite network).
 *
 * Already proven elsewhere: the seven cleanup cases and the effort stub run
 * in scratch-writer-cleanup.test.ts (not duplicated here), the capture/flag
 * routing in dispatch-costs-route.test.ts, and the transcript export replay
 * in effort-guard-export.test.ts. tamdoma-hooks-spec-* roots come from the
 * test preload, not a moved writer. paths.ts, session-trace.ts,
 * stop-excluded-worker.ts and spine.ts introduce no os.tmpdir root.
 */

import { expect, test } from 'bun:test';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, watch, writeFileSync, type FSWatcher } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join, resolve } from 'node:path';

interface WriterCase {
  name: string;
  args?: readonly string[];
  argsFor?: (scratch: string) => readonly string[];
  envFor?: (scratch: string) => NodeJS.ProcessEnv;
  prepare?: (scratch: string) => void;
  prefixes: readonly string[];
  kept?: readonly string[];
  requireKept?: boolean;
  exitCodes?: readonly number[];
  stdin?: string;
  env?: NodeJS.ProcessEnv;
  note?: string;
  timeoutMs?: number;
}

interface ChildRun {
  child: ChildProcessWithoutNullStreams;
  exit: Promise<number | null>;
  output(): string;
}

const repoRoot: string = resolve(import.meta.dir, '../../..');

// Proof containers: a short fixed parent under the real system temp, so
// nested roots stay valid for unix-socket writers (playwright singleton).
// The inherited TMPDIR can be a deep per-run root whose length overflows
// chromium's SingletonSocket sun_path, so the parent anchors at /tmp.
const scratchParent: string = join('/tmp', 'swi');
mkdirSync(scratchParent, { recursive: true });

const makeScratch = (): string => mkdtempSync(join(scratchParent, 'w-'));

// One-shot driver file inside the private TMPDIR: holds a test open for
// holdMs so short-lived writer roots stay observable, then imports the real
// writer file so its module-scope allocation runs inside this process.
const holdDriver = (scratch: string, writerFile: string): string => {
  const driver: string = join(scratch, 'hold-driver.test.ts');
  writeFileSync(driver, [
    "import { test, expect } from 'bun:test';",
    'const holdMs = Number(process.env.HOLD_MS ?? 0);',
    "test('holds the writer root open while the parent verifies it', async () => {",
    '  await Bun.sleep(holdMs);',
    '  expect(1).toBe(1);',
    '});',
    'await import(' + JSON.stringify(writerFile) + ');',
    '',
  ].join('\n'));
  return driver;
};

const writers: readonly WriterCase[] = [
  {
    name: '.claude/hooks/tests/context7-connector.test.ts',
    args: ['test', './.claude/hooks/tests/context7-connector.test.ts', '-t', 'contract doc has exactly one bash block and no halt marker'],
    prefixes: ['context7-connector-tests-'],
  },
  {
    name: '.claude/hooks/tests/batch-size-fit.test.ts',
    args: ['test', './.claude/hooks/tests/batch-size-fit.test.ts', '-t', 'size-fit copies live under disjoint os.tmpdir roots removed by cleanup'],
    prefixes: ['batch-size-fit-', 'size-fit-'],
  },
  {
    name: '.claude/hooks/tests/batch-lane-rewrite.test.ts',
    args: ['test', './.claude/hooks/tests/batch-lane-rewrite.test.ts', '-t', '2: rewrite refuses dangling'],
    prefixes: ['batch-lane-rewrite-', 'batch-lane-scoped-sync-'],
  },
  {
    name: '.claude/hooks/tests/batch-scripts.test.ts',
    args: ['test', './.claude/hooks/tests/batch-scripts.test.ts', '-t', 'create emits one VALID handoff per non-empty batch'],
    prefixes: ['batch-scripts-'],
  },
  {
    name: '.claude/hooks/tests/inject-schema-facts.test.ts',
    args: ['test', './.claude/hooks/tests/inject-schema-facts.test.ts', '-t', 'reader error propagates'],
    prefixes: ['inject-schema-facts-'],
  },
  {
    name: '.claude/hooks/tests/apply-change-routes.test.ts',
    args: ['test', './.claude/hooks/tests/apply-change-routes.test.ts', '-t', 'recorded apply-change runs replay'],
    prefixes: ['apply-change-proof-'],
    kept: ['apply-change-routes-'],
    requireKept: true,
    note: 'pinned leak: apply-change-routes-* module tmpRoot is never removed',
  },
  {
    name: '.claude/hooks/tests/csp-spine.test.ts',
    args: ['test', './.claude/hooks/tests/csp-spine.test.ts', '-t', 'the built dist passes --built with no findings'],
    prefixes: ['csp-spine-embeds-'],
  },
  {
    name: '.claude/hooks/tests/schema-spine.test.ts',
    args: ['test', './.claude/hooks/tests/schema-spine.test.ts', '-t', 'local plan binds exactly the fixture routes'],
    prefixes: ['schema-spine-'],
  },
  {
    name: '.claude/hooks/tests/verification-gates.test.ts',
    args: ['test', './.claude/hooks/tests/verification-gates.test.ts', '-t', 'setPendingVerificationGate creates gate'],
    prefixes: ['satellite-gate-phase-', 'satellite-token-gate-'],
  },
  {
    name: '.claude/hooks/tests/slot-render.test.ts',
    args: ['test', './.claude/hooks/tests/slot-render.test.ts', '-t', 'render fails for skill without batch frontmatter'],
    prefixes: ['slot-render-'],
  },
  {
    name: '.claude/hooks/tests/unit-outcome-consumers.test.ts',
    args: ['test', './.claude/hooks/tests/unit-outcome-consumers.test.ts', '-t', 'createBatchItems returns the failed and not_run units only'],
    prefixes: ['unit-outcome-consumers-'],
  },
  {
    name: '.claude/hooks/tests/foundation-split-acceptance.test.ts',
    args: ['test', './.claude/hooks/tests/foundation-split-acceptance.test.ts', '-t', 'a repair reading the other check receipt is refused'],
    prefixes: ['foundation-split-', 'foundation-split-acceptance-'],
  },
  {
    name: '.claude/hooks/tests/residue-triage.test.ts',
    args: ['test', './.claude/hooks/tests/residue-triage.test.ts', '-t', 'canonicalJson is stable under key order'],
    prefixes: ['residue-triage-'],
  },
  {
    name: '.claude/hooks/tests/spec-sandbox-paths.test.ts',
    args: ['test', './.claude/hooks/tests/spec-sandbox-paths.test.ts', '-t', 'spec override'],
    prefixes: [],
    kept: ['tamdoma-spec-setter-'],
    requireKept: true,
    note: 'pinned leak: tamdoma-spec-setter-* roots in the setter tests have no rmSync',
  },
  {
    name: '.claude/hooks/tests/record-satellite-write-stage.test.ts',
    args: ['test', './.claude/hooks/tests/record-satellite-write-stage.test.ts', '-t', 'pre-existing checkout scratch is preserved'],
    prefixes: ['satellite-recorder-cleanup-', 'satellite-write-stage-'],
  },
  {
    name: '.claude/hooks/tests/run-with-root-state-guard.test.ts',
    args: ['test', './.claude/hooks/tests/run-with-root-state-guard.test.ts', '-t', 'new ignored file fails the run'],
    prefixes: ['check-scratch-guard-', 'root-state-guard-'],
  },
  {
    name: '.claude/hooks/tests/context-acceptance-consumer-lock.test.ts',
    args: ['test', './.claude/hooks/tests/context-acceptance-consumer-lock.test.ts', '-t', 'a second recorder waits'],
    prefixes: ['consumer-lock-test-', 'f3-test-'],
  },
  {
    name: '.claude/hooks/tests/check-slot-scratch-run.test.ts',
    args: ['test', './.claude/hooks/tests/check-slot-scratch-run.test.ts', '-t', 'without --artifact no .temp appears under the fixture cwd'],
    prefixes: ['slot-scratch-check-'],
  },
  {
    name: '.claude/skills/arch-create-analytics-config/test/declined-import.test.ts',
    args: ['test', './.claude/skills/arch-create-analytics-config/test/declined-import.test.ts', '-t', 'missing ga4_measurement_id halts'],
    prefixes: ['declined-import-'],
  },
  {
    name: '.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts',
    args: ['test', './.claude/skills/arch-create-analytics-config/test/selftest-aggregation.test.ts', '-t', 'verify-gtm-import'],
    prefixes: ['selftest-aggregation-'],
  },
  {
    name: '.claude/skills/arch-define-entity/test/generate-persona.test.ts',
    args: ['test', './.claude/skills/arch-define-entity/test/generate-persona.test.ts', '-t', 'schema_validity_per_site_type'],
    prefixes: ['arch-define-entity-'],
  },
  {
    name: '.claude/skills/arch-define-entity/test/select-identity.test.ts',
    args: ['test', './.claude/skills/arch-define-entity/test/select-identity.test.ts', '-t', 'pool_file_shape_uc1'],
    prefixes: ['arch-define-entity-'],
  },
  {
    name: '.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts',
    argsFor: (scratch: string): readonly string[] => [
      'test',
      holdDriver(scratch, join(repoRoot, '.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts')),
    ],
    envFor: (): NodeJS.ProcessEnv => ({ HOLD_MS: '300' }),
    prefixes: ['arch-differentiate-satellite-anatomy-'],
    note: 'the file registers no bun tests of its own; a hold driver keeps the module-scope root observable and its afterAll still runs',
  },
  {
    name: '.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts',
    args: ['test', './.claude/skills/arch-differentiate-satellite-anatomy/test/question-records.test.ts', '-t', 'a record missing slug halts'],
    prefixes: ['question-records-'],
  },
  {
    name: '.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts',
    args: ['test', './.claude/skills/design-create-components/test/coverage-runner-aggregation.test.ts', '-t', 'verify-local-business-coverage'],
    prefixes: ['test-cleanup-design-'],
  },
  {
    name: '.claude/skills/design-create-compositions/test/aggregation.test.ts',
    args: ['test', './.claude/skills/design-create-compositions/test/aggregation.test.ts', '-t', 'canonical-section-coherence'],
    prefixes: ['test-cleanup-design-'],
  },
  {
    name: '.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts',
    args: ['test', './.claude/skills/dev-render-satellite/test/render-frozen-tight-list.test.ts', '-t', 'dist HTML emits no <p> inside <li>'],
    prefixes: ['frozen-tight-list-'],
  },
  {
    name: '.claude/skills/dev-render-satellite/test/variant-geometry.test.ts',
    args: ['test', './.claude/skills/dev-render-satellite/test/variant-geometry.test.ts', '-t', 'retains trace and closes browser'],
    prefixes: [],
    kept: ['variant-geometry-'],
    requireKept: true,
    note: 'kept evidence: trace/boxes stay under the printed os.tmpdir() dir; the caller-named route is review-B F4 (owned elsewhere)',
  },
  {
    name: '.claude/skills/write-satellite-content/test/batch-admission.test.ts',
    args: ['test', './.claude/skills/write-satellite-content/test/batch-admission.test.ts', '-t', 'handoff-schema refuses a network route'],
    prefixes: ['batch-admission-spec-'],
  },
  {
    name: '.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts',
    args: ['test', './.claude/skills/write-satellite-content/test/batch-sentinel-instruction.test.ts', '-t', 'meta-batch-slot SKILL.md files stay free'],
    prefixes: ['batch-sentinel-spec-'],
  },
  {
    name: 'admin-satellite-network-decommission/test/run-fixtures.ts',
    args: ['./.claude/skills/admin-satellite-network-decommission/test/run-fixtures.ts'],
    prefixes: ['admin-satellite-network-decommission-'],
    note: 'teardown-core also leaves shutdown-site-* work copies under TMPDIR; that writer is unmoved, so the leak is reported, not asserted',
  },
  {
    name: 'cast-draft-changelog/test/run-fixtures.ts',
    args: ['./.claude/skills/cast-draft-changelog/test/run-fixtures.ts'],
    prefixes: ['cast-draft-changelog-fixtures-', 'cast-changelog-nongit-'],
  },
  {
    name: 'cast-satellite-status-report/test/run-fixtures.ts',
    args: ['./.claude/skills/cast-satellite-status-report/test/run-fixtures.ts'],
    prefixes: ['cast-satellite-status-report-'],
  },
  {
    name: 'dev-cf-domain-purchase/test/run-fixtures.ts',
    args: ['./.claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts'],
    prefixes: ['dev-cf-domain-purchase-'],
  },
  {
    name: 'test-audit-satellite-network/test/run-fixtures.ts --selfcheck',
    args: ['./.claude/skills/test-audit-satellite-network/test/run-fixtures.ts', '--selfcheck'],
    prefixes: ['test-audit-satellite-network-selfcheck-'],
    exitCodes: [1],
    note: '--selfcheck runs deliberately failing fixtures; exit 1 is the documented outcome',
  },
  {
    name: 'test-satellite-network-blueprint.ts',
    args: ['./.claude/workflow/scripts/test-satellite-network-blueprint.ts'],
    prefixes: ['satellite-network-blueprint-'],
  },
  {
    name: 'dev-lens-connector/scripts/verify-connector-fixtures.ts',
    args: ['./.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts'],
    prefixes: ['lens-'],
  },
  {
    name: 'arch-create-analytics-config/scripts/verify-offer-tracking.ts --self-test',
    args: ['./.claude/skills/arch-create-analytics-config/scripts/verify-offer-tracking.ts', '--self-test'],
    prefixes: ['offer-tracking-selftest-'],
  },
  {
    name: 'dev-render-satellite/test/record-expectations.ts',
    args: ['./.claude/skills/dev-render-satellite/test/record-expectations.ts'],
    prefixes: ['renderer-expectations-'],
  },
  {
    name: 'humanizer-validator/scripts/run-validator.ts --stdin',
    args: ['./.claude/skills/_shared/libraries/humanizer-validator/scripts/run-validator.ts', '--stdin'],
    prefixes: ['humanizer-validator-'],
    stdin: '# Heading\n\nSome validator input.\n',
    exitCodes: [0, 1],
    note: 'exit 1 on validator findings is a normal outcome; the scratch contract is what is proven',
  },
  {
    name: 'cast-draft-changelog/scripts/humanizer-wrapper.ts',
    args: ['./.claude/skills/cast-draft-changelog/scripts/humanizer-wrapper.ts'],
    prefixes: ['cast-draft-changelog-'],
    stdin: 'Draft body markdown for the humanizer wrapper.\n',
    exitCodes: [0, 1],
    note: 'exit 1 on a humanizer block is a normal outcome',
  },
  {
    name: 'check-apply-change-proof.ts re-verifies cases while its scratch repo root is removed',
    argsFor: (scratch: string): readonly string[] => [
      './.claude/workflow/scripts/check-apply-change-proof.ts',
      '--evidence-dir',
      join(scratch, 'evidence'),
    ],
    prepare: (scratch: string): void => {
      // Cases must exist before the checker mounts its scratch repo; the
      // empty evidence fails validation but the mount/absent path is proven.
      for (const name of ['compositions', 'write-content']) {
        const dir: string = join(scratch, 'evidence', 'cases', name);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'evidence.json'), '{}');
      }
    },
    prefixes: ['apply-change-proof-'],
    exitCodes: [0, 1],
    note: 'exit 1 on the empty fabricated evidence is expected',
  },
  {
    name: 'check-slot-scratch-run.ts defaults --artifact to a kept mkdtemp holder',
    argsFor: (scratch: string): readonly string[] => [
      './.claude/workflow/scripts/check-slot-scratch-run.ts',
      '--receipt', join(scratch, 'receipt.json'),
      '--child', join(scratch, 'child.jsonl'),
    ],
    prepare: (scratch: string): void => {
      writeFileSync(join(scratch, 'receipt.json'), JSON.stringify({
        argv: [], cwd: '/tmp', session_id: 'slot-case', slot: 'meta-batch-slot-1', worker: 'w',
        handoff_path: '/.spec/x', tool_use_id: 'tu-1', agent_id: 'a-1',
        child_transcript_path: join(scratch, 'child.jsonl'),
      }));
      writeFileSync(join(scratch, 'child.jsonl'), '');
    },
    prefixes: [],
    kept: ['slot-scratch-artifact-'],
    requireKept: true,
    exitCodes: [1],
    note: 'kept evidence: the default artifact holder stays by design; the fabricated transcript fails the check',
  },
  {
    name: 'test-audit-design-impeccable review-variants.mjs --self-test',
    args: ['./.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs', '--self-test'],
    prefixes: ['rendered-variant-review-'],
    timeoutMs: 480000,
    note: 'self-test output must route under the private TMPDIR, never repo .temp',
  },
  {
    name: 'dev-build-astro verify-motion-coverage.js --self-test',
    args: ['./.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js', '--self-test'],
    prefixes: ['motion-runtime-results-'],
    timeoutMs: 480000,
    note: 'motion-runtime trace roots must route under the private TMPDIR, never kit fixtures/test-results',
  },
  {
    name: 'workspaces/seo/satellite-network run-fixture-network.ts',
    args: ['./.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts'],
    prefixes: ['fixture-network-runs-'],
    timeoutMs: 480000,
    note: 'RUNS_DIR must route under the private TMPDIR, never repo .temp',
  },
  {
    name: 'dev-build-emdash route-cli launch fixture',
    args: ['test', './.claude/skills/dev-build-emdash/test/route-cli.test.ts', '-t', 'route-cli launch writes launch.json'],
    prefixes: ['route-cli-launch-'],
  },
  {
    name: 'dev-build-emdash launch-sequence fixture',
    args: ['test', './.claude/skills/dev-build-emdash/test/launch-sequence.test.ts', '-t', 'runLaunch orders stubs and passes gated headers'],
    prefixes: ['launch-seq-'],
  },
  {
    name: 'integrations lens-closure-proof repo temp root',
    args: ['test', './integrations/tests/lens-closure-proof.test.ts', '-t', 'canonical resolve through the runner'],
    prefixes: ['tamdoma-lens-proof-'],
  },
  {
    name: 'check-effort-guard-live.ts defaults --artifact to a kept mkdtemp holder',
    argsFor: (scratch: string): readonly string[] => [
      './.claude/workflow/scripts/check-effort-guard-live.ts',
      '--scratch-root', scratch,
      '--receipts', join(scratch, 'receipts.json'),
    ],
    prepare: (scratch: string): void => {
      const consumer: string = join(scratch, 'consumer');
      mkdirSync(join(consumer, '.spec', 'orchestrator'), { recursive: true });
      // A transcript under the consumer's Claude project slug keeps the check
      // off its 30s missing-transcript poll.
      const slug: string = consumer.replace(/[^A-Za-z0-9]/g, '-');
      const transcriptDir: string = join(scratch, 'home', '.claude', 'projects', slug);
      mkdirSync(transcriptDir, { recursive: true });
      writeFileSync(join(transcriptDir, 'effort-case.jsonl'), '');
      writeFileSync(join(scratch, 'receipts.json'), JSON.stringify([{
        run: 'r1', consumer, session_id: 'effort-case',
      }]));
    },
    envFor: (scratch: string): NodeJS.ProcessEnv => ({ HOME: join(scratch, 'home') }),
    prefixes: [],
    kept: ['effort-guard-artifact-'],
    requireKept: true,
    exitCodes: [1],
    note: 'kept evidence: the default artifact holder stays by design; the empty evidence fails the run check',
  },
];

const stubClaudeBin = (scratch: string, body: string): void => {
  const bin: string = join(scratch, 'bin');
  mkdirSync(bin, { recursive: true });
  writeFileSync(join(bin, 'claude'), body);
  chmodSync(join(bin, 'claude'), 0o755);
};

const stubEnv = (scratch: string): NodeJS.ProcessEnv => ({
  HOME: join(scratch, 'home'),
  PATH: join(scratch, 'bin') + delimiter + (process.env.PATH ?? ''),
});

// run-slot-scratch needs one meta-batch-slot-1 dispatch; the stub claude
// writes the hook captures the receipt builder reads.
test('run-slot-scratch.ts defaults --receipt to a kept mkdtemp holder under os.tmpdir()', async () => {
  const scratch: string = makeScratch();
  const tempBefore: string[] = checkoutTempEntries();
  const consumer: string = join(scratch, 'consumer');
  mkdirSync(join(consumer, '.claude', 'skills', 'meta-batch-slot-1'), { recursive: true });
  mkdirSync(join(consumer, '.spec', 'orchestrator', 'handoffs'), { recursive: true });
  writeFileSync(join(consumer, '.claude', 'skills', 'meta-batch-slot-1', 'SKILL.md'), '# stub\n');
  writeFileSync(join(consumer, '.spec', 'orchestrator', 'handoffs', 'live-effort-001.json'), '{"skill":"meta-worker-1"}');
  stubClaudeBin(scratch, `#!/usr/bin/env bun
import * as fs from 'node:fs';
import * as path from 'node:path';
const session = 'slot-stub-session';
const capDir = path.join(process.cwd(), '.temp', 'hook-capture');
fs.mkdirSync(capDir, { recursive: true });
const childTranscript = path.join(process.env.TMPDIR ?? '/tmp', 'slot-child-transcript.jsonl');
fs.writeFileSync(childTranscript, '');
fs.writeFileSync(path.join(capDir, 'pretool-1.json'), JSON.stringify({ session_id: session, tool_use_id: 'tu-1', tool_input: { skill: 'meta-batch-slot-1', args: '/.spec/orchestrator/handoffs/live-effort-001.json' } }));
fs.writeFileSync(path.join(capDir, 'posttool-tu-1.json'), JSON.stringify({ session_id: session, tool_use_id: 'tu-1', tool_response: { agentId: 'agent-1' } }));
fs.writeFileSync(path.join(capDir, 'subagentstop-agent-1.json'), JSON.stringify({ session_id: session, agent_transcript_path: childTranscript }));
console.log(JSON.stringify({ session_id: session }));
`);
  const run: ChildRun = spawnChild(
    ['./.claude/workflow/scripts/run-slot-scratch.ts', '--consumer', consumer],
    { ...process.env, TMPDIR: scratch, ...stubEnv(scratch) },
  );
  try {
    const code: number | null = await run.exit;
    expect(code, run.output()).toBe(0);
    const receipts: string[] = readdirSync(scratch).filter((entry: string): boolean => entry.startsWith('slot-scratch-receipt-'));
    expect(receipts.length, 'default receipt holder missing: ' + run.output()).toBe(1);
    expect(existsSync(join(scratch, receipts[0]!, 'run-receipt.json')), 'receipt file missing').toBe(true);
    expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
  } finally {
    if (run.child.exitCode === null) run.child.kill('SIGKILL');
    rmSync(scratch, { recursive: true, force: true });
  }
}, 120000);

import { execFileSync } from 'node:child_process';

test('variant geometry retains trace and boxes under the caller capture holder', async () => {
  const scratch: string = makeScratch();
  const holder: string = join(scratch, 'evidence');
  const run: ChildRun = spawnChild(
    ['test', './.claude/skills/dev-render-satellite/test/variant-geometry.test.ts', '-t', 'retains trace and closes browser'],
    { ...process.env, TMPDIR: scratch, TAMDOMA_CAPTURE_DIR: holder },
  );
  try {
    const code: number | null = await run.exit;
    expect(code, run.output()).toBe(0);
    const roots: string[] = readdirSync(holder).filter((entry: string): boolean => entry.startsWith('variant-geometry-'));
    expect(roots).toHaveLength(1);
    expect(existsSync(join(holder, roots[0]!, 'trace.zip'))).toBe(true);
    expect(existsSync(join(holder, roots[0]!, 'boxes.json'))).toBe(true);
    expect(readdirSync(scratch).filter((entry: string): boolean => entry.startsWith('variant-geometry-'))).toEqual([]);
  } finally {
    if (run.child.exitCode === null) run.child.kill('SIGKILL');
    rmSync(scratch, { recursive: true, force: true });
  }
}, 120000);

// run-gate-receipts-live's consumer is kept evidence under TMPDIR (no
// mkdtemp). The stub claude writes the capture set plus the epilogue
// artifacts assertPostRun requires. The driver refuses dirty trees before
// allocating its consumer, so on a dirty worktree the same invocation proves
// the documented refusal instead of the kept-evidence path.
test('run-gate-receipts-live.ts keeps its consumer under os.tmpdir() and writes receipts to the named evidence dir', async () => {
  const scratch: string = makeScratch();
  const tempBefore: string[] = checkoutTempEntries();
  const evidence: string = join(scratch, 'evidence');
  const dirty: boolean = execFileSync('git', ['status', '--porcelain'], { cwd: repoRoot, encoding: 'utf8' }).trim() !== '';
  stubClaudeBin(scratch, `#!/usr/bin/env bun
import * as fs from 'node:fs';
import * as path from 'node:path';
const session = 'gate-stub-session';
const cwd = process.cwd();
const capDir = path.join(cwd, '.temp', 'hook-capture');
fs.mkdirSync(capDir, { recursive: true });
const runDir = path.join(cwd, '.spec', 'testing', 'logs', 'test-verify', 'gate-live-1');
fs.mkdirSync(runDir, { recursive: true });
fs.writeFileSync(path.join(runDir, 'findings.json'), JSON.stringify({ gate_handoff_id: 'gate-live-1', phase: 'content-writing-verify', scope: 'x', artifact_revision: 'x', verdict: 'fail' }));
fs.writeFileSync(path.join(runDir, 'repairs.json'), JSON.stringify({ repairs: [{ unit_id: 'u1' }] }));
fs.writeFileSync(path.join(cwd, '.spec', 'testing', 'logs', 'test-verify', '2026-10-07-gate-live-1.md'), 'verdict: FAIL\\n');
const transcript = path.join(process.env.TMPDIR ?? '/tmp', 'gate-child.jsonl');
fs.writeFileSync(transcript, 'gate-repairs.ts run-dir gate-repairs.ts write-findings gate-repairs.ts emit\\n');
fs.writeFileSync(path.join(capDir, 'pretool-1.json'), JSON.stringify({ session_id: session, tool_use_id: 'tu-1', tool_input: { skill: 'test-verify', args: '/.spec/orchestrator/handoffs/gate-live-1.json' } }));
fs.writeFileSync(path.join(capDir, 'posttool-tu-1.json'), JSON.stringify({ session_id: session, tool_use_id: 'tu-1', tool_response: { agentId: 'agent-1' } }));
fs.writeFileSync(path.join(capDir, 'subagentstop-agent-1.json'), JSON.stringify({ session_id: session, agent_transcript_path: transcript }));
console.log(JSON.stringify({ session_id: session }));
`);
  const run: ChildRun = spawnChild(
    ['./.claude/workflow/scripts/run-gate-receipts-live.ts', '--evidence-dir', evidence],
    { ...process.env, TMPDIR: scratch, ...stubEnv(scratch) },
  );
  try {
    const rootsSeen = new Set<string>();
    while (run.child.exitCode === null) {
      for (const entry of readdirSync(scratch)) {
        if (entry === 'gate-run-receipts-live') rootsSeen.add(entry);
      }
      await Bun.sleep(200);
    }
    const code: number | null = await run.exit;
    if (dirty) {
      expect(code, 'dirty-tree invocation must hit the documented refusal: ' + run.output()).not.toBe(0);
      expect(run.output(), 'refusal must name dirty-worktree').toContain('dirty-worktree');
      expect(existsSync(join(scratch, 'gate-run-receipts-live')), 'refusal allocated a consumer').toBe(false);
    } else {
      expect(code, run.output()).toBe(0);
      expect(rootsSeen.has('gate-run-receipts-live'), 'consumer base never appeared under the private TMPDIR').toBe(true);
      expect(existsSync(join(scratch, 'gate-run-receipts-live')), 'consumer evidence holder is kept by design').toBe(true);
      expect(existsSync(join(evidence, 'receipt.json')), 'receipt not written to the named evidence dir').toBe(true);
    }
    expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
  } finally {
    if (run.child.exitCode === null) run.child.kill('SIGKILL');
    rmSync(scratch, { recursive: true, force: true });
  }
}, 480000);

const spawnChild = (args: string[], env: NodeJS.ProcessEnv, stdin?: string): ChildRun => {
  const child: ChildProcessWithoutNullStreams = spawn(process.execPath, args, { cwd: repoRoot, env });
  const chunks: Buffer[] = [];
  child.stdout.on('data', (chunk: Buffer): number => chunks.push(chunk));
  child.stderr.on('data', (chunk: Buffer): number => chunks.push(chunk));
  if (stdin !== undefined) {
    child.stdin.write(stdin);
    child.stdin.end();
  }
  const exit = new Promise<number | null>((resolveExit): void => {
    child.on('close', resolveExit);
  });
  return { child, exit, output: (): string => Buffer.concat(chunks).toString('utf8') };
};

const checkoutTempEntries = (): string[] => {
  const tempDir: string = join(repoRoot, '.temp');
  return existsSync(tempDir) ? readdirSync(tempDir).sort() : [];
};

const matches = (entry: string, prefixes: readonly string[] | undefined): boolean =>
  prefixes !== undefined && prefixes.some((prefix: string): boolean => entry.startsWith(prefix));

// Roots can live less than a poll interval, so entries are captured via
// fs.watch events plus a rescan after the child exits.
interface RootWatch {
  ownedSeen: Set<string>;
  keptSeen: Set<string>;
  finish(): Promise<void>;
}

const startRootWatch = (
  scratch: string,
  owned: readonly string[],
  kept: readonly string[] | undefined,
): RootWatch => {
  const ownedSeen = new Set<string>();
  const keptSeen = new Set<string>();
  const scanEntry = (entry: string): void => {
    if (matches(entry, kept)) keptSeen.add(entry);
    else if (matches(entry, owned)) ownedSeen.add(entry);
  };
  const watcher: FSWatcher = watch(scratch, (_event, filename): void => {
    if (typeof filename === 'string') scanEntry(filename);
  });
  const rescan = (): void => {
    for (const entry of readdirSync(scratch)) scanEntry(entry);
  };
  rescan();
  return {
    ownedSeen,
    keptSeen,
    async finish(): Promise<void> {
      // Inotify events queued while the child ran are delivered async; closing
      // immediately would drop a create+remove pair that never hit the queue.
      await Bun.sleep(150);
      rescan();
      await Bun.sleep(0);
      rescan();
      watcher.close();
    },
  };
};

for (const writer of writers) {
  test(
    writer.name + ' routes scratch through os.tmpdir()' + (writer.note ? ' [' + writer.note + ']' : ''),
    async () => {
      const scratch: string = makeScratch();
      const tempBefore: string[] = checkoutTempEntries();
      if (writer.prepare !== undefined) writer.prepare(scratch);
      const roots: RootWatch = startRootWatch(scratch, writer.prefixes, writer.kept);
      // Spawned bun-test children keep bun's 5s default per-test timeout,
      // which flakes under full-suite load; match the selftest's 30s.
      const baseArgs: readonly string[] = writer.argsFor !== undefined ? writer.argsFor(scratch) : writer.args!;
      const args: readonly string[] = baseArgs[0] === 'test' ? ['test', '--timeout=30000', ...baseArgs.slice(1)] : baseArgs;
      const run: ChildRun = spawnChild(
        [...args],
        { ...process.env, TMPDIR: scratch, ...writer.env, ...(writer.envFor !== undefined ? writer.envFor(scratch) : {}) },
        writer.stdin,
      );
      try {
        const code: number | null = await run.exit;
        await roots.finish();
        const ownedSeen: Set<string> = roots.ownedSeen;
        const keptSeen: Set<string> = roots.keptSeen;
        const exitCodes: readonly number[] = writer.exitCodes ?? [0];
        expect(exitCodes, run.output()).toContain(code);
        if (writer.prefixes.length > 0) {
          expect(ownedSeen.size, 'no root matching ' + writer.prefixes.join(', ') + ' observed under the private TMPDIR: ' + run.output()).toBeGreaterThan(0);
        }
        for (const root of ownedSeen) {
          expect(existsSync(join(scratch, root)), 'writer root survived process exit: ' + root).toBe(false);
        }
        if (writer.requireKept === true) {
          expect(keptSeen.size, 'expected retained root matching ' + (writer.kept ?? []).join(', ') + ' under the private TMPDIR').toBeGreaterThan(0);
          for (const root of keptSeen) {
            expect(existsSync(join(scratch, root)), 'retained root missing after exit: ' + root).toBe(true);
          }
        }
        expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
      } finally {
        if (run.child.exitCode === null) run.child.kill('SIGKILL');
        rmSync(scratch, { recursive: true, force: true });
      }
    },
    writer.timeoutMs ?? (writer.name.startsWith('test-satellite-network-blueprint') ? 480000 : 180000),
  );
}

const helpersDir: string = join(repoRoot, '.claude/skills/dev-cf-pages-deploy/test/_helpers');

// Child test driver: create the fixture, drop a marker inside its root,
// publish the root via ready.<role>, then (held role only) wait for the
// parent's release file so its run overlaps the other child's completion.
const driverSource = (specifier: string, imports: string, createExpr: string): string => [
  "import { test } from 'bun:test';",
  "import { existsSync, writeFileSync } from 'node:fs';",
  "import { join } from 'node:path';",
  'import ' + imports + ' from ' + JSON.stringify(specifier) + ';',
  '',
  'const role = process.env.ISOLATE_ROLE as string;',
  'const comm = process.env.ISOLATE_COMM as string;',
  '',
  "test('isolation ' + role + ' run', async () => {",
  '  const fixture = await ' + createExpr + ';',
  "  writeFileSync(join(fixture.root, 'isolation-marker.txt'), role + ' marker\\n');",
  "  writeFileSync(join(comm, 'ready.' + role), fixture.root);",
  "  if (role === 'held') {",
  '    const deadline = Date.now() + 55000;',
  "    while (!existsSync(join(comm, 'release.held'))) {",
  "      if (Date.now() > deadline) throw new Error('release.held never arrived');",
  '      await Bun.sleep(10);',
  '    }',
  '  }',
  '}, 60000);',
  '',
].join('\n');

const pairKinds = {
  site: {
    prefix: 'dev-cf-pages-deploy-',
    driver: driverSource(join(helpersDir, 'site-fixture.ts'), '{ createFixture }', "createFixture('isolation-pair')"),
  },
  network: {
    prefix: 'network-deploy-tests-',
    driver: driverSource(
      join(helpersDir, 'network-fixture.ts'),
      '{ setupNetwork }',
      "setupNetwork('isolation-pair', [{ siteId: 'pair-site', state: 'domain_ready', domainStatus: 'configured', deployedVersionId: null }])",
    ),
  },
} as const;

type PairKind = keyof typeof pairKinds;

const waitForReady = async (readyPath: string, run: ChildRun): Promise<string> => {
  const deadline: number = Date.now() + 30000;
  for (;;) {
    if (existsSync(readyPath)) {
      const root: string = readFileSync(readyPath, 'utf8');
      if (root.length > 0) return root;
    }
    if (run.child.exitCode !== null) throw new Error('driver exited before ready: ' + run.output());
    if (Date.now() > deadline) throw new Error('timed out waiting for ' + readyPath);
    await Bun.sleep(10);
  }
};

const proveOverlappingRuns = async (rounds: readonly (readonly [PairKind, PairKind])[]): Promise<void> => {
  const scratch: string = makeScratch();
  const tempBefore: string[] = checkoutTempEntries();
  const driversDir: string = join(scratch, 'drivers');
  mkdirSync(driversDir, { recursive: true });
  const children: ChildRun[] = [];
  try {
    for (const kind of ['site', 'network'] as const) {
      writeFileSync(join(driversDir, kind + '-driver.test.ts'), pairKinds[kind].driver);
    }
    for (const [heldKind, freeKind] of rounds) {
      const comm: string = join(scratch, 'comm-' + heldKind + '-held-' + freeKind + '-free');
      mkdirSync(comm);
      const spawnDriver = (kind: PairKind, role: 'held' | 'free'): ChildRun => {
        const run: ChildRun = spawnChild(
          ['test', join(driversDir, kind + '-driver.test.ts')],
          { ...process.env, TMPDIR: scratch, ISOLATE_COMM: comm, ISOLATE_ROLE: role },
        );
        children.push(run);
        return run;
      };
      const held: ChildRun = spawnDriver(heldKind, 'held');
      const heldRoot: string = await waitForReady(join(comm, 'ready.held'), held);
      const free: ChildRun = spawnDriver(freeKind, 'free');
      const freeCode: number | null = await free.exit;
      try {
        if (!existsSync(join(comm, 'ready.free'))) {
          throw new Error('free driver exited without ready marker: ' + free.output());
        }
        const freeRoot: string = readFileSync(join(comm, 'ready.free'), 'utf8');
        expect(freeCode, free.output()).toBe(0);
        expect(heldRoot === freeRoot, 'overlapping runs must not share a root').toBe(false);
        expect(heldRoot.startsWith(join(scratch, pairKinds[heldKind].prefix)), 'held root route: ' + heldRoot).toBe(true);
        expect(freeRoot.startsWith(join(scratch, pairKinds[freeKind].prefix)), 'free root route: ' + freeRoot).toBe(true);
        expect(existsSync(freeRoot), 'completed run root must already be absent: ' + freeRoot).toBe(false);
        expect(
          readFileSync(join(heldRoot, 'isolation-marker.txt'), 'utf8'),
          'held run files must stay intact through the other run completing',
        ).toBe('held marker\n');
      } finally {
        writeFileSync(join(comm, 'release.held'), 'go');
      }
      const heldCode: number | null = await held.exit;
      expect(heldCode, held.output()).toBe(0);
      expect(existsSync(heldRoot), 'held root absent after its own exit: ' + heldRoot).toBe(false);
    }
    expect(checkoutTempEntries(), 'checkout .temp gained entries').toEqual(tempBefore);
  } finally {
    for (const run of children) {
      if (run.child.exitCode === null) run.child.kill('SIGKILL');
    }
    rmSync(scratch, { recursive: true, force: true });
  }
};

test('overlapping site-fixture/network-fixture runs get disjoint roots, keep files intact, and clean both', async () => {
  await proveOverlappingRuns([
    ['site', 'network'],
    ['network', 'site'],
  ]);
}, 120000);

test('overlapping same-writer runs (site/site and network/network) get disjoint roots, keep files intact, and clean both', async () => {
  await proveOverlappingRuns([
    ['site', 'site'],
    ['network', 'network'],
  ]);
}, 120000);
