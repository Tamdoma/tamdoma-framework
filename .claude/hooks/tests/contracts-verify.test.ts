
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { collectEffortOracleFindings, toExitCode, verifyContracts, type ContractsReport, type CoverageFindingKind, type Effort, type ExpectedAssignment, type ExpectedModel } from '../../workflow/scripts/contracts-verify';
import { renderLogFactsContract } from '../infrastructure/log-facts';
import { afterAll, expect, test } from 'bun:test';

interface FixtureTree {
  [relativePath: string]: string;
}

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

function setupFixture(tree: FixtureTree): { root: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'contracts-verify-fixtures-'));
  cleanupPaths.push(root);
  for (const [relativePath, content] of Object.entries(tree)) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
  // The freshness check runs on every fixture root; give each one the
  // renderer's current bytes so only the tree under test decides staleness.
  const contractPath = path.join(root, '.claude', 'skills', '_shared', 'log-facts-contract.md');
  if (!fs.existsSync(contractPath)) {
    fs.mkdirSync(path.dirname(contractPath), { recursive: true });
    fs.writeFileSync(contractPath, renderLogFactsContract());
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

  return blueprintFromPhaseYaml(phaseYaml, body);
}

function blueprintFromPhaseYaml(phaseYaml: string, body: string): string {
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

interface FixturePhase {
  name: string;
  skill: string;
  route?: string;
}

function routedPhasesYaml(phases: FixturePhase[]): string {
  return phases.map((phase) => [
    `  - name: ${phase.name}`,
    `    skill: ${phase.skill}`,
    '    checkpoint: false',
    ...(phase.route === undefined ? [] : [`    route: ${phase.route}`])
  ].join('\n')).join('\n');
}

function routedSkillFile(name: string, routes: Record<string, string[]>, extraLines: string[] = []): string {
  return [
    '---',
    `name: ${name}`,
    'model: claude-opus-5-5',
    'effort: medium',
    'context: fork',
    ...extraLines,
    'routes:',
    ...Object.entries(routes).map(([route, subs]) => `  ${route}: [${subs.join(', ')}]`),
    '---',
    '',
    `# ${name}`
  ].join('\n');
}

function extensionManifest(phases: FixturePhase[]): string {
  const phaseYaml = phases.map((phase) => [
    `  - name: ${phase.name}`,
    `    skill: ${phase.skill}`,
    '    checkpoint: false',
    ...(phase.route === undefined ? [] : [`    route: ${phase.route}`])
  ].join('\n')).join('\n');
  return [
    'id: fixture-extension',
    'version: "1.0.0"',
    'description: Fixture extension.',
    'activation_mode: insert-or-skip',
    'nesting: forbidden',
    'phases:',
    phaseYaml
  ].join('\n');
}

function routedTree(phases: FixturePhase[], tree: FixtureTree = {}): FixtureTree {
  const classified = contracts([], [], phases.map((phase) => `| ${phase.name} | Fixture phase. |`));
  return {
    ...baseTree(classified),
    '.claude/workspaces/fixture/blueprints/site.md': blueprintFromPhaseYaml(routedPhasesYaml(phases), classified),
    ...tree
  };
}

function routeReport(phases: FixturePhase[], tree: FixtureTree = {}): ContractsReport {
  return run(routedTree(phases, tree));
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
  return verifyContracts(root, { effortOracle: {}, operatorList: {} });
}

function reportFor(body: string, phases: string[] = ['alpha', 'beta']): ContractsReport {
  return run(baseTree(body, phases));
}

function hasKind(report: ContractsReport, kind: CoverageFindingKind): boolean {
  return report.coverageFindings.some((finding) => finding.kind === kind);
}

function assertClean(report: ContractsReport): void {
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)} with ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`).toBe(true);
}

function assertFinding(body: string, kind: CoverageFindingKind, phases: string[] = ['alpha', 'beta']): void {
  const report = reportFor(body, phases);
  expect(toExitCode(report) === 1, `Expected exit 1 for ${kind}`).toBe(true);
  expect(hasKind(report, kind), `Expected finding kind ${kind}, got ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`).toBe(true);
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
  expect(toExitCode(report) === 1, 'Expected exit 1 for parallel-barrier-missing').toBe(true);
  expect(hasKind(report, 'parallel-barrier-missing'), `Expected parallel-barrier-missing, got ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`).toBe(true);
});

test('T25 parallel-barrier-missing fires when barrier target is not downstream', () => {
  const report = run(parallelTree(contracts([
    '| `alpha-alpha-barrier` | alpha | alpha | - | - | deterministic-deliverable-verification | phase | alpha | PCC-TST-025 | .claude/workflow/orchestrator/verification.md |',
    '| `beta-alpha-barrier` | beta | alpha | - | - | deterministic-deliverable-verification | phase | alpha | PCC-TST-026 | .claude/workflow/orchestrator/verification.md |'
  ], [], [
    '| gamma | Gamma has no blocking cross-phase contract in this negative fixture. |'
  ])));
  expect(toExitCode(report) === 1, 'Expected exit 1 for non-downstream parallel barrier').toBe(true);
  expect(hasKind(report, 'parallel-barrier-missing'), `Expected parallel-barrier-missing, got ${report.coverageFindings.map((finding) => finding.kind).join(', ')}`).toBe(true);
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

function skillFile(name: string, model?: string, effort?: string, extraLines: string[] = [], ...contextArg: [context?: string]): string {
  const context = contextArg.length > 0 ? contextArg[0] : 'fork';
  const lines = ['---', `name: ${name}`];
  if (model !== undefined) lines.push(`model: ${model}`);
  if (effort !== undefined) lines.push(`effort: ${effort}`);
  if (context !== undefined) lines.push(`context: ${context}`);
  lines.push(...extraLines, '---', '', `# ${name}`);
  return lines.join('\n');
}

function operatorEntry(effort: Effort, decision: 'W2-A' | 'W3/H-A' | 'S-A' | 'W1-A retired notice'): ExpectedAssignment {
  return { model: 'claude-opus-5-5', effort, basis: { kind: 'operator-2026-09-23', decision } };
}

function operator29Entry(model: ExpectedModel, effort: Effort, decision: 'S1-A/E1' | 'X2-A/E1' = 'S1-A/E1'): ExpectedAssignment {
  return { model, effort, basis: { kind: 'operator-2026-09-29', decision } };
}

const SLOT_POOL_FILE: FixtureTree = {
  '.claude/skills/_shared/constants/batch-slot-pool.json': JSON.stringify({
    session_max_claims: 5,
    groups: [
      { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1', 'meta-batch-slot-2'], capacity: 2 },
      { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6', 'meta-batch-slot-7'], capacity: 2 }
    ]
  })
};

function effortFixture(
  skills: Record<string, string>,
  oracle: Record<string, ExpectedAssignment>,
  operatorList: Record<string, Effort>,
  extra: FixtureTree = {},
  operator29List?: Record<string, { model: ExpectedModel; effort: Effort }>,
  operator1007List?: Record<string, { model: ExpectedModel; effort: Effort }>
): ContractsReport {
  const tree: FixtureTree = { ...baseTree(contracts([validBlocking])) };
  for (const [name, content] of Object.entries(skills)) {
    tree[`.claude/skills/${name}/SKILL.md`] = content;
  }
  Object.assign(tree, extra);
  const { root } = setupFixture(tree);
  const overrides: { effortOracle?: Record<string, ExpectedAssignment>; operatorList?: Record<string, Effort>; operator29List?: Record<string, { model: ExpectedModel; effort: Effort }>; operator1007List?: Record<string, { model: ExpectedModel; effort: Effort }> } = { effortOracle: oracle, operatorList };
  if (operator29List !== undefined) {
    overrides.operator29List = operator29List;
  }
  if (operator1007List !== undefined) {
    overrides.operator1007List = operator1007List;
  }
  return verifyContracts(root, overrides);
}

function expectSkillFinding(report: ContractsReport, named: string): void {
  expect(toExitCode(report) === 1, `Expected exit 1 for ${named}`).toBe(true);
  expect(
    report.skillFrontmatter.some((finding) => finding.endsWith(`: ${named}`)),
    `Expected ${named} in skillFrontmatter, got ${JSON.stringify(report.skillFrontmatter)}`
  ).toBe(true);
}

test('T30 high skill pinned low fires effort-mismatch', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'low') },
    { 'fix-skill': operatorEntry('high', 'W3/H-A') },
    { 'fix-skill': 'high' }
  );
  expectSkillFinding(report, 'effort-mismatch');
});

test('T31 medium skill pinned high fires effort-mismatch', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'high') },
    {},
    {}
  );
  expectSkillFinding(report, 'effort-mismatch');
});

test('T32 skill with no effort fires missing-effort', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5') },
    {},
    {}
  );
  expectSkillFinding(report, 'missing-effort');
});

test('T33 skill with no model fires missing-model', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', undefined, 'medium') },
    {},
    {}
  );
  expectSkillFinding(report, 'missing-model');
});

test('T34 skill on claude-opus-4-8 fires model-mismatch', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-4-8', 'medium') },
    {},
    {}
  );
  expectSkillFinding(report, 'model-mismatch');
});

test('T35 slot with no pins fires missing-model', () => {
  const report = effortFixture(
    { 'meta-batch-slot-1': skillFile('meta-batch-slot-1') },
    {},
    {}
  );
  expectSkillFinding(report, 'missing-model');
});

test('T36 worker pin differing from slot pin fires slot-worker-pin-mismatch', () => {
  const report = effortFixture(
    {
      'meta-batch-slot-1': skillFile('meta-batch-slot-1', 'claude-opus-5-5', 'medium'),
      'fix-batch': skillFile('fix-batch', 'claude-opus-5-5', 'low', ['batch:', '  parent: fix-parent'])
    },
    { 'fix-batch': operatorEntry('low', 'W2-A') },
    { 'fix-batch': 'low' }
  );
  expectSkillFinding(report, 'slot-worker-pin-mismatch');
});

test('T37 template on claude-opus-4-8 fires template-pin-mismatch', () => {
  const report = effortFixture(
    {},
    {},
    {},
    { '.claude/skills/_template/SKILL.md': skillFile('tpl', 'claude-opus-4-8', 'medium') }
  );
  expectSkillFinding(report, 'template-pin-mismatch');
});

test('T38 oracle key for a missing skill dir fires stale-oracle-entry', () => {
  const report = effortFixture(
    {},
    { 'ghost-skill': operatorEntry('low', 'W2-A') },
    { 'ghost-skill': 'low' }
  );
  expectSkillFinding(report, 'stale-oracle-entry');
});

test('T39 operator-basis entry not in the frozen list fires unknown-operator-basis', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'low') },
    { 'fix-skill': operatorEntry('low', 'W2-A') },
    {}
  );
  expectSkillFinding(report, 'unknown-operator-basis');
});

test('T40 paired_check record path missing fires paired-check-record-missing', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'low') },
    { 'fix-skill': { effort: 'low', basis: { kind: 'paired_check', record: '.spec/paired/fix-skill.md' } } },
    {}
  );
  expectSkillFinding(report, 'paired-check-record-missing');
});

test('T41 paired_check record file empty fires paired-check-record-empty', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'low') },
    { 'fix-skill': { effort: 'low', basis: { kind: 'paired_check', record: '.spec/paired/fix-skill.md' } } },
    {},
    { '.spec/paired/fix-skill.md': '   \n' }
  );
  expectSkillFinding(report, 'paired-check-record-empty');
});

test('T42 new skill not in the oracle pinned low fires non-medium-without-basis', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'low') },
    {},
    {}
  );
  expectSkillFinding(report, 'non-medium-without-basis');
});

test('T43 new skill not in the oracle pinned medium exits 0', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'medium') },
    {},
    {}
  );
  expect(toExitCode(report) === 0, `Expected exit 0, got ${JSON.stringify(report.skillFrontmatter)}`).toBe(true);
});

test('T44 paired_check entry with a non-empty record exits 0', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'low') },
    { 'fix-skill': { effort: 'low', basis: { kind: 'paired_check', record: '.spec/paired/fix-skill.md' } } },
    {},
    { '.spec/paired/fix-skill.md': 'Paired check record: fix-skill low effort accepted.\n' }
  );
  expect(toExitCode(report) === 0, `Expected exit 0, got ${JSON.stringify(report.skillFrontmatter)}`).toBe(true);
});

test('T45 inline skill pinned effort fires effort pinned without context: fork', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'medium', [], undefined) },
    {},
    {}
  );
  expectSkillFinding(report, 'effort pinned without context: fork');
});

test('T46 inline skill with model and no effort exits 0', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', undefined, [], undefined) },
    {},
    {}
  );
  expect(toExitCode(report) === 0, `Expected exit 0, got ${JSON.stringify(report.skillFrontmatter)}`).toBe(true);
  expect(report.skillFrontmatter, `Expected no skillFrontmatter findings, got ${JSON.stringify(report.skillFrontmatter)}`).toEqual([]);
});

test('T47 moved skill pinned Opus fires model-mismatch', () => {
  const report = effortFixture(
    { 'write-satellite-content': skillFile('write-satellite-content', 'claude-opus-5-5', 'high') },
    { 'write-satellite-content': operator29Entry('claude-sonnet-5-5', 'high') },
    {}
  );
  expectSkillFinding(report, 'model-mismatch');
});

test('T48 unmoved skill pinned Sonnet fires model-mismatch', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-sonnet-5-5', 'medium') },
    {},
    {}
  );
  expectSkillFinding(report, 'model-mismatch');
});

test('T49 moved skill pinned medium fires effort-mismatch', () => {
  const report = effortFixture(
    { 'write-satellite-content': skillFile('write-satellite-content', 'claude-sonnet-5-5', 'medium') },
    { 'write-satellite-content': operator29Entry('claude-sonnet-5-5', 'high') },
    {}
  );
  expectSkillFinding(report, 'effort-mismatch');
});

test('T50 tree without the moved-skill oracle entry fails', () => {
  const report = effortFixture(
    { 'write-satellite-content': skillFile('write-satellite-content', 'claude-opus-5-5', 'low') },
    {},
    {}
  );
  expectSkillFinding(report, 'effort-mismatch');
  expectSkillFinding(report, 'non-medium-without-basis');
});

test('T67 operator-2026-10-07 entry not in the frozen list fires unknown-operator-basis', () => {
  const report = effortFixture(
    { 'fix-skill': skillFile('fix-skill', 'claude-opus-5-5', 'medium') },
    { 'fix-skill': { model: 'claude-opus-5-5', effort: 'medium', basis: { kind: 'operator-2026-10-07', decision: 'writer-model Q2-2a' } } },
    {},
    {},
    undefined,
    {}
  );
  expectSkillFinding(report, 'unknown-operator-basis');
});

test('T68 live tree yields no effort oracle finding', () => {
  const findings = collectEffortOracleFindings(path.resolve(import.meta.dir, '..', '..', '..'));
  expect(findings, `Expected no oracle findings, got ${JSON.stringify(findings)}`).toEqual([]);
});
test('T51 worker pin differing from a slot of its own group fires slot-worker-pin-mismatch', () => {
  const report = effortFixture(
    {
      'meta-batch-slot-1': skillFile('meta-batch-slot-1', 'claude-opus-5-5', 'medium'),
      'meta-batch-slot-2': skillFile('meta-batch-slot-2', 'claude-opus-5-5', 'medium'),
      'meta-batch-slot-6': skillFile('meta-batch-slot-6', 'claude-sonnet-5-5', 'high'),
      'meta-batch-slot-7': skillFile('meta-batch-slot-7', 'claude-opus-5-5', 'medium'),
      'fix-batch': skillFile('fix-batch', 'claude-sonnet-5-5', 'high', ['batch:', '  parent: fix-parent'])
    },
    { 'fix-batch': operator29Entry('claude-sonnet-5-5', 'high') },
    {},
    SLOT_POOL_FILE,
    { 'fix-batch': { model: 'claude-sonnet-5-5', effort: 'high' } }
  );
  expectSkillFinding(report, 'slot-worker-pin-mismatch');
});

test('T52 divergent slot pin inside a group fires slot-group-pin-divergent:<group>', () => {
  const report = effortFixture(
    {
      'meta-batch-slot-1': skillFile('meta-batch-slot-1', 'claude-opus-5-5', 'medium'),
      'meta-batch-slot-2': skillFile('meta-batch-slot-2', 'claude-opus-5-5', 'medium'),
      'meta-batch-slot-6': skillFile('meta-batch-slot-6', 'claude-sonnet-5-5', 'high'),
      'meta-batch-slot-7': skillFile('meta-batch-slot-7', 'claude-opus-5-5', 'medium'),
      'fix-batch': skillFile('fix-batch', 'claude-opus-5-5', 'medium', ['batch:', '  parent: fix-parent'])
    },
    {},
    {},
    SLOT_POOL_FILE
  );
  expect(toExitCode(report) === 1, 'Expected exit 1 for slot-group-pin-divergent').toBe(true);
  expect(
    report.skillFrontmatter.some((finding) => finding === 'slot-group-pin-divergent:sonnet'),
    'Expected slot-group-pin-divergent:sonnet, got ' + JSON.stringify(report.skillFrontmatter)
  ).toBe(true);
  expect(
    report.skillFrontmatter.some((finding) => finding.endsWith(': slot-worker-pin-mismatch')),
    'Expected no slot-worker-pin-mismatch, got ' + JSON.stringify(report.skillFrontmatter)
  ).toBe(false);
});

test('T54 blueprint phase on a routed skill missing route fires phase-route-missing', () => {
  const report = routeReport(
    [{ name: 'alpha', skill: 'routed-skill' }, { name: 'beta', skill: 'manual' }],
    { '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { default: ['sub-a'] }) }
  );
  expect(toExitCode(report) === 1, 'Expected exit 1 for phase-route-missing').toBe(true);
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-route-missing'
      && finding.path === '.claude/workspaces/fixture/blueprints/site.md'
      && finding.message.includes('alpha')
    )),
    `Expected phase-route-missing naming file and phase alpha, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});

test('T55 extension.yaml phase missing route fires phase-route-missing', () => {
  const report = routeReport(
    [{ name: 'alpha', skill: 'manual' }, { name: 'beta', skill: 'manual' }],
    {
      '.claude/extensions/fixture-ext/extension.yaml': extensionManifest([
        { name: 'ext-phase', skill: 'routed-skill' }
      ]),
      '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { default: ['sub-a'] })
    }
  );
  expect(toExitCode(report) === 1, 'Expected exit 1 for phase-route-missing').toBe(true);
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-route-missing'
      && finding.path === '.claude/extensions/fixture-ext/extension.yaml'
      && finding.message.includes('ext-phase')
    )),
    `Expected phase-route-missing naming extension.yaml and ext-phase, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});

test('T56 blueprint phase with unknown route fires phase-route-unknown', () => {
  const report = routeReport(
    [{ name: 'alpha', skill: 'routed-skill', route: 'nope' }, { name: 'beta', skill: 'manual' }],
    { '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { default: ['sub-a'] }) }
  );
  expect(toExitCode(report) === 1, 'Expected exit 1 for phase-route-unknown').toBe(true);
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-route-unknown'
      && finding.path === '.claude/workspaces/fixture/blueprints/site.md'
      && finding.message.includes('alpha')
    )),
    `Expected phase-route-unknown naming file and phase alpha, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});

test('T57 extension.yaml phase with unknown route fires phase-route-unknown', () => {
  const report = routeReport(
    [{ name: 'alpha', skill: 'manual' }, { name: 'beta', skill: 'manual' }],
    {
      '.claude/extensions/fixture-ext/extension.yaml': extensionManifest([
        { name: 'ext-phase', skill: 'routed-skill', route: 'nope' }
      ]),
      '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { default: ['sub-a'] })
    }
  );
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-route-unknown'
      && finding.path === '.claude/extensions/fixture-ext/extension.yaml'
      && finding.message.includes('ext-phase')
    )),
    `Expected phase-route-unknown naming extension.yaml and ext-phase, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});

test('T58 exempt phases produce no route findings', () => {
  const report = routeReport(
    [
      { name: 'manual-phase', skill: 'manual' },
      { name: 'internal-phase', skill: 'internal' },
      { name: 'absent-phase', skill: 'no-such-skill' },
      { name: 'batch-phase', skill: 'batch-skill' },
      { name: 'mapless-phase', skill: 'mapless-skill' }
    ],
    {
      '.claude/skills/batch-skill/SKILL.md': routedSkillFile('batch-skill', { default: ['sub-a'] }, ['batch:', '  parent: batch-parent']),
      '.claude/skills/mapless-skill/SKILL.md': [
        '---',
        'name: mapless-skill',
        'context: fork',
        '---',
        '',
        '# mapless-skill'
      ].join('\n')
    }
  );
  const routeFindings = report.coverageFindings.filter((finding) => finding.kind === 'phase-route-missing' || finding.kind === 'phase-route-unknown');
  expect(routeFindings, `Expected no route findings, got ${JSON.stringify(routeFindings)}`).toEqual([]);
});

test('T59 blueprint-shaped _template.md phase missing route fires phase-route-missing', () => {
  const classified = contracts([], [], [
    '| tpl-phase | Fixture template phase. |'
  ]);
  const report = run({
    ...baseTree(contracts([validBlocking])),
    '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { default: ['sub-a'] }),
    '.claude/workspaces/fixture/blueprints/_template.md': blueprintFromPhaseYaml(routedPhasesYaml([
      { name: 'tpl-phase', skill: 'routed-skill' }
    ]), classified)
  });
  expect(toExitCode(report) === 1, 'Expected exit 1 for template phase-route-missing').toBe(true);
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-route-missing'
      && finding.path === '.claude/workspaces/fixture/blueprints/_template.md'
      && finding.message.includes('tpl-phase')
    )),
    `Expected phase-route-missing naming _template.md and tpl-phase, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});

test('T60 routed phases with declared routes exit 0', () => {
  const report = routeReport(
    [
      { name: 'alpha', skill: 'routed-skill', route: 'default' },
      { name: 'beta', skill: 'other-routed', route: 'deep' }
    ],
    {
      '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { default: ['sub-a'] }),
      '.claude/skills/other-routed/SKILL.md': routedSkillFile('other-routed', { deep: ['sub-b'], default: ['sub-c'] })
    }
  );
  assertClean(report);
});

function gatesFile(gates: Record<string, unknown>[]): string {
  return JSON.stringify({
    $schema: 'verification-gates-v1',
    skill: 'routed-skill',
    gates
  }, null, 2);
}

function gatesReport(gates: Record<string, unknown>[], tree: FixtureTree = {}): ContractsReport {
  return run({
    '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { build: ['sub-a'], fix: ['sub-b'] }),
    '.claude/skills/routed-skill/verification-gates.json': gatesFile(gates),
    ...tree
  });
}

test('T61 gate routes bound to declared skill routes exit 0', () => {
  const report = gatesReport([{ id: 'build-gate', routes: ['build', 'fix'] }]);
  expect(toExitCode(report) === 0, 'Expected exit 0, got ' + JSON.stringify(report.skillFrontmatter)).toBe(true);
});

test('T62 gate naming an undeclared route fires', () => {
  const report = gatesReport([{ id: 'renamed-gate', routes: ['renamed'] }]);
  expect(toExitCode(report) === 1, 'Expected exit 1 for undeclared gate route').toBe(true);
  expect(
    report.skillFrontmatter.some((finding) => (
      finding.includes('.claude/skills/routed-skill/verification-gates.json')
      && finding.includes('"renamed-gate"')
      && finding.includes('"renamed"')
      && finding.includes('routed-skill')
    )),
    'Expected finding naming skill, gate and route, got ' + JSON.stringify(report.skillFrontmatter)
  ).toBe(true);
});

test('T63 gate carrying routes and phases fires', () => {
  const report = gatesReport([
    { id: 'dual-gate', routes: ['build'], phases: ['development'] },
    { id: 'dual-single-gate', routes: ['build'], phase: 'development' }
  ]);
  expect(toExitCode(report) === 1, 'Expected exit 1 for dual bindings').toBe(true);
  for (const id of ['dual-gate', 'dual-single-gate']) {
    expect(
      report.skillFrontmatter.some((finding) => (
        finding.includes('.claude/skills/routed-skill/verification-gates.json')
        && finding.includes('"' + id + '"')
        && finding.includes('routes')
        && finding.includes('phases')
      )),
      'Expected dual-binding finding for ' + id + ', got ' + JSON.stringify(report.skillFrontmatter)
    ).toBe(true);
  }
});

test('T64 gate routes empty or not a string array fires', () => {
  for (const routes of [[], 'build', ['build', 7]]) {
    const report = gatesReport([{ id: 'shape-gate', routes }]);
    expect(toExitCode(report) === 1, 'Expected exit 1 for routes=' + JSON.stringify(routes)).toBe(true);
    expect(
      report.skillFrontmatter.some((finding) => (
        finding.includes('"shape-gate"') && finding.includes('non-empty string array')
      )),
      'Expected shape finding for routes=' + JSON.stringify(routes) + ', got ' + JSON.stringify(report.skillFrontmatter)
    ).toBe(true);
  }
});

test('T65 legacy phases-bound gates produce no route findings', () => {
  const report = gatesReport([
    { id: 'legacy-list', phases: ['development'] },
    { id: 'legacy-single', phase: 'development' },
    { id: 'legacy-unbound' }
  ]);
  expect(toExitCode(report) === 0, 'Expected exit 0, got ' + JSON.stringify(report.skillFrontmatter)).toBe(true);
});

test('T53 worker pin matching no group fires worker-pin-matches-no-group:<skill>', () => {
  const report = effortFixture(
    {
      'meta-batch-slot-1': skillFile('meta-batch-slot-1', 'claude-opus-5-5', 'medium'),
      'meta-batch-slot-2': skillFile('meta-batch-slot-2', 'claude-opus-5-5', 'medium'),
      'meta-batch-slot-6': skillFile('meta-batch-slot-6', 'claude-sonnet-5-5', 'high'),
      'meta-batch-slot-7': skillFile('meta-batch-slot-7', 'claude-sonnet-5-5', 'high'),
      'fix-batch': skillFile('fix-batch', 'claude-opus-5-5', 'low', ['batch:', '  parent: fix-parent'])
    },
    { 'fix-batch': operatorEntry('low', 'W2-A') },
    { 'fix-batch': 'low' },
    SLOT_POOL_FILE
  );
  expect(toExitCode(report) === 1, 'Expected exit 1 for worker-pin-matches-no-group').toBe(true);
  expect(
    report.skillFrontmatter.some((finding) => finding === 'worker-pin-matches-no-group:fix-batch'),
    'Expected worker-pin-matches-no-group:fix-batch, got ' + JSON.stringify(report.skillFrontmatter)
  ).toBe(true);
  expect(
    report.skillFrontmatter.some((finding) => finding.endsWith(': slot-worker-pin-mismatch')),
    'Expected no slot-worker-pin-mismatch, got ' + JSON.stringify(report.skillFrontmatter)
  ).toBe(false);
});




const MOCKUP_SKILL_ROUTES: Record<string, string[]> = {
  default: ['connectors/doctor', 'connectors/provision', 'connectors/publish'],
  'site-review': ['connectors/register-site-host', 'connectors/open-site-round'],
  pull: ['connectors/pull']
};

test('T61 lens-client-review route without connectors/publish fires phase-mockup-route-missing-publish', () => {
  const report = routeReport(
    [
      { name: 'lens-client-review', skill: 'dev-lens-connector', route: 'site-review' },
      { name: 'beta', skill: 'manual' }
    ],
    { '.claude/skills/dev-lens-connector/SKILL.md': routedSkillFile('dev-lens-connector', MOCKUP_SKILL_ROUTES) }
  );
  expect(toExitCode(report) === 1, 'Expected exit 1 for phase-mockup-route-missing-publish').toBe(true);
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-mockup-route-missing-publish'
      && finding.path === '.claude/workspaces/fixture/blueprints/site.md'
      && finding.message.includes('lens-client-review')
    )),
    `Expected phase-mockup-route-missing-publish naming file and lens-client-review, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});

test('T62 lens-client-review route default exits 0', () => {
  const report = routeReport(
    [
      { name: 'lens-client-review', skill: 'dev-lens-connector', route: 'default' },
      { name: 'beta', skill: 'manual' }
    ],
    { '.claude/skills/dev-lens-connector/SKILL.md': routedSkillFile('dev-lens-connector', MOCKUP_SKILL_ROUTES) }
  );
  assertClean(report);
});

test('T63 lens-client-review route pull fires phase-mockup-route-missing-publish', () => {
  const report = routeReport(
    [
      { name: 'lens-client-review', skill: 'dev-lens-connector', route: 'pull' },
      { name: 'beta', skill: 'manual' }
    ],
    { '.claude/skills/dev-lens-connector/SKILL.md': routedSkillFile('dev-lens-connector', MOCKUP_SKILL_ROUTES) }
  );
  expect(toExitCode(report) === 1, 'Expected exit 1 for phase-mockup-route-missing-publish').toBe(true);
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-mockup-route-missing-publish'
      && finding.path === '.claude/workspaces/fixture/blueprints/site.md'
      && finding.message.includes('lens-client-review')
    )),
    `Expected phase-mockup-route-missing-publish naming file and lens-client-review, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});

test('T64 non-lens-client-review name and non-dev-lens-connector skill produce no publish findings', () => {
  const report = routeReport(
    [
      { name: 'site-client-review', skill: 'dev-lens-connector', route: 'site-review' },
      { name: 'lens-client-review', skill: 'routed-skill', route: 'site-review' }
    ],
    {
      '.claude/skills/dev-lens-connector/SKILL.md': routedSkillFile('dev-lens-connector', MOCKUP_SKILL_ROUTES),
      '.claude/skills/routed-skill/SKILL.md': routedSkillFile('routed-skill', { 'site-review': ['sub-a'] })
    }
  );
  assertClean(report);
});

test('T65 lens-client-review without route only fires phase-route-missing', () => {
  const report = routeReport(
    [
      { name: 'lens-client-review', skill: 'dev-lens-connector' },
      { name: 'beta', skill: 'manual' }
    ],
    { '.claude/skills/dev-lens-connector/SKILL.md': routedSkillFile('dev-lens-connector', MOCKUP_SKILL_ROUTES) }
  );
  expect(
    hasKind(report, 'phase-route-missing'),
    `Expected phase-route-missing, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
  expect(
    hasKind(report, 'phase-mockup-route-missing-publish'),
    `Expected no phase-mockup-route-missing-publish, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(false);
});

test('T69 blueprint without Phase Contracts section exits 0', () => {
  const report = reportFor('# No contracts\n');
  assertClean(report);
  expect(
    report.coverageFindings,
    `Expected no coverage findings for a blueprint with no ## Phase Contracts, got ${JSON.stringify(report.coverageFindings)}`
  ).toEqual([]);
});

test('T66 extension.yaml lens-client-review route without connectors/publish fires phase-mockup-route-missing-publish', () => {
  const report = routeReport(
    [
      { name: 'alpha', skill: 'manual' },
      { name: 'beta', skill: 'manual' }
    ],
    {
      '.claude/extensions/fixture-ext/extension.yaml': extensionManifest([
        { name: 'lens-client-review', skill: 'dev-lens-connector', route: 'site-review' }
      ]),
      '.claude/skills/dev-lens-connector/SKILL.md': routedSkillFile('dev-lens-connector', MOCKUP_SKILL_ROUTES)
    }
  );
  expect(
    report.coverageFindings.some((finding) => (
      finding.kind === 'phase-mockup-route-missing-publish'
      && finding.path === '.claude/extensions/fixture-ext/extension.yaml'
      && finding.message.includes('lens-client-review')
    )),
    `Expected phase-mockup-route-missing-publish naming extension.yaml and lens-client-review, got ${JSON.stringify(report.coverageFindings)}`
  ).toBe(true);
});
