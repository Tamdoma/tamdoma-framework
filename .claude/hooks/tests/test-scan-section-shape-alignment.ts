#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { scanRepo, toExitCode } from '../scripts/scan-section-shape-alignment';
import { SECTION_SHAPE_VOCABULARY } from '../../skills/_shared/schemas/section-shape-contract';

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
    .catch((error: unknown) => {
      failed++;
      console.log(`  [FAIL] ${name}`);
      console.log(`    ${(error as Error).message}`);
    }));
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

function setupFixture(tree: FixtureTree): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'section-shape-fixtures-'));
  cleanupPaths.push(root);
  for (const [relativePath, content] of Object.entries(tree)) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }
  return root;
}

function minimalContract(): string {
  return [
    "export const SECTION_SHAPE_VOCABULARY = [",
    "  { role: 'body-prose', shape_kind: 'paragraphs', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'list-items', shape_kind: 'bullets', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'callout', shape_kind: 'quote-attribution', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'section-intro', shape_kind: 'paragraphs', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'faq', shape_kind: 'qa-pairs', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'stats', shape_kind: 'card-grid', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'process-steps', shape_kind: 'process-steps', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'cta', shape_kind: 'cards', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'related-links', shape_kind: 'bullets', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'child-listing', shape_kind: 'card-grid', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'client-gallery', shape_kind: 'cards', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'service-area-grid', shape_kind: 'card-grid', fields: [], required_fields: [], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' },",
    "  { role: 'hero', shape_kind: 'paragraphs', fields: [], required_fields: ['heading'], writer_pattern: '', extractor_projection: '', component_props: [], allows_absent_when: '' }",
    "] as const;",
    "export type SectionShapeEntry = typeof SECTION_SHAPE_VOCABULARY[number];",
    "export type SectionRole = SectionShapeEntry['role'];",
    "export type ShapeKind = SectionShapeEntry['shape_kind'];",
    "export const SECTION_SHAPE_BY_ROLE = Object.fromEntries(SECTION_SHAPE_VOCABULARY.map((entry) => [entry.role, entry])) as Record<SectionRole, SectionShapeEntry>;"
  ].join('\n');
}

function blueprintRows(): FixtureTree {
  const row = '| `section-shape-alignment` | composition-maps | development-data-extraction | - | - | framework-verify | framework-verify-script | framework:verify | SCA-FIX-001 | .claude/hooks/scripts/scan-section-shape-alignment.ts |';
  const content = [
    '---',
    'phases:',
    '  - name: composition-maps',
    '  - name: development-data-extraction',
    '---',
    '',
    '## Phase Contracts',
    '',
    '### Blocking',
    '',
    '| id | produced_by | consumed_by | source_artifact | consumer_artifact | enforced_by | blocks_at_kind | blocks_at_target | failure_code | evidence |',
    '|---|---|---|---|---|---|---|---|---|---|',
    row,
    'Upkeep owner for the section-shape-alignment row: `meta-create-blueprint; meta-update-skill-subroutines`.',
    '',
    '### Advisory',
    '',
    '| id | produced_by | consumed_by | reason_blocking_not_owned |',
    '|---|---|---|---|',
    '',
    '### No Blocking Cross-Phase Contract',
    '',
    '| phase | reason_no_blocking_contract |',
    '|---|---|'
  ].join('\n');
  return {
    '.claude/workspaces/global/blueprints/_template.md': content,
    '.claude/workspaces/website/blueprints/local-business-website.md': content,
    '.claude/workspaces/website/blueprints/national-brand-website.md': content,
    '.claude/workspaces/website/blueprints/ecommerce-website.md': content,
    '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md': content,
    '.claude/workspaces/seo/blueprints/satellite-network.md': content
  };
}

function fixtureTree(fixtureJson: string): FixtureTree {
  return {
    '.claude/skills/_shared/schemas/section-shape-contract.ts': minimalContract(),
    '.claude/hooks/scripts/fixtures/section-shape-alignment/01-fixture/fixture.json': fixtureJson,
    ...blueprintRows()
  };
}

test('T01 live section scanner exits 0', () => {
  const report = scanRepo();
  assert(toExitCode(report) === 0, `Expected live exit 0, got ${toExitCode(report)} with ${report.violations.length} violations`);
  assert(report.fixture_results.length === 6, `Expected six live fixtures, got ${report.fixture_results.length}`);
});

test('T01b live vocabulary includes hero required heading', () => {
  const hero = SECTION_SHAPE_VOCABULARY.find((entry) => entry.role === 'hero');
  assert(hero !== undefined, 'Expected hero role to exist');
  assert(hero.shape_kind === 'paragraphs', 'Expected hero role with paragraphs shape');
  assert(hero.required_fields.length === 1 && hero.required_fields[0] === 'heading', 'Expected hero required_fields to be heading');
});

test('T01c live vocabulary declares required_fields on every entry', () => {
  assert(
    SECTION_SHAPE_VOCABULARY.every((entry) => Array.isArray(entry.required_fields)),
    'Expected every section-shape entry to declare required_fields'
  );
});

test('T02 fixture expectation mismatch fails', () => {
  const root = setupFixture(fixtureTree(JSON.stringify({
    name: 'bad-expectation',
    cases: [{ page: 'home', sectionId: 'services', declared_role: 'list-items', writer_markdown: '### Services\n\n- One' }],
    expected_violations: ['SECTION_SHAPE_MISMATCH'],
    expected_legacy_findings: []
  })));
  const report = scanRepo({ root });
  assert(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`);
  assert(report.violations.some((finding) => finding.kind === 'FIXTURE_EXPECTATION_MISMATCH'), 'Expected fixture expectation mismatch');
});

test('T03 report mode catches undeclared content component', () => {
  const root = setupFixture({
    '.claude/skills/_shared/schemas/section-shape-contract.ts': minimalContract(),
    'project/_component-map.json': JSON.stringify({
      '$schema': 'component-map-v1',
      components: {
        'comp-section-services': {
          source: 'content',
          category: 'content-blocks'
        }
      }
    })
  });
  const report = scanRepo({ root, reportMode: true });
  assert(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`);
  assert(report.violations.some((finding) => finding.kind === 'COMPONENT_SHAPE_UNDECLARED'), 'Expected component shape violation');
});

test('T04 report mode emits legacy flat-consumer findings from Astro templates', () => {
  const root = setupFixture({
    '.claude/skills/_shared/schemas/section-shape-contract.ts': minimalContract(),
    'project/_component-map.json': JSON.stringify({
      '$schema': 'component-map-v1',
      components: {
        'comp-section-services': {
          source: 'content',
          category: 'content-blocks',
          astroComponent: 'Services.astro',
          consumes_shape: ['list-items']
        }
      }
    }),
    'src/components/Services.astro': '---\nconst { entry } = Astro.props;\n---\n<ul>{entry.bullets.map((item) => <li>{item}</li>)}</ul>\n'
  });
  const report = scanRepo({ root, reportMode: true });
  assert(toExitCode(report) === 0, `Expected report-only exit 0, got ${toExitCode(report)}`);
  assert(report.legacy_findings.some((finding) => finding.kind === 'LEGACY_FLAT_CONSUMER'), 'Expected legacy flat-consumer finding');
});

test('T05 CLI emits JSON', async () => {
  const proc = Bun.spawn(['bun', '.claude/hooks/scripts/scan-section-shape-alignment.ts', '--json'], { stdout: 'pipe', stderr: 'pipe' });
  const exit = await proc.exited;
  const stdout = await new Response(proc.stdout).text();
  assert(exit === 0, `Expected CLI exit 0, got ${exit}`);
  const parsed = JSON.parse(stdout) as Record<string, unknown>;
  assert(parsed.status === 'COMPLIANT', `Expected COMPLIANT status, got ${String(parsed.status)}`);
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
