#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { toExitCode, verifyContracts, type ContractsReport, type CoverageFindingKind } from '../../workflow/scripts/contracts-verify';
import { assert } from './harness/asserts';

interface FixtureTree {
  [relativePath: string]: string;
}

let passed = 0;
let failed = 0;
const cleanupPaths: string[] = [];
const testPromises: Promise<void>[] = [];

function test(name: string, fn: () => void | Promise<void>): void {
  testPromises.push(Promise.resolve()
    .then(fn)
    .then(() => {
      passed++;
      console.log(`  [PASS] ${name}`);
    })
    .catch((e) => {
      failed++;
      console.log(`  [FAIL] ${name}`);
      console.log(`    ${(e as Error).message}`);
    }));
}

function setupFixture(tree: FixtureTree): { root: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'contracts-verify-fixtures-'));
  cleanupPaths.push(root);
  for (const [relativePath, content] of Object.entries(tree)) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
  return { root };
}

function packageJson(): string {
  return JSON.stringify({
    scripts: {
      'contracts:verify': 'bun .claude/workflow/scripts/contracts-verify.ts',
      'framework:verify': 'bun run contracts:verify'
    }
  }, null, 2);
}

function blueprint(phases: string[], body: string): string {
  const phaseYaml = phases.map((phase) => [
    `  - name: ${phase}`,
    '    skill: manual',
    '    checkpoint: false'
  ].join('\n')).join('\n');

  return [
    '---',
    'name: fixture-blueprint',
    'version: "1.0.0"',
    'type: blueprint',
    'workspace_package: fixture',
    'workspace_scope: named',
    'artifact_root: fixture',
    'planning_root: .spec/workspaces/fixture',
    'phases:',
    phaseYaml,
    '---',
    '',
    '# Fixture Blueprint',
    '',
    body
  ].join('\n');
}

function contracts(blockingRows: string[] = [], advisoryRows: string[] = [], noBlockingRows: string[] = []): string {
  return [
    '## Phase Contracts',
    '',
    '### Blocking',
    '',
    '| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |',
    '|---|---|---|---|---|---|---|---|---|---|',
    ...blockingRows,
    '',
    '### Advisory',
    '',
    '| id | produced_by | consumed_by | reason_blocking_not_owned |',
    '|---|---|---|---|',
    ...advisoryRows,
    '',
    '### No Blocking Cross-Phase Contract',
    '',
    '| phase | reason_no_blocking_contract |',
    '|---|---|',
    ...noBlockingRows
  ].join('\n');
}

function baseTree(body: string, phases: string[] = ['alpha', 'beta']): FixtureTree {
  return {
    'package.json': packageJson(),
    '.claude/workflow/scripts/contracts-verify.ts': '// fixture verifier\n',
    '.claude/workflow/orchestrator/verification.md': '# Verification\n',
    '.claude/hooks/validation/validate-handoff-schema.ts': '// fixture handoff schema\n',
    '.claude/hooks/validation/custom-hook.ts': '// fixture hook\n',
    '.claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md': '# Content extraction\n',
    '.claude/skills/test-verify/subroutines/verify/component-coverage.md': '# Component coverage\n',
    '.claude/skills/test-verify/subroutines/verify/render-coverage.md': '# Render coverage\n',
    '.claude/skills/dev-build-astro/scripts/verify.ts': '// fixture gate\n',
    'integrations/lens/closure-proof.ts': '// fixture integration gate\n',
    '.claude/workspaces/fixture/blueprints/site.md': blueprint(phases, body)
  };
}

function parallelTree(body: string): FixtureTree {
  return {
    ...baseTree(body, ['alpha', 'beta', 'gamma']),
    '.claude/workspaces/fixture/blueprints/site.md': [
      '---',
      'name: fixture-blueprint',
      'version: "1.0.0"',
      'type: blueprint',
      'workspace_package: fixture',
      'workspace_scope: named',
      'artifact_root: fixture',
      'planning_root: .spec/workspaces/fixture',
      'phases:',
      '  - name: alpha',
      '    skill: manual',
      '    checkpoint: false',
      '  - name: beta',
      '    skill: manual',
      '    checkpoint: false',
      '    parallel-with: alpha',
      '  - name: gamma',
      '    skill: manual',
      '    checkpoint: false',
      '---',
      '',
      '# Fixture Blueprint',
      '',
      body
    ].join('\n')
  };
}

function run(tree: FixtureTree): ContractsReport {
  const { root } = setupFixture(tree);
  return verifyContracts(root);
}

function reportFor(body: string, phases: string[] = ['alpha', 'beta']): ContractsReport {
  return run(baseTree(body, phases));
}

function hasKind(report: ContractsReport, kind: CoverageFindingKind): boolean {
  return report.coverageFindings.some((finding) => finding.kind === kind);
}

function assertClean(report: ContractsReport): void {
  assert(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)} with ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`);
}

function assertFinding(body: string, kind: CoverageFindingKind, phases: string[] = ['alpha', 'beta']): void {
  const report = reportFor(body, phases);
  assert(toExitCode(report) === 1, `Expected exit 1 for ${kind}`);
  assert(hasKind(report, kind), `Expected finding kind ${kind}, got ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`);
}

const validBlocking = '| `valid-blocking` | alpha | beta | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-001 | .claude/hooks/validation/validate-handoff-schema.ts |';

test('T01 valid blocking classification exits 0', () => {
  assertClean(reportFor(contracts([validBlocking])));
});

test('T02 valid advisory-only classification exits 0', () => {
  assertClean(reportFor(contracts([], [
    '| `valid-advisory` | alpha | beta | Runtime owner is intentionally outside this blueprint. |'
  ])));
});

test('T03 valid no-blocking classification exits 0', () => {
  assertClean(reportFor(contracts([], [], [
    '| alpha | Manual setup phase has no cross-phase contract. |'
  ]), ['alpha']));
});

test('T04 valid mixed examples exit 0', () => {
  const body = contracts([
    '| `data-shape-mismatch-example` | development-data-extraction | development-foundation-verify | - | - | test-verify | verification-phase | development-foundation-verify | PCC-TST-002 | .claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md |',
    '| `canonical-source-split-example` | development-component-build | development-page-assembly | - | - | test-verify | verification-phase | development-page-assembly | PCC-TST-003 | .claude/skills/test-verify/subroutines/verify/component-coverage.md |',
    '| `rendered-output-omission-example` | development-page-assembly | development-render-verify | - | - | test-verify | verification-phase | development-render-verify | PCC-TST-004 | .claude/skills/test-verify/subroutines/verify/render-coverage.md |',
    '| `skill-gate-example` | alpha | beta | - | - | skill-gate-script | skill-gate-script | dev-build-astro gate | PCC-TST-005 | .claude/skills/dev-build-astro/scripts/verify.ts |',
    '| `integration-gate-example` | alpha | beta | - | - | skill-gate-script | skill-gate-script | lens closure proof | PCC-TST-005A | integrations/lens/closure-proof.ts |',
    '| `framework-verify-example` | alpha | beta | - | - | framework-verify | framework-verify-script | framework:verify | PCC-TST-006 | .claude/workflow/scripts/contracts-verify.ts |'
  ]);
  assertClean(reportFor(body, [
    'development-data-extraction',
    'development-foundation-verify',
    'development-component-build',
    'development-page-assembly',
    'development-render-verify',
    'alpha',
    'beta'
  ]));
});

test('T05 valid parallel barrier exits 0', () => {
  const body = contracts([
    '| `alpha-gamma-barrier` | alpha | gamma | - | - | deterministic-deliverable-verification | phase | gamma | PCC-TST-007 | .claude/workflow/orchestrator/verification.md |',
    '| `beta-gamma-barrier` | beta | gamma | - | - | deterministic-deliverable-verification | phase | gamma | PCC-TST-008 | .claude/workflow/orchestrator/verification.md |'
  ]);
  assertClean(run(parallelTree(body)));
});

test('T05 missing-section fires', () => {
  assertFinding('# No contracts\n', 'missing-section');
});

test('T06 malformed-row fires', () => {
  assertFinding(contracts(['| `bad-row` | alpha |']), 'malformed-row');
});

test('T07 unknown-phase fires', () => {
  assertFinding(contracts([
    '| `unknown-phase` | alpha | gamma | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-010 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'unknown-phase');
});

test('T08 unclassified-phase fires', () => {
  assertFinding(contracts([], [], [
    '| alpha | No downstream promise. |'
  ]), 'unclassified-phase');
});

test('T09 overclassified-phase fires', () => {
  assertFinding(contracts([validBlocking], [], [
    '| alpha | Alpha cannot be both blocking and no-blocking. |'
  ]), 'overclassified-phase');
});

test('T10 unknown-enforced-by fires', () => {
  assertFinding(contracts([
    '| `unknown-enforcer` | alpha | beta | - | - | other-layer | hook | validate-handoff-schema | PCC-TST-011 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'unknown-enforced-by');
});

test('T11 unknown-blocks-at-kind fires', () => {
  assertFinding(contracts([
    '| `unknown-block-kind` | alpha | beta | - | - | handoff-schema | other-kind | validate-handoff-schema | PCC-TST-012 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'unknown-blocks-at-kind');
});

test('T12 enforced-by-mismatch fires', () => {
  assertFinding(contracts([
    '| `mismatch` | alpha | beta | - | - | handoff-schema | phase | beta | PCC-TST-013 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'enforced-by-mismatch');
});

test('T13 evidence-not-on-disk fires', () => {
  assertFinding(contracts([
    '| `missing-evidence` | alpha | beta | - | - | hook | hook | custom-hook | PCC-TST-014 | .claude/hooks/validation/missing.ts |'
  ]), 'evidence-not-on-disk');
});

test('T14 evidence-predicate-fail fires', () => {
  assertFinding(contracts([
    '| `predicate-fail` | alpha | beta | - | - | test-verify | verification-phase | beta | PCC-TST-015 | .claude/hooks/validation/custom-hook.ts |'
  ]), 'evidence-predicate-fail');
});

test('T15 non-canonical-canonical-evidence fires', () => {
  assertFinding(contracts([
    '| `non-canonical` | alpha | beta | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-016 | .claude/hooks/validation/custom-hook.ts |'
  ]), 'non-canonical-canonical-evidence');
});

test('T16 duplicate-failure-code fires', () => {
  assertFinding(contracts([
    '| `first` | alpha | beta | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-DUP | .claude/hooks/validation/validate-handoff-schema.ts |',
    '| `second` | beta | alpha | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-DUP | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'duplicate-failure-code');
});

test('T17 unresolved-source-artifact fires', () => {
  assertFinding(contracts([
    '| `missing-source` | alpha | beta | .claude/missing-source.md | .claude/hooks/validation/validate-handoff-schema.ts | handoff-schema | hook | validate-handoff-schema | PCC-TST-017 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'unresolved-source-artifact');
});

test('T18 unresolved-consumer-artifact fires', () => {
  assertFinding(contracts([
    '| `missing-consumer` | alpha | beta | .claude/hooks/validation/validate-handoff-schema.ts | .claude/missing-consumer.md | handoff-schema | hook | validate-handoff-schema | PCC-TST-018 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'unresolved-consumer-artifact');
});

test('T19 paired-artifact-mismatch fires', () => {
  assertFinding(contracts([
    '| `artifact-mismatch` | alpha | beta | - | .claude/hooks/validation/validate-handoff-schema.ts | handoff-schema | hook | validate-handoff-schema | PCC-TST-019 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'paired-artifact-mismatch');
});

test('T20 empty-artifact-cell fires', () => {
  assertFinding(contracts([
    '| `empty-artifact` | alpha | beta |  | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-020 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'empty-artifact-cell');
});

test('T21 sibling-advisory-missing-issue-slug fires', () => {
  assertFinding(contracts([], [
    '| `sibling-no-slug` | alpha | beta | Sibling-owned runtime work. Promotion criterion: promote when owner lands. |'
  ]), 'sibling-advisory-missing-issue-slug');
});

test('T22 sibling-advisory-missing-promotion-criterion fires', () => {
  assertFinding(contracts([], [
    '| `sibling-no-promotion` | alpha | beta | owner created by issue P-draft-example. |'
  ]), 'sibling-advisory-missing-promotion-criterion');
});

test('T23 no-blocking-row-missing-reason fires', () => {
  assertFinding(contracts([], [], [
    '| alpha |  |'
  ]), 'no-blocking-row-missing-reason', ['alpha']);
});

test('T24 parallel-barrier-missing fires', () => {
  const report = run(parallelTree(contracts([
    '| `alpha-beta-handoff` | alpha | beta | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-023 | .claude/hooks/validation/validate-handoff-schema.ts |',
    '| `beta-gamma-handoff` | beta | gamma | - | - | handoff-schema | hook | validate-handoff-schema | PCC-TST-024 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ])));
  assert(toExitCode(report) === 1, 'Expected exit 1 for parallel-barrier-missing');
  assert(hasKind(report, 'parallel-barrier-missing'), `Expected parallel-barrier-missing, got ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`);
});

test('T25 parallel-barrier-missing fires when barrier target is not downstream', () => {
  const report = run(parallelTree(contracts([
    '| `alpha-alpha-barrier` | alpha | alpha | - | - | deterministic-deliverable-verification | phase | alpha | PCC-TST-025 | .claude/workflow/orchestrator/verification.md |',
    '| `beta-alpha-barrier` | beta | alpha | - | - | deterministic-deliverable-verification | phase | alpha | PCC-TST-026 | .claude/workflow/orchestrator/verification.md |'
  ], [], [
    '| gamma | Gamma has no blocking cross-phase contract in this negative fixture. |'
  ])));
  assert(toExitCode(report) === 1, 'Expected exit 1 for non-downstream parallel barrier');
  assert(hasKind(report, 'parallel-barrier-missing'), `Expected parallel-barrier-missing, got ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`);
});

test('T26 test-verify logical artifact pair exits 0', () => {
  assertClean(reportFor(contracts([
    '| `logical-image-slot-coverage` | development-page-assembly | development-render-verify | handoff:fidelity_sources->approved_image_sources | runtime:image-coverage-report | test-verify | verification-phase | development-render-verify | PCC-TST-027 | .claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md |'
  ]), [
    'development-page-assembly',
    'development-render-verify'
  ]));
});

test('T27 test-verify mixed path and logical artifact pair exits 0', () => {
  assertClean(reportFor(contracts([
    '| `mixed-image-slot-coverage` | development-page-assembly | development-render-verify | .claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md | runtime:image-coverage-report | test-verify | verification-phase | development-render-verify | PCC-TST-028 | .claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md |'
  ]), [
    'development-page-assembly',
    'development-render-verify'
  ]));
});

test('T28 malformed test-verify source logical artifact fires', () => {
  assertFinding(contracts([
    '| `malformed-logical-source` | development-page-assembly | development-render-verify | handoff:Bad Token | runtime:image-coverage-report | test-verify | verification-phase | development-render-verify | PCC-TST-029 | .claude/skills/test-verify/subroutines/verify/content-extraction-coverage.md |'
  ]), 'unresolved-source-artifact', [
    'development-page-assembly',
    'development-render-verify'
  ]);
});

test('T29 non-test-verify logical artifact gate lock fires', () => {
  assertFinding(contracts([
    '| `non-test-logical-consumer` | alpha | beta | .claude/hooks/validation/validate-handoff-schema.ts | runtime:image-coverage-report | handoff-schema | hook | validate-handoff-schema | PCC-TST-030 | .claude/hooks/validation/validate-handoff-schema.ts |'
  ]), 'unresolved-consumer-artifact');
});

async function finish(): Promise<void> {
  await Promise.all(testPromises);
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

finish();
