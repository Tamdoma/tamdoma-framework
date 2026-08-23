#!/usr/bin/env bun

// Pure parsing and rendering: no filesystem, no process, no clock. This module is the code form of
// `authoring-reference.md` `## Checklist Quality Bar` and `## Execution Packet Granularity`, so
// "is this packet a world an implementer can execute alone?" is answered by a parse instead of by
// the reader's judgement.
//
// The audience the standard is written for — fast, literal, zero conversation memory, no scope
// authority — is why the required sections are validated rather than encouraged: a packet missing
// its acceptance check is not a smaller packet, it is an unexecutable one. The two granularity rules
// a machine can read — every checklist item names a concrete path, and no item derives an inventory
// and edits it in the same breath — come from `authoring-reference.md` `## Execution Packet
// Granularity` and refuse on the same terms.

import type { ExecutionPacketContractGeneration } from './lifecycle-model';

export const EXECUTION_PACKETS_HEADING = '## Execution Packets';

export const EXECUTION_PACKET_GRADES = ['contract', 'code'] as const;

// Who decides done-and-correct for this packet. `machine-covered` is the judge's declaration that the
// packet's `#### Acceptance` commands decide it on their own, which is what licenses the machine QA
// path in `skills/implement-issue/SKILL.md`; the judgement is recorded once, by the pass that authored
// the tests, rather than re-derived by every QA round. The line is optional and its absence is
// `llm-reviewed`, so every packet written before this marker existed keeps parsing and keeps the
// LLM QA path it was authored under.
export const EXECUTION_PACKET_ACCEPTANCE_COVERAGE = ['machine-covered', 'llm-reviewed'] as const;

// Required per packet, in the standard's order. Every one must carry content except `Context` and
// `Done`, whose absence the section list itself already reports.
export const EXECUTION_PACKET_SECTIONS = [
  'Context',
  'Ground first',
  'Checklist',
  'Constraints',
  'Acceptance',
  'Done'
] as const;

// The sections a packet may not leave empty. `Context` and `Done` are required present; these four
// are what the implementer executes against, so an empty one is a defect the codec names.
const REQUIRED_NON_EMPTY_SECTIONS = ['Ground first', 'Checklist', 'Constraints', 'Acceptance'] as const;

// Size caps from the standard. They are warnings, never refusals: a mis-cut packet is still the
// judge's to re-cut, and blocking the parse would hide the rest of the plan's packets.
export const EXECUTION_PACKET_MAX_CHECKLIST_LINES = 40;
export const EXECUTION_PACKET_MAX_GROUND_FIRST_FILES = 8;

const PACKET_HEADING_PATTERN = /^### +Packet +(P\d+) +— +(\S.*)$/;
const SECTION_HEADING_PATTERN = /^#### +(\S.*)$/;
const GRADE_PATTERN = /^grade: +(\S+)(?: +— +(\S.*))?$/;
const BASIS_PATTERN = /^Basis: +(D\d+(?:, *D\d+)*)$/;
const ACCEPTANCE_COVERAGE_PATTERN = /^acceptance: +(\S.*)$/;
// The optional ordering declaration: this packet consumes an earlier packet's output, so no
// scheduler may run the two concurrently. Absent means no ordering dependency, which is what every
// packet written before this line existed already meant.
const AFTER_PREFIX = 'after:';
const AFTER_PATTERN = /^after: +(P\d+(?:, *P\d+)*)$/;
const LIST_ITEM_PATTERN = /^\s*[-*] /;

// Granularity lint, `authoring-reference.md` `## Execution Packet Granularity`. Both rules read one
// checklist item at a time, because both defects are item-shaped and the refusal has to name the
// item the author has to rewrite.
const CHECKLIST_ITEM_PATTERN = /^\s*[-*] +(?:\[[ xX]\] +)?(\S.*)$/;
// A path-shaped inline-code span: a separator or a file extension inside backticks. The Checklist's
// named paths are the executor's whole edit authority (`skills/implement-issue/SKILL.md`
// scope-check), so an item that names none authorizes nothing and the child's delta is a scope
// failure it has no legal way to repair.
const CHECKLIST_PATH_PATTERN = /`[^`\n]*(?:\/|\.[A-Za-z][A-Za-z0-9]{0,4}\b)[^`\n]*`/;
// The same rule read across a whole item rather than once: the granularity lint asks whether an item
// names any path, and the path set asks which ones. One pattern, one meaning of "names a path".
const CHECKLIST_PATH_SPAN_PATTERN = /`([^`\n]+)`/g;
const CHECKLIST_FILE_LOCATOR_PATTERN = /^(.+\.[A-Za-z][A-Za-z0-9]{0,4}):[^/\\]+$/;
// "Derive the inventory and convert it" is the packet handing its own authoring work to the child,
// which then spends its opening budget on discovery and exhausts before the mechanical tail. The
// derivation is a preliminary authoring step whose output expands the checklist before acceptance.
const DERIVATION_PATTERN =
  /\b(derive|derives|deriving|enumerate|enumerates|enumerating|inventory|discover|discovers|discovering|catalogue|catalog)\b|\b(?:identify|list|find|collect|gather)\b[^.]{0,40}\b(?:every|each|all|the full|the complete)\b/i;
const EDIT_PATTERN =
  /\b(add|adds|adding|edit|edits|editing|update|updates|updating|convert|converts|converting|migrate|migrates|migrating|replace|replaces|replacing|patch|patches|patching|rewrite|rewrites|rewriting|delete|deletes|deleting|remove|removes|removing|create|creates|creating|apply|applies|applying|port|ports|porting|refactor|refactors|refactoring|wire|wires|wiring)\b/i;
// Long items are the norm; the refusal quotes enough to locate the row without reprinting it.
const CHECKLIST_ITEM_QUOTE_LENGTH = 80;

export type ExecutionPacketId = `P${number}`;
export type ExecutionPacketGrade = (typeof EXECUTION_PACKET_GRADES)[number];
export type ExecutionPacketAcceptanceCoverage = (typeof EXECUTION_PACKET_ACCEPTANCE_COVERAGE)[number];
export type ExecutionPacketSectionName = (typeof EXECUTION_PACKET_SECTIONS)[number];
export type ExecutionDecisionId = `D${number}`;

export interface ExecutionPacketSection {
  name: ExecutionPacketSectionName;
  body: string;
}

export interface ExecutionPacket {
  id: ExecutionPacketId;
  title: string;
  grade: ExecutionPacketGrade;
  // Present exactly when the grade is `code`: the standard's one-line justification for a
  // boundary-critical surface.
  gradeReason?: string;
  acceptanceCoverage: ExecutionPacketAcceptanceCoverage;
  // Earlier packets whose output this one consumes. Empty for every packet that declares nothing,
  // which is the only shape that existed before the declaration did.
  after: readonly ExecutionPacketId[];
  granularityRelaxed: boolean;
  basis: readonly ExecutionDecisionId[];
  sections: readonly ExecutionPacketSection[];
  warnings: readonly string[];
}

// `present: false` is what a legacy plan parses to — an `## Execution Checklist` plan, or an
// `agreement.md`. It is a typed answer, never a throw: the packet format landed after plans already
// existed, and every reader must be able to say "no packets" without deciding the file is broken.
export type ExecutionPackets =
  { present: false; packets: readonly [] } | { present: true; packets: readonly ExecutionPacket[] };

export class ExecutionPacketError extends Error {
  readonly label: string;

  constructor(label: string, detail: string) {
    super(`Expected ${label} ${detail}`);
    this.name = 'ExecutionPacketError';
    this.label = label;
  }
}

function headingLevel(line: string): number {
  const match = /^(#{1,6}) +\S/.exec(line);
  return match === null ? 0 : match[1].length;
}

// A section runs from its heading to the next heading at the same level or higher, so a packet's
// `#### Checklist` never terminates the `## Execution Packets` span it sits in.
function sectionBody(lines: readonly string[], heading: string): readonly string[] | null {
  const start = lines.findIndex((line) => line.trimEnd() === heading);
  if (start === -1) return null;
  const level = headingLevel(heading);
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => headingLevel(line) > 0 && headingLevel(line) <= level);
  return end === -1 ? rest : rest.slice(0, end);
}

interface PacketSpan {
  id: ExecutionPacketId;
  title: string;
  lines: readonly string[];
}

function packetSpans(body: readonly string[], label: string): readonly PacketSpan[] {
  const starts = body.flatMap((line, index) => {
    const match = PACKET_HEADING_PATTERN.exec(line.trimEnd());
    return match === null ? [] : [{ id: match[1] as ExecutionPacketId, title: match[2].trim(), index }];
  });
  const stray = body.findIndex(
    (line, index) => headingLevel(line) === 3 && !starts.some((start) => start.index === index)
  );
  if (stray !== -1)
    throw new ExecutionPacketError(
      label,
      `every third-level heading under ${EXECUTION_PACKETS_HEADING} to read \`### Packet P<n> — <title>\`, got ${body[stray].trim()}`
    );
  return starts.map((start, position) => ({
    id: start.id,
    title: start.title,
    lines: body.slice(start.index + 1, starts[position + 1]?.index ?? body.length)
  }));
}

function parseGrade(
  line: string,
  id: ExecutionPacketId,
  label: string
): Pick<ExecutionPacket, 'grade' | 'gradeReason'> {
  const match = GRADE_PATTERN.exec(line);
  if (match === null)
    throw new ExecutionPacketError(
      label,
      `packet ${id} to state \`grade: ${EXECUTION_PACKET_GRADES.join(' | ')}\`, with \`— <reason>\` when the grade is code`
    );
  const grade = EXECUTION_PACKET_GRADES.find((candidate) => candidate === match[1]);
  if (grade === undefined)
    throw new ExecutionPacketError(
      label,
      `packet ${id} grade to be one of ${EXECUTION_PACKET_GRADES.join(', ')}, got ${match[1]}`
    );
  // `code` is legal only for boundary-critical surfaces, and the reason is what makes that claim
  // auditable. `contract` carrying one would be a reason for a rule that did not fire.
  if (grade === 'code' && match[2] === undefined)
    throw new ExecutionPacketError(label, `packet ${id} grade code to carry a one-line reason after \`— \``);
  if (grade === 'contract' && match[2] !== undefined)
    throw new ExecutionPacketError(label, `packet ${id} grade contract to carry no reason`);
  return grade === 'code' ? { grade, gradeReason: match[2] } : { grade };
}

function parseBasis(line: string, id: ExecutionPacketId, label: string): readonly ExecutionDecisionId[] {
  const match = BASIS_PATTERN.exec(line);
  if (match === null)
    throw new ExecutionPacketError(label, `packet ${id} to cite \`Basis: D<n>[, D<m>]\` decision ids`);
  return match[1].split(',').map((entry) => entry.trim() as ExecutionDecisionId);
}

// An absent third line is the pre-marker packet shape, and it parses. A fourth is a packet stating
// something the contract has no place for, and it refuses.
function parseAcceptanceCoverage(
  line: string | undefined,
  id: ExecutionPacketId,
  label: string
): ExecutionPacketAcceptanceCoverage {
  if (line === undefined) return 'llm-reviewed';
  const match = ACCEPTANCE_COVERAGE_PATTERN.exec(line);
  const coverage =
    match === null ? undefined : EXECUTION_PACKET_ACCEPTANCE_COVERAGE.find((candidate) => candidate === match[1]);
  if (coverage === undefined)
    throw new ExecutionPacketError(
      label,
      `packet ${id} third metadata line to read \`acceptance: ${EXECUTION_PACKET_ACCEPTANCE_COVERAGE.join(' | ')}\` and nothing else, got ${line}`
    );
  return coverage;
}

// The ordering declaration is recognised by its own prefix rather than by position, so a packet may
// state it with or without an acceptance line and neither ordering of the two is a defect.
function parseAfter(
  line: string | undefined,
  index: number,
  id: ExecutionPacketId,
  label: string
): readonly ExecutionPacketId[] {
  if (line === undefined) return [];
  const match = AFTER_PATTERN.exec(line);
  if (match === null)
    throw new ExecutionPacketError(label, `packet ${id} after line to read \`after: P<n>[, P<m>]\`, got ${line}`);
  const declared = match[1].split(',').map((entry) => entry.trim() as ExecutionPacketId);
  const forward = declared.find((candidate) => Number(candidate.slice(1)) > index);
  if (forward !== undefined)
    throw new ExecutionPacketError(
      label,
      `packet ${id} to declare \`after\` only on earlier packets, got ${forward}: an ordering dependency runs before its dependent`
    );
  return declared;
}

function parseMetadata(
  lines: readonly string[],
  id: ExecutionPacketId,
  label: string
): { gradeLine: string; basisLine: string; acceptanceLine?: string; afterLine?: string } {
  const sectionStart = lines.findIndex((line) => SECTION_HEADING_PATTERN.test(line.trimEnd()));
  const metadata = lines
    .slice(0, sectionStart === -1 ? lines.length : sectionStart)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const [gradeLine, basisLine, ...tail] = metadata;
  const afterIndex = tail.findIndex((line) => line.startsWith(AFTER_PREFIX));
  const afterLine = afterIndex === -1 ? undefined : tail[afterIndex];
  const [acceptanceLine, ...extra] = tail.filter((_line, index) => index !== afterIndex);
  if (gradeLine === undefined || basisLine === undefined || extra.length > 0)
    throw new ExecutionPacketError(
      label,
      `packet ${id} to place exactly one grade line then one Basis line, optionally followed by one acceptance line and one after line, directly below its heading`
    );
  return {
    gradeLine,
    basisLine,
    ...(acceptanceLine === undefined ? {} : { acceptanceLine }),
    ...(afterLine === undefined ? {} : { afterLine })
  };
}

function parseSections(
  lines: readonly string[],
  id: ExecutionPacketId,
  label: string
): readonly ExecutionPacketSection[] {
  const starts = lines.flatMap((line, index) => {
    const match = SECTION_HEADING_PATTERN.exec(line.trimEnd());
    return match === null ? [] : [{ name: match[1].trim(), index }];
  });
  const names = starts.map((start) => start.name);
  if (names.join('|') !== EXECUTION_PACKET_SECTIONS.join('|'))
    throw new ExecutionPacketError(
      label,
      `packet ${id} to carry the sections ${EXECUTION_PACKET_SECTIONS.join(', ')} as \`#### \` headings in that order, got ${names.length === 0 ? 'none' : names.join(', ')}`
    );
  return starts.map((start, position) => ({
    name: start.name as ExecutionPacketSectionName,
    body: lines
      .slice(start.index + 1, starts[position + 1]?.index ?? lines.length)
      .join('\n')
      .replace(/^\s+|\s+$/g, '')
  }));
}

function assertRequiredContent(
  sections: readonly ExecutionPacketSection[],
  id: ExecutionPacketId,
  label: string
): void {
  const empty = REQUIRED_NON_EMPTY_SECTIONS.find(
    (name) => (sections.find((section) => section.name === name)?.body.length ?? 0) === 0
  );
  if (empty !== undefined) throw new ExecutionPacketError(label, `packet ${id} to state a non-empty ${empty}`);
}

function checklistItems(sections: readonly ExecutionPacketSection[]): readonly string[] {
  const body = sections.find((section) => section.name === 'Checklist')?.body ?? '';
  return body.split(/\r?\n/).flatMap((line) => {
    const match = CHECKLIST_ITEM_PATTERN.exec(line);
    return match === null ? [] : [match[1].trim()];
  });
}

function quoteItem(item: string): string {
  return item.length <= CHECKLIST_ITEM_QUOTE_LENGTH ? item : `${item.slice(0, CHECKLIST_ITEM_QUOTE_LENGTH)}...`;
}

// Refused, not warned: both defects are only repairable by the author, and a child dispatched
// against either one burns its whole budget before anyone reads a warning. A packet written before
// these rules existed refuses here with the item named, which is a repair instruction rather than a
// malformed-file answer.
function checklistGranularityViolation(
  sections: readonly ExecutionPacketSection[],
  id: ExecutionPacketId
): string | null {
  const items = checklistItems(sections);
  if (items.length === 0)
    return `packet ${id} Checklist to contain at least one checklist item naming a concrete path in backticks`;
  const unenumerated = items.find((item) => !CHECKLIST_PATH_PATTERN.test(item));
  if (unenumerated !== undefined)
    return `packet ${id} checklist item \`${quoteItem(unenumerated)}\` to name at least one concrete path in backticks: the checklist's named paths are the executor's whole edit authority`;
  const compound = items.find((item) => {
    const instruction = item.replace(/`[^`]*`/g, '');
    return DERIVATION_PATTERN.test(instruction) && EDIT_PATTERN.test(instruction);
  });
  if (compound !== undefined)
    return `packet ${id} checklist item \`${quoteItem(compound)}\` to split its derivation from its edit work: derive the inventory as a preliminary authoring step and use its output to expand this checklist before acceptance`;
  return null;
}

function assertChecklistGranularity(
  sections: readonly ExecutionPacketSection[],
  id: ExecutionPacketId,
  label: string
): void {
  const violation = checklistGranularityViolation(sections, id);
  if (violation !== null) throw new ExecutionPacketError(label, violation);
}

function listItems(sections: readonly ExecutionPacketSection[], name: ExecutionPacketSectionName): number {
  const body = sections.find((section) => section.name === name)?.body ?? '';
  return body.split(/\r?\n/).filter((line) => LIST_ITEM_PATTERN.test(line)).length;
}

// Warned, never refused: a mis-cut packet is the judge's to re-cut, and the operator reads the
// escalation rate against these counts (`SERIES.md`, operator duties after chunk 06).
function sizeWarnings(sections: readonly ExecutionPacketSection[], id: ExecutionPacketId): readonly string[] {
  const checklist = listItems(sections, 'Checklist');
  const groundFirst = listItems(sections, 'Ground first');
  return [
    ...(checklist > EXECUTION_PACKET_MAX_CHECKLIST_LINES
      ? [`packet ${id} carries ${checklist} checklist lines against a cap of ${EXECUTION_PACKET_MAX_CHECKLIST_LINES}`]
      : []),
    ...(groundFirst > EXECUTION_PACKET_MAX_GROUND_FIRST_FILES
      ? [`packet ${id} grounds in ${groundFirst} files against a cap of ${EXECUTION_PACKET_MAX_GROUND_FIRST_FILES}`]
      : [])
  ];
}

function parsePacket(request: {
  span: PacketSpan;
  index: number;
  label: string;
  generation: ExecutionPacketContractGeneration;
}): ExecutionPacket {
  const { span, index, label, generation } = request;
  const expectedId: ExecutionPacketId = `P${index + 1}`;
  if (span.id !== expectedId)
    throw new ExecutionPacketError(
      label,
      `to number packets contiguously from P1, expected ${expectedId}, got ${span.id}`
    );
  const sections = parseSections(span.lines, span.id, label);
  assertRequiredContent(sections, span.id, label);
  const granularityRelaxed =
    generation === 'execution-packets/v1' && checklistGranularityViolation(sections, span.id) !== null;
  if (generation !== 'execution-packets/v1') assertChecklistGranularity(sections, span.id, label);
  const metadata = parseMetadata(span.lines, span.id, label);
  return {
    id: span.id,
    title: span.title,
    ...parseGrade(metadata.gradeLine, span.id, label),
    acceptanceCoverage: parseAcceptanceCoverage(metadata.acceptanceLine, span.id, label),
    after: parseAfter(metadata.afterLine, index, span.id, label),
    granularityRelaxed,
    basis: parseBasis(metadata.basisLine, span.id, label),
    sections,
    warnings: sizeWarnings(sections, span.id)
  };
}

// One pass over the plan. `label` names the file in every error, because a codec failure is always a
// repair instruction for one authored artifact.
export function parseExecutionPackets(
  markdown: string,
  label: string,
  generation: ExecutionPacketContractGeneration
): ExecutionPackets {
  const body = sectionBody(markdown.split(/\r?\n/), EXECUTION_PACKETS_HEADING);
  if (body === null) return { present: false, packets: [] };
  const spans = packetSpans(body, label);
  // A plan that opened the section and cut no packet has no execution contract at all, which is the
  // one shape a reader must not mistake for a legacy plan.
  if (spans.length === 0)
    throw new ExecutionPacketError(label, `${EXECUTION_PACKETS_HEADING} to carry at least one \`### Packet P<n>\``);
  return {
    present: true,
    packets: spans.map((span, index) => parsePacket({ span, index, label, generation }))
  };
}

// The packet's edit-authorized path set, read from the same backticked spans the granularity lint
// requires — `skills/implement-issue/SKILL.md` step 3 builds the executor's edit authority from
// exactly these, so a second reader of the same text would be a second definition of scope.
// Mechanical throughout: a span that does not look like a path is not one, and no span is widened.
export function executionPacketEditPaths(packet: ExecutionPacket): readonly string[] {
  const items = checklistItems(packet.sections);
  const spans = items.flatMap((item) => [...item.matchAll(CHECKLIST_PATH_SPAN_PATTERN)].map((match) => match[1]));
  return [
    ...new Set(
      spans
        .filter((span) => CHECKLIST_PATH_PATTERN.test(`\`${span}\``))
        .map((span) => span.trim().replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, ''))
        .map((span) => CHECKLIST_FILE_LOCATOR_PATTERN.exec(span)?.[1] ?? span)
        .filter((span) => span.length > 0)
    )
  ].sort();
}

export function executionPacketWarnings(packets: ExecutionPackets): readonly string[] {
  return packets.packets.flatMap((packet) => packet.warnings);
}

// Deterministic render: the same packets render byte-identically however they were parsed, so a plan
// rewrite that touches one packet leaves every other one unchanged on disk.
export function renderExecutionPackets(packets: ExecutionPackets): string {
  if (!packets.present) return '';
  return [
    EXECUTION_PACKETS_HEADING,
    ...packets.packets.flatMap((packet) => [
      '',
      `### Packet ${packet.id} — ${packet.title}`,
      '',
      `grade: ${packet.grade}${packet.gradeReason === undefined ? '' : ` — ${packet.gradeReason}`}`,
      `Basis: ${packet.basis.join(', ')}`,
      // `llm-reviewed` is the absent-line meaning, so the canonical render stays byte-identical to a
      // pre-marker plan and only a declared machine-covered packet carries the line.
      ...(packet.acceptanceCoverage === 'machine-covered' ? [`acceptance: ${packet.acceptanceCoverage}`] : []),
      // Same rule as the acceptance marker: an undeclared packet renders exactly as it was authored.
      ...(packet.after.length === 0 ? [] : [`after: ${packet.after.join(', ')}`]),
      ...packet.sections.flatMap((section) => ['', `#### ${section.name}`, '', section.body])
    ]),
    ''
  ].join('\n');
}
