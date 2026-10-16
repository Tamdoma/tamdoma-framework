#!/usr/bin/env bun
/**
 * Static section-shape alignment scanner.
 *
 * Usage: bun .claude/hooks/scripts/scan-section-shape-alignment.ts [--json] [--root <path>] [--report] [--help]
 *
 * Inputs: shared section-shape contract, component-map declarations, blueprint Phase Contracts rows, and scanner fixtures.
 * Outputs: deterministic section-shape alignment findings.
 * Exit codes: 0 clean or report-only legacy flat-consumer findings; 1 contract violations; 2 scanner errors.
 *
 * Prevented outcomes, one per finding family:
 * - SECTION_SHAPE_UNDECLARED: prevents a composition section, content atom or fixture case with no shared section
 *   role, so the writer, extractor and component have no agreed shape for it. Accepts a conditional section that is
 *   absent.
 * - SECTION_SHAPE_MISMATCH: prevents writer markdown whose detected shape differs from its role's shape_kind, for
 *   example bullets under a card-grid role, so the extractor projects fields the component does not read. Accepts
 *   any markdown that detects as the role's shape_kind.
 * - COMPONENT_SHAPE_UNDECLARED: prevents a content-rendering component (comp-section-*, comp-block-*) without a
 *   consumes_shape list of known roles, so nothing ties it to the props it renders. Accepts layout components
 *   without consumes_shape.
 * - BLUEPRINT_ROW_MISSING: prevents a website or landing-page blueprint losing its section-shape-alignment Phase
 *   Contracts row or upkeep gate, so this scan stops running for that blueprint. Accepts other text around the row.
 * - FIXTURE_EXPECTATION_MISMATCH: prevents a scanner change that stops a fixture's expected findings firing, or makes
 *   new ones fire. Accepts findings in any order.
 * - LEGACY_FLAT_CONSUMER (report-only): reports a structured-role component template that still reads flat entry.*
 *   fields. Accepts it without failing during migration.
 * - scanner_errors: prevent a missing contract, wrong 13-role vocabulary, missing fixture or unparsable JSON from
 *   passing as a clean scan. Accepts unparsable composition fixtures, which are skipped.
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  SECTION_SHAPE_BY_ROLE,
  SECTION_SHAPE_VOCABULARY,
  type SectionRole,
  type ShapeKind
} from '../../skills/_shared/schemas/section-shape-contract';

type FindingKind =
  | 'SECTION_SHAPE_UNDECLARED'
  | 'SECTION_SHAPE_MISMATCH'
  | 'COMPONENT_SHAPE_UNDECLARED'
  | 'BLUEPRINT_ROW_MISSING'
  | 'FIXTURE_EXPECTATION_MISMATCH'
  | 'LEGACY_FLAT_CONSUMER';

type ScannerErrorKind = 'json_parse' | 'missing_contract' | 'missing_fixture';

interface Finding {
  kind: FindingKind;
  message: string;
  path: string;
  line: number | null;
}

interface ScannerError {
  kind: ScannerErrorKind;
  message: string;
  path: string;
  line: number | null;
}

interface ScanReport {
  status: 'COMPLIANT' | 'FAIL' | 'ERROR';
  elapsed_ms: number;
  violations: Finding[];
  legacy_findings: Finding[];
  fixture_results: FixtureResult[];
  scanner_errors: ScannerError[];
}

interface ScanOptions {
  root?: string;
  reportMode?: boolean;
}

interface FixtureFile {
  name: string;
  cases: FixtureCase[];
  expected_violations: FindingKind[];
  expected_legacy_findings: FindingKind[];
}

interface FixtureCase {
  page: string;
  sectionId: string;
  declared_role?: string;
  writer_markdown: string;
  conditional?: 'present' | 'absent';
  component?: ComponentEntry;
  template?: string;
}

interface ComponentEntry {
  id: string;
  consumes_shape?: unknown;
  content_rendering?: boolean;
  astroComponent?: unknown;
}

interface FixtureResult {
  fixture: string;
  status: 'COMPLIANT' | 'EXPECTATION_MISMATCH';
  observed_violations: FindingKind[];
  observed_legacy_findings: FindingKind[];
}

const BLUEPRINTS = [
  '.claude/workspaces/global/blueprints/_template.md',
  '.claude/workspaces/website/blueprints/local-business-website.md',
  '.claude/workspaces/website/blueprints/national-brand-website.md',
  '.claude/workspaces/website/blueprints/ecommerce-website.md',
  '.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md'
] as const;

const STRUCTURED_ROLES = new Set<SectionRole>([
  'list-items',
  'faq',
  'stats',
  'process-steps',
  'client-gallery',
  'service-area-grid'
]);

const LEGACY_FLAT_CONSUMER_RE = /\bentry\.(?:bullets|paragraphs|cards|items|list)\b/;

function defaultRoot(): string {
  return path.resolve(__dirname, '../../..');
}

function normalizePathForReport(root: string, filePath: string): string {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

function readText(filePath: string): string {
  return fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
}

function roleExists(role: string): role is SectionRole {
  return Object.prototype.hasOwnProperty.call(SECTION_SHAPE_BY_ROLE, role);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function asStringArray(value: unknown): string[] | null {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string') ? value : null;
}

function parseJsonFile(filePath: string): { value: unknown | null; error: ScannerError | null } {
  const raw = readText(filePath);
  try {
    return { value: JSON.parse(raw) as unknown, error: null };
  } catch (error: unknown) {
    if (error instanceof SyntaxError) {
      return { value: null, error: { kind: 'json_parse', message: error.message, path: filePath, line: null } };
    }
    throw error;
  }
}

function detectShapeKind(markdown: string): ShapeKind {
  if (/^\s*\|.+\|\s*$/m.test(markdown) && /^\s*\|[-:\s|]+\|\s*$/m.test(markdown)) return 'card-grid';
  if (/^\s*>/m.test(markdown)) return 'quote-attribution';
  if (/^\s*(?:\d+\.|\*\*\d+\.)\s+/m.test(markdown)) return 'process-steps';
  if (/^###\s+.+\?\s*$/m.test(markdown) || /^\*\*.+\?\*\*\s*$/m.test(markdown)) return 'qa-pairs';
  if (/^\s*[-*]\s+\S+/m.test(markdown)) return 'bullets';
  if (/\bCTA\s*:/i.test(markdown) || /\bcard\s*:/i.test(markdown)) return 'cards';
  return 'paragraphs';
}

function makeFinding(root: string, kind: FindingKind, message: string, filePath: string, line: number | null = null): Finding {
  return { kind, message, path: normalizePathForReport(root, filePath), line };
}

function validateSectionCase(root: string, filePath: string, testCase: FixtureCase): { violations: Finding[]; legacy: Finding[] } {
  const violations: Finding[] = [];
  const legacy: Finding[] = [];
  const declaredRole = testCase.declared_role;

  if (testCase.conditional === 'absent') {
    return { violations, legacy };
  }

  if (!declaredRole || !roleExists(declaredRole)) {
    violations.push(makeFinding(root, 'SECTION_SHAPE_UNDECLARED', `${testCase.page}/${testCase.sectionId} has no shared section role`, filePath));
  } else {
    const detected = detectShapeKind(testCase.writer_markdown);
    const expected = SECTION_SHAPE_BY_ROLE[declaredRole].shape_kind;
    if (detected !== expected) {
      violations.push(makeFinding(
        root,
        'SECTION_SHAPE_MISMATCH',
        `${testCase.page}/${testCase.sectionId} declared=${declaredRole} detected=${detected} writer_pattern_hint=${SECTION_SHAPE_BY_ROLE[declaredRole].writer_pattern}`,
        filePath
      ));
    }
  }

  if (testCase.component) {
    const componentViolations = validateComponentEntry(root, filePath, testCase.component);
    violations.push(...componentViolations);
    if (testCase.template && hasLegacyFlatConsumer(testCase.component, testCase.template)) {
      legacy.push(makeFinding(root, 'LEGACY_FLAT_CONSUMER', `${testCase.component.id} reads flat entry fields while declaring structured consumes_shape`, filePath));
    }
  }

  return { violations, legacy };
}

function validateComponentEntry(root: string, filePath: string, component: ComponentEntry): Finding[] {
  if (!component.content_rendering && !component.id.startsWith('comp-section-') && !component.id.startsWith('comp-block-')) return [];
  const consumesShape = asStringArray(component.consumes_shape);
  if (!consumesShape || consumesShape.length === 0) {
    return [makeFinding(root, 'COMPONENT_SHAPE_UNDECLARED', `${component.id} must declare consumes_shape: string[]`, filePath)];
  }
  const invalid = consumesShape.filter((role) => role === 'unknown' || !roleExists(role));
  return invalid.map((role) => makeFinding(root, 'COMPONENT_SHAPE_UNDECLARED', `${component.id} has unresolved consumes_shape ${role}`, filePath));
}

function hasLegacyFlatConsumer(component: ComponentEntry, template: string): boolean {
  const consumesShape = asStringArray(component.consumes_shape) || [];
  const consumesStructured = consumesShape.some((role) => roleExists(role) && STRUCTURED_ROLES.has(role));
  return consumesStructured && LEGACY_FLAT_CONSUMER_RE.test(template);
}

function firstMatchingLine(content: string, pattern: RegExp): number | null {
  const lines = content.split('\n');
  const index = lines.findIndex((line) => pattern.test(line));
  return index === -1 ? null : index + 1;
}

function fixtureFromUnknown(value: unknown): FixtureFile | null {
  const record = asRecord(value);
  if (!record || typeof record.name !== 'string' || !Array.isArray(record.cases)) return null;
  const cases = record.cases.filter((entry): entry is FixtureCase => {
    const item = asRecord(entry);
    return Boolean(
      item
      && typeof item.page === 'string'
      && typeof item.sectionId === 'string'
      && typeof item.writer_markdown === 'string'
    );
  });
  const expectedViolations = asStringArray(record.expected_violations) || [];
  const expectedLegacy = asStringArray(record.expected_legacy_findings) || [];
  return {
    name: record.name,
    cases,
    expected_violations: expectedViolations.filter((kind): kind is FindingKind => kind !== 'LEGACY_FLAT_CONSUMER'),
    expected_legacy_findings: expectedLegacy.filter((kind): kind is FindingKind => kind === 'LEGACY_FLAT_CONSUMER')
  };
}

function uniqueKinds(findings: Finding[]): FindingKind[] {
  return Array.from(new Set(findings.map((finding) => finding.kind))).sort((a, b) => a.localeCompare(b));
}

function sameKinds(left: FindingKind[], right: FindingKind[]): boolean {
  const leftSorted = [...left].sort((a, b) => a.localeCompare(b));
  const rightSorted = [...right].sort((a, b) => a.localeCompare(b));
  return leftSorted.length === rightSorted.length && leftSorted.every((kind, index) => kind === rightSorted[index]);
}

function scanFixtures(root: string): { results: FixtureResult[]; violations: Finding[]; legacy: Finding[]; errors: ScannerError[] } {
  const fixtureRoot = path.join(root, '.claude', 'hooks', 'scripts', 'fixtures', 'section-shape-alignment');
  if (!fs.existsSync(fixtureRoot)) {
    return {
      results: [],
      violations: [],
      legacy: [],
      errors: [{ kind: 'missing_fixture', message: 'Missing section-shape-alignment fixture directory', path: fixtureRoot, line: null }]
    };
  }

  const results: FixtureResult[] = [];
  const violations: Finding[] = [];
  const legacy: Finding[] = [];
  const errors: ScannerError[] = [];

  for (const dirent of fs.readdirSync(fixtureRoot, { withFileTypes: true }).filter((entry) => entry.isDirectory()).sort((a, b) => a.name.localeCompare(b.name))) {
    const fixturePath = path.join(fixtureRoot, dirent.name, 'fixture.json');
    if (!fs.existsSync(fixturePath)) {
      errors.push({ kind: 'missing_fixture', message: 'Missing fixture.json', path: fixturePath, line: null });
      continue;
    }
    const parsed = parseJsonFile(fixturePath);
    if (parsed.error) {
      errors.push(parsed.error);
      continue;
    }
    const fixture = fixtureFromUnknown(parsed.value);
    if (!fixture) {
      errors.push({ kind: 'json_parse', message: 'Fixture does not match section-shape fixture shape', path: fixturePath, line: null });
      continue;
    }

    const caseResults = fixture.cases.map((testCase) => validateSectionCase(root, fixturePath, testCase));
    const observedViolations = caseResults.flatMap((result) => result.violations);
    const observedLegacy = caseResults.flatMap((result) => result.legacy);
    const observedViolationKinds = uniqueKinds(observedViolations);
    const observedLegacyKinds = uniqueKinds(observedLegacy);
    const matches = sameKinds(observedViolationKinds, fixture.expected_violations)
      && sameKinds(observedLegacyKinds, fixture.expected_legacy_findings);

    results.push({
      fixture: normalizePathForReport(root, fixturePath),
      status: matches ? 'COMPLIANT' : 'EXPECTATION_MISMATCH',
      observed_violations: observedViolationKinds,
      observed_legacy_findings: observedLegacyKinds
    });

    if (!matches) {
      violations.push(makeFinding(
        root,
        'FIXTURE_EXPECTATION_MISMATCH',
        `${fixture.name} expected violations=${fixture.expected_violations.join(',') || 'none'} legacy=${fixture.expected_legacy_findings.join(',') || 'none'} but observed violations=${observedViolationKinds.join(',') || 'none'} legacy=${observedLegacyKinds.join(',') || 'none'}`,
        fixturePath
      ));
    }
    legacy.push(...observedLegacy);
  }

  return { results, violations, legacy, errors };
}

function validateContract(root: string): ScannerError[] {
  const contractPath = path.join(root, '.claude', 'skills', '_shared', 'schemas', 'section-shape-contract.ts');
  if (!fs.existsSync(contractPath)) {
    return [{ kind: 'missing_contract', message: 'Missing shared section-shape contract', path: contractPath, line: null }];
  }
  return SECTION_SHAPE_VOCABULARY.length === 13
    ? []
    : [{ kind: 'missing_contract', message: `Expected 13 section-shape entries, got ${SECTION_SHAPE_VOCABULARY.length}`, path: contractPath, line: null }];
}

function validateBlueprintRows(root: string): Finding[] {
  const findings: Finding[] = [];
  for (const relPath of BLUEPRINTS) {
    const filePath = path.join(root, relPath);
    const content = readText(filePath);
    if (!content.includes('section-shape-alignment') || !content.includes('.claude/hooks/scripts/scan-section-shape-alignment.ts')) {
      findings.push(makeFinding(root, 'BLUEPRINT_ROW_MISSING', `${relPath} is missing the section-shape-alignment Phase Contracts row`, filePath));
    } else if (!content.includes('meta-create-blueprint; meta-update-skill-subroutines')) {
      findings.push(makeFinding(root, 'BLUEPRINT_ROW_MISSING', `${relPath} is missing the section-shape-alignment upkeep gate`, filePath));
    }
  }
  return findings;
}

function walkFiles(dirPath: string, fileName: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  return fs.readdirSync(dirPath, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) return walkFiles(fullPath, fileName);
    return entry.isFile() && entry.name === fileName ? [fullPath] : [];
  });
}

function walkJsonFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  return fs.readdirSync(dirPath, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) return walkJsonFiles(fullPath);
    return entry.isFile() && entry.name.endsWith('.json') ? [fullPath] : [];
  });
}

function componentTemplatePath(root: string, entry: ComponentEntry): string | null {
  if (typeof entry.astroComponent !== 'string' || entry.astroComponent.trim() === '') return null;
  const astroComponent = entry.astroComponent.trim();
  const componentsRoot = path.join(root, 'src', 'components');
  if (astroComponent.includes('/') || astroComponent.includes('\\')) {
    const explicitPath = path.join(componentsRoot, astroComponent);
    return fs.existsSync(explicitPath) ? explicitPath : null;
  }
  const matches = walkFiles(componentsRoot, astroComponent);
  return matches.length === 1 ? matches[0] : null;
}

function validateCompositionFixtures(root: string): Finding[] {
  const fixtureRoot = path.join(root, '.claude', 'skills', 'design-create-compositions', 'kit', 'fixtures');
  return walkJsonFiles(fixtureRoot).flatMap((fixturePath) => {
    const parsed = parseJsonFile(fixturePath);
    if (parsed.error) return [];
    const fixture = asRecord(parsed.value);
    const composition = asRecord(fixture?.composition);
    const sections = Array.isArray(composition?.sections) ? composition.sections : [];

    return sections.flatMap((section, index) => {
      const sectionRecord = asRecord(section);
      if (!sectionRecord) return [];
      const component = typeof sectionRecord.component === 'string' ? sectionRecord.component : '';
      const isContentSection = component.startsWith('comp-section-') || component.startsWith('comp-block-');
      if (!isContentSection) return [];

      const atoms = Array.isArray(sectionRecord.content_atoms) ? sectionRecord.content_atoms : null;
      if (atoms) {
        return atoms.flatMap((atom, atomIndex) => {
          const atomRecord = asRecord(atom);
          const role = typeof atomRecord?.role === 'string' ? atomRecord.role : '';
          return roleExists(role)
            ? []
            : [makeFinding(root, 'SECTION_SHAPE_UNDECLARED', `${fixturePath} section[${index}] content_atoms[${atomIndex}] must declare a shared section role`, fixturePath)];
        });
      }

      const shape = typeof sectionRecord.shape === 'string' ? sectionRecord.shape : '';
      return roleExists(shape)
        ? []
        : [makeFinding(root, 'SECTION_SHAPE_UNDECLARED', `${fixturePath} section[${index}] must declare top-level shape with a shared section role`, fixturePath)];
    });
  });
}

function validateComponentMaps(root: string, reportMode: boolean): { violations: Finding[]; legacy: Finding[]; errors: ScannerError[] } {
  const searchRoot = reportMode ? root : path.join(root, '.claude', 'skills', 'design-create-components');
  const mapPaths = walkFiles(searchRoot, '_component-map.json');
  const violations: Finding[] = [];
  const legacy: Finding[] = [];
  const errors: ScannerError[] = [];

  for (const mapPath of mapPaths) {
    const parsed = parseJsonFile(mapPath);
    if (parsed.error) {
      errors.push(parsed.error);
      continue;
    }
    const mapRecord = asRecord(parsed.value);
    const components = asRecord(mapRecord?.components);
    if (!components) continue;
    for (const [id, entryValue] of Object.entries(components)) {
      const entry = asRecord(entryValue);
      if (!entry) continue;
      const component: ComponentEntry = {
        id,
        consumes_shape: entry.consumes_shape,
        content_rendering: entry.content_rendering === true || entry.source === 'content' || Boolean(entry.contentArea),
        astroComponent: entry.astroComponent
      };
      violations.push(...validateComponentEntry(root, mapPath, component));
      const templatePath = componentTemplatePath(root, component);
      if (templatePath) {
        const template = readText(templatePath);
        if (hasLegacyFlatConsumer(component, template)) {
          legacy.push(makeFinding(
            root,
            'LEGACY_FLAT_CONSUMER',
            `${id} reads flat entry fields while declaring structured consumes_shape`,
            templatePath,
            firstMatchingLine(template, LEGACY_FLAT_CONSUMER_RE)
          ));
        }
      }
    }
  }

  return { violations, legacy, errors };
}

export function scanRepo(options: ScanOptions = {}): ScanReport {
  const start = Date.now();
  const root = path.resolve(options.root || defaultRoot());
  const scanner_errors = validateContract(root);
  const fixtureScan = options.reportMode
    ? { results: [] as FixtureResult[], violations: [] as Finding[], legacy: [] as Finding[], errors: [] as ScannerError[] }
    : scanFixtures(root);
  const componentMapScan = validateComponentMaps(root, Boolean(options.reportMode));

  const violations = [
    ...fixtureScan.violations,
    ...(options.reportMode ? [] : validateBlueprintRows(root)),
    ...(options.reportMode ? [] : validateCompositionFixtures(root)),
    ...componentMapScan.violations
  ].sort((a, b) => a.path.localeCompare(b.path) || a.kind.localeCompare(b.kind));

  const legacy_findings = [
    ...fixtureScan.legacy,
    ...componentMapScan.legacy
  ].sort((a, b) => a.path.localeCompare(b.path) || a.kind.localeCompare(b.kind));

  const errors = [
    ...scanner_errors,
    ...fixtureScan.errors,
    ...componentMapScan.errors
  ].map((error) => ({ ...error, path: path.isAbsolute(error.path) ? normalizePathForReport(root, error.path) : error.path }));

  return {
    status: errors.length > 0 ? 'ERROR' : violations.length > 0 ? 'FAIL' : 'COMPLIANT',
    elapsed_ms: Date.now() - start,
    violations,
    legacy_findings,
    fixture_results: fixtureScan.results,
    scanner_errors: errors
  };
}

export function toExitCode(report: ScanReport): number {
  if (report.scanner_errors.length > 0) return 2;
  if (report.violations.length > 0) return 1;
  return 0;
}

export function renderJsonReport(report: ScanReport): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}

export function renderHumanReport(report: ScanReport): string {
  const lines = [`sections:scan ${report.status}`];
  for (const finding of report.violations) {
    lines.push(`FAIL ${finding.path}: ${finding.kind}: ${finding.message}`);
  }
  for (const finding of report.legacy_findings) {
    lines.push(`INFO ${finding.path}: ${finding.kind}: ${finding.message}`);
  }
  lines.push(`Summary: fixtures=${report.fixture_results.length} violations=${report.violations.length} legacy_findings=${report.legacy_findings.length} scanner_errors=${report.scanner_errors.length}`);
  return `${lines.join('\n')}\n`;
}

function helpText(): string {
  return [
    'sections:scan validates section-shape alignment across the framework.',
    '',
    'Usage: bun .claude/hooks/scripts/scan-section-shape-alignment.ts [--json] [--root <path>] [--report] [--help]',
    '',
    'Exit codes:',
    '  0  clean, including report-only LEGACY_FLAT_CONSUMER findings',
    '  1  section-shape contract violations',
    '  2  scanner errors',
    '',
    '--report --root <project> scans a consumer project for component-map shape declarations only.'
  ].join('\n');
}

function parseArgs(args: string[]): { json: boolean; root?: string; reportMode: boolean; help: boolean } {
  const parsed: { json: boolean; root?: string; reportMode: boolean; help: boolean } = { json: false, reportMode: false, help: false };
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--json') parsed.json = true;
    else if (arg === '--help') parsed.help = true;
    else if (arg === '--report') parsed.reportMode = true;
    else if (arg === '--root') parsed.root = args[++index];
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return parsed;
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(helpText());
    process.exit(0);
  }

  const report = scanRepo({ root: args.root, reportMode: args.reportMode });
  process.stdout.write(args.json ? renderJsonReport(report) : renderHumanReport(report));
  if (report.elapsed_ms > 1500) {
    console.error(`sections:scan warning: elapsed_ms=${report.elapsed_ms}`);
  }
  const exitCode = toExitCode(report);
  if (exitCode === 2) {
    for (const error of report.scanner_errors) {
      console.error(`${error.kind}: ${error.message} (${error.path}${error.line === null ? '' : `:${error.line}`})`);
    }
  }
  process.exit(exitCode);
}
