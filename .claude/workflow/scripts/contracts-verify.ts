#!/usr/bin/env bun
/**
 * Contracts Verification
 *
 * Keeps generated framework contracts fresh and scans blueprint-authored
 * phase-boundary contract coverage. See .claude/docs/concepts.md for the
 * `## Phase Contracts` authoring discipline.
 *
 * The canonical evidence map in this file is intentionally brittle: moving a
 * central enforcement owner must update both the verifier and blueprint rows.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { extractFrontmatter, isFrontmatterError, normalizeNewlines } from '../../hooks/infrastructure/frontmatter-utils';
import { collectSkillContracts, generateYaml } from './generate-skill-deps';

interface ExistingProducerEntry {
  description?: string;
  fallback_option?: string;
  fallback_description?: string;
  prerequisite?: string;
  note?: string;
  [key: string]: unknown;
}

interface ExistingDeps {
  schema_version?: number;
  version?: string;
  last_updated?: string;
  input_producers?: Record<string, ExistingProducerEntry>;
  [key: string]: unknown;
}

export type EnforcedBy =
  | 'handoff-schema'
  | 'hook'
  | 'deterministic-deliverable-verification'
  | 'skill-gate-script'
  | 'test-verify'
  | 'framework-verify';

export type BlocksAtKind =
  | 'phase'
  | 'checkpoint'
  | 'hook'
  | 'verification-phase'
  | 'skill-gate-script'
  | 'framework-verify-script';

export interface BlockingRow {
  id: string;
  produced_by: string;
  consumed_by: string;
  source_artifact: string;
  consumer_artifact: string;
  enforced_by: string;
  blocks_at_kind: string;
  blocks_at_target: string;
  failure_code: string;
  evidence: string;
  sourceLine: number;
}

export interface AdvisoryRow {
  id: string;
  produced_by: string;
  consumed_by: string;
  reason_blocking_not_owned: string;
  sourceLine: number;
}

export interface NoBlockingRow {
  phase: string;
  reason_no_blocking_contract: string;
  sourceLine: number;
}

export interface BlueprintPhaseInfo {
  name: string;
  parallelWith: string | null;
}

export interface BlueprintCoverageReport {
  blueprintPath: string;
  phases: BlueprintPhaseInfo[];
  phaseNames: Set<string>;
  blocking: BlockingRow[];
  advisory: AdvisoryRow[];
  noBlocking: NoBlockingRow[];
}

export type CoverageFindingKind =
  | 'missing-section'
  | 'malformed-row'
  | 'unknown-phase'
  | 'unclassified-phase'
  | 'overclassified-phase'
  | 'unknown-enforced-by'
  | 'unknown-blocks-at-kind'
  | 'enforced-by-mismatch'
  | 'evidence-not-on-disk'
  | 'evidence-predicate-fail'
  | 'non-canonical-canonical-evidence'
  | 'duplicate-failure-code'
  | 'unresolved-source-artifact'
  | 'unresolved-consumer-artifact'
  | 'paired-artifact-mismatch'
  | 'empty-artifact-cell'
  | 'sibling-advisory-missing-issue-slug'
  | 'sibling-advisory-missing-promotion-criterion'
  | 'no-blocking-row-missing-reason'
  | 'parallel-barrier-missing';

export interface CoverageFinding {
  kind: CoverageFindingKind;
  message: string;
  path: string;
  line: number | null;
}

export interface ContractsReport {
  skillDependencies: {
    skipped: boolean;
    stale: boolean;
    firstDiffLine: number | null;
  };
  subroutineWarnings: string[];
  singularReferenceHits: string[];
  coverageFindings: CoverageFinding[];
}

interface NumberedLine {
  text: string;
  line: number;
}

interface ParsedCoverage {
  report: BlueprintCoverageReport;
  findings: CoverageFinding[];
}

type PhaseContractClassification = 'blocking' | 'advisory' | 'no-blocking';

interface PhaseClassificationEntry {
  category: PhaseContractClassification;
  sourceLine: number;
}

interface MarkdownTable {
  rows: string[][];
  lines: number[];
  findings: CoverageFinding[];
}

const ENFORCED_BY_VALUES: EnforcedBy[] = [
  'handoff-schema',
  'hook',
  'deterministic-deliverable-verification',
  'skill-gate-script',
  'test-verify',
  'framework-verify'
];

const BLOCKS_AT_KIND_VALUES: BlocksAtKind[] = [
  'phase',
  'checkpoint',
  'hook',
  'verification-phase',
  'skill-gate-script',
  'framework-verify-script'
];

const BLOCKING_HEADERS = [
  'id',
  'produced_by',
  'consumed_by',
  'source_artifact',
  'consumer_artifact',
  'enforced_by',
  'blocks_at_kind',
  'blocks_at_target',
  'failure_code',
  'evidence'
];

const ADVISORY_HEADERS = [
  'id',
  'produced_by',
  'consumed_by',
  'reason_blocking_not_owned'
];

const NO_BLOCKING_HEADERS = [
  'phase',
  'reason_no_blocking_contract'
];

export const CANONICAL_EVIDENCE: Partial<Record<EnforcedBy, string>> = {
  'handoff-schema': '.claude/hooks/validation/validate-handoff-schema.ts',
  'deterministic-deliverable-verification': '.claude/workflow/orchestrator/verification.md'
};

const LOGICAL_SOURCE_ARTIFACT = /^handoff:[a-z][a-z0-9_]*(->[a-z][a-z0-9_]*)*$/;
const LOGICAL_CONSUMER_ARTIFACT = /^runtime:[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

export const CROSS_CHECK_MATRIX: Record<EnforcedBy, {
  blocksAtKinds: BlocksAtKind[];
  evidencePredicate: (repoRoot: string, evidence: string) => boolean;
}> = {
  'handoff-schema': {
    blocksAtKinds: ['hook'],
    evidencePredicate: (_repoRoot, evidence) => evidence === CANONICAL_EVIDENCE['handoff-schema']
  },
  hook: {
    blocksAtKinds: ['hook'],
    evidencePredicate: (_repoRoot, evidence) => evidence.startsWith('.claude/hooks/')
  },
  'deterministic-deliverable-verification': {
    blocksAtKinds: ['phase', 'checkpoint'],
    evidencePredicate: (_repoRoot, evidence) => evidence === CANONICAL_EVIDENCE['deterministic-deliverable-verification']
  },
  'skill-gate-script': {
    blocksAtKinds: ['skill-gate-script'],
    evidencePredicate: (_repoRoot, evidence) => (
      /^\.claude\/skills\/[a-z][a-z0-9-]+\/(scripts|test)\//.test(evidence)
      || /^\.claude\/workspaces\/[a-z][a-z0-9-]+\/[a-z][a-z0-9-]+\/scripts\//.test(evidence)
    )
  },
  'test-verify': {
    blocksAtKinds: ['verification-phase'],
    evidencePredicate: (_repoRoot, evidence) => evidence.startsWith('.claude/skills/test-verify/subroutines/verify/')
  },
  'framework-verify': {
    blocksAtKinds: ['framework-verify-script'],
    evidencePredicate: (repoRoot, evidence) => (
      isFrameworkOwnedEvidence(evidence)
      && collectFrameworkVerifyEvidence(repoRoot).has(evidence)
    )
  }
};

function defaultRoot(): string {
  return path.resolve(__dirname, '../../..');
}

function normalizePathForReport(root: string, filePath: string): string {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

function nativePathForWarning(root: string, filePath: string): string {
  return path.relative(root, filePath);
}

function normalizeReportPath(value: string): string {
  return value.trim().replace(/^\/+/, '').replace(/\\/g, '/');
}

function stripGeneratedHeader(content: string): string {
  return content.replace(/^#[^\n]*\n/gm, '');
}

function normalizeForComparison(content: string): string {
  return content
    .replace(/\r\n/g, '\n')
    .replace(/^last_updated:.*\n/m, '')
    .trim();
}

function loadExistingDeps(content: string): ExistingDeps {
  return (yaml.load(stripGeneratedHeader(content)) as ExistingDeps) || {};
}

function firstDiffLine(actual: string, expected: string): number | null {
  const actualLines = actual.split('\n');
  const expectedLines = expected.split('\n');
  const maxLines = Math.max(actualLines.length, expectedLines.length);

  for (let i = 0; i < maxLines; i++) {
    if ((actualLines[i] || '') !== (expectedLines[i] || '')) {
      return i + 1;
    }
  }

  return null;
}

function validateSubroutineInputsShape(filePath: string, root: string): string[] {
  const warnings: string[] = [];
  const content = fs.readFileSync(filePath, 'utf8');
  const fm = extractFrontmatter(content);

  if (!fm) return warnings;

  if (isFrontmatterError(fm)) {
    warnings.push(`${nativePathForWarning(root, filePath)} has invalid frontmatter: ${fm._error}`);
    return warnings;
  }

  if (!Object.prototype.hasOwnProperty.call(fm, 'inputs')) {
    return warnings;
  }

  const inputs = fm.inputs;
  if (!inputs || typeof inputs !== 'object') {
    warnings.push(`${nativePathForWarning(root, filePath)} has non-object inputs frontmatter`);
    return warnings;
  }

  for (const section of ['required', 'optional'] as const) {
    const entries = (inputs as Record<string, unknown>)[section];
    if (entries === undefined) continue;
    if (!Array.isArray(entries)) {
      warnings.push(`${nativePathForWarning(root, filePath)} has non-array inputs.${section}`);
      continue;
    }
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i] as Record<string, unknown> | undefined;
      if (!entry || typeof entry !== 'object' || typeof entry.key !== 'string' || entry.key.trim() === '' || typeof entry.type !== 'string' || entry.type.trim() === '') {
        warnings.push(`${nativePathForWarning(root, filePath)} has malformed inputs.${section}[${i}] (expected key + type)`);
      }
    }
  }

  return warnings;
}

function validateSubroutineOutputsWrittenShape(filePath: string, root: string): string[] {
  const warnings: string[] = [];
  const content = fs.readFileSync(filePath, 'utf8');
  const fm = extractFrontmatter(content);

  if (!fm || isFrontmatterError(fm) || !Object.prototype.hasOwnProperty.call(fm, 'outputs_written')) {
    return warnings;
  }

  const outputsWritten = fm.outputs_written;
  if (!Array.isArray(outputsWritten)) {
    warnings.push(`${nativePathForWarning(root, filePath)} has non-array outputs_written frontmatter`);
    return warnings;
  }

  for (let i = 0; i < outputsWritten.length; i++) {
    const entry = outputsWritten[i] as Record<string, unknown> | undefined;
    if (!entry || typeof entry !== 'object' || typeof entry.path !== 'string' || entry.path.trim() === '' || typeof entry.description !== 'string' || entry.description.trim() === '') {
      warnings.push(`${nativePathForWarning(root, filePath)} has malformed outputs_written[${i}] (expected path + description)`);
      continue;
    }
    if (entry.ownership !== undefined && entry.ownership !== 'workspace' && entry.ownership !== 'shared') {
      warnings.push(`${nativePathForWarning(root, filePath)} has invalid outputs_written[${i}].ownership (expected workspace|shared)`);
    }
  }

  return warnings;
}

function collectSubroutineConformanceWarnings(root: string): string[] {
  const warnings: string[] = [];
  const skillsDir = path.join(root, '.claude', 'skills');
  const templateRoot = path.join(skillsDir, '_template');

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;
    if (dirPath.startsWith(templateRoot)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.md') && fullPath.includes(`${path.sep}subroutines${path.sep}`)) {
        warnings.push(...validateSubroutineInputsShape(fullPath, root));
        warnings.push(...validateSubroutineOutputsWrittenShape(fullPath, root));
      }
    }
  }

  walk(skillsDir);
  return warnings;
}

function collectLiveSingularSubroutineReferences(root: string): string[] {
  const claudeDir = path.join(root, '.claude');
  const selectedObjectPattern = new RegExp('(^|[^A-Za-z0-9_])' + 'handoff\\.' + 'subroutine' + '([^A-Za-z0-9_]|$)');
  const inputMirrorPattern = new RegExp('(^|[^A-Za-z0-9_])' + 'inputs\\.' + 'subroutine' + '([^A-Za-z0-9_]|$)');
  const hits: string[] = [];

  function walk(dirPath: string): void {
    if (!fs.existsSync(dirPath)) return;

    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      const content = fs.readFileSync(fullPath, 'utf8');
      if (selectedObjectPattern.test(content) || inputMirrorPattern.test(content)) {
        hits.push(nativePathForWarning(root, fullPath));
      }
    }
  }

  walk(claudeDir);
  return hits.sort((a, b) => a.localeCompare(b));
}

function stripCellMarkup(value: string): string {
  return value.trim().replace(/^`|`$/g, '');
}

function splitMarkdownRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutLeading = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed;
  const withoutTrailing = withoutLeading.endsWith('|') ? withoutLeading.slice(0, -1) : withoutLeading;
  return withoutTrailing.split('|').map((cell) => cell.trim());
}

function isSeparatorRow(line: string): boolean {
  const cells = splitMarkdownRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function makeCoverageFinding(
  root: string,
  filePath: string,
  kind: CoverageFindingKind,
  message: string,
  line: number | null
): CoverageFinding {
  return {
    kind,
    message,
    path: normalizePathForReport(root, filePath),
    line
  };
}

function readPhaseInfo(content: string): BlueprintPhaseInfo[] {
  const fm = extractFrontmatter(content);
  if (!fm || isFrontmatterError(fm) || !Array.isArray(fm.phases)) {
    return [];
  }

  return fm.phases
    .filter((value): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value))
    .filter((value) => typeof value.name === 'string' && value.name.trim() !== '')
    .map((value) => ({
      name: String(value.name).trim(),
      parallelWith: typeof value['parallel-with'] === 'string' && value['parallel-with'].trim() !== ''
        ? value['parallel-with'].trim()
        : null
    }));
}

function readPhaseNames(content: string): Set<string> {
  const phases = readPhaseInfo(content).map((phase) => phase.name);
  return new Set(phases);
}

export function discoverBlueprints(repoRoot: string = defaultRoot()): string[] {
  const root = path.resolve(repoRoot);
  const workspacesRoot = path.join(root, '.claude', 'workspaces');
  if (!fs.existsSync(workspacesRoot)) return [];

  return fs.readdirSync(workspacesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((workspace) => {
      const blueprintsRoot = path.join(workspacesRoot, workspace.name, 'blueprints');
      if (!fs.existsSync(blueprintsRoot)) return [];
      return fs.readdirSync(blueprintsRoot, { withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
        .filter((entry) => !entry.name.startsWith('_') || entry.name === '_template.md')
        .map((entry) => path.join(blueprintsRoot, entry.name));
    })
    .sort((a, b) => normalizePathForReport(root, a).localeCompare(normalizePathForReport(root, b)));
}

function findPhaseContractsSection(lines: NumberedLine[]): NumberedLine[] | null {
  const sectionStart = lines.findIndex((line) => /^##\s+Phase Contracts\s*$/.test(line.text.trim()));
  if (sectionStart < 0) return null;
  const nextSection = lines.findIndex((line, index) => index > sectionStart && /^##\s+/.test(line.text.trim()));
  const sectionEnd = nextSection < 0 ? lines.length : nextSection;
  return lines.slice(sectionStart + 1, sectionEnd);
}

function parseTable(
  root: string,
  filePath: string,
  section: NumberedLine[],
  heading: string,
  expectedHeaders: string[]
): MarkdownTable {
  const headingPattern = new RegExp(`^###\\s+${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
  const headingIndex = section.findIndex((line) => headingPattern.test(line.text.trim()));
  if (headingIndex < 0) {
    return {
      rows: [],
      lines: [],
      findings: [makeCoverageFinding(root, filePath, 'malformed-row', `Missing ### ${heading} table`, null)]
    };
  }

  const nextHeading = section.findIndex((line, index) => index > headingIndex && /^###\s+/.test(line.text.trim()));
  const subsection = section.slice(headingIndex + 1, nextHeading < 0 ? section.length : nextHeading);
  const headerIndex = subsection.findIndex((line) => line.text.trim().startsWith('|'));
  if (headerIndex < 0 || headerIndex + 1 >= subsection.length || !isSeparatorRow(subsection[headerIndex + 1].text)) {
    return {
      rows: [],
      lines: [],
      findings: [makeCoverageFinding(root, filePath, 'malformed-row', `Missing markdown table under ### ${heading}`, section[headingIndex].line)]
    };
  }

  const headerLine = subsection[headerIndex];
  const headers = splitMarkdownRow(headerLine.text).map((cell) => stripCellMarkup(cell).toLowerCase());
  if (headers.length !== expectedHeaders.length || headers.some((header, index) => header !== expectedHeaders[index])) {
    return {
      rows: [],
      lines: [],
      findings: [makeCoverageFinding(root, filePath, 'malformed-row', `Expected headers: ${expectedHeaders.join(', ')}`, headerLine.line)]
    };
  }

  const rows: string[][] = [];
  const rowLines: number[] = [];
  const findings: CoverageFinding[] = [];
  for (let index = headerIndex + 2; index < subsection.length; index++) {
    const line = subsection[index];
    if (line.text.trim() === '') break;
    if (!line.text.trim().startsWith('|')) break;

    const cells = splitMarkdownRow(line.text).map(stripCellMarkup);
    if (cells.length !== expectedHeaders.length) {
      findings.push(makeCoverageFinding(root, filePath, 'malformed-row', `Expected ${expectedHeaders.length} cells, got ${cells.length}`, line.line));
      continue;
    }
    rows.push(cells);
    rowLines.push(line.line);
  }

  return { rows, lines: rowLines, findings };
}

function parseBlueprintCoverageWithFindings(blueprintPath: string, repoRoot: string): ParsedCoverage {
  const root = path.resolve(repoRoot);
  const content = normalizeNewlines(fs.readFileSync(blueprintPath, 'utf8'));
  const lines = content.split('\n').map((text, index) => ({ text, line: index + 1 }));
  const phases = readPhaseInfo(content);
  const phaseNames = new Set(phases.map((phase) => phase.name));
  const section = findPhaseContractsSection(lines);
  const emptyReport: BlueprintCoverageReport = {
    blueprintPath: normalizePathForReport(root, blueprintPath),
    phases,
    phaseNames,
    blocking: [],
    advisory: [],
    noBlocking: []
  };

  if (!section) {
    return {
      report: emptyReport,
      findings: [makeCoverageFinding(root, blueprintPath, 'missing-section', 'Missing ## Phase Contracts section', null)]
    };
  }

  const blockingTable = parseTable(root, blueprintPath, section, 'Blocking', BLOCKING_HEADERS);
  const advisoryTable = parseTable(root, blueprintPath, section, 'Advisory', ADVISORY_HEADERS);
  const noBlockingTable = parseTable(root, blueprintPath, section, 'No Blocking Cross-Phase Contract', NO_BLOCKING_HEADERS);

  const blocking = blockingTable.rows.map((row, index): BlockingRow => ({
    id: row[0],
    produced_by: row[1],
    consumed_by: row[2],
    source_artifact: row[3],
    consumer_artifact: row[4],
    enforced_by: row[5],
    blocks_at_kind: row[6],
    blocks_at_target: row[7],
    failure_code: row[8],
    evidence: row[9],
    sourceLine: blockingTable.lines[index]
  }));
  const advisory = advisoryTable.rows.map((row, index): AdvisoryRow => ({
    id: row[0],
    produced_by: row[1],
    consumed_by: row[2],
    reason_blocking_not_owned: row[3],
    sourceLine: advisoryTable.lines[index]
  }));
  const noBlocking = noBlockingTable.rows.map((row, index): NoBlockingRow => ({
    phase: row[0],
    reason_no_blocking_contract: row[1],
    sourceLine: noBlockingTable.lines[index]
  }));

  return {
    report: {
      blueprintPath: normalizePathForReport(root, blueprintPath),
      phases,
      phaseNames,
      blocking,
      advisory,
      noBlocking
    },
    findings: [
      ...blockingTable.findings,
      ...advisoryTable.findings,
      ...noBlockingTable.findings
    ]
  };
}

export function parseBlueprintCoverage(blueprintPath: string, repoRoot: string = defaultRoot()): BlueprintCoverageReport {
  return parseBlueprintCoverageWithFindings(blueprintPath, repoRoot).report;
}

function isEnforcedBy(value: string): value is EnforcedBy {
  return (ENFORCED_BY_VALUES as string[]).includes(value);
}

function isBlocksAtKind(value: string): value is BlocksAtKind {
  return (BLOCKS_AT_KIND_VALUES as string[]).includes(value);
}

function resolveRepoRelative(root: string, value: string): string {
  return path.join(root, normalizeReportPath(value));
}

function pathExists(root: string, value: string): boolean {
  return fs.existsSync(resolveRepoRelative(root, value));
}

function isFrameworkOwnedEvidence(evidence: string): boolean {
  return evidence.startsWith('.claude/') || evidence.startsWith('integrations/');
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return Boolean(value)
    && typeof value === 'object'
    && !Array.isArray(value)
    && Object.values(value as Record<string, unknown>).every((entry) => typeof entry === 'string');
}

function collectScriptPathsFromCommand(command: string): string[] {
  const paths: string[] = [];
  const pathPattern = /\b(?:bun|node)\s+((?:\.claude|integrations)[^\s&]+)/g;
  for (const match of command.matchAll(pathPattern)) {
    paths.push(normalizeReportPath(match[1].replace(/^['"]|['"]$/g, '')));
  }
  return paths;
}

function collectFrameworkVerifyEvidence(repoRoot: string): Set<string> {
  const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8')) as Record<string, unknown>;
  const scripts = isStringRecord(packageJson.scripts) ? packageJson.scripts : {};
  const evidence = new Set<string>();
  const visited = new Set<string>();

  function visit(scriptName: string): void {
    if (visited.has(scriptName)) return;
    visited.add(scriptName);
    const script = scripts[scriptName];
    if (typeof script !== 'string' || script.trim() === '') return;

    for (const evidencePath of collectScriptPathsFromCommand(script)) {
      evidence.add(evidencePath);
    }

    for (const match of script.matchAll(/\bbun\s+run\s+([A-Za-z0-9:_-]+)/g)) {
      visit(match[1]);
    }
  }

  visit('framework:verify');
  return evidence;
}

function checkUnknownPhases(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  for (const row of report.blocking) {
    for (const [field, value] of [['produced_by', row.produced_by], ['consumed_by', row.consumed_by]] as const) {
      if (!report.phaseNames.has(value)) {
        findings.push(makeCoverageFinding(root, filePath, 'unknown-phase', `${field} references unknown phase: ${value}`, row.sourceLine));
      }
    }
    if ((row.blocks_at_kind === 'phase' || row.blocks_at_kind === 'checkpoint' || row.blocks_at_kind === 'verification-phase') && !report.phaseNames.has(row.blocks_at_target)) {
      findings.push(makeCoverageFinding(root, filePath, 'unknown-phase', `blocks_at_target references unknown phase: ${row.blocks_at_target}`, row.sourceLine));
    }
  }

  for (const row of report.advisory) {
    for (const [field, value] of [['produced_by', row.produced_by], ['consumed_by', row.consumed_by]] as const) {
      if (!report.phaseNames.has(value)) {
        findings.push(makeCoverageFinding(root, filePath, 'unknown-phase', `${field} references unknown phase: ${value}`, row.sourceLine));
      }
    }
  }

  for (const row of report.noBlocking) {
    if (!report.phaseNames.has(row.phase)) {
      findings.push(makeCoverageFinding(root, filePath, 'unknown-phase', `phase references unknown phase: ${row.phase}`, row.sourceLine));
    }
  }

  return findings;
}

function checkUnclassifiedPhases(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const classified = new Map<string, PhaseClassificationEntry[]>();
  const addClassification = (phase: string, category: PhaseContractClassification, sourceLine: number): void => {
    const entries = classified.get(phase) ?? [];
    if (!entries.some((entry) => entry.category === category)) {
      entries.push({ category, sourceLine });
    }
    classified.set(phase, entries);
  };

  for (const row of report.blocking) {
    addClassification(row.produced_by, 'blocking', row.sourceLine);
    addClassification(row.consumed_by, 'blocking', row.sourceLine);
  }
  for (const row of report.advisory) {
    addClassification(row.produced_by, 'advisory', row.sourceLine);
    addClassification(row.consumed_by, 'advisory', row.sourceLine);
  }
  for (const row of report.noBlocking) {
    addClassification(row.phase, 'no-blocking', row.sourceLine);
  }

  const unclassifiedFindings = Array.from(report.phaseNames)
    .filter((phase) => !classified.has(phase))
    .map((phase) => makeCoverageFinding(root, filePath, 'unclassified-phase', `Phase is not classified in Phase Contracts: ${phase}`, null));

  const overclassifiedFindings = Array.from(report.phaseNames)
    .map((phase): { phase: string; entries: PhaseClassificationEntry[] } => ({ phase, entries: classified.get(phase) ?? [] }))
    .filter(({ entries }) => entries.length > 1)
    .map(({ phase, entries }) => makeCoverageFinding(
      root,
      filePath,
      'overclassified-phase',
      `Phase is classified in multiple Phase Contracts tables: ${phase} (${entries.map((entry) => entry.category).join(', ')})`,
      entries[1].sourceLine
    ));

  return [...unclassifiedFindings, ...overclassifiedFindings];
}

function checkBlockingRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  for (const row of report.blocking) {
    const enforcedBy = row.enforced_by;
    const blocksAtKind = row.blocks_at_kind;
    const evidence = normalizeReportPath(row.evidence);

    if (!isEnforcedBy(enforcedBy)) {
      findings.push(makeCoverageFinding(root, filePath, 'unknown-enforced-by', `Unknown enforced_by value: ${enforcedBy}`, row.sourceLine));
    }
    if (!isBlocksAtKind(blocksAtKind)) {
      findings.push(makeCoverageFinding(root, filePath, 'unknown-blocks-at-kind', `Unknown blocks_at_kind value: ${blocksAtKind}`, row.sourceLine));
    }
    if (isEnforcedBy(enforcedBy) && isBlocksAtKind(blocksAtKind) && !CROSS_CHECK_MATRIX[enforcedBy].blocksAtKinds.includes(blocksAtKind)) {
      findings.push(makeCoverageFinding(root, filePath, 'enforced-by-mismatch', `${enforcedBy} cannot block at ${blocksAtKind}`, row.sourceLine));
    }
    if (!pathExists(root, evidence)) {
      findings.push(makeCoverageFinding(root, filePath, 'evidence-not-on-disk', `Evidence path does not resolve: ${evidence}`, row.sourceLine));
    } else if (isEnforcedBy(enforcedBy) && !CROSS_CHECK_MATRIX[enforcedBy].evidencePredicate(root, evidence)) {
      findings.push(makeCoverageFinding(root, filePath, 'evidence-predicate-fail', `Evidence path does not match ${enforcedBy}: ${evidence}`, row.sourceLine));
    }
    if (isEnforcedBy(enforcedBy) && CANONICAL_EVIDENCE[enforcedBy] !== undefined && evidence !== CANONICAL_EVIDENCE[enforcedBy]) {
      findings.push(makeCoverageFinding(root, filePath, 'non-canonical-canonical-evidence', `Expected canonical evidence ${CANONICAL_EVIDENCE[enforcedBy]}, got ${evidence}`, row.sourceLine));
    }

    findings.push(...checkArtifactPair(root, filePath, row));
  }

  return findings;
}

function checkArtifactPair(root: string, filePath: string, row: BlockingRow): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  const source = normalizeReportPath(row.source_artifact);
  const consumer = normalizeReportPath(row.consumer_artifact);
  const sourceEmpty = source === '';
  const consumerEmpty = consumer === '';
  const sourceSentinel = source === '-';
  const consumerSentinel = consumer === '-';
  const sourceLogical = row.enforced_by === 'test-verify' && LOGICAL_SOURCE_ARTIFACT.test(source);
  const consumerLogical = row.enforced_by === 'test-verify' && LOGICAL_CONSUMER_ARTIFACT.test(consumer);

  if (sourceEmpty) {
    findings.push(makeCoverageFinding(root, filePath, 'empty-artifact-cell', `source_artifact is empty for ${row.id}`, row.sourceLine));
  }
  if (consumerEmpty) {
    findings.push(makeCoverageFinding(root, filePath, 'empty-artifact-cell', `consumer_artifact is empty for ${row.id}`, row.sourceLine));
  }
  if ((sourceSentinel && !consumerSentinel) || (!sourceSentinel && consumerSentinel)) {
    findings.push(makeCoverageFinding(root, filePath, 'paired-artifact-mismatch', `source_artifact and consumer_artifact must both be non-empty paired states for ${row.id}: '-' must pair with '-', otherwise use repo paths or, on test-verify rows, handoff:/runtime: tokens`, row.sourceLine));
  }
  if (!sourceEmpty && !sourceSentinel && !sourceLogical && !pathExists(root, source)) {
    findings.push(makeCoverageFinding(root, filePath, 'unresolved-source-artifact', `source_artifact must be a repo path, '-', or a test-verify handoff: token; does not resolve: ${source}`, row.sourceLine));
  }
  if (!consumerEmpty && !consumerSentinel && !consumerLogical && !pathExists(root, consumer)) {
    findings.push(makeCoverageFinding(root, filePath, 'unresolved-consumer-artifact', `consumer_artifact must be a repo path, '-', or a test-verify runtime: token; does not resolve: ${consumer}`, row.sourceLine));
  }

  return findings;
}

function checkAdvisoryRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  for (const row of report.advisory) {
    const reason = row.reason_blocking_not_owned;
    const siblingOwned = /sibling|owner created by issue|P-draft-|I-draft-/i.test(reason);
    if (!siblingOwned) continue;
    if (!/owner created by issue [A-Za-z0-9-]+/.test(reason)) {
      findings.push(makeCoverageFinding(root, filePath, 'sibling-advisory-missing-issue-slug', `Sibling advisory row lacks owner created by issue <slug>: ${row.id}`, row.sourceLine));
    }
    if (!/promotion criterion:/i.test(reason)) {
      findings.push(makeCoverageFinding(root, filePath, 'sibling-advisory-missing-promotion-criterion', `Sibling advisory row lacks promotion criterion: ${row.id}`, row.sourceLine));
    }
  }
  return findings;
}

function checkNoBlockingRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  return report.noBlocking
    .filter((row) => row.reason_no_blocking_contract.trim() === '')
    .map((row) => makeCoverageFinding(root, filePath, 'no-blocking-row-missing-reason', `No-blocking row lacks reason for ${row.phase}`, row.sourceLine));
}

function checkParallelBarrierRows(root: string, filePath: string, report: BlueprintCoverageReport): CoverageFinding[] {
  const barrierRows = report.blocking.filter((row) => (
    row.enforced_by === 'deterministic-deliverable-verification'
    && row.blocks_at_kind === 'phase'
    && normalizeReportPath(row.evidence) === CANONICAL_EVIDENCE['deterministic-deliverable-verification']
  ));
  const phaseOrder = new Map(report.phases.map((phase, index) => [phase.name, index]));

  function isDownstreamBarrierTarget(phase: BlueprintPhaseInfo, row: BlockingRow): boolean {
    const producerIndex = phaseOrder.get(phase.name);
    const siblingIndex = phase.parallelWith === null ? undefined : phaseOrder.get(phase.parallelWith);
    const targetIndex = phaseOrder.get(row.blocks_at_target);
    return producerIndex !== undefined
      && siblingIndex !== undefined
      && targetIndex !== undefined
      && targetIndex > producerIndex
      && targetIndex > siblingIndex;
  }

  return report.phases
    .filter((phase) => phase.parallelWith !== null && report.phaseNames.has(phase.parallelWith))
    .filter((phase) => !barrierRows.some((left) => (
      left.produced_by === phase.name
      && left.consumed_by === left.blocks_at_target
      && isDownstreamBarrierTarget(phase, left)
      && barrierRows.some((right) => (
        right.produced_by === phase.parallelWith
        && right.consumed_by === left.consumed_by
        && right.blocks_at_target === left.blocks_at_target
        && right.consumed_by === right.blocks_at_target
      ))
    )))
    .map((phase) => makeCoverageFinding(
      root,
      filePath,
      'parallel-barrier-missing',
      `parallel-with phase ${phase.name} lacks paired deterministic-deliverable-verification barrier rows with ${phase.parallelWith}`,
      null
    ));
}

function checkDuplicateFailureCodes(root: string, rows: Array<{ filePath: string; row: BlockingRow }>): CoverageFinding[] {
  const seen = new Map<string, { filePath: string; row: BlockingRow }>();
  const findings: CoverageFinding[] = [];

  for (const entry of rows) {
    const code = entry.row.failure_code;
    const previous = seen.get(code);
    if (previous) {
      findings.push(makeCoverageFinding(root, entry.filePath, 'duplicate-failure-code', `Duplicate failure_code ${code}; first seen in ${normalizePathForReport(root, previous.filePath)}:${previous.row.sourceLine}`, entry.row.sourceLine));
    } else {
      seen.set(code, entry);
    }
  }

  return findings;
}

export function runBlueprintCoverageChecks(repoRoot: string = defaultRoot()): CoverageFinding[] {
  const root = path.resolve(repoRoot);
  const parsed = discoverBlueprints(root).map((blueprintPath) => ({
    filePath: blueprintPath,
    parsed: parseBlueprintCoverageWithFindings(blueprintPath, root)
  }));
  const allBlockingRows = parsed.flatMap((entry) => (
    entry.parsed.report.blocking.map((row) => ({ filePath: entry.filePath, row }))
  ));

  const findings = parsed.flatMap((entry) => [
    ...entry.parsed.findings,
    ...checkUnknownPhases(root, entry.filePath, entry.parsed.report),
    ...checkUnclassifiedPhases(root, entry.filePath, entry.parsed.report),
    ...checkBlockingRows(root, entry.filePath, entry.parsed.report),
    ...checkAdvisoryRows(root, entry.filePath, entry.parsed.report),
    ...checkNoBlockingRows(root, entry.filePath, entry.parsed.report),
    ...checkParallelBarrierRows(root, entry.filePath, entry.parsed.report)
  ]);
  findings.push(...checkDuplicateFailureCodes(root, allBlockingRows));
  return findings.sort((a, b) => (
    a.path.localeCompare(b.path)
    || (a.line || 0) - (b.line || 0)
    || a.kind.localeCompare(b.kind)
    || a.message.localeCompare(b.message)
  ));
}

export function verifyContracts(repoRoot: string = defaultRoot()): ContractsReport {
  const root = path.resolve(repoRoot);
  const depsPath = path.join(root, '.claude', 'workflow', 'skill-dependencies.yaml');
  const coverageFindings = runBlueprintCoverageChecks(root);

  if (!fs.existsSync(depsPath)) {
    return {
      skillDependencies: { skipped: true, stale: false, firstDiffLine: null },
      subroutineWarnings: [],
      singularReferenceHits: [],
      coverageFindings
    };
  }

  const committedContent = fs.readFileSync(depsPath, 'utf8');
  const existingDeps = loadExistingDeps(committedContent);
  const { contracts } = collectSkillContracts();
  const expectedYaml = generateYaml(contracts, existingDeps);
  const normalizedCommitted = normalizeForComparison(stripGeneratedHeader(committedContent));
  const normalizedExpected = normalizeForComparison(expectedYaml);
  const stale = normalizedCommitted !== normalizedExpected;

  return {
    skillDependencies: {
      skipped: false,
      stale,
      firstDiffLine: stale ? firstDiffLine(normalizedCommitted, normalizedExpected) : null
    },
    subroutineWarnings: collectSubroutineConformanceWarnings(root),
    singularReferenceHits: collectLiveSingularSubroutineReferences(root),
    coverageFindings
  };
}

export function toExitCode(report: ContractsReport): number {
  if (report.skillDependencies.stale) return 1;
  if (report.singularReferenceHits.length > 0) return 1;
  if (report.coverageFindings.length > 0) return 1;
  return 0;
}

export function renderCoverageFinding(finding: CoverageFinding): string {
  return ` - ${finding.path}${finding.line === null ? '' : `:${finding.line}`} [${finding.kind}] ${finding.message}`;
}

function runCli(): void {
  const report = verifyContracts();
  const exitCode = toExitCode(report);

  if (report.skillDependencies.skipped && exitCode === 0) {
    console.log('contracts: verify skipped (skill-dependencies.yaml not found)');
    process.exit(0);
  }

  if (report.skillDependencies.stale) {
    console.error('contracts: verify failed - skill-dependencies.yaml is stale');
    if (report.skillDependencies.firstDiffLine !== null) {
      console.error(`First differing normalized line: ${report.skillDependencies.firstDiffLine}`);
    }
    console.error('Run: bun run generate:deps');
  }

  if (report.singularReferenceHits.length > 0) {
    console.error('contracts: verify failed - live singular subroutine references remain');
    for (const hit of report.singularReferenceHits) {
      console.error(` - ${hit}`);
    }
  }

  if (report.coverageFindings.length > 0) {
    console.error('contracts: verify failed - phase-boundary contract coverage findings');
    for (const finding of report.coverageFindings) {
      console.error(renderCoverageFinding(finding));
    }
  }

  if (exitCode === 0) {
    for (const warning of report.subroutineWarnings) {
      process.stderr.write(`contracts: warn - ${warning}\n`);
    }
    console.log('contracts: ok');
  }

  process.exit(exitCode);
}

if (require.main === module) {
  runCli();
}
