#!/usr/bin/env bun
/**
 * Static skill-shape scanner.
 *
 * Usage: bun .claude/hooks/scripts/scan-skill-shape.ts [--json] [--root <path>] [--tracker <path>] [--help]
 *
 * Inputs: framework skills under .claude/skills, with optional operator-supplied tracker rows via --tracker.
 * Outputs: a deterministic report of size findings, partition-shape findings, tracker orphans, and scanner errors.
 * Exit codes: 0 clean or report-only legacy shape findings; 1 blocking findings, migrated regressions, or tracker-row findings; 2 scanner contract errors.
 * Performance budget: emits elapsed_ms in JSON and warns on stderr above 1500 ms, but never fails on timing.
 *
 * Static-vs-runtime non-overlap: this script reads markdown and filesystem shape only. It does not inspect handoff
 * JSON, spawn runtime hooks, read orchestrator state, or duplicate issue 03 runtime validation.
 *
 * Stability contracts:
 * - exempt_via format is exactly: Migration Status: <status> (owner=<id>, line-budget=<N>)
 * - shape_findings is the stable report-only array for legacy static shape findings during staged rollout.
 * - scanner_errors[].kind is one of: tracker_missing, header_drift, unknown_status, line_budget_mismatch, row_width, parse
 */

import * as fs from 'fs';
import * as path from 'path';
import { extractFrontmatter, isFrontmatterError, normalizeNewlines } from '../infrastructure/frontmatter-utils';
import { isValidSkillName } from '../infrastructure/skill-registry';

type Status = 'oversized' | 'in-migration' | 'migrated' | 'intentionally-deferred' | 'exempt';
type ShapeStatus = 'ok' | 'fail' | 'skip';
type FindingKind =
  | 'size'
  | 'catalog_presence'
  | 'id_shape'
  | 'surjection'
  | 'routes_field'
  | 'singular_residue'
  | 'plural_residue'
  | 'leaf_static'
  | 'cross_skill_lane'
  | 'subroutine_input_shape';
type ScannerErrorKind =
  | 'tracker_missing'
  | 'header_drift'
  | 'unknown_status'
  | 'line_budget_mismatch'
  | 'row_width'
  | 'parse';

interface Skill {
  skill: string;
  dir: string;
  skillPath: string;
  content: string;
  lines: number;
  subroutines: Subroutine[];
  partitioned: boolean;
}

interface MarkdownFile {
  path: string;
  content: string;
}

interface Subroutine {
  id: string;
  path: string;
  relativePath: string;
  content: string;
  catalogued: boolean;
}

interface CatalogRow {
  id: string;
  line: number;
}

interface TrackerRow {
  skill: string;
  owner: string;
  status: Status;
  lineBudget: number | null;
  notes: string;
}

interface ShapeChecks {
  catalog: ShapeStatus;
  surjection: ShapeStatus;
  routes_field: ShapeStatus;
  singular_residue: ShapeStatus;
  leaf_static: ShapeStatus;
}

interface Finding {
  skill: string;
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

interface SkillReport {
  skill: string;
  lines: number;
  size: 'ok' | 'oversized';
  shape_checks: ShapeChecks;
  exempt_via: string | null;
}

interface ScanReport {
  thresholds: { fail: number };
  elapsed_ms: number;
  skills: SkillReport[];
  violations: Finding[];
  shape_findings: Finding[];
  regressions: Finding[];
  tracker_orphans: Finding[];
  scanner_errors: ScannerError[];
}

interface ScanOptions {
  root?: string;
  trackerPath?: string;
}

const HARD_THRESHOLD = 500;
const STATUS_VALUES: readonly Status[] = ['oversized', 'in-migration', 'migrated', 'intentionally-deferred', 'exempt'];
const ALLOWLIST_STATUSES: readonly Status[] = ['oversized', 'in-migration', 'intentionally-deferred', 'exempt'];
const BUDGET_REQUIRING_STATUSES: readonly Status[] = ['oversized', 'in-migration'];
const SCANNER_ERROR_KINDS: readonly ScannerErrorKind[] = [
  'tracker_missing',
  'header_drift',
  'unknown_status',
  'line_budget_mismatch',
  'row_width',
  'parse'
];
const FINDING_CLASSIFICATION: Record<FindingKind, 'blocking' | 'report-only'> = {
  size: 'blocking',
  catalog_presence: 'report-only',
  id_shape: 'report-only',
  surjection: 'report-only',
  routes_field: 'report-only',
  singular_residue: 'report-only',
  plural_residue: 'blocking',
  leaf_static: 'report-only',
  cross_skill_lane: 'blocking',
  subroutine_input_shape: 'blocking'
};
const CROSS_SKILL_DIRECTIVE_VERBS = ['Run', 'Invoke', 'Delegate', 'Dispatch', 'Spawn'] as const;
const CROSS_SKILL_LANE_SENTENCE = 'Cross to that skill through the canonical lane: draft the handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and invoke through the `Skill` tool with the handoff path as the argument.';
const CROSS_SKILL_LIST_MARKER = /^\s*(?:[-*+]|\d+[.)])[ \t]/;

function defaultRoot(): string {
  return path.resolve(__dirname, '../../..');
}

function normalizePathForReport(root: string, filePath: string): string {
  return path.relative(root, filePath).replace(/\\/g, '/');
}

function lineCount(content: string): number {
  const normalized = normalizeNewlines(content);
  if (normalized.length === 0) return 0;
  const trimmed = normalized.endsWith('\n') ? normalized.slice(0, -1) : normalized;
  if (trimmed.length === 0) return 1;
  return trimmed.split('\n').length;
}

function readText(filePath: string): string {
  return normalizeNewlines(fs.readFileSync(filePath, 'utf8'));
}

function findSkillDirs(root: string): string[] {
  const skillsRoot = path.join(root, '.claude', 'skills');
  if (!fs.existsSync(skillsRoot)) return [];
  return fs.readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => entry.name !== '_template' && entry.name !== '_shared')
    .filter((entry) => isValidSkillName(entry.name))
    .map((entry) => path.join(skillsRoot, entry.name))
    .filter((skillDir) => fs.existsSync(path.join(skillDir, 'SKILL.md')))
    .sort((a, b) => path.basename(a).localeCompare(path.basename(b)));
}

function findSubroutines(skillDir: string): Subroutine[] {
  const subroutinesDir = path.join(skillDir, 'subroutines');
  if (!fs.existsSync(subroutinesDir)) return [];

  const subroutines: Subroutine[] = [];
  for (const partition of fs.readdirSync(subroutinesDir, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
    const partitionDir = path.join(subroutinesDir, partition.name);
    if (partition.name === '_shared') {
      subroutines.push(...findSharedSubroutines(subroutinesDir, partitionDir));
    } else {
      for (const entry of fs.readdirSync(partitionDir, { withFileTypes: true })) {
        if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
        const fullPath = path.join(partitionDir, entry.name);
        const name = entry.name.replace(/\.md$/, '');
        subroutines.push({
          id: `${partition.name}/${name}`,
          path: fullPath,
          relativePath: path.join('subroutines', partition.name, entry.name).replace(/\\/g, '/'),
          content: readText(fullPath),
          catalogued: true
        });
      }
    }
  }

  return subroutines.sort((a, b) => a.id.localeCompare(b.id));
}

function findSharedSubroutines(subroutinesDir: string, currentDir: string): Subroutine[] {
  return fs.readdirSync(currentDir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) return findSharedSubroutines(subroutinesDir, fullPath);
    if (!entry.isFile() || !entry.name.endsWith('.md')) return [];

    const relativePath = path.relative(subroutinesDir, fullPath).replace(/\\/g, '/');
    return [{
      id: relativePath.replace(/\.md$/, ''),
      path: fullPath,
      relativePath: path.join('subroutines', relativePath).replace(/\\/g, '/'),
      content: readText(fullPath),
      catalogued: false
    }];
  });
}

function findMarkdownFiles(currentDir: string): MarkdownFile[] {
  return fs.readdirSync(currentDir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) return findMarkdownFiles(fullPath);
    if (!entry.isFile() || !entry.name.endsWith('.md')) return [];
    return [{ path: fullPath, content: readText(fullPath) }];
  });
}

function discoverSkills(root: string): Skill[] {
  return findSkillDirs(root).map((dir) => {
    const skillPath = path.join(dir, 'SKILL.md');
    const content = readText(skillPath);
    const subroutines = findSubroutines(dir);
    return {
      skill: path.basename(dir),
      dir,
      skillPath,
      content,
      lines: lineCount(content),
      subroutines,
      partitioned: subroutines.some((subroutine) => subroutine.catalogued)
    };
  });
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

function parseTrackerTable(trackerPath: string): { rows: TrackerRow[]; errors: ScannerError[] } {
  if (!fs.existsSync(trackerPath)) {
    return {
      rows: [],
      errors: [{ kind: 'tracker_missing', message: `Tracker file not found: ${trackerPath}`, path: trackerPath, line: null }]
    };
  }

  const lines = readText(trackerPath).split('\n');
  const headingIndex = lines.findIndex((line) => /^##\s+Migration Status\s*$/.test(line.trim()));
  if (headingIndex < 0) {
    return { rows: [], errors: [{ kind: 'parse', message: 'Missing ## Migration Status section', path: trackerPath, line: null }] };
  }

  const headerIndex = lines.findIndex((line, index) => index > headingIndex && line.trim().startsWith('|'));
  if (headerIndex < 0 || headerIndex + 1 >= lines.length || !isSeparatorRow(lines[headerIndex + 1])) {
    return { rows: [], errors: [{ kind: 'parse', message: 'Missing Migration Status markdown table', path: trackerPath, line: headingIndex + 1 }] };
  }

  const expectedHeaders = ['skill', 'owning subissue', 'status', 'line-budget', 'notes'];
  const headers = splitMarkdownRow(lines[headerIndex]).map((cell) => stripCellMarkup(cell).toLowerCase());
  if (headers.length !== expectedHeaders.length || headers.some((header, index) => header !== expectedHeaders[index])) {
    return {
      rows: [],
      errors: [{ kind: 'header_drift', message: `Expected headers: ${expectedHeaders.join(', ')}`, path: trackerPath, line: headerIndex + 1 }]
    };
  }

  const rows: TrackerRow[] = [];
  const errors: ScannerError[] = [];
  for (let index = headerIndex + 2; index < lines.length; index++) {
    const line = lines[index];
    if (line.trim() === '' || line.trim().startsWith('##')) break;
    if (!line.trim().startsWith('|')) continue;

    const cells = splitMarkdownRow(line);
    if (cells.length !== expectedHeaders.length) {
      errors.push({ kind: 'row_width', message: `Expected 5 cells, got ${cells.length}`, path: trackerPath, line: index + 1 });
      continue;
    }

    const skillCell = cells[0].trim();
    const skill = stripCellMarkup(skillCell);
    const owner = stripCellMarkup(cells[1]);
    const status = stripCellMarkup(cells[2]) as Status;
    const lineBudgetCell = stripCellMarkup(cells[3]);

    if (!/^`[a-z0-9-]+`$/.test(skillCell) || !isValidSkillName(skill)) {
      errors.push({ kind: 'parse', message: `Malformed skill cell: ${cells[0]}`, path: trackerPath, line: index + 1 });
      continue;
    }
    if (!/^(0\d|none)$/.test(owner)) {
      errors.push({ kind: 'parse', message: `Malformed owning subissue cell: ${cells[1]}`, path: trackerPath, line: index + 1 });
      continue;
    }
    if (!STATUS_VALUES.includes(status)) {
      errors.push({ kind: 'unknown_status', message: `Unknown status: ${cells[2]}`, path: trackerPath, line: index + 1 });
      continue;
    }

    const needsBudget = BUDGET_REQUIRING_STATUSES.includes(status);
    const hasIntegerBudget = /^\d+$/.test(lineBudgetCell);
    const hasEmptyBudget = lineBudgetCell === '' || lineBudgetCell === '-';
    if ((needsBudget && !hasIntegerBudget) || (!needsBudget && !hasEmptyBudget)) {
      errors.push({ kind: 'line_budget_mismatch', message: `Invalid line-budget for ${skill}`, path: trackerPath, line: index + 1 });
      continue;
    }

    rows.push({
      skill,
      owner,
      status,
      lineBudget: hasIntegerBudget ? Number(lineBudgetCell) : null,
      notes: cells[4]
    });
  }

  return { rows, errors };
}

function parseCatalogTable(skill: Skill, root: string): { rows: CatalogRow[]; findings: Finding[]; found: boolean } {
  const lines = skill.content.split('\n');
  const headingIndex = lines.findIndex((line) => /^##\s+Subroutines\s*$/.test(line.trim()));
  if (headingIndex < 0) return { rows: [], findings: [], found: false };

  const headerIndex = lines.findIndex((line, index) => index > headingIndex && line.trim().startsWith('|'));
  if (headerIndex < 0 || headerIndex + 1 >= lines.length || !isSeparatorRow(lines[headerIndex + 1])) {
    return { rows: [], findings: [], found: true };
  }

  const headers = splitMarkdownRow(lines[headerIndex]).map((cell) => stripCellMarkup(cell).toLowerCase());
  const idIndex = headers.indexOf('id');
  if (idIndex < 0) {
    return {
      rows: [],
      findings: [{
        skill: skill.skill,
        kind: 'catalog_presence',
        message: 'Subroutines table is missing an id column',
        path: normalizePathForReport(root, skill.skillPath),
        line: headerIndex + 1
      }],
      found: true
    };
  }

  const rows: CatalogRow[] = [];
  const findings: Finding[] = [];
  for (let index = headerIndex + 2; index < lines.length; index++) {
    const line = lines[index];
    if (line.trim() === '' || line.trim().startsWith('##')) break;
    if (!line.trim().startsWith('|')) continue;
    const cells = splitMarkdownRow(line);
    const id = stripCellMarkup(cells[idIndex] || '');
    if (id === '') continue;
    rows.push({ id, line: index + 1 });
    if (!/^[a-z0-9-]+\/[a-z0-9_-]+$/.test(id)) {
      findings.push({
        skill: skill.skill,
        kind: 'id_shape',
        message: `Malformed catalog id: ${id}`,
        path: normalizePathForReport(root, skill.skillPath),
        line: index + 1
      });
    }
  }

  return { rows, findings, found: true };
}

function makeFinding(skillName: string, root: string, kind: FindingKind, message: string, filePath: string, line: number | null): Finding {
  return { skill: skillName, kind, message, path: normalizePathForReport(root, filePath), line };
}

function checkSize(skill: Skill, row: TrackerRow | undefined, root: string): Finding[] {
  if (skill.lines <= HARD_THRESHOLD) return [];
  if (row && ALLOWLIST_STATUSES.includes(row.status) && row.lineBudget !== null) {
    if (skill.lines > row.lineBudget) {
      return [makeFinding(skill.skill, root, 'size', `Skill grew past line-budget ${row.lineBudget}: ${skill.lines}`, skill.skillPath, null)];
    }
    return [];
  }
  return [makeFinding(skill.skill, root, 'size', `Skill has ${skill.lines} lines, above threshold ${HARD_THRESHOLD}`, skill.skillPath, null)];
}

function checkCatalogPresence(skill: Skill, catalog: { rows: CatalogRow[]; findings: Finding[]; found: boolean }, root: string): Finding[] {
  if (!skill.partitioned) return [];
  const findings = [...catalog.findings];
  if (!catalog.found) {
    findings.push(makeFinding(skill.skill, root, 'catalog_presence', 'Partitioned skill is missing ## Subroutines catalog', skill.skillPath, null));
  } else if (catalog.rows.length === 0) {
    findings.push(makeFinding(skill.skill, root, 'catalog_presence', 'Partitioned skill has an empty ## Subroutines catalog', skill.skillPath, null));
  }
  return findings;
}

function checkIdSurjection(skill: Skill, catalogRows: CatalogRow[], root: string): Finding[] {
  if (!skill.partitioned) return [];
  const findings: Finding[] = [];
  const catalogIds = new Map(catalogRows.map((row) => [row.id, row]));
  const cataloguedSubroutines = skill.subroutines.filter((subroutine) => subroutine.catalogued);
  const diskIds = new Map(cataloguedSubroutines.map((subroutine) => [subroutine.id, subroutine]));

  for (const subroutine of cataloguedSubroutines) {
    if (!catalogIds.has(subroutine.id)) {
      findings.push(makeFinding(skill.skill, root, 'surjection', `Subroutine missing from catalog: ${subroutine.id}`, subroutine.path, 1));
    }
  }
  for (const row of catalogRows) {
    if (!diskIds.has(row.id)) {
      findings.push(makeFinding(skill.skill, root, 'surjection', `Catalog id missing on disk: ${row.id}`, skill.skillPath, row.line));
    }
  }

  return findings;
}

function checkRoutesFieldVisibility(skill: Skill, root: string): Finding[] {
  if (!skill.partitioned) return [];
  const frontmatter = extractFrontmatter(skill.content);
  if (frontmatter && !isFrontmatterError(frontmatter) && frontmatter.routes !== undefined) return [];
  return [makeFinding(skill.skill, root, 'routes_field', 'Partitioned skill does not declare a routes: frontmatter map', skill.skillPath, null)];
}

function checkSingularResidue(file: MarkdownFile, skillName: string, root: string): Finding[] {
  const findings: Finding[] = [];
  const singularHandoffField = 'handoff.' + 'subroutine';
  const singularHandoffPattern = new RegExp(`\\b${singularHandoffField}\\b(?!s)`);
  const lines = file.content.split('\n');
  let fenceTicks = '';
  let fenceLang = '';

  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    const fenceMatch = line.match(/^(\s*)(`{3,})([A-Za-z0-9_-]*)\s*$/);
    if (fenceMatch) {
      if (fenceTicks === '') {
        fenceTicks = fenceMatch[2];
        fenceLang = fenceMatch[3].toLowerCase();
      } else if (line.trim().startsWith(fenceTicks)) {
        fenceTicks = '';
        fenceLang = '';
      }
      continue;
    }

    if (singularHandoffPattern.test(line)) {
      findings.push(makeFinding(skillName, root, 'singular_residue', `Found singular ${singularHandoffField} field syntax`, file.path, index + 1));
    }
    if (fenceTicks !== '' && /^(yaml|yml|json)$/.test(fenceLang) && /^\s*["']?subroutine["']?\s*:/.test(line)) {
      findings.push(makeFinding(skillName, root, 'singular_residue', 'Found singular subroutine key in YAML/JSON fence', file.path, index + 1));
    }
  }

  return findings;
}

function checkPluralResidue(file: MarkdownFile, skillName: string, root: string): Finding[] {
  const findings: Finding[] = [];
  const pluralHandoffField = 'handoff.' + 'subroutines';
  const pluralHandoffPattern = new RegExp(`\\b${pluralHandoffField}\\b`);
  const lines = file.content.split('\n');

  for (let index = 0; index < lines.length; index++) {
    if (pluralHandoffPattern.test(lines[index])) {
      findings.push(makeFinding(skillName, root, 'plural_residue', `Found plural ${pluralHandoffField} field syntax`, file.path, index + 1));
    }
  }

  const frontmatter = extractFrontmatter(file.content);
  if (frontmatter !== null && !isFrontmatterError(frontmatter)) {
    const inputs = frontmatter.inputs;
    const entries: unknown[] = Array.isArray(inputs)
      ? inputs
      : typeof inputs === 'object' && inputs !== null
        ? Object.values(inputs as Record<string, unknown>).filter(Array.isArray).flat()
        : [];
    if (entries.some((entry) => typeof entry === 'object' && entry !== null && (entry as Record<string, unknown>).key === 'subroutines')) {
      findings.push(makeFinding(skillName, root, 'plural_residue', 'Found plural subroutines key in frontmatter inputs', file.path, null));
    }
  }

  return findings;
}

function checkLeafStatic(skill: Skill, root: string): Finding[] {
  const findings: Finding[] = [];
  for (const subroutine of skill.subroutines) {
    const lines = subroutine.content.split('\n');
    let previousLine = '';
    for (let index = 0; index < lines.length; index++) {
      const line = lines[index];
      if (line.includes('Agent(')) {
        findings.push(makeFinding(skill.skill, root, 'leaf_static', `Leaf subroutine contains Agent(: ${subroutine.id}`, subroutine.path, index + 1));
      }
      if (line.includes('Agent(')) {
        findings.push(makeFinding(skill.skill, root, 'leaf_static', `Leaf subroutine contains Agent(: ${subroutine.id}`, subroutine.path, index + 1));
      }
      if (/^\s*subroutines\s*:\s*$/.test(previousLine) && /^\s*-\s+/.test(line)) {
        findings.push(makeFinding(skill.skill, root, 'leaf_static', `Leaf subroutine declares its own subroutines array: ${subroutine.id}`, subroutine.path, index));
      }
      previousLine = line;
    }
  }
  return findings;
}

function fencedLineIndices(lines: readonly string[]): ReadonlySet<number> {
  const fenced = new Set<number>();
  let fenceMarker = '';
  for (let index = 0; index < lines.length; index++) {
    const fenceMatch = lines[index].match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      fenceMarker = fenceMarker === '' ? fenceMatch[1] : lines[index].trim().startsWith(fenceMarker) ? '' : fenceMarker;
      fenced.add(index);
      continue;
    }
    if (fenceMarker !== '') fenced.add(index);
  }
  return fenced;
}

function blockEndIndex(lines: readonly string[], from: number): number {
  let end = from;
  while (end + 1 < lines.length && lines[end + 1].trim() !== '') end++;
  return end;
}

function crossSkillAdjacentText(lines: readonly string[], index: number): string {
  const trimmed = lines[index].trim();
  if (CROSS_SKILL_LIST_MARKER.test(trimmed)) {
    let end = index;
    while (end + 1 < lines.length) {
      const next = lines[end + 1];
      if (next.trim() === '' || CROSS_SKILL_LIST_MARKER.test(next) || !/^\s+/.test(next)) break;
      end++;
    }
    return lines.slice(index, end + 1).join('\n');
  }
  if (trimmed.startsWith('|')) return lines[index];

  const blockEnd = blockEndIndex(lines, index);
  let next = blockEnd + 1;
  while (next < lines.length && lines[next].trim() === '') next++;
  const following = next < lines.length ? lines.slice(next, blockEndIndex(lines, next) + 1) : [];
  return [...lines.slice(index, blockEnd + 1), ...following].join('\n');
}

function checkCrossSkillLane(skill: Skill, skillNames: ReadonlySet<string>, root: string): Finding[] {
  const findings: Finding[] = [];
  const lines = skill.content.split('\n');
  const fenced = fencedLineIndices(lines);
  const directivePattern = new RegExp(`\\b(?:${CROSS_SKILL_DIRECTIVE_VERBS.join('|')})\\s+\\\`([^\\\`]+)\\\``, 'g');

  for (let index = 0; index < lines.length; index++) {
    if (fenced.has(index)) continue;

    const directives = [...lines[index].matchAll(directivePattern)].filter((match) => skillNames.has(match[1]));
    if (directives.length === 0) continue;

    const isTableRow = lines[index].trim().startsWith('|');
    const adjacentText = crossSkillAdjacentText(lines, index);

    for (const directive of directives) {
      const start = directive.index ?? 0;
      const searchFrom = start + directive[0].length;
      const following = [...adjacentText.slice(searchFrom).matchAll(directivePattern)].find((match) => skillNames.has(match[1]));
      const nextDirective = following === undefined ? adjacentText.length : searchFrom + (following.index ?? 0);
      const cellOffset = isTableRow ? adjacentText.slice(start).search(/(?<!\\)\|/) : -1;
      const end = cellOffset === -1 ? nextDirective : Math.min(nextDirective, start + cellOffset);
      if (!adjacentText.slice(start, end).includes(CROSS_SKILL_LANE_SENTENCE)) {
        findings.push(makeFinding(skill.skill, root, 'cross_skill_lane', `Cross-skill directive must include exactly: ${CROSS_SKILL_LANE_SENTENCE}`, skill.skillPath, index + 1));
      }
    }
  }

  return findings;
}

function checkSubroutineInputShape(skill: Skill, root: string): Finding[] {
  const findings: Finding[] = [];
  for (const subroutine of skill.subroutines) {
    const frontmatter = extractFrontmatter(subroutine.content);
    if (!frontmatter || isFrontmatterError(frontmatter)) continue;
    const inputs = frontmatter.inputs;
    if (inputs === null || typeof inputs !== 'object' || Array.isArray(inputs)) continue;
    const manifest = inputs as Record<string, unknown>;
    const sections: { label: string; entries: unknown }[] = [
      { label: 'required', entries: manifest.required },
      { label: 'optional', entries: manifest.optional }
    ];
    if (Array.isArray(manifest.variants)) {
      manifest.variants.forEach((variant, variantIndex) => {
        if (variant === null || typeof variant !== 'object' || Array.isArray(variant)) return;
        const record = variant as Record<string, unknown>;
        sections.push({ label: `variants[${variantIndex}].required`, entries: record.required });
        sections.push({ label: `variants[${variantIndex}].optional`, entries: record.optional });
      });
    }
    for (const section of sections) {
      if (!Array.isArray(section.entries)) continue;
      section.entries.forEach((entry, entryIndex) => {
        const location = `inputs.${section.label}[${entryIndex}]`;
        if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
          findings.push(makeFinding(skill.skill, root, 'subroutine_input_shape', `Malformed subroutine input entry at ${location}`, subroutine.path, null));
          return;
        }
        const record = entry as Record<string, unknown>;
        for (const field of ['key', 'type', 'description'] as const) {
          const value = record[field];
          if (typeof value !== 'string' || value.trim() === '') {
            findings.push(makeFinding(skill.skill, root, 'subroutine_input_shape', `Subroutine input entry at ${location} is missing ${field}`, subroutine.path, null));
          }
        }
      });
    }
  }
  return findings;
}

function shapeChecksFromFindings(skill: Skill, findings: Finding[]): ShapeChecks {
  const has = (kind: FindingKind): boolean => findings.some((finding) => finding.kind === kind);
  const status = (failed: boolean): ShapeStatus => failed ? 'fail' : 'ok';
  return {
    catalog: skill.partitioned ? status(has('catalog_presence') || has('id_shape')) : 'skip',
    surjection: skill.partitioned ? status(has('surjection')) : 'skip',
    routes_field: skill.partitioned ? status(has('routes_field')) : 'skip',
    singular_residue: status(has('singular_residue')),
    leaf_static: skill.partitioned ? status(has('leaf_static')) : 'skip'
  };
}

function isShapeFinding(finding: Finding): boolean {
  return FINDING_CLASSIFICATION[finding.kind] === 'report-only';
}

function classifyFindings(findings: Finding[], row: TrackerRow | undefined): { violations: Finding[]; shapeFindings: Finding[]; regressions: Finding[] } {
  if (row?.status === 'migrated') return { violations: [], shapeFindings: [], regressions: findings };
  return {
    violations: findings.filter((finding) => !isShapeFinding(finding)),
    shapeFindings: findings.filter(isShapeFinding),
    regressions: []
  };
}

function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => (
    a.skill.localeCompare(b.skill)
    || a.kind.localeCompare(b.kind)
    || a.path.localeCompare(b.path)
    || (a.line ?? 0) - (b.line ?? 0)
    || a.message.localeCompare(b.message)
  ));
}

function formatExemptVia(row: TrackerRow | undefined): string | null {
  if (!row || !ALLOWLIST_STATUSES.includes(row.status) || row.lineBudget === null) return null;
  return `Migration Status: ${row.status} (owner=${row.owner}, line-budget=${row.lineBudget})`;
}

export function scanRepo(options: ScanOptions = {}): ScanReport {
  const start = Date.now();
  const root = path.resolve(options.root || defaultRoot());
  const trackerPath = options.trackerPath ? path.resolve(options.trackerPath) : undefined;
  const { rows: trackerRows, errors: scanner_errors } = trackerPath
    ? parseTrackerTable(trackerPath)
    : { rows: [], errors: [] as ScannerError[] };
  const trackerBySkill = new Map(trackerRows.map((row) => [row.skill, row]));
  const skills = discoverSkills(root);
  const skillNames = new Set(skills.map((skill) => skill.skill));
  const violations: Finding[] = [];
  const shape_findings: Finding[] = [];
  const regressions: Finding[] = [];
  const skillReports: SkillReport[] = [];

  const skillsRoot = path.join(root, '.claude', 'skills');
  const residueFindingsByOwner = new Map<string, Finding[]>();
  if (fs.existsSync(skillsRoot)) {
    for (const file of findMarkdownFiles(skillsRoot)) {
      const owner = path.relative(skillsRoot, file.path).split(path.sep)[0];
      const findings = [
        ...checkSingularResidue(file, owner, root),
        ...checkPluralResidue(file, owner, root)
      ];
      if (findings.length > 0) {
        residueFindingsByOwner.set(owner, [...(residueFindingsByOwner.get(owner) ?? []), ...findings]);
      }
    }
  }

  for (const skill of skills) {
    const trackerRow = trackerBySkill.get(skill.skill);
    const catalog = parseCatalogTable(skill, root);
    const findings = [
      ...checkSize(skill, trackerRow, root),
      ...checkCatalogPresence(skill, catalog, root),
      ...checkIdSurjection(skill, catalog.rows, root),
      ...checkRoutesFieldVisibility(skill, root),
      ...(residueFindingsByOwner.get(skill.skill) ?? []),
      ...checkLeafStatic(skill, root),
      ...checkCrossSkillLane(skill, skillNames, root),
      ...checkSubroutineInputShape(skill, root)
    ];
    const classified = classifyFindings(findings, trackerRow);
    violations.push(...classified.violations);
    shape_findings.push(...classified.shapeFindings);
    regressions.push(...classified.regressions);
    skillReports.push({
      skill: skill.skill,
      lines: skill.lines,
      size: skill.lines > HARD_THRESHOLD ? 'oversized' : 'ok',
      shape_checks: shapeChecksFromFindings(skill, findings),
      exempt_via: formatExemptVia(trackerRow)
    });
  }

  for (const [owner, findings] of residueFindingsByOwner) {
    if (skillNames.has(owner)) continue;
    const classified = classifyFindings(findings, undefined);
    violations.push(...classified.violations);
    shape_findings.push(...classified.shapeFindings);
  }

  const tracker_orphans = trackerPath === undefined
    ? []
    : trackerRows
      .filter((row) => !skillNames.has(row.skill))
      .map((row) => ({
        skill: row.skill,
        kind: 'size' as FindingKind,
        message: `Tracker row does not resolve to a skill directory: ${row.skill}`,
        path: normalizePathForReport(root, trackerPath),
        line: null
      }));

  return {
    thresholds: { fail: HARD_THRESHOLD },
    elapsed_ms: Date.now() - start,
    skills: skillReports.sort((a, b) => a.skill.localeCompare(b.skill)),
    violations: sortFindings(violations),
    shape_findings: sortFindings(shape_findings),
    regressions: sortFindings(regressions),
    tracker_orphans: sortFindings(tracker_orphans),
    scanner_errors: scanner_errors.sort((a, b) => (
      a.kind.localeCompare(b.kind)
      || a.path.localeCompare(b.path)
      || (a.line ?? 0) - (b.line ?? 0)
      || a.message.localeCompare(b.message)
    ))
  };
}

export function toExitCode(report: ScanReport): number {
  if (report.scanner_errors.length > 0) return 2;
  if (report.violations.length > 0 || report.regressions.length > 0 || report.tracker_orphans.length > 0) return 1;
  return 0;
}

export function renderJsonReport(report: ScanReport): string {
  return `${JSON.stringify({
    thresholds: { fail: report.thresholds.fail },
    elapsed_ms: report.elapsed_ms,
    skills: report.skills.map((skill) => ({
      skill: skill.skill,
      lines: skill.lines,
      size: skill.size,
      shape_checks: {
        catalog: skill.shape_checks.catalog,
        surjection: skill.shape_checks.surjection,
        routes_field: skill.shape_checks.routes_field,
        singular_residue: skill.shape_checks.singular_residue,
        leaf_static: skill.shape_checks.leaf_static
      },
      exempt_via: skill.exempt_via
    })),
    violations: report.violations,
    shape_findings: report.shape_findings,
    regressions: report.regressions,
    tracker_orphans: report.tracker_orphans,
    scanner_errors: report.scanner_errors
  }, null, 2)}\n`;
}

export function renderHumanReport(report: ScanReport): string {
  const lines: string[] = [];
  const findingBySkill = new Map<string, Finding[]>();
  for (const finding of [...report.violations, ...report.shape_findings, ...report.regressions]) {
    findingBySkill.set(finding.skill, [...(findingBySkill.get(finding.skill) ?? []), finding]);
  }

  for (const skill of report.skills) {
    const findings = findingBySkill.get(skill.skill) ?? [];
    if (findings.length === 0 && skill.exempt_via) {
      const match = skill.exempt_via.match(/^Migration Status: ([^ ]+) \(owner=([^,]+), line-budget=(\d+)\)$/);
      lines.push(`${skill.skill}: EXEMPT (tracker: ${match?.[1] ?? 'unknown'}, owner=${match?.[2] ?? 'unknown'}, line-budget=${match?.[3] ?? 'unknown'})`);
    } else if (findings.length === 0) {
      lines.push(`${skill.skill}: COMPLIANT`);
    } else {
      const marker = report.regressions.some((finding) => finding.skill === skill.skill)
        ? 'REGR'
        : report.violations.some((finding) => finding.skill === skill.skill)
          ? 'FAIL'
          : 'INFO';
      lines.push(`${skill.skill}: ${marker} ${findings.map((finding) => `${finding.kind}: ${finding.message}`).join('; ')}`);
    }
  }

  const reportedSkills = new Set(report.skills.map((skill) => skill.skill));
  for (const finding of report.violations) {
    if (!reportedSkills.has(finding.skill)) {
      lines.push(`${finding.skill}: FAIL ${finding.kind}: ${finding.message}`);
    }
  }
  for (const finding of report.shape_findings) {
    if (!reportedSkills.has(finding.skill)) {
      lines.push(`${finding.skill}: INFO ${finding.kind}: ${finding.message}`);
    }
  }

  for (const orphan of report.tracker_orphans) {
    lines.push(`${orphan.skill}: FAIL ${orphan.message}`);
  }

  const compliant = report.skills.filter((skill) => !findingBySkill.has(skill.skill) && !skill.exempt_via).length;
  const exempt = report.skills.filter((skill) => !findingBySkill.has(skill.skill) && skill.exempt_via).length;
  lines.push(`Summary: compliant=${compliant} exempt=${exempt} failures=${report.violations.length} shape_findings=${report.shape_findings.length} regressions=${report.regressions.length} orphans=${report.tracker_orphans.length}`);
  return `${lines.join('\n')}\n`;
}

function helpText(): string {
  return [
    'skills:scan validates static framework skill shape.',
    '',
    'Usage: bun .claude/hooks/scripts/scan-skill-shape.ts [--json] [--root <path>] [--tracker <path>] [--help]',
    '',
    'Exit codes:',
    '  0  clean, including report-only legacy shape findings',
    '  1  skill violations, migrated regressions, or tracker orphan rows',
    '  2  scanner contract errors such as header drift or invalid line-budget cells',
    '',
    'Human markers:',
    '  COMPLIANT',
    '  EXEMPT (tracker: <status>, owner=<id>, line-budget=<N>)',
    '  INFO <legacy shape finding>',
    '  FAIL <reason>',
    '  REGR <reason>',
    '',
    'Stability contracts:',
    '  exempt_via: Migration Status: <status> (owner=<id>, line-budget=<N>)',
    `  scanner_errors[].kind: ${SCANNER_ERROR_KINDS.join(', ')}`,
    '',
    'No default config file is required; --tracker <path> is the operator-supplied exception input.',
    'Use status oversized or in-migration with an integer line-budget to suspend only the existing size overage.',
    '--root and --tracker are test/debug flags; normal operators should run bun run skills:scan.'
  ].join('\n');
}

function parseArgs(args: string[]): { json: boolean; root?: string; trackerPath?: string; help: boolean } {
  const parsed: { json: boolean; root?: string; trackerPath?: string; help: boolean } = { json: false, help: false };
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === '--json') parsed.json = true;
    else if (arg === '--help') parsed.help = true;
    else if (arg === '--root') parsed.root = args[++index];
    else if (arg === '--tracker') parsed.trackerPath = args[++index];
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

  const report = scanRepo({ root: args.root, trackerPath: args.trackerPath });
  process.stdout.write(args.json ? renderJsonReport(report) : renderHumanReport(report));
  if (report.elapsed_ms > 1500) {
    console.error(`skills:scan warning: elapsed_ms=${report.elapsed_ms}`);
  }
  const exitCode = toExitCode(report);
  if (exitCode === 2) {
    for (const error of report.scanner_errors) {
      console.error(`${error.kind}: ${error.message} (${error.path}${error.line === null ? '' : `:${error.line}`})`);
    }
  }
  process.exit(exitCode);
}
