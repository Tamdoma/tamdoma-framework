import * as path from 'path';
import { normalizeNewlines } from './frontmatter-utils';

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

export interface PhaseInfo {
  name: string;
  parallelWith: string | null;
}

export interface PhaseContractsCoverageReport {
  blueprintPath: string;
  phases: PhaseInfo[];
  phaseNames: Set<string>;
  blocking: BlockingRow[];
  advisory: AdvisoryRow[];
  noBlocking: NoBlockingRow[];
}

export type CoverageFindingKind =
  // Prevents a blueprint with no `## Phase Contracts` section, so none of its
  // phase-boundary promises are recorded or checked. Accepts the section at
  // any position among the other `##` sections.
  | 'missing-section'
  // Prevents a missing table, headers in the wrong order, or a row with the
  // wrong cell count from being skipped, which would drop that contract from
  // every later check. Accepts cell values wrapped in backticks.
  | 'malformed-row'
  // Prevents a row naming a phase the blueprint frontmatter does not declare,
  // such as a typo or a renamed phase, so the contract binds to nothing.
  // Accepts a non-phase blocks_at_target when blocks_at_kind is hook or a script kind.
  | 'unknown-phase'
  // Prevents a phase added to the frontmatter with no row in any of the three
  // tables, so its cross-phase promises are never reviewed. Accepts a phase
  // listed only in the No Blocking table with a reason.
  | 'unclassified-phase'
  // Prevents a phase listed in two different tables, which gives readers two
  // answers on whether its boundary is enforced. Accepts a phase in several
  // rows of the same table.
  | 'overclassified-phase'
  // Prevents a blocking row naming an enforcement layer outside the six
  // EnforcedBy values, which the cross-check matrix cannot verify. Accepts any
  // of the six, including framework-verify.
  | 'unknown-enforced-by'
  // Prevents a blocking row naming a block point outside the six BlocksAtKind
  // values, so nobody can tell where the run stops. Accepts any of the six.
  | 'unknown-blocks-at-kind'
  // Prevents a row claiming a layer blocks somewhere it never runs, such as
  // handoff-schema blocking at a phase. Accepts
  // deterministic-deliverable-verification at either phase or checkpoint.
  | 'enforced-by-mismatch'
  // Prevents a row citing an evidence file that was moved or deleted, so the
  // named enforcer no longer exists. Accepts the path with a leading slash.
  | 'evidence-not-on-disk'
  // Prevents evidence that exists but belongs to another layer, such as a hook
  // row citing a skill script, or a framework-verify row citing a script that
  // `framework:verify` no longer runs. Accepts a skill-gate-script under
  // integrations/<name>/commands/.
  | 'evidence-predicate-fail'
  // Prevents a handoff-schema or deterministic-deliverable-verification row
  // citing a file other than that layer's one owner, so moving the owner forces
  // every row to follow. Accepts the owner path with a leading slash.
  | 'non-canonical-canonical-evidence'
  // Prevents two blocking rows, in any blueprints, sharing a failure_code, so a
  // reported code cannot be traced to one contract. Accepts the same producer
  // and consumer pair in two blueprints under distinct codes.
  | 'duplicate-failure-code'
  // Prevents a source_artifact cell naming a path that does not exist, so the
  // producer's evidence shape cannot be found. Accepts '-' paired with '-', or a
  // handoff:<key>->...<key> token on a test-verify row.
  | 'unresolved-source-artifact'
  // Prevents a consumer_artifact cell naming a path that does not exist, so the
  // consumer's read point cannot be found. Accepts '-' paired with '-', or a
  // runtime:<name> token on a test-verify row.
  | 'unresolved-consumer-artifact'
  // Prevents a row with '-' on one side and a real artifact on the other, which
  // records only half of the boundary. Accepts '-' on both sides.
  | 'paired-artifact-mismatch'
  // Prevents a blank artifact cell from passing as a recorded boundary. Accepts
  // '-' as the explicit "no artifact" value.
  | 'empty-artifact-cell'
  // Prevents an advisory row deferring its owner to a sibling issue without
  // naming that issue, so nobody can follow the deferral up. Accepts advisory
  // rows whose reason does not mention a sibling owner, with no slug.
  | 'sibling-advisory-missing-issue-slug'
  // Prevents a sibling-owned advisory row with no stated condition for becoming
  // blocking, so it stays advisory forever. Accepts "promotion criterion:" in
  // any letter case.
  | 'sibling-advisory-missing-promotion-criterion'
  // Prevents a phase declared as having no blocking contract with an empty
  // reason. Accepts any non-blank reason.
  | 'no-blocking-row-missing-reason'
  // Prevents a parallel-with pair where a later phase can start after only one
  // sibling finished, because no paired deterministic-deliverable-verification
  // rows gate that phase on both. Accepts a barrier on any phase after both
  // siblings, not only the next one.
  | 'parallel-barrier-missing'
  // Prevents a blueprint or extension phase on a routed skill with no `route:`,
  // which inject-context refuses at dispatch, so the run halts at that phase.
  // Accepts no route on a batch skill or on a skill without a routes map.
  | 'phase-route-missing'
  // Prevents a phase `route:` that is not a key of the skill's routes map,
  // which context-build refuses at dispatch. Accepts any declared key, in a
  // blueprint or an extension.yaml manifest.
  | 'phase-route-unknown'
  // Prevents the mockup lens-client-review phase from naming a route without
  // connectors/publish, as e9e8fa5df did with site-review, so no mockup reaches
  // the client review link. Accepts route default, and pull or resolve set as a
  // handoff override.
  | 'phase-mockup-route-missing-publish';

export interface CoverageFinding {
  kind: CoverageFindingKind;
  message: string;
  path: string;
  line: number | null;
}

export interface NumberedLine {
  text: string;
  line: number;
}

export interface MarkdownTable {
  rows: string[][];
  lines: number[];
  findings: CoverageFinding[];
}

export interface ParsedPhaseContractsCoverage {
  report: PhaseContractsCoverageReport;
  findings: CoverageFinding[];
}

type PhaseContractClassification = 'blocking' | 'advisory' | 'no-blocking';

interface PhaseClassificationEntry {
  category: PhaseContractClassification;
  sourceLine: number;
}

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

const COVERAGE_ONLY_HEADERS = [
  'produced_by',
  'consumed_by'
];

export function normalizePathForReport(root: string, filePath: string): string {
  return path.relative(root, filePath).replace(/\\/g, '/');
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

export function makeCoverageFinding(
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

export function findPhaseContractsSection(lines: NumberedLine[]): NumberedLine[] | null {
  const sectionStart = lines.findIndex((line) => /^##\s+Phase Contracts\s*$/.test(line.text.trim()));
  if (sectionStart < 0) return null;
  const nextSection = lines.findIndex((line, index) => index > sectionStart && /^##\s+/.test(line.text.trim()));
  const sectionEnd = nextSection < 0 ? lines.length : nextSection;
  return lines.slice(sectionStart + 1, sectionEnd);
}

export function parseTable(
  root: string,
  filePath: string,
  section: NumberedLine[],
  heading: string,
  expectedHeaders: readonly string[]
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

interface CoverageParseSetup {
  root: string;
  phaseNames: Set<string>;
  section: NumberedLine[] | null;
  emptyReport: PhaseContractsCoverageReport;
}

function prepareCoverageParse(
  sourcePath: string,
  repoRoot: string,
  markdownBody: string,
  phases: PhaseInfo[]
): CoverageParseSetup {
  const root = path.resolve(repoRoot);
  const content = normalizeNewlines(markdownBody);
  const lines = content.split('\n').map((text, index) => ({ text, line: index + 1 }));
  const phaseNames = new Set(phases.map((phase) => phase.name));
  return {
    root,
    phaseNames,
    section: findPhaseContractsSection(lines),
    emptyReport: {
      blueprintPath: normalizePathForReport(root, sourcePath),
      phases,
      phaseNames,
      blocking: [],
      advisory: [],
      noBlocking: []
    }
  };
}

export function parsePhaseContractsCoverage(
  sourcePath: string,
  repoRoot: string,
  markdownBody: string,
  phases: PhaseInfo[]
): ParsedPhaseContractsCoverage {
  const { root, phaseNames, section, emptyReport } = prepareCoverageParse(sourcePath, repoRoot, markdownBody, phases);

  if (!section) {
    return {
      report: emptyReport,
      findings: [makeCoverageFinding(root, sourcePath, 'missing-section', 'Missing ## Phase Contracts section', null)]
    };
  }

  const blockingTable = parseTable(root, sourcePath, section, 'Blocking', BLOCKING_HEADERS);
  const advisoryTable = parseTable(root, sourcePath, section, 'Advisory', ADVISORY_HEADERS);
  const noBlockingTable = parseTable(root, sourcePath, section, 'No Blocking Cross-Phase Contract', NO_BLOCKING_HEADERS);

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
      blueprintPath: normalizePathForReport(root, sourcePath),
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

export function parseCoverageOnlyPhaseContracts(
  sourcePath: string,
  repoRoot: string,
  markdownBody: string,
  phases: PhaseInfo[]
): ParsedPhaseContractsCoverage {
  const { root, phaseNames, section, emptyReport } = prepareCoverageParse(sourcePath, repoRoot, markdownBody, phases);

  if (!section) {
    return {
      report: emptyReport,
      findings: [makeCoverageFinding(root, sourcePath, 'missing-section', 'Missing ## Phase Contracts section', null)]
    };
  }

  const coverageTable = parseTable(root, sourcePath, section, 'Coverage', COVERAGE_ONLY_HEADERS);
  const blocking = coverageTable.rows.map((row, index): BlockingRow => ({
    id: `coverage-${index + 1}`,
    produced_by: row[0],
    consumed_by: row[1],
    source_artifact: '-',
    consumer_artifact: '-',
    enforced_by: '',
    blocks_at_kind: '',
    blocks_at_target: '',
    failure_code: '',
    evidence: '',
    sourceLine: coverageTable.lines[index]
  }));

  return {
    report: {
      blueprintPath: normalizePathForReport(root, sourcePath),
      phases,
      phaseNames,
      blocking,
      advisory: [],
      noBlocking: []
    },
    findings: coverageTable.findings
  };
}

export function checkUnknownPhases(root: string, filePath: string, report: PhaseContractsCoverageReport): CoverageFinding[] {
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

export function checkUnclassifiedPhases(root: string, filePath: string, report: PhaseContractsCoverageReport): CoverageFinding[] {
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

export function runPhaseContractsCoverageChecks(root: string, filePath: string, report: PhaseContractsCoverageReport): CoverageFinding[] {
  return [
    ...checkUnknownPhases(root, filePath, report),
    ...checkUnclassifiedPhases(root, filePath, report)
  ];
}
