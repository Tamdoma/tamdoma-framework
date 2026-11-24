
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { scanRepo, toExitCode } from '../scripts/scan-section-shape-alignment';
import { SECTION_SHAPE_VOCABULARY } from '../../skills/_shared/schemas/section-shape-contract';
import { afterAll, test, expect } from 'bun:test';

interface FixtureTree {
  [relativePath: string]: string;
}

const cleanupPaths: string[] = [];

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
    "  { role: 'hero', shape_kind: 'paragraphs', fields: [], field_roles: {}, required_fields: ['heading'], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'cta', shape_kind: 'cards', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'body-prose', shape_kind: 'paragraphs', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'section-intro', shape_kind: 'paragraphs', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'list-items', shape_kind: 'bullets', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'testimonials', shape_kind: 'bullets', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'office-directory', shape_kind: 'card-grid', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'tv-appearances', shape_kind: 'bullets', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'faq', shape_kind: 'qa-pairs', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'process-steps', shape_kind: 'process-steps', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'related-links', shape_kind: 'bullets', fields: [], field_roles: {}, required_fields: ['items'], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'child-listing', shape_kind: 'card-grid', fields: [], field_roles: {}, required_fields: ['items'], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'client-gallery', shape_kind: 'cards', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'stats', shape_kind: 'card-grid', fields: [], field_roles: {}, required_fields: ['stats'], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'callout', shape_kind: 'quote-attribution', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' },",
    "  { role: 'service-area-grid', shape_kind: 'card-grid', fields: [], field_roles: {}, required_fields: [], writer_pattern: '', component_props: {}, allows_absent_when: '' }",
    "] as const;",
    "export type SectionShapeEntry = typeof SECTION_SHAPE_VOCABULARY[number];",
    "export type SectionRole = SectionShapeEntry['role'];",
    "export type ShapeKind = SectionShapeEntry['shape_kind'];",
    "export const SECTION_SHAPE_BY_ROLE = Object.fromEntries(SECTION_SHAPE_VOCABULARY.map((entry) => [entry.role, entry])) as Record<SectionRole, SectionShapeEntry>;"
  ].join('\n');
}

function fixtureTree(fixtureJson: string): FixtureTree {
  return {
    '.claude/skills/_shared/schemas/section-shape-contract.ts': minimalContract(),
    '.claude/hooks/scripts/fixtures/section-shape-alignment/01-fixture/fixture.json': fixtureJson
  };
}

test('T01 live section scanner exits 0', () => {
  const report = scanRepo();
  expect(toExitCode(report) === 0, `Expected live exit 0, got ${toExitCode(report)} with ${report.violations.length} violations`).toBe(true);
  expect(report.fixture_results.length === 6, `Expected six live fixtures, got ${report.fixture_results.length}`).toBe(true);
});

test('T01b live vocabulary includes hero required heading', () => {
  const hero = SECTION_SHAPE_VOCABULARY.find((entry) => entry.role === 'hero');
  expect(hero !== undefined, 'Expected hero role to exist').toBe(true);
  if (hero === undefined) throw new Error('Expected hero role to exist');
  expect(hero.shape_kind === 'paragraphs', 'Expected hero role with paragraphs shape').toBe(true);
  expect(hero.required_fields, 'Expected hero required_fields to be heading').toEqual(['heading']);
});

test('T01c live vocabulary declares required_fields on every entry', () => {
  expect(SECTION_SHAPE_VOCABULARY.every((entry) => Array.isArray(entry.required_fields)), 'Expected every section-shape entry to declare required_fields').toBe(true);
});

test('T02 fixture expectation mismatch fails', () => {
  const root = setupFixture(fixtureTree(JSON.stringify({
    name: 'bad-expectation',
    cases: [{ page: 'home', sectionId: 'services', declared_role: 'list-items', writer_markdown: '### Services\n\n- One' }],
    expected_violations: ['SECTION_SHAPE_MISMATCH'],
    expected_legacy_findings: []
  })));
  const report = scanRepo({ root });
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(report.violations.some((finding) => finding.kind === 'FIXTURE_EXPECTATION_MISMATCH'), 'Expected fixture expectation mismatch').toBe(true);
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
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(report.violations.some((finding) => finding.kind === 'COMPONENT_SHAPE_UNDECLARED'), 'Expected component shape violation').toBe(true);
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
  expect(toExitCode(report) === 0, `Expected report-only exit 0, got ${toExitCode(report)}`).toBe(true);
  expect(report.legacy_findings.some((finding) => finding.kind === 'LEGACY_FLAT_CONSUMER'), 'Expected legacy flat-consumer finding').toBe(true);
});

test('T06 writer markdown mismatching its declared role is refused when the fixture does not expect it', () => {
  const root = setupFixture({
    '.claude/skills/_shared/schemas/section-shape-contract.ts': minimalContract(),
    '.claude/hooks/scripts/fixtures/section-shape-alignment/01-mismatch/fixture.json': JSON.stringify({
      name: 'writer-mismatch',
      cases: [{
        page: 'home',
        sectionId: 'services',
        declared_role: 'list-items',
        writer_markdown: '### Services\n\nA paragraph about services with no list.'
      }],
      expected_violations: [],
      expected_legacy_findings: []
    })
  });
  const report = scanRepo({ root });
  expect(toExitCode(report) === 1, `Expected exit 1, got ${toExitCode(report)}`).toBe(true);
  expect(report.fixture_results.some((result) => result.observed_violations.includes('SECTION_SHAPE_MISMATCH')), `Expected fixture to observe SECTION_SHAPE_MISMATCH, got ${JSON.stringify(report.fixture_results)}`).toBe(true);
  expect(report.violations.some((finding) => finding.kind === 'FIXTURE_EXPECTATION_MISMATCH'), `Expected FIXTURE_EXPECTATION_MISMATCH, got ${report.violations.map((finding) => finding.kind).join(', ')}`).toBe(true);
});

test('T05 CLI emits JSON', async () => {
  const proc = Bun.spawn(['bun', '.claude/hooks/scripts/scan-section-shape-alignment.ts', '--json'], { stdout: 'pipe', stderr: 'pipe' });
  const exit = await proc.exited;
  const stdout = await new Response(proc.stdout).text();
  expect(exit === 0, `Expected CLI exit 0, got ${exit}`).toBe(true);
  const parsed = JSON.parse(stdout) as Record<string, unknown>;
  expect(parsed.status === 'COMPLIANT', `Expected COMPLIANT status, got ${String(parsed.status)}`).toBe(true);
});

afterAll(() => {
  for (const cleanupPath of cleanupPaths) {
    fs.rmSync(cleanupPath, { recursive: true, force: true });
  }
});

