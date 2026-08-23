#!/usr/bin/env bun

import type { ContextPacketSection } from './context-packet-model';
import { extractSlotSections } from './context-packet-codec';

// Pure measurement: no filesystem, no process, no clock. This module is the code form of
// `consult-issue/authoring-reference.md` `## Artifact Budgets`, so an over-budget artifact is
// observed rather than left to author discipline.
//
// Budgets cap restatement, never claims. Nothing here truncates, rewrites, or refuses an artifact:
// every measurement is reported, and an overflow carrying its declaration is a legal outcome.

export type ArtifactBudgetKind = 'position' | 'rebuttal-round' | 'fidelity-audit' | 'phase-plan';

export const ARTIFACT_BUDGET_LINES: Readonly<Record<ArtifactBudgetKind, number>> = {
  position: 150,
  'rebuttal-round': 50,
  'fidelity-audit': 40,
  'phase-plan': 400
};

// The second unit, additive to the first. Lines are what an author edits; bytes are what the context
// packet, the prompt cache and the token bill are denominated in, and the two do not track each
// other — measured across the live corpus a counted line runs 150-416 bytes where the line caps
// assume 60-80 (`optimization-series/findings/w2-line-budgets-vs-artifact-width.md` §2).
//
// Derivation: each cap is about the top-decile boundary of the spans of that kind measured across
// every artifact of the three live issues, rounded to a round number. A cap most live artifacts
// already violate is noise; one nothing can reach is decoration. The corpus behind each number, as
// observed at addendum chunk 06 — these are section spans, not file sizes:
//
//   position        n=12,  9,925-23,938 B  -> 22,000 reports the top two
//   rebuttal-round  n=22,  2,272-13,806 B  -> 10,000 reports the top four
//   fidelity-audit  n=12,  nine stubs under 100 B and three written audits 7,430-14,459 B; a decile
//                          is meaningless on that shape, so 10,000 reports the largest written one
//   phase-plan      n=6,  22,387-45,032 B  -> 40,000 reports the largest, above the observed p75
//                          of 38,386; a decile is not meaningful at n=6 either
//
// That is 8 of 52 measured spans, the same order of tail the line caps catch (5 of 54).
export const ARTIFACT_BUDGET_BYTES: Readonly<Record<ArtifactBudgetKind, number>> = {
  position: 22_000,
  'rebuttal-round': 10_000,
  'fidelity-audit': 10_000,
  'phase-plan': 40_000
};

// The one-line overflow valve. It makes an oversized section auditable instead of forcing the
// author to choose between a silent overflow and deleting real analysis.
export const ARTIFACT_BUDGET_DECLARATION_PREFIX = 'Budget exceeded:';

// The `plan.md` sections that are the implementation contract rather than narrative: over-compressing
// them causes execution drift, so they are exempt from the phase-plan cap. Matched case-insensitively
// against the heading text.
// `packet` joins the list with W3: `## Execution Packets` and each `### Packet P<n>` under it are the
// execution contract in its new shape, and a packet's whole body — context, ground first, checklist,
// constraints, acceptance, done — is what the implementer executes from.
export const PHASE_PLAN_EXEMPT_HEADING_PATTERN = /checklist|regression|verification|packet/i;

// The position's own contract section. `## Decision Table` rows are the machine-read conclusions
// (`authoring-reference.md` `## Decision Table`), so compressing them deletes what downstream reads
// rather than restatement — the same argument that exempts a plan's checklist. `## Outside Frame` is
// deliberately absent: it is free text and pays the narrative cap like every other position section.
export const POSITION_EXEMPT_HEADING_PATTERN = /^decision table$/i;

// Every checkbox line is contract wherever it sits, so it is exempt even outside an exempt section.
const CHECKBOX_LINE_PATTERN = /^\s*[-*] \[[ xX]\]/;

// The independent position: the canonical `a.md` / `b.md` headings a position pass owns. `# Risks` is
// retired from the seeded scaffold (W1) and stays here so a pre-table position still measures the
// span it was written in. The rebuttal addendum, the fidelity audit, and the addendum log carry their
// own budgets or none.
// `## Decision Table` and `## Outside Frame` are listed because section extraction now knows them as
// headings in their own right (W2 attaches them to packets), so they no longer ride inside
// `# Checklist`'s span. The exemption rule is unchanged: the table is contract, the outside frame is
// narrative and pays the cap.
const POSITION_SECTIONS = [
  '# Position',
  '# Recommended Direction',
  '# Risks',
  '# Simpler Alternative',
  '# Checklist',
  '## Decision Table',
  '## Outside Frame'
] as const;

export type ArtifactBudgetOutcome = 'within-budget' | 'declared-overflow' | 'undeclared-overflow';

export interface ArtifactBudgetMeasurement {
  path: string;
  kind: ArtifactBudgetKind;
  section: string;
  lines: number;
  bytes: number;
  exemptLines: number;
  budget: number;
  byteBudget: number;
  outcome: ArtifactBudgetOutcome;
  byteOutcome: ArtifactBudgetOutcome;
}

function isDeclaration(line: string): boolean {
  return line.trim().startsWith(ARTIFACT_BUDGET_DECLARATION_PREFIX);
}

// Lines as an author counts them in an editor, minus the declaration line the valve adds — declaring
// an overflow must not enlarge it. Trailing blank lines are already stripped by section extraction.
// One span, two units: the bytes are the UTF-8 length of exactly these lines, so every exclusion and
// every exemption the line count applies is applied to the byte count too.
function countedLines(lines: readonly string[]): readonly string[] {
  return lines.filter((line) => !isDeclaration(line));
}

// Whether a span holds any content at all, for deciding that an unwritten section is not an artifact.
function hasContent(lines: readonly string[]): boolean {
  return lines.some((line) => line.trim().length > 0 && !/^#{1,6} /.test(line));
}

function measurement(request: {
  path: string;
  kind: ArtifactBudgetKind;
  section: string;
  lines: readonly string[];
  exemptLines?: number;
}): ArtifactBudgetMeasurement {
  const budget = ARTIFACT_BUDGET_LINES[request.kind];
  const byteBudget = ARTIFACT_BUDGET_BYTES[request.kind];
  const counted = countedLines(request.lines);
  const bytes = Buffer.byteLength(counted.join('\n'), 'utf8');
  // The valve covers the span, not one unit of it: a section that declares its overflow declares it
  // however the overflow is measured.
  const declared = request.lines.some(isDeclaration);
  const outcome = (measured: number, cap: number): ArtifactBudgetOutcome =>
    measured <= cap ? 'within-budget' : declared ? 'declared-overflow' : 'undeclared-overflow';
  return {
    path: request.path,
    kind: request.kind,
    section: request.section,
    lines: counted.length,
    bytes,
    exemptLines: request.exemptLines ?? 0,
    budget,
    byteBudget,
    outcome: outcome(counted.length, budget),
    byteOutcome: outcome(bytes, byteBudget)
  };
}

// A section's own heading is part of what the artifact costs, so it is counted with its body.
function sectionLines(section: ContextPacketSection | undefined): readonly string[] {
  return section === undefined ? [] : [section.heading, ...section.body.split(/\r?\n/)];
}

function findSection(sections: readonly ContextPacketSection[], heading: string): ContextPacketSection | undefined {
  return sections.find((section) => section.heading === heading);
}

// Round 1 is the addendum body before any `### Rebuttal Round <n>` subheading; each later round is
// its own budgeted span, matching `lanes/rebuttal.md`'s numbered-subheading shape.
function rebuttalRounds(body: string): readonly { section: string; lines: readonly string[] }[] {
  const lines = body.split(/\r?\n/);
  const starts = lines.flatMap((line, index) => (line.startsWith('### ') ? [index] : []));
  const roundOne = lines.slice(0, starts[0] ?? lines.length);
  return [
    ...(hasContent(roundOne)
      ? [{ section: '## Rebuttal Addendum (round 1)', lines: ['## Rebuttal Addendum', ...roundOne] }]
      : []),
    ...starts.map((start, position) => ({
      section: lines[start].trimEnd(),
      lines: lines.slice(start, starts[position + 1] ?? lines.length)
    }))
  ];
}

// `a.md` / `b.md`: the same canonical headings the pass packet extracts, so what is budgeted is
// exactly what a downstream pass pays to read.
export function measureSlotFile(repoPath: string, markdown: string): readonly ArtifactBudgetMeasurement[] {
  const sections = extractSlotSections(markdown, [...POSITION_SECTIONS, '## Rebuttal Addendum', '## Fidelity Audit']);
  const position = POSITION_SECTIONS.flatMap((heading) => sectionLines(findSection(sections, heading)));
  const audit = findSection(sections, '## Fidelity Audit');
  const rebuttal = findSection(sections, '## Rebuttal Addendum');
  const counted = positionNarrative(position);
  return [
    ...(hasContent(position)
      ? [
          measurement({
            path: repoPath,
            kind: 'position',
            section: '# Position',
            lines: counted.narrative,
            exemptLines: counted.exemptLines
          })
        ]
      : []),
    ...(rebuttal === undefined
      ? []
      : rebuttalRounds(rebuttal.body).map((round) =>
          measurement({ path: repoPath, kind: 'rebuttal-round', section: round.section, lines: round.lines })
        )),
    ...(audit === undefined || !hasContent(sectionLines(audit))
      ? []
      : [
          measurement({
            path: repoPath,
            kind: 'fidelity-audit',
            section: '## Fidelity Audit',
            lines: sectionLines(audit)
          })
        ])
  ];
}

function headingText(line: string): string | null {
  const match = /^(#{1,6}) +(.*)$/.exec(line);
  return match === null ? null : match[2];
}

export interface ArtifactNarrative {
  narrative: readonly string[];
  exemptLines: number;
}

// The one exemption walk both caps use: a line is exempt when it sits under a heading the kind's
// pattern names as contract, or when the kind exempts that line wherever it sits. Contract sections
// end where the next heading begins, whatever its level.
function partitionNarrative(
  lines: readonly string[],
  exemptHeading: RegExp,
  exemptLine: (line: string) => boolean
): ArtifactNarrative {
  const narrative: string[] = [];
  let exemptLines = 0;
  let exemptSection = false;
  for (const line of lines) {
    const heading = headingText(line);
    if (heading !== null) exemptSection = exemptHeading.test(heading);
    if (exemptSection || exemptLine(line)) {
      exemptLines += 1;
      continue;
    }
    narrative.push(line);
  }
  return { narrative, exemptLines };
}

// Narrative is what the cap governs. A `plan.md` line is exempt when it is a checkbox item or when it
// sits under a heading naming the execution checklist, a regression sub-checklist, or verification
// steps.
export function phasePlanNarrative(markdown: string): ArtifactNarrative {
  return partitionNarrative(markdown.split(/\r?\n/), PHASE_PLAN_EXEMPT_HEADING_PATTERN, (line) =>
    CHECKBOX_LINE_PATTERN.test(line)
  );
}

// A position exempts its decision table and nothing else. Its `# Checklist` is sketch-grade after W1,
// so a checkbox line there is restatement the cap should see — the opposite of a plan's contract.
function positionNarrative(lines: readonly string[]): ArtifactNarrative {
  return partitionNarrative(lines, POSITION_EXEMPT_HEADING_PATTERN, () => false);
}

export function measurePhasePlan(repoPath: string, markdown: string): ArtifactBudgetMeasurement {
  const { narrative, exemptLines } = phasePlanNarrative(markdown);
  return measurement({ path: repoPath, kind: 'phase-plan', section: 'narrative', lines: narrative, exemptLines });
}

export interface ArtifactBudgetOverflowCounts {
  declared: number;
  undeclared: number;
}

// Counted per unit, because a section can sit inside its line cap and outside its byte cap — which
// is the whole reason the second unit exists.
export interface ArtifactBudgetOverflowSummary {
  lines: ArtifactBudgetOverflowCounts;
  bytes: ArtifactBudgetOverflowCounts;
}

function countOutcomes(outcomes: readonly ArtifactBudgetOutcome[]): ArtifactBudgetOverflowCounts {
  return {
    declared: outcomes.filter((outcome) => outcome === 'declared-overflow').length,
    undeclared: outcomes.filter((outcome) => outcome === 'undeclared-overflow').length
  };
}

export function countArtifactBudgetOverflows(
  measurements: readonly ArtifactBudgetMeasurement[]
): ArtifactBudgetOverflowSummary {
  return {
    lines: countOutcomes(measurements.map((entry) => entry.outcome)),
    bytes: countOutcomes(measurements.map((entry) => entry.byteOutcome))
  };
}
