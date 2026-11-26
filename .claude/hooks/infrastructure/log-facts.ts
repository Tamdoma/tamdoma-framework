/**
 * LOG FACTS READER
 *
 * One shared reader for the log facts contract. Agent logs carry facts in
 * frontmatter; script-written logs carry them in a sidecar file beside the
 * log (the resolved log path plus '.facts.yaml') and the log itself is free
 * prose. This module owns the schema constants, the parser, the disk wrapper,
 * the sidecar path derivation, the dispatch-context resolver, the old-format
 * conversion boundary, and the contract text renderer. No other module may
 * parse Coverage: lines or Summary regions.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { batchParentFromContent, extractFrontmatter, isFrontmatterError, removeFrontmatter } from './frontmatter-utils';
import { resolveHandoffRouteEntries } from './handoff-route';
import { parseHandoffFile } from './handoff';
import { readHookState } from './hook-state';
import { normalizeRepoRelative, resolveInClaude, resolveRepoPathField } from './paths';
import type { Frontmatter, ParsedHandoff } from '../types';

export const FACT_KEY_COVERAGE = 'coverage';
export const FACT_KEY_UNITS = 'units';
export const FACT_KEY_INVENTORY = 'inventory';
export const FACT_KEY_LOCAL_PLANS = 'local_plans';
export const FACT_KEY_RESULT = 'result';
export const FACT_KEY_SKILL = 'skill';
export const FACT_KEY_HALT = 'halt';

const FACT_KEY_HANDOFF_ID = 'handoff_id';

const FACT_TRIGGER_KEYS: readonly string[] = [FACT_KEY_COVERAGE, FACT_KEY_UNITS, FACT_KEY_LOCAL_PLANS];
const OUTCOME_VALUES = ['DONE', 'PARTIAL', 'FAILED'] as const;
const UNIT_RESULT_VALUES = ['done', 'failed', 'not_run'] as const;
const STATUS_TO_OUTCOME: Readonly<Record<string, string>> = {
  success: 'DONE',
  partial: 'PARTIAL',
  failed: 'FAILED'
};

type Outcome = (typeof OUTCOME_VALUES)[number];
type UnitResult = (typeof UNIT_RESULT_VALUES)[number];

export class UnresolvedLogFacts extends Error {
  name = 'UnresolvedLogFacts';
  fact: string;
  repair: string;

  constructor(fact: string, repair: string) {
    super('log-facts-unresolved: ' + repair);
    this.fact = fact;
    this.repair = repair;
  }
}

export interface LogFactsContext {
  skill: string;
  route: string | null;
  entries: string[];
  unit_ids: string[];
  handoff_id?: string;
}

export interface LogFactsUnit {
  unit_id: string;
  result: UnitResult;
  outputs: string[];
  findings: string[];
}

export type LogCoverage =
  | { kind: 'complete' }
  | { kind: 'residue'; obligations: string[] };

export interface LogFacts {
  skill: string;
  outcome: Outcome;
  coverage: LogCoverage;
  units: LogFactsUnit[];
  inventory: string[];
  local_plans: string[];
  halt?: string;
}

function parseHaltFact(value: unknown): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== 'string' || value.trim() === '') {
    unresolved('halt', 'must be a non-empty string naming the halt code');
  }
  return value.trim();
}

function unresolved(fact: string, repair: string): never {
  throw new UnresolvedLogFacts(fact, fact + ' ' + repair);
}

function parseOutcomeField(value: unknown): Outcome {
  if (typeof value !== 'string' || value.trim() === '') {
    unresolved('result', 'is missing; set result to one of ' + OUTCOME_VALUES.join('|'));
  }
  const normalized = value.trim().toUpperCase();
  if (!OUTCOME_VALUES.includes(normalized as Outcome)) {
    unresolved('result', 'has value "' + value + '"; allowed: ' + OUTCOME_VALUES.join('|'));
  }
  return normalized as Outcome;
}

function stringList(value: unknown, fact: string): string[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string')) {
    unresolved(fact, 'must be a YAML list of strings');
  }
  return value as string[];
}

function parseCoverageFact(value: unknown): LogCoverage {
  if (value === undefined || value === null || value === '') {
    unresolved('coverage', 'is missing; set coverage to "complete" or "residue: [<obligation>, ...]"');
  }
  if (value === 'complete') {
    return { kind: 'complete' };
  }
  if (typeof value === 'object' && !Array.isArray(value) && 'residue' in (value as Record<string, unknown>)) {
    const obligations = (value as Record<string, unknown>).residue;
    if (!Array.isArray(obligations) || obligations.length === 0
      || obligations.some((item) => typeof item !== 'string' || item.trim() === '')) {
      unresolved('coverage', 'residue must name each obligation as a non-empty list of strings');
    }
    return { kind: 'residue', obligations: obligations as string[] };
  }
  unresolved('coverage', 'has invalid form; use coverage: complete or coverage: { residue: [obligations] }');
}

function parseUnitsFact(value: unknown): LogFactsUnit[] {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    unresolved('units', 'must be a YAML list of { unit_id, result, outputs?, findings? }');
  }
  return value.map((entry) => {
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) {
      unresolved('units', 'entries must be mappings { unit_id, result, outputs?, findings? }');
    }
    const record = entry as Record<string, unknown>;
    const unitId = record.unit_id;
    if (typeof unitId !== 'string' || unitId.trim() === '') {
      unresolved('units[].unit_id', 'is missing; every unit entry needs a unit_id string');
    }
    const result = record.result;
    if (typeof result !== 'string' || !UNIT_RESULT_VALUES.includes(result as UnitResult)) {
      unresolved('units[].result', 'for unit ' + unitId + ' has value ' + JSON.stringify(result) + '; allowed: ' + UNIT_RESULT_VALUES.join('|'));
    }
    return {
      unit_id: unitId,
      result: result as UnitResult,
      outputs: stringList(record.outputs, 'units[].outputs (unit ' + unitId + ')'),
      findings: stringList(record.findings, 'units[].findings (unit ' + unitId + ')')
    };
  });
}

function checkContradictions(fm: Frontmatter, facts: LogFacts): void {
  // status (legacy) mirrors result when both are present.
  const status = typeof fm.status === 'string' ? fm.status.trim().toLowerCase() : null;
  const statusOutcome = status === null ? null : (STATUS_TO_OUTCOME[status] ?? null);
  if (statusOutcome !== null && statusOutcome !== facts.outcome) {
    unresolved('result', 'is ' + facts.outcome + ' but status is ' + status + '; status and result must agree (success=DONE, partial=PARTIAL, failed=FAILED)');
  }
  if (facts.coverage.kind === 'complete' && facts.outcome === 'PARTIAL') {
    unresolved('coverage', 'is complete but result is PARTIAL; a completed route cannot report a partial outcome');
  }
  if (facts.coverage.kind === 'residue' && facts.outcome !== 'PARTIAL') {
    unresolved('coverage', 'is residue but result is ' + facts.outcome + '; residue requires result: PARTIAL');
  }
  if (facts.halt !== undefined && facts.outcome !== 'FAILED') {
    unresolved('halt', 'is present but result is ' + facts.outcome + '; a halt fact requires result: FAILED');
  }
}

function subroutineFileExists(skillName: string, subroutineId: string): boolean {
  const flat = resolveInClaude('skills', skillName, 'subroutines', subroutineId + '.md');
  if (fs.existsSync(flat)) {
    return true;
  }
  return fs.existsSync(resolveInClaude('skills', skillName, 'subroutines', subroutineId, 'SKILL.md'));
}

function batchParentSkill(skillName: string): string | null {
  const skillFile = resolveInClaude('skills', skillName, 'SKILL.md');
  return fs.existsSync(skillFile) ? batchParentFromContent(fs.readFileSync(skillFile, 'utf8')) : null;
}

function checkContext(facts: LogFacts, context: LogFactsContext): void {
  if (facts.skill !== context.skill) {
    unresolved('skill', 'is "' + facts.skill + '" but the dispatched skill is "' + context.skill + '"; set skill to the dispatched skill name');
  }

  const declared = new Set(context.unit_ids);
  const logged = new Set(facts.units.map((unit) => unit.unit_id));
  const missing = [...declared].filter((id) => !logged.has(id));
  const extra = [...logged].filter((id) => !declared.has(id));
  if (missing.length > 0 || extra.length > 0) {
    const parts: string[] = [];
    if (missing.length > 0) {
      parts.push('missing unit ids: ' + missing.join(', '));
    }
    if (extra.length > 0) {
      parts.push('extra unit ids: ' + extra.join(', '));
    }
    unresolved('units', 'must list exactly the dispatched unit ids; ' + parts.join('; '));
  }

  // A batch worker may use its batch.parent skill's injected subroutines.
  const parent = batchParentSkill(context.skill);
  const planSkills = parent === null ? [context.skill] : [context.skill, parent];
  const missingPlans = facts.local_plans.filter((id) => !planSkills.some((skill) => subroutineFileExists(skill, id)));
  if (missingPlans.length > 0) {
    unresolved('local_plans', 'lists subroutine ids with no file: ' + missingPlans.join(', ') + '; expected ' + planSkills.map((skill) => '.claude/skills/' + skill + '/subroutines/<id>.md or <id>/SKILL.md').join(' or '));
  }
}

const SUMMARY_HEADING_PATTERN = /^## Summary[ \t]*$/m;
const NEXT_HEADING_PATTERN = /^## /m;
const COVERAGE_VALUE_PATTERN = /^Coverage:\s*(.*)$/;
const ROUTE_LINE_PATTERN = /^Route:\s*(.+)$/m;
const LOCAL_PLAN_PREFIX = 'local-plan:';
const WRITTEN_UNIT_PATTERN = /^[ \t]*-\s*Written units:\s*(\S+)\s*->\s*(\S+)\s*$/;
const FAILED_UNIT_PATTERN = /^[ \t]*-\s*Failed:\s*([A-Za-z0-9_-]+):\s*(.+?)\s*$/;

function summaryRegionLines(body: string): string[] | null {
  const heading = SUMMARY_HEADING_PATTERN.exec(body);
  if (!heading) {
    return null;
  }
  const rest = body.slice(heading.index + heading[0].length);
  const nextIndex = rest.search(NEXT_HEADING_PATTERN);
  const region = nextIndex === -1 ? rest : rest.slice(0, nextIndex);
  return region.split('\n');
}

/**
 * Convert an old-format log (frontmatter status/result + '## Summary' region
 * ending in a Coverage: line) into facts. Returns null when the body does not
 * carry the old shape. Fact-level defects still throw UnresolvedLogFacts; the
 * new-format contradiction rules do not apply to converted facts because the
 * old contract allowed result: FAILED with Coverage: complete.
 */
function convertOldFormatLog(body: string, fm: Frontmatter, context: LogFactsContext | null): LogFacts | null {
  if (typeof fm.result !== 'string' && typeof fm.status !== 'string') {
    return null;
  }
  const lines = summaryRegionLines(body);
  if (lines === null) {
    return null;
  }
  const coverageLines = lines.filter((line) => COVERAGE_VALUE_PATTERN.test(line));
  const lastNonEmpty = [...lines].reverse().find((line) => line.trim() !== '');
  if (coverageLines.length !== 1 || lastNonEmpty === undefined || !COVERAGE_VALUE_PATTERN.test(lastNonEmpty)) {
    return null;
  }
  const coverageValue = COVERAGE_VALUE_PATTERN.exec(coverageLines[0])![1].trim();
  let coverage: LogCoverage;
  if (coverageValue === 'complete') {
    coverage = { kind: 'complete' };
  } else if (coverageValue.startsWith('residue:')) {
    const obligations = coverageValue.slice('residue:'.length).split(';').map((item) => item.trim()).filter((item) => item !== '');
    if (obligations.length === 0) {
      return null;
    }
    coverage = { kind: 'residue', obligations };
  } else {
    return null;
  }

  let outcome: Outcome | null = null;
  if (typeof fm.result === 'string' && fm.result.trim() !== '') {
    const normalized = fm.result.trim().toUpperCase();
    outcome = OUTCOME_VALUES.includes(normalized as Outcome) ? (normalized as Outcome) : null;
    if (outcome === null) {
      unresolved('result', 'has value "' + fm.result + '"; allowed: ' + OUTCOME_VALUES.join('|'));
    }
  } else if (typeof fm.status === 'string') {
    const status = fm.status.trim().toLowerCase();
    outcome = status === 'success' ? 'DONE' : status === 'partial' ? 'PARTIAL' : status === 'failed' ? 'FAILED' : null;
  }
  if (outcome === null) {
    unresolved('result', 'is missing; set result to one of ' + OUTCOME_VALUES.join('|'));
  }

  if (typeof fm.skill !== 'string' || fm.skill.trim() === '') {
    unresolved('skill', 'is missing; set skill to the skill name');
  }

  const routeLine = ROUTE_LINE_PATTERN.exec(body);
  const localPlans = routeLine && routeLine[1].trim().startsWith(LOCAL_PLAN_PREFIX)
    ? routeLine[1].trim().slice(LOCAL_PLAN_PREFIX.length).split(',').map((id) => id.trim()).filter((id) => id !== '')
    : [];

  const units: LogFactsUnit[] = [];
  if (context !== null && context.unit_ids.length > 0) {
    const written = new Map<string, string>();
    const failed = new Map<string, string>();
    for (const line of body.split('\n')) {
      const writtenMatch = WRITTEN_UNIT_PATTERN.exec(line);
      if (writtenMatch) {
        written.set(writtenMatch[1], writtenMatch[2]);
        continue;
      }
      const failedMatch = FAILED_UNIT_PATTERN.exec(line);
      if (failedMatch) {
        failed.set(failedMatch[1], failedMatch[2]);
      }
    }
    for (const unitId of context.unit_ids) {
      if (written.has(unitId)) {
        units.push({ unit_id: unitId, result: 'done', outputs: [written.get(unitId)!], findings: [] });
      } else if (failed.has(unitId)) {
        units.push({ unit_id: unitId, result: 'failed', outputs: [], findings: [failed.get(unitId)!] });
      } else {
        units.push({ unit_id: unitId, result: 'not_run', outputs: [], findings: [] });
      }
    }
  }

  return {
    skill: fm.skill as string,
    outcome,
    coverage,
    units,
    inventory: [],
    local_plans: localPlans
  };
}

const JSON_DONE_STATUSES: ReadonlySet<string> = new Set(['completed', 'success', 'post-audit-ok', 'pass']);
const JSON_FAILED_STATUSES: ReadonlySet<string> = new Set(['failed', 'fail', 'halt', 'halted', 'error']);

/**
 * Convert a script-lane JSON status log ({ "status": "completed" | ... }) into
 * facts. Script logs predate the facts contract and carry no frontmatter; the
 * whole check ran, so coverage is complete and only the outcome is recorded.
 * Returns null when the content is not a JSON object with a usable status or
 * verdict field. A JSON log carries no skill name, so any non-null context
 * check will reject it on the skill mismatch.
 */
function convertJsonLog(content: string, context: LogFactsContext | null): LogFacts | null {
  void context;
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return null;
  }
  const record = parsed as Record<string, unknown>;
  const statusValue = typeof record.status === 'string' ? record.status.trim().toLowerCase() : null;
  const verdictValue = typeof record.verdict === 'string' ? record.verdict.trim().toLowerCase() : null;
  const signal = statusValue ?? verdictValue;
  if (signal === null) {
    return null;
  }
  let outcome: Outcome;
  let coverage: LogCoverage;
  if (JSON_DONE_STATUSES.has(signal)) {
    outcome = 'DONE';
    coverage = { kind: 'complete' };
  } else if (JSON_FAILED_STATUSES.has(signal)) {
    outcome = 'FAILED';
    coverage = { kind: 'complete' };
  } else if (signal === 'partial') {
    outcome = 'PARTIAL';
    coverage = { kind: 'residue', obligations: ['status partial (converted from JSON log)'] };
  } else {
    return null;
  }
  return { skill: '', outcome, coverage, units: [], inventory: [], local_plans: [] };
}

/**
 * Validate one facts mapping (frontmatter-shaped keys) through the one schema:
 * fact parsing, contradiction rules, and the dispatch-context checks. Both the
 * frontmatter path and the sidecar path resolve facts through this helper, so
 * a fact defect names the same fact and repair in either home.
 */
function validateFactsMapping(mapping: Frontmatter, context: LogFactsContext | null): LogFacts {
  const skill = mapping[FACT_KEY_SKILL];
  if (typeof skill !== 'string' || skill.trim() === '') {
    unresolved('skill', 'is missing; set skill to the skill name');
  }
  const facts: LogFacts = {
    skill,
    outcome: parseOutcomeField(mapping[FACT_KEY_RESULT]),
    coverage: parseCoverageFact(mapping[FACT_KEY_COVERAGE]),
    units: parseUnitsFact(mapping[FACT_KEY_UNITS]),
    inventory: stringList(mapping[FACT_KEY_INVENTORY], FACT_KEY_INVENTORY),
    local_plans: stringList(mapping[FACT_KEY_LOCAL_PLANS], FACT_KEY_LOCAL_PLANS),
    halt: parseHaltFact(mapping[FACT_KEY_HALT])
  };
  checkContradictions(mapping, facts);
  if (context !== null) {
    checkContext(facts, context);
  }
  return facts;
}

/**
 * Parse a sidecar mapping (the yaml of '<log>.facts.yaml'). Sidecars carry
 * exactly the frontmatter fact keys plus a required non-empty handoff_id; the
 * trigger-key gate and the old-format/json conversions of parseLogFacts never
 * apply. When the read context carries a handoff_id it must equal the stamped
 * id: a sidecar written by another dispatch is not this dispatch's outcome.
 */
function parseSidecarFacts(yamlContent: string, context: LogFactsContext | null): LogFacts {
  let parsed: unknown;
  try {
    parsed = yaml.load(yamlContent);
  } catch (error) {
    unresolved('log', 'sidecar is not valid YAML: ' + (error as Error).message);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    unresolved('handoff_id', 'is missing; the sidecar must be a YAML mapping of the fact keys plus handoff_id');
  }
  const mapping = parsed as Record<string, unknown>;
  const stamped = mapping[FACT_KEY_HANDOFF_ID];
  if (typeof stamped !== 'string' || stamped.trim() === '') {
    unresolved('handoff_id', 'is missing; the sidecar must stamp the handoff id of the dispatch whose outcome it records');
  }
  const facts = validateFactsMapping(mapping as Frontmatter, context);
  if (context !== null && context.handoff_id !== undefined && context.handoff_id !== stamped) {
    unresolved('handoff_id', 'is "' + stamped + '" but the dispatch is "' + context.handoff_id + '"');
  }
  return facts;
}

export function parseLogFacts(content: string, context: LogFactsContext | null): LogFacts {
  const fm = extractFrontmatter(content);
  const fmError = isFrontmatterError(fm);
  const body = removeFrontmatter(content);

  if (fm !== null && !fmError && FACT_TRIGGER_KEYS.some((key) => fm[key] !== undefined)) {
    return validateFactsMapping(fm, context);
  }

  const converted = fm === null || fmError ? null : convertOldFormatLog(body, fm, context);
  if (converted !== null) {
    if (context !== null) {
      checkContext(converted, context);
    }
    return converted;
  }

  const jsonConverted = fm === null ? convertJsonLog(content, context) : null;
  if (jsonConverted !== null) {
    if (context !== null) {
      checkContext(jsonConverted, context);
    }
    return jsonConverted;
  }

  const detail = fmError ? ' Frontmatter parse error: ' + fm._error : '';
  unresolved('log', 'is in neither the facts format nor the old Coverage-line format; add frontmatter facts (coverage, units, inventory, local_plans) per the log-facts contract.' + detail);
}

/**
 * The sidecar path for a log: the resolved log path plus '.facts.yaml'. Every
 * consumer (writer, reader, hook staleness checks) derives it here.
 */
export function sidecarPathFor(logPath: string): string {
  return resolveRepoPathField(logPath) + '.facts.yaml';
}

/**
 * The sidecar facts for a log path, or null when no sidecar file exists. A
 * malformed sidecar and one stamped with another dispatch's handoff id throw
 * UnresolvedLogFacts: the sidecar is the outcome home, so a present sidecar
 * is never bypassed toward the log body.
 */
export function validSidecarFacts(logPath: string, context: LogFactsContext | null): LogFacts | null {
  const sidecar = sidecarPathFor(logPath);
  if (!fs.existsSync(sidecar)) {
    return null;
  }
  return parseSidecarFacts(fs.readFileSync(sidecar, 'utf8'), context);
}

/**
 * Read the facts of a log. A sidecar beside the log is the script outcome
 * home: when it exists the facts come from it alone and the log body is never
 * read for facts. Without a sidecar the log is an agent log and parses
 * exactly as before.
 */
export function readLogFacts(logPath: string, context: LogFactsContext | null): LogFacts {
  const sidecarFacts = validSidecarFacts(logPath, context);
  if (sidecarFacts !== null) {
    return sidecarFacts;
  }
  return parseLogFacts(fs.readFileSync(resolveRepoPathField(logPath), 'utf8'), context);
}

export function contextFromHandoff(handoff: ParsedHandoff, skillName: string): LogFactsContext {
  const { route, entries } = resolveHandoffRouteEntries(handoff, skillName);
  const work: unknown = handoff.work;
  const items: unknown = typeof work === 'object' && work !== null && !Array.isArray(work)
    ? (work as Record<string, unknown>).items
    : undefined;
  const unitIds = Array.isArray(items)
    ? items
        .map((item) => (typeof item === 'object' && item !== null ? (item as Record<string, unknown>).unit_id : undefined))
        .filter((id): id is string => typeof id === 'string')
    : [];
  const handoffId: unknown = handoff.id;
  return {
    skill: skillName,
    route,
    entries,
    unit_ids: unitIds,
    ...(typeof handoffId === 'string' && handoffId.trim() !== '' ? { handoff_id: handoffId } : {})
  };
}

export function logFactsContextForLogPath(logPath: string): LogFactsContext | null {
  const normalized = normalizeRepoRelative(logPath);
  const state = readHookState(true);

  for (const window of Object.values(state.active_declared_output_windows ?? {})) {
    if (window.exact_paths.includes(normalized)) {
      const parsed = parseHandoffFile(window.handoff_path);
      return parsed === null ? null : contextFromHandoff(parsed.handoff, parsed.handoff.skill);
    }
  }

  for (const dispatch of Object.values(state.skill_dispatches ?? {})) {
    if (normalizeRepoRelative(dispatch.log_path) === normalized) {
      const parsed = parseHandoffFile(dispatch.handoff_path);
      return parsed === null ? null : contextFromHandoff(parsed.handoff, parsed.handoff.skill);
    }
  }

  return null;
}

export interface LogFactsWrite {
  skill: string;
  outcome: Outcome;
  coverage: LogCoverage;
  units: LogFactsUnit[];
  inventory: string[];
  local_plans: string[];
  halt?: string;
}

function renderSidecarYaml(facts: LogFactsWrite, handoffId: string): string {
  const coverage: unknown = facts.coverage.kind === 'complete'
    ? 'complete'
    : { residue: facts.coverage.obligations };
  const mapping: Record<string, unknown> = {
    skill: facts.skill,
    result: facts.outcome,
    coverage,
    units: facts.units,
    inventory: facts.inventory,
    local_plans: facts.local_plans
  };
  if (facts.halt !== undefined) {
    mapping[FACT_KEY_HALT] = facts.halt;
  }
  mapping[FACT_KEY_HANDOFF_ID] = handoffId;
  return yaml.dump(mapping, { sortKeys: false });
}

/**
 * The one writer for script outcome facts: renders the sidecar mapping,
 * validates the rendered bytes through the same parse path completion reads
 * (schema, contradictions, dispatch-context checks including the handoff id
 * via logFactsContextForLogPath), then writes the log as the free body only
 * and the sidecar beside it. A validation failure writes neither, so a log
 * whose facts cannot resolve is never written. The stamped handoff id is the
 * caller's, verbatim; a blank id fails the sidecar validation.
 */
export async function writeLogFacts(logPath: string, facts: LogFactsWrite, body: string, handoffId: string): Promise<void> {
  const resolved = resolveRepoPathField(logPath);
  const sidecarYaml = renderSidecarYaml(facts, handoffId);
  parseSidecarFacts(sidecarYaml, logFactsContextForLogPath(logPath));
  await fs.promises.mkdir(path.dirname(resolved), { recursive: true });
  await fs.promises.writeFile(resolved, body);
  await fs.promises.writeFile(sidecarPathFor(logPath), sidecarYaml);
}

export function renderLogFactsContract(): string {
  return [
    '# Log facts contract',
    '',
    'Agent-written logs carry machine facts in frontmatter. The log body is free prose. Headings, Coverage lines, and Route lines in the body are ignored.',
    '',
    '## Frontmatter keys',
    '',
    '- \`' + FACT_KEY_SKILL + '\` (required): the dispatched skill name.',
    '- \`' + FACT_KEY_RESULT + '\` (required): terminal outcome, one of \`' + OUTCOME_VALUES.join('|') + '\`, case-insensitive and trimmed on read.',
    '- \`' + FACT_KEY_COVERAGE + '\` (required): \`complete\`, or a mapping \`{ residue: [<obligation>, ...] }\` naming each obligation the run did not execute. The obligations list must be non-empty.',
    '- \`' + FACT_KEY_UNITS + '\` (optional, default []): one entry per dispatched unit, \`{ unit_id, result, outputs?, findings? }\`. \`result\` is exactly one of \`' + UNIT_RESULT_VALUES.join('|') + '\`. \`outputs\` and \`findings\` are string lists, default []. A dispatch with units must list every dispatched unit_id exactly once: \`done\` means performed and reported (including a review with a negative judgment), \`failed\` means attempted and not finished, \`not_run\` means not performed. The \`units\` key must match the dispatched unit set exactly: a dispatch whose handoff carries no \`work.items\` lists \`units: []\` or omits the key; invented ids fail \`log-facts unresolved\`.',
    '- \`' + FACT_KEY_INVENTORY + '\` (optional, default []): string list of dynamic output paths the run produced — each entry is a literal repo path, never a pattern.',
    '- \`' + FACT_KEY_LOCAL_PLANS + '\` (optional, default []): string list of subroutine ids actually used; each id must resolve to \`.claude/skills/<skill>/subroutines/<id>.md\` or \`.claude/skills/<skill>/subroutines/<id>/SKILL.md\`.',
    '- \`' + FACT_KEY_HALT + '\` (optional): the halt code the run stopped with; a non-empty string, only on \`result: FAILED\`.',
    '',
    '## Contradiction rules',
    '',
    '- \`coverage: complete\` contradicts \`result: PARTIAL\` (a completed route cannot report a partial outcome); \`result: FAILED\` with complete coverage is a ran-everything-but-failed outcome, not residue.',
    '- \`coverage: { residue: [...] }\` requires \`result: PARTIAL\`.',
    '- \`status\` (when present) mirrors \`result\`: success=DONE, partial=PARTIAL, failed=FAILED.',
    '',
    'Missing, malformed, or contradictory facts are unresolved: the write is rejected or the read throws, never treated as complete.',
    '',
    '## Script-written logs',
    '',
    'A log written by a script carries its machine facts in a sidecar the script alone writes. Agent notes for such a log go in the free body and must not add facts frontmatter.',
    ''
  ].join('\n');
}
