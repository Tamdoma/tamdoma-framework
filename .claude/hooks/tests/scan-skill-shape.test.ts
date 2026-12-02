
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { scanRepo, toExitCode, renderHumanReport } from '../scripts/scan-skill-shape';
import { afterAll, test, expect } from 'bun:test';

interface FixtureTree {
  [relativePath: string]: string;
}

const cleanupPaths: string[] = [];

function setupFixture(tree: FixtureTree): { root: string } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-shape-fixtures-'));
  cleanupPaths.push(root);
  for (const [relativePath, content] of Object.entries(tree)) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
  return { root };
}

function setupFixtureWithTracker(tree: FixtureTree, rows: string[] = [], header?: string): { root: string; trackerPath: string } {
  const { root } = setupFixture(tree);
  const trackerPath = path.join(root, 'issues', 'skill-shape-migration', 'README.md');
  fs.mkdirSync(path.dirname(trackerPath), { recursive: true });
  fs.writeFileSync(trackerPath, tracker(rows, header));
  return { root, trackerPath };
}

function tracker(rows: string[], header = '| skill | owning subissue | status | line-budget | notes |'): string {
  return [
    '# Skill Shape Migration',
    '',
    '## Migration Status',
    '',
    '`line-budget` records the current line count for any row with status `oversized` or `in-migration`. The scanner enforces no-growth past this number. Use `-` for other statuses.',
    '',
    header,
    '|---|---|---|---|---|',
    ...rows,
    '',
    'Permissible migration statuses: `oversized`, `in-migration`, `migrated`, `intentionally-deferred`, `exempt`.'
  ].join('\n');
}

function skillMd(name: string, body: string): string {
  return [
    '---',
    `name: ${name}`,
    'description: Test skill.',
    '---',
    '',
    '# Skill',
    '',
    body
  ].join('\n');
}

function partitionedSkill(name: string, rows: string): string {
  return [
    '---',
    `name: ${name}`,
    'description: Test skill.',
    'routes:',
    '  default:',
    '    - prep/start',
    '---',
    '',
    '# Skill',
    '',
    'Dispatch resolves the blueprint phase route through the routes map.',
    '',
    '## Subroutines',
    '',
    '| id | purpose |',
    '|---|---|',
    rows
  ].join('\n');
}

function compliantTree(skillName = 'dev-fixture-skill'): FixtureTree {
  return {
    [`.claude/skills/${skillName}/SKILL.md`]: skillMd(skillName, 'Whole-skill body.')
  };
}

function partitionedTree(skillName = 'dev-fixture-skill'): FixtureTree {
  return {
    [`.claude/skills/${skillName}/SKILL.md`]: partitionedSkill(skillName, '| `prep/start` | Start. |'),
    [`.claude/skills/${skillName}/subroutines/prep/start.md`]: '# Start\n\nDo work.\n'
  };
}

function run(tree: FixtureTree): ReturnType<typeof scanRepo> {
  const { root } = setupFixture(tree);
  return scanRepo({ root });
}

function runWithTracker(tree: FixtureTree, rows: string[] = [], header?: string): ReturnType<typeof scanRepo> {
  const { root, trackerPath } = setupFixtureWithTracker(tree, rows, header);
  return scanRepo({ root, trackerPath });
}

function oversizedBody(lineCount: number): string {
  return Array.from({ length: lineCount }, (_, index) => `line ${index + 1}`).join('\n');
}

function firstViolationKind(report: ReturnType<typeof scanRepo>, kind: string): boolean {
  return report.violations.some((finding) => finding.kind === kind)
    || report.shape_findings.some((finding) => finding.kind === kind)
    || report.regressions.some((finding) => finding.kind === kind)
    || report.tracker_orphans.some((finding) => finding.kind === kind);
}

test('T01 compliant non-partitioned skill exits 0', () => {
  const report = run(compliantTree());
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T02 compliant partitioned skill exits 0', () => {
  const report = run(partitionedTree());
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T03 oversized tracker row at line-budget suspends size', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `oversized` | 600 | |']);
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T04 oversized skill past line-budget fails', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `oversized` | 500 | |']);
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected no-growth size violation').toBe(true);
});

test('T05 oversized skill without tracker row fails', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = run(tree);
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected size violation').toBe(true);
});

test('T06 partitioned missing catalog fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': [
      '---',
      'name: dev-fixture-skill',
      'description: Test skill.',
      'routes:',
      '  default:',
      '    - prep/start',
      '---',
      '',
      '# Skill',
      '',
      'Dispatch resolves the blueprint phase route through the routes map.'
    ].join('\n'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'catalog_presence'), 'Expected report-only missing-catalog finding').toBe(true);
});

test('T07 partitioned empty catalog fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', ''),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'catalog_presence'), 'Expected report-only empty-catalog finding').toBe(true);
});

test('T08 malformed catalog id fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `Bad/Id` | Bad. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'id_shape'), 'Expected report-only id-shape finding').toBe(true);
  expect(report.skills[0]?.shape_checks.catalog === 'fail', `Expected catalog shape check to fail, got ${report.skills[0]?.shape_checks.catalog}`).toBe(true);
});

test('T08b underscore target names are allowed for canonical enum tokens', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `targeted/page-kind-service_city` | Service city. |'),
    '.claude/skills/dev-fixture-skill/subroutines/targeted/page-kind-service_city.md': '# Service City\n'
  });
  expect(toExitCode(report) === 0 && !firstViolationKind(report, 'id_shape'), 'Expected underscore target name to pass id-shape validation').toBe(true);
});

test('T09 on-disk subroutine missing from catalog fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `prep/other` | Other. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'surjection'), 'Expected report-only forward surjection finding').toBe(true);
});

test('T10 catalog id missing on disk fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `prep/start` | Start. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/other.md': '# Other\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'surjection'), 'Expected report-only reverse surjection finding').toBe(true);
});

test('T11 missing routes declaration fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', '## Subroutines\n\n| id | purpose |\n|---|---|\n| `prep/start` | Start. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'routes_field'), 'Expected report-only routes-field finding').toBe(true);
});

test('T12 singular handoff field fails with line number', () => {
  const singularHandoffField = 'handoff.' + 'subroutine';
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', `${singularHandoffField} is legacy.`)
  });
  const finding = report.shape_findings.find((item) => item.kind === 'singular_residue');
  expect(Boolean(finding?.line), 'Expected singular-residue line number').toBe(true);
});

test('T13 prose noun subroutine does not fail', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', 'Use the subroutine that handles startup.')
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T14 fenced yaml subroutine key fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', '```yaml\nsubroutine: prep/start\n```')
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'singular_residue'), 'Expected report-only YAML singular-residue finding').toBe(true);
});

test('T14b subroutine markdown singular residue fails with subroutine path', () => {
  const singularHandoffField = 'handoff.' + 'subroutine';
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': `# Start\n\n${singularHandoffField}: prep/start\n`
  });
  const finding = report.shape_findings.find((item) => item.kind === 'singular_residue');
  expect(finding?.path.endsWith('subroutines/prep/start.md'), `Expected subroutine path, got ${finding?.path}`).toBe(true);
});

test('T15 leaf Agent call fails', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': 'Agent(\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'leaf_static'), 'Expected report-only Agent leaf-static finding').toBe(true);
});

test('T17 leaf own subroutines array fails', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': 'subroutines:\n  - prep/other\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'leaf_static'), 'Expected report-only leaf subroutines array finding').toBe(true);
});

test('T17b nested _shared leaf Agent call fails without catalog surjection', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/_shared/nested/helper.md': 'Agent(\n'
  });
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'leaf_static'), 'Expected report-only _shared leaf-static finding').toBe(true);
  expect(!firstViolationKind(report, 'surjection'), 'Expected _shared file to stay out of catalog surjection').toBe(true);
});

test('T19 tracker header drift exits 2', () => {
  const report = runWithTracker(compliantTree(), [], '| skill | owning subissue | state | line-budget | notes |');
  expect(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'header_drift', 'Expected header_drift').toBe(true);
});

test('T20 unknown status exits 2', () => {
  const report = runWithTracker(compliantTree(), ['| `dev-fixture-skill` | 05 | `weird` | - | |']);
  expect(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'unknown_status', 'Expected unknown_status').toBe(true);
});

test('T21 missing oversized line-budget exits 2', () => {
  const report = runWithTracker(compliantTree(), ['| `dev-fixture-skill` | 05 | `oversized` | - | |']);
  expect(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'line_budget_mismatch', 'Expected line_budget_mismatch').toBe(true);
});

test('T22 tracker orphan exits 1', () => {
  const report = runWithTracker(compliantTree(), ['| `dev-missing-skill` | 05 | `migrated` | - | |']);
  expect(toExitCode(report) === 1 && report.tracker_orphans.length === 1, 'Expected tracker orphan').toBe(true);
});

test('T23 migrated row with violation is regression', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `migrated` | - | |']);
  expect(toExitCode(report) === 1 && report.regressions.length > 0, 'Expected migrated regression').toBe(true);
});

test('T24 oversized row does not suspend shape checks', () => {
  const report = runWithTracker({
    '.claude/skills/dev-fixture-skill/SKILL.md': [
      '---',
      'name: dev-fixture-skill',
      'description: Test skill.',
      'routes:',
      '  default:',
      '    - prep/start',
      '---',
      '',
      '# Skill',
      '',
      oversizedBody(520)
    ].join('\n'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  }, ['| `dev-fixture-skill` | 05 | `oversized` | 530 | |']);
  expect(toExitCode(report) === 0 && firstViolationKind(report, 'catalog_presence'), 'Expected report-only shape finding for oversized row').toBe(true);
});

test('T25 budgetless exempt row does not suspend oversized failure', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `exempt` | - | |']);
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected size violation without numeric line-budget').toBe(true);
});

test('T26 no tracker compliant tree exits 0', () => {
  const report = run(compliantTree());
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
  expect(report.tracker_orphans.length === 0, 'Expected empty tracker_orphans').toBe(true);
  expect(report.scanner_errors.length === 0, 'Expected empty scanner_errors').toBe(true);
});

test('T27 no tracker oversized skill exits 1', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = run(tree);
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected size violation without tracker').toBe(true);
});

test('T28 explicit --tracker missing file exits 2 with tracker_missing', () => {
  const { root } = setupFixture(compliantTree());
  const trackerPath = path.join(root, 'never-existed', 'tracker.md');
  const report = scanRepo({ root, trackerPath });
  expect(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'tracker_missing', 'Expected tracker_missing').toBe(true);
});

test('T44 plural handoff field in prose is blocking', () => {
  const pluralHandoffField = 'handoff.' + 'subroutines';
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', `${pluralHandoffField} is legacy.`)
  });
  const findings = report.violations.filter((item) => item.kind === 'plural_residue');
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(findings.length === 1, `Expected one plural_residue violation, got ${findings.length}`).toBe(true);
});

test('T45 frontmatter inputs.optional key subroutines is blocking', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': [
      '---',
      'name: dev-fixture-skill',
      'description: Test skill.',
      'inputs:',
      '  optional:',
      '    - key: subroutines',
      '      description: Legacy field.',
      '---',
      '',
      '# Skill'
    ].join('\n')
  });
  const findings = report.violations.filter((item) => item.kind === 'plural_residue');
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(findings.length === 1 && findings[0]?.line === null, `Expected one plural_residue violation at line null, got ${JSON.stringify(findings)}`).toBe(true);
});

test('T46 _template residue is blocking and context_loading targets stay clean', () => {
  const pluralHandoffField = 'handoff.' + 'subroutines';
  const flagged = run({
    ...compliantTree(),
    '.claude/skills/_template/SKILL.md': skillMd('_template', `${pluralHandoffField} is legacy.`)
  });
  const flaggedFindings = flagged.violations.filter((item) => item.kind === 'plural_residue');
  expect(toExitCode(flagged) === 1, `Expected exit 1, got ${toExitCode(flagged)}`).toBe(true);
  expect(flaggedFindings.length === 1 && flaggedFindings[0]?.skill === '_template', `Expected one _template plural_residue violation, got ${JSON.stringify(flaggedFindings)}`).toBe(true);

  const clean = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': [
      '---',
      'name: dev-fixture-skill',
      'description: Test skill.',
      'routes:',
      '  default:',
      '    - prep/start',
      'context_loading:',
      '  targets:',
      '    subroutines:',
      '      prep/start:',
      '        libraries: []',
      '---',
      '',
      '# Skill'
    ].join('\n')
  });
  expect(!firstViolationKind(clean, 'plural_residue'), 'Expected context_loading.targets.subroutines with a routes map to stay clean').toBe(true);
});

test('T47 non-skill residue finding prints FAIL plural_residue in human report', () => {
  const pluralHandoffField = 'handoff.' + 'subroutines';
  const { root } = setupFixture({
    ...compliantTree(),
    '.claude/skills/_template/SKILL.md': skillMd('_template', `${pluralHandoffField} is legacy.`)
  });
  const human = renderHumanReport(scanRepo({ root }));
  expect(human.includes('FAIL plural_residue'), `Expected FAIL plural_residue line, got:\n${human}`).toBe(true);
});

function subroutineWithInputs(inputsYaml: string): string {
  return [
    '---',
    'name: prep/start',
    'parent_skill: dev-fixture-skill',
    'inputs:',
    inputsYaml,
    '---',
    '',
    '# Start',
    ''
  ].join('\n');
}

test('T48 subroutine input entry missing type is blocking', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': subroutineWithInputs([
      '  required:',
      '    - key: some_path',
      '      description: "A path."'
    ].join('\n'))
  });
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'subroutine_input_shape'), 'Expected blocking subroutine_input_shape finding').toBe(true);
});

test('T49 subroutine input entry missing description is blocking', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': subroutineWithInputs([
      '  required:',
      '    - key: some_path',
      '      type: path'
    ].join('\n'))
  });
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'subroutine_input_shape'), 'Expected blocking subroutine_input_shape finding').toBe(true);
});

// flatten-variant-optional criterion 2: a variant key other than when and
// required is a blocking subroutine_input_shape finding naming the file and
// the key; the clean variant[0] beside it earns no finding.
test('T50 subroutine variant holding optional is refused naming variants[1] and optional', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': subroutineWithInputs([
      '  required:',
      '    - key: req_path',
      '      type: path',
      '      description: "Required path."',
      '  optional:',
      '    - key: opt_path',
      '      type: path',
      '      description: "Optional path."',
      '  variants:',
      '    - when:',
      '        mode: full',
      '      required:',
      '        - key: variant_req',
      '          type: path',
      '          description: "Variant required path."',
      '    - when:',
      '        mode: quick',
      '      optional:',
      '        - key: variant_opt',
      '          type: path',
      '          description: "Variant optional path."'
    ].join('\n'))
  });
  const findings = report.violations.filter((finding) => finding.kind === 'subroutine_input_shape');
  expect(toExitCode(report) === 1, `Expected blocking scan, got exit ${toExitCode(report)}`).toBe(true);
  expect(findings.length === 1, `Expected exactly one subroutine_input_shape finding, got ${JSON.stringify(findings)}`).toBe(true);
  expect(findings[0].message.includes('variants[1]'), `Expected finding to name variants[1], got ${findings[0]?.message}`).toBe(true);
  expect(findings[0].message.includes('optional'), `Expected finding to name the key optional, got ${findings[0]?.message}`).toBe(true);
  expect(findings[0].path.includes('prep/start.md'), `Expected finding to name the file, got ${findings[0]?.path}`).toBe(true);
});

test('T51 subroutine input shape findings carry skill name string', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': subroutineWithInputs([
      '  required:',
      '    - just_a_string',
      '    - key: some_path',
      '      description: "A path."'
    ].join('\n'))
  });
  const findings = report.violations.filter((finding) => finding.kind === 'subroutine_input_shape');
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(findings.length === 2, `Expected 2 subroutine_input_shape findings, got ${JSON.stringify(findings)}`).toBe(true);
  expect(findings.every((finding) => finding.skill === 'dev-fixture-skill'), `Expected skill === 'dev-fixture-skill', got ${JSON.stringify(findings)}`).toBe(true);
});

test('T-LIVE function-level integration is clean and records migrated skill shape', () => {
  const report = scanRepo();
  expect(toExitCode(report) === 0, `Expected live exit 0, got ${toExitCode(report)} with ${report.violations.length} violations and ${report.shape_findings.length} shape findings`).toBe(true);
  expect(report.skills.every((skill) => skill.exempt_via === null), 'Expected no live migration exemptions after issue 08 cleanup').toBe(true);
  expect(report.shape_findings.length === 0, `Expected no live shape findings, got ${report.shape_findings.length}`).toBe(true);
  expect(report.violations.every((finding) => finding.kind !== 'plural_residue'), 'Expected zero live plural_residue violations').toBe(true);
  const devBuild = report.skills.find((skill) => skill.skill === 'dev-build-astro');
  expect(devBuild?.size === 'ok', `Unexpected size: ${devBuild?.size}`).toBe(true);
  expect(devBuild?.exempt_via === null, `Unexpected exempt_via: ${devBuild?.exempt_via}`).toBe(true);
  console.log(`  [INFO] T-LIVE elapsed_ms=${report.elapsed_ms}`);
});

test('T-LIVE-CLI emits JSON and human output', async () => {
  const jsonProc = Bun.spawn(['bun', '.claude/hooks/scripts/scan-skill-shape.ts', '--json'], { stdout: 'pipe', stderr: 'pipe' });
  const jsonExit = await jsonProc.exited;
  const stdout = await new Response(jsonProc.stdout).text();
  expect(jsonExit === 0, `Expected JSON CLI exit 0, got ${jsonExit}`).toBe(true);
  const parsed = JSON.parse(stdout);
  for (const key of ['thresholds', 'elapsed_ms', 'skills', 'violations', 'shape_findings', 'regressions', 'tracker_orphans', 'scanner_errors']) {
    expect(Object.prototype.hasOwnProperty.call(parsed, key), `Missing top-level key ${key}`).toBe(true);
  }

  const humanProc = Bun.spawn(['bun', '.claude/hooks/scripts/scan-skill-shape.ts'], { stdout: 'pipe', stderr: 'pipe' });
  const humanExit = await humanProc.exited;
  const humanStdout = await new Response(humanProc.stdout).text();
  expect(humanExit === 0, `Expected human CLI exit 0, got ${humanExit}`).toBe(true);
  expect(humanStdout !== stdout && humanStdout.includes('Summary:'), 'Expected human output shape').toBe(true);
});

test('T-IMPORT has no import side effects and exported renderers work', async () => {
  const beforeWrite = process.stdout.write;
  const beforeError = process.stderr.write;
  const writes: string[] = [];
  process.stdout.write = ((chunk: string | Uint8Array) => {
    writes.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: string | Uint8Array) => {
    writes.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  const module = await import(`../scripts/scan-skill-shape.ts?import-test=${Date.now()}`) as typeof import('../scripts/scan-skill-shape');
  process.stdout.write = beforeWrite;
  process.stderr.write = beforeError;
  expect(writes.length === 0, `Expected no import side effects, got ${writes.join('')}`).toBe(true);

  const report = run(compliantTree());
  expect(module.renderJsonReport(report).includes('"thresholds"'), 'Expected JSON renderer output').toBe(true);
  expect(module.renderHumanReport(report).includes('COMPLIANT'), 'Expected human renderer output').toBe(true);
});

// forked-decisions criterion 2: a fork-context skill listing AskUserQuestion
// in tools or allowed-tools is a blocking violation; an inline skill listing
// it stays clean. The scanner reads every SKILL.md under .claude/skills/.
function skillWithTools(name: string, context: string, frontmatterLines: string[]): string {
  return [
    '---',
    `name: ${name}`,
    'description: Test skill.',
    context,
    ...frontmatterLines,
    '---',
    '',
    '# Skill',
    ''
  ].join('\n');
}

function forkedToolsViolations(report: ReturnType<typeof scanRepo>) {
  return report.violations.filter((finding) => finding.kind === 'forked_tools');
}

test('forked-decisions: fork skill listing AskUserQuestion in tools string fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillWithTools('dev-fixture-skill', 'context: fork', [
      'tools: Read, Write, AskUserQuestion'
    ])
  });
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(forkedToolsViolations(report).length === 1, `Expected one forked_tools violation, got ${JSON.stringify(report.violations)}`).toBe(true);
});

test('forked-decisions: fork skill listing AskUserQuestion in tools array fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillWithTools('dev-fixture-skill', 'context: fork', [
      'tools:',
      '  - Read',
      '  - AskUserQuestion'
    ])
  });
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(forkedToolsViolations(report).length === 1, `Expected one forked_tools violation, got ${JSON.stringify(report.violations)}`).toBe(true);
});

test('forked-decisions: fork skill listing AskUserQuestion in allowed-tools fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillWithTools('dev-fixture-skill', 'context: fork', [
      'tools: Read, Write, Bash',
      'allowed-tools: [Read, Write, Bash, AskUserQuestion]'
    ])
  });
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(forkedToolsViolations(report).length === 1, `Expected one forked_tools violation, got ${JSON.stringify(report.violations)}`).toBe(true);
});

test('forked-decisions: inline skill listing AskUserQuestion stays clean', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillWithTools('dev-fixture-skill', 'context: inline', [
      'tools: Read, Write, AskUserQuestion',
      'allowed-tools: [Read, Write, AskUserQuestion]'
    ])
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)} with ${JSON.stringify(report.violations)}`).toBe(true);
});

test('forked-decisions: fork skill without AskUserQuestion stays clean', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillWithTools('dev-fixture-skill', 'context: fork', [
      'tools: Read, Write, Glob, Grep, Bash',
      'allowed-tools: [Read, Write, Glob, Grep, Bash]'
    ])
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)} with ${JSON.stringify(report.violations)}`).toBe(true);
});

test('forked-decisions: live tree has no forked skill listing AskUserQuestion', () => {
  const report = scanRepo();
  expect(forkedToolsViolations(report).length === 0, `Expected zero forked_tools violations on the live tree, got ${JSON.stringify(forkedToolsViolations(report))}`).toBe(true);
});

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

