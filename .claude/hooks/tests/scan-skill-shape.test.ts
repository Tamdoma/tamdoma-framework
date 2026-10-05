
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { scanRepo, toExitCode, renderHumanReport, crossSkillCalls } from '../scripts/scan-skill-shape';
import { afterAll, test, expect } from 'bun:test';

interface FixtureTree {
  [relativePath: string]: string;
}

const cleanupPaths: string[] = [];
const laneSentence = 'Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and invoke through the `Skill` tool with the handoff path as the argument.';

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

test('T29 bare cross-skill directives are blocking', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', 'Run `admin-target-skill` now.')
  });
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'cross_skill_lane'), 'Expected blocking cross-skill lane finding').toBe(true);
});

test('T30 annotated paragraph directive is clean', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `Run \`admin-target-skill\` now.\n\n${laneSentence}`)
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T30b multi-line paragraph directive annotated in the following block is clean', () => {
  const wrappedParagraph = [
    'Run `admin-target-skill` as the independent merge owner - remote repair,',
    'upstream-preferred resolution, consumer preservation, and the protected-root',
    'connector transaction all remain inside that skill. Do not extract or',
    're-implement its merge logic here. If it halts with an uncommitted merge,',
    'stop before capturing a post-merge ref or running any gate.'
  ].join('\n');
  const annotated = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `${wrappedParagraph}\n\n${laneSentence}`)
  });
  const bare = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', wrappedParagraph)
  });
  expect(toExitCode(annotated) === 0, `Expected annotated multi-line paragraph clean, got ${toExitCode(annotated)}`).toBe(true);
  expect(toExitCode(bare) === 1, `Expected bare multi-line paragraph blocking, got ${toExitCode(bare)}`).toBe(true);
});

test('T31 annotated list and wrapped list directives are clean', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `1. Invoke \`admin-target-skill\` now.\n   ${laneSentence}`)
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T32 paraphrased or distant annotation is blocking', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `Run \`admin-target-skill\` now.\n\nUse Agent.\n\n${laneSentence}`)
  });
  expect(toExitCode(report) === 1, 'Expected distant annotation to remain blocking').toBe(true);
});

test('T33 non-skill tokens and third-person descriptions are clean', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', 'Run `validation/preflight`.\nRun `scripts/preflight.ts`.\n`admin-source-skill` owns and invokes `admin-target-skill`.')
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T34 fenced directives stay clean and the standalone lane sentence is a blocking orphan', () => {
  const fenced = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `\`\`\`markdown\nRun \`admin-target-skill\`.\n\`\`\``)
  });
  const orphan = run({
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', laneSentence)
  });
  expect(toExitCode(fenced) === 0, `Expected fenced directive clean, got ${toExitCode(fenced)}`).toBe(true);
  expect(toExitCode(orphan) === 1 && firstViolationKind(orphan, 'cross_skill_lane_orphan'), 'Expected the standalone sentence to be a blocking orphan').toBe(true);
});

test('T35 bare list and mid-sentence directives are blocking', () => {
  for (const body of ['1. Invoke `admin-target-skill` now.', 'Before continuing, Dispatch `admin-target-skill` now.']) {
    const report = run({
      ...compliantTree('admin-target-skill'),
      '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', body)
    });
    expect(toExitCode(report) === 1, `Expected blocking directive for: ${body}`).toBe(true);
  }
});

test('T36 table-cell adjacency is exact and blocking', () => {
  const clean = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `| Action | Notes |\n|---|---|\n| Run \`admin-target-skill\`. ${laneSentence} | Keep. |`)
  });
  const bare = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', '| Action | Notes |\n|---|---|\n| Run `admin-target-skill`. | Keep. |')
  });
  expect(toExitCode(clean) === 0, `Expected annotated table cell clean, got ${toExitCode(clean)}`).toBe(true);
  expect(toExitCode(bare) === 1, `Expected bare table cell blocking, got ${toExitCode(bare)}`).toBe(true);
});

test('T36b table-cell adjacency is independent of the directive column', () => {
  const wideLeadingColumn = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `| Notes | Action |\n|---|---|\n| Keep this row intact for auditing. | Run \`admin-target-skill\`. ${laneSentence} |`)
  });
  const annotationInAnotherCell = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `| Action | Notes |\n|---|---|\n| Run \`admin-target-skill\`. | ${laneSentence} |`)
  });
  const secondCellBare = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `| Action | Also |\n|---|---|\n| Run \`admin-target-skill\`. ${laneSentence} | Run \`admin-target-skill\`. |`)
  });
  expect(toExitCode(wideLeadingColumn) === 0, `Expected annotated cell clean regardless of column offset, got ${toExitCode(wideLeadingColumn)}`).toBe(true);
  expect(toExitCode(annotationInAnotherCell) === 1, `Expected annotation in a different cell to stay blocking, got ${toExitCode(annotationInAnotherCell)}`).toBe(true);
  expect(toExitCode(secondCellBare) === 1, `Expected a bare directive in a later cell to stay blocking, got ${toExitCode(secondCellBare)}`).toBe(true);
});

test('T37 each same-line directive requires its own annotation', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    ...compliantTree('admin-other-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `Run \`admin-target-skill\`. ${laneSentence} Then Run \`admin-other-skill\`.`)
  });
  expect(toExitCode(report) === 1, 'Expected the second same-line directive to remain blocking').toBe(true);
});

test('T38 both live third-person forms are clean with every name registered', () => {
  const factoryUpdateParagraph = [
    '`admin-fetchmerge` owns and invokes `admin-pre-update-check` inside its exact-SHA',
    'transaction after fetching and its already-up-to-date short-circuit. Do not',
    'invoke the check a second time here. The composed preflight blocks before a',
    'merge on `NOT_DETERMINED` or mutable at-risk overlap and requires one aggregate',
    'operator confirmation for committed-only `AT_RISK`. If fetchmerge halts, stop',
    'the factory update under the existing Step 3 contract.'
  ].join('\n');
  const writeContentLine = 'Written page markdown is deterministically checked by the `content-quality-check` blueprint phase after `content-writing-verify` and before design work begins. That phase runs `test-content-quality`, which uses `.claude/skills/_shared/libraries/humanizer-validator/` to validate only body content between YAML frontmatter and `<!-- METADATA -->`.';
  const report = run({
    ...compliantTree('admin-fetchmerge'),
    ...compliantTree('admin-pre-update-check'),
    ...compliantTree('content-quality-check'),
    ...compliantTree('content-writing-verify'),
    ...compliantTree('test-content-quality'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `${factoryUpdateParagraph}\n\n${writeContentLine}`)
  });
  expect(toExitCode(report) === 0, `Expected live third-person lines clean, got ${toExitCode(report)}`).toBe(true);
});

test('T38b inflected verbs stay unmatched only because of inflection, not name resolution', () => {
  const inflected = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', 'That phase runs `admin-target-skill`.')
  });
  const baseForm = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', 'That phase Run `admin-target-skill`.')
  });
  expect(toExitCode(inflected) === 0, `Expected inflected verb clean, got ${toExitCode(inflected)}`).toBe(true);
  expect(toExitCode(baseForm) === 1, `Expected the same registered name to be blocking in base form, got ${toExitCode(baseForm)}`).toBe(true);
});

test('T36c an escaped pipe does not end a table cell', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `| Action | Notes |\n|---|---|\n| Run \`admin-target-skill\` \\| then continue. ${laneSentence} | Keep. |`)
  });
  expect(toExitCode(report) === 0, `Expected an escaped pipe to stay inside the cell, got ${toExitCode(report)}`).toBe(true);
});

test('T39 tilde-fenced directives are skipped like backtick fences', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', '~~~\nRun `admin-target-skill`.\n~~~')
  });
  expect(toExitCode(report) === 0, `Expected a tilde-fenced directive to be skipped, got ${toExitCode(report)}`).toBe(true);
});

test('T41 an annotation preceding its directive does not satisfy adjacency', () => {
  const beforeOnSameListItem = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `- ${laneSentence} Now Run \`admin-target-skill\`.`)
  });
  const beforeInSameBlock = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `${laneSentence}\nRun \`admin-target-skill\`.`)
  });
  expect(toExitCode(beforeOnSameListItem) === 1, `Expected a preceding annotation on the same list item to stay blocking, got ${toExitCode(beforeOnSameListItem)}`).toBe(true);
  expect(toExitCode(beforeInSameBlock) === 1, `Expected a preceding annotation in the same block to stay blocking, got ${toExitCode(beforeInSameBlock)}`).toBe(true);
});

test('T42 indentation does not change a directive form', () => {
  const indentedListItem = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `  - Run \`admin-target-skill\`.\n\n${laneSentence}`)
  });
  const indentedTableRow = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `  | Run \`admin-target-skill\`. | x |\n\n${laneSentence}`)
  });
  expect(toExitCode(indentedListItem) === 1, `Expected an indented list item to keep the list-item window, got ${toExitCode(indentedListItem)}`).toBe(true);
  expect(toExitCode(indentedTableRow) === 1, `Expected an indented table row to keep the table-cell window, got ${toExitCode(indentedTableRow)}`).toBe(true);
});

test('T43 a tab after the list marker keeps the list-item form', () => {
  const tabbedListItem = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `-\tRun \`admin-target-skill\`.\n\n${laneSentence}`)
  });
  const tabbedOrderedItem = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `1.\tRun \`admin-target-skill\`.\n\n${laneSentence}`)
  });
  const tabbedSibling = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `- Run \`admin-target-skill\`.\n  -\t${laneSentence}`)
  });
  expect(toExitCode(tabbedListItem) === 1, `Expected a tab-separated bullet to keep the list-item window, got ${toExitCode(tabbedListItem)}`).toBe(true);
  expect(toExitCode(tabbedOrderedItem) === 1, `Expected a tab-separated ordered item to keep the list-item window, got ${toExitCode(tabbedOrderedItem)}`).toBe(true);
  expect(toExitCode(tabbedSibling) === 1, `Expected a tab-separated sibling item to close the preceding item's window, got ${toExitCode(tabbedSibling)}`).toBe(true);
});

test('T40 a following block annotates only its own directive', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    ...compliantTree('admin-other-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `Run \`admin-target-skill\`.\n\nRun \`admin-other-skill\`. ${laneSentence}`)
  });
  expect(toExitCode(report) === 1, `Expected the bare directive in the first block to stay blocking, got ${toExitCode(report)}`).toBe(true);
});

test('T52 a reworded directive verb leaves the lane sentence a blocking orphan', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `Call \`admin-target-skill\` now. ${laneSentence}`)
  });
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'cross_skill_lane_orphan'), 'Expected blocking cross_skill_lane_orphan finding').toBe(true);
});

test('T53 a verb-less mention leaves a following-block lane sentence a blocking orphan', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `Hand off to \`admin-target-skill\`.\n\n${laneSentence}`)
  });
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'cross_skill_lane_orphan'), 'Expected blocking cross_skill_lane_orphan finding').toBe(true);
});

test('T54 a lane sentence naming no known skill is a blocking orphan', () => {
  const report = run({
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', laneSentence)
  });
  expect(toExitCode(report) === 1 && firstViolationKind(report, 'cross_skill_lane_orphan'), 'Expected blocking cross_skill_lane_orphan finding').toBe(true);
});

test('T55 a reworded directive verb without the lane sentence stays clean', () => {
  const report = run({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', 'Call `admin-target-skill` now.')
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T56 a fenced lane sentence stays clean', () => {
  const report = run({
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `\`\`\`markdown\n${laneSentence}\n\`\`\``)
  });
  expect(toExitCode(report) === 0, `Expected exit 0, got ${toExitCode(report)}`).toBe(true);
});

test('T57 crossSkillCalls returns directive and orphan rows in file order', () => {
  const body = [
    '- Invoke `admin-target-skill` with action `stage_1`.',
    `   ${laneSentence}`,
    '- Invoke `admin-target-skill` with action `stage_2`.',
    `   ${laneSentence}`,
    '- Call `admin-target-skill` with action `stage_1`.',
    `   ${laneSentence}`,
    '',
    'Hand off to `admin-target-skill` with action `stage_2`.',
    '',
    laneSentence
  ].join('\n');
  const { root } = setupFixture({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', body)
  });
  const calls = crossSkillCalls('admin-source-skill', root);
  const file = '.claude/skills/admin-source-skill/SKILL.md';
  expect(calls).toEqual([
    { source: 'admin-source-skill', target: 'admin-target-skill', file, verb: 'Invoke', args: 'with action `stage_1`.' },
    { source: 'admin-source-skill', target: 'admin-target-skill', file, verb: 'Invoke', args: 'with action `stage_2`.' },
    { source: 'admin-source-skill', target: 'admin-target-skill', file, verb: 'orphan', args: 'with action `stage_1`.' },
    { source: 'admin-source-skill', target: 'admin-target-skill', file, verb: 'orphan', args: 'with action `stage_2`.' }
  ]);
});

test('T58 crossSkillCalls leaves target empty across a table cell boundary', () => {
  const { root } = setupFixture({
    ...compliantTree('admin-target-skill'),
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `| Action | Notes |\n|---|---|\n| Call \`admin-target-skill\`. | ${laneSentence} |`)
  });
  const calls = crossSkillCalls('admin-source-skill', root);
  expect(calls).toEqual([
    { source: 'admin-source-skill', target: '', file: '.claude/skills/admin-source-skill/SKILL.md', verb: 'orphan', args: '' }
  ]);
});

test('T59 crossSkillCalls returns no row for a fenced lane sentence', () => {
  const { root } = setupFixture({
    '.claude/skills/admin-source-skill/SKILL.md': skillMd('admin-source-skill', `\`\`\`markdown\n${laneSentence}\n\`\`\``)
  });
  expect(crossSkillCalls('admin-source-skill', root)).toEqual([]);
});

test('T60 crossSkillCalls returns [] for a skill with no calls', () => {
  const { root } = setupFixture(compliantTree());
  expect(crossSkillCalls('dev-fixture-skill', root)).toEqual([]);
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

test('T50 well-formed subroutine inputs across all sections are clean', () => {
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
      '      optional:',
      '        - key: variant_opt',
      '          type: path',
      '          description: "Variant optional path."'
    ].join('\n'))
  });
  expect(toExitCode(report) === 0 && !firstViolationKind(report, 'subroutine_input_shape'), `Expected clean scan, got exit ${toExitCode(report)}`).toBe(true);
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

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

