#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { scanRepo, toExitCode } from '../scripts/scan-skill-shape';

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

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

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
  return skillMd(name, [
    'Dispatch uses handoff.subroutines.',
    '',
    '## Subroutines',
    '',
    '| id | purpose |',
    '|---|---|',
    rows
  ].join('\n'));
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
  assert(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`);
});

test('T02 compliant partitioned skill exits 0', () => {
  const report = run(partitionedTree());
  assert(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`);
});

test('T03 oversized tracker row at line-budget suspends size', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `oversized` | 600 | |']);
  assert(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`);
});

test('T04 oversized skill past line-budget fails', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `oversized` | 500 | |']);
  assert(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected no-growth size violation');
});

test('T05 oversized skill without tracker row fails', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = run(tree);
  assert(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected size violation');
});

test('T06 partitioned missing catalog fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', 'Dispatch uses handoff.subroutines.'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'catalog_presence'), 'Expected report-only catalog-presence finding');
});

test('T07 partitioned empty catalog fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', ''),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'catalog_presence'), 'Expected report-only empty-catalog finding');
});

test('T08 malformed catalog id fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `Bad/Id` | Bad. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'id_shape'), 'Expected report-only id-shape finding');
  assert(report.skills[0]?.shape_checks.catalog === 'fail', `Expected catalog shape check to fail, got ${report.skills[0]?.shape_checks.catalog}`);
});

test('T08b underscore target names are allowed for canonical enum tokens', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `targeted/page-kind-service_city` | Service city. |'),
    '.claude/skills/dev-fixture-skill/subroutines/targeted/page-kind-service_city.md': '# Service City\n'
  });
  assert(toExitCode(report) === 0 && !firstViolationKind(report, 'id_shape'), 'Expected underscore target name to pass id-shape validation');
});

test('T09 on-disk subroutine missing from catalog fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `prep/other` | Other. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'surjection'), 'Expected report-only forward surjection finding');
});

test('T10 catalog id missing on disk fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': partitionedSkill('dev-fixture-skill', '| `prep/start` | Start. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/other.md': '# Other\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'surjection'), 'Expected report-only reverse surjection finding');
});

test('T11 missing handoff.subroutines mention fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', '## Subroutines\n\n| id | purpose |\n|---|---|\n| `prep/start` | Start. |'),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'plural_field'), 'Expected report-only plural-field finding');
});

test('T12 singular handoff field fails with line number', () => {
  const singularHandoffField = 'handoff.' + 'subroutine';
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', `${singularHandoffField} is legacy.`)
  });
  const finding = report.shape_findings.find((item) => item.kind === 'singular_residue');
  assert(Boolean(finding?.line), 'Expected singular-residue line number');
});

test('T13 prose noun subroutine does not fail', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', 'Use the subroutine that handles startup.')
  });
  assert(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`);
});

test('T14 fenced yaml subroutine key fails', () => {
  const report = run({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', '```yaml\nsubroutine: prep/start\n```')
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'singular_residue'), 'Expected report-only YAML singular-residue finding');
});

test('T14b subroutine markdown singular residue fails with subroutine path', () => {
  const singularHandoffField = 'handoff.' + 'subroutine';
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': `# Start\n\n${singularHandoffField}: prep/start\n`
  });
  const finding = report.shape_findings.find((item) => item.kind === 'singular_residue');
  assert(finding?.path.endsWith('subroutines/prep/start.md'), `Expected subroutine path, got ${finding?.path}`);
});

test('T15 leaf Task call fails', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': 'Task(\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'leaf_static'), 'Expected report-only Task leaf-static finding');
});

test('T16 leaf Agent call fails', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': 'Agent(\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'leaf_static'), 'Expected report-only Agent leaf-static finding');
});

test('T17 leaf own subroutines array fails', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': 'subroutines:\n  - prep/other\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'leaf_static'), 'Expected report-only leaf subroutines array finding');
});

test('T17b nested _shared leaf Task call fails without catalog surjection', () => {
  const report = run({
    ...partitionedTree(),
    '.claude/skills/dev-fixture-skill/subroutines/_shared/nested/helper.md': 'Task(\n'
  });
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'leaf_static'), 'Expected report-only _shared leaf-static finding');
  assert(!firstViolationKind(report, 'surjection'), 'Expected _shared file to stay out of catalog surjection');
});

test('T19 tracker header drift exits 2', () => {
  const report = runWithTracker(compliantTree(), [], '| skill | owning subissue | state | line-budget | notes |');
  assert(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'header_drift', 'Expected header_drift');
});

test('T20 unknown status exits 2', () => {
  const report = runWithTracker(compliantTree(), ['| `dev-fixture-skill` | 05 | `weird` | - | |']);
  assert(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'unknown_status', 'Expected unknown_status');
});

test('T21 missing oversized line-budget exits 2', () => {
  const report = runWithTracker(compliantTree(), ['| `dev-fixture-skill` | 05 | `oversized` | - | |']);
  assert(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'line_budget_mismatch', 'Expected line_budget_mismatch');
});

test('T22 tracker orphan exits 1', () => {
  const report = runWithTracker(compliantTree(), ['| `dev-missing-skill` | 05 | `migrated` | - | |']);
  assert(toExitCode(report) === 1 && report.tracker_orphans.length === 1, 'Expected tracker orphan');
});

test('T23 migrated row with violation is regression', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `migrated` | - | |']);
  assert(toExitCode(report) === 1 && report.regressions.length > 0, 'Expected migrated regression');
});

test('T24 oversized row does not suspend shape checks', () => {
  const report = runWithTracker({
    '.claude/skills/dev-fixture-skill/SKILL.md': skillMd('dev-fixture-skill', `${oversizedBody(520)}\nhandoff.subroutines.`),
    '.claude/skills/dev-fixture-skill/subroutines/prep/start.md': '# Start\n'
  }, ['| `dev-fixture-skill` | 05 | `oversized` | 530 | |']);
  assert(toExitCode(report) === 0 && firstViolationKind(report, 'catalog_presence'), 'Expected report-only shape finding for oversized row');
});

test('T25 budgetless exempt row does not suspend oversized failure', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = runWithTracker(tree, ['| `dev-fixture-skill` | 05 | `exempt` | - | |']);
  assert(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected size violation without numeric line-budget');
});

test('T26 no tracker compliant tree exits 0', () => {
  const report = run(compliantTree());
  assert(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`);
  assert(report.tracker_orphans.length === 0, 'Expected empty tracker_orphans');
  assert(report.scanner_errors.length === 0, 'Expected empty scanner_errors');
});

test('T27 no tracker oversized skill exits 1', () => {
  const tree = compliantTree();
  tree['.claude/skills/dev-fixture-skill/SKILL.md'] = skillMd('dev-fixture-skill', oversizedBody(520));
  const report = run(tree);
  assert(toExitCode(report) === 1 && firstViolationKind(report, 'size'), 'Expected size violation without tracker');
});

test('T28 explicit --tracker missing file exits 2 with tracker_missing', () => {
  const { root } = setupFixture(compliantTree());
  const trackerPath = path.join(root, 'never-existed', 'tracker.md');
  const report = scanRepo({ root, trackerPath });
  assert(toExitCode(report) === 2 && report.scanner_errors[0]?.kind === 'tracker_missing', 'Expected tracker_missing');
});

test('T-LIVE function-level integration is clean and records migrated skill shape', () => {
  const report = scanRepo();
  assert(toExitCode(report) === 0, `Expected live exit 0, got ${toExitCode(report)} with ${report.violations.length} violations and ${report.shape_findings.length} shape findings`);
  assert(report.skills.every((skill) => skill.exempt_via === null), 'Expected no live migration exemptions after issue 08 cleanup');
  assert(report.shape_findings.length === 0, `Expected no live shape findings, got ${report.shape_findings.length}`);
  const devBuild = report.skills.find((skill) => skill.skill === 'dev-build-astro');
  assert(devBuild?.size === 'ok', `Unexpected size: ${devBuild?.size}`);
  assert(devBuild?.exempt_via === null, `Unexpected exempt_via: ${devBuild?.exempt_via}`);
  console.log(`  [INFO] T-LIVE elapsed_ms=${report.elapsed_ms}`);
});

test('T-LIVE-CLI emits JSON and human output', async () => {
  const jsonProc = Bun.spawn(['bun', '.claude/hooks/scripts/scan-skill-shape.ts', '--json'], { stdout: 'pipe', stderr: 'pipe' });
  const jsonExit = await jsonProc.exited;
  const stdout = await new Response(jsonProc.stdout).text();
  assert(jsonExit === 0, `Expected JSON CLI exit 0, got ${jsonExit}`);
  const parsed = JSON.parse(stdout);
  for (const key of ['thresholds', 'elapsed_ms', 'skills', 'violations', 'shape_findings', 'regressions', 'tracker_orphans', 'scanner_errors']) {
    assert(Object.prototype.hasOwnProperty.call(parsed, key), `Missing top-level key ${key}`);
  }

  const humanProc = Bun.spawn(['bun', '.claude/hooks/scripts/scan-skill-shape.ts'], { stdout: 'pipe', stderr: 'pipe' });
  const humanExit = await humanProc.exited;
  const humanStdout = await new Response(humanProc.stdout).text();
  assert(humanExit === 0, `Expected human CLI exit 0, got ${humanExit}`);
  assert(humanStdout !== stdout && humanStdout.includes('Summary:'), 'Expected human output shape');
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
  assert(writes.length === 0, `Expected no import side effects, got ${writes.join('')}`);

  const report = run(compliantTree());
  assert(module.renderJsonReport(report).includes('"thresholds"'), 'Expected JSON renderer output');
  assert(module.renderHumanReport(report).includes('COMPLIANT'), 'Expected human renderer output');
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
