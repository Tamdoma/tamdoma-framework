#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { extractPlanSections, extractSlotSections } from './context-packet-codec';
import type {
  ContextPacketArtifact,
  ContextPacketArtifactRole,
  ContextPacketGroundingAnchor,
  ContextPacketPhaseFolder,
  ContextPacketSlotSection
} from './context-packet-model';
import type { Alignment } from './alignment-codec';
import {
  ALIGNMENT_FILE_NAME,
  AlignmentError,
  alignmentContestedRows,
  assertAlignmentSources,
  parseAlignment,
  renderAlignmentRows
} from './alignment-codec';
import type { DecisionForkId, DecisionTable } from './decision-table-codec';
import { DecisionTableError, extractDeclaredClaims, parseDecisionTable } from './decision-table-codec';
import {
  DecisionsMergeError,
  MERGED_DECISIONS_HEADING,
  mergeAgreedDecisions,
  renderMergedDecisionBody
} from './decisions-merge';
import { RISK_CLAIMS_HEADING, collectRiskClaims, renderRiskClaimsBody } from './risk-claims';
import { peerSlot } from './context-packet-policy';
import type { RunStatusSlot } from './lifecycle-model';
import { contentDigest, pathContentDigest } from '../task-recovery/recovery-fingerprint';
import { readConfig } from './config-state-codec';
import { parseGroundingAnchorRows, sliceGroundingIndex } from './grounding-scan';

// Reading one artifact is the only filesystem contact a packet has with a target's authored files.
// Every rule about what a pass may receive is decided in `context-packet-policy.ts`; this module
// only turns a decided permission into the bytes and sections that carry it.

export function readArtifact(
  controlRoot: string,
  repoPath: string,
  role: ContextPacketArtifactRole,
  permitted: readonly ContextPacketSlotSection[] | 'whole-file'
): ContextPacketArtifact | null {
  const absolutePath = path.join(controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) return null;
  const bytes = fs.readFileSync(absolutePath);
  const markdown = bytes.toString('utf8');
  return {
    role,
    path: repoPath,
    hash: contentDigest(bytes),
    // A shared brief has no section allowlist: the whole file is the pass's legal input, and the
    // artifact fence already names it, so it needs no synthetic heading of its own.
    sections:
      permitted === 'whole-file'
        ? [{ heading: '', body: markdown.replace(/\s+$/, '') }]
        : extractSlotSections(markdown, permitted)
  };
}

// The phase brief read by named `## ` heading rather than whole. The hash stays the whole file's, so
// a consumer that finds the live plan changed regenerates the packet exactly as it would have from
// the whole-file form: a scoped read narrows the delivery, never the staleness contract.
export function readPlanArtifact(
  controlRoot: string,
  repoPath: string,
  role: ContextPacketArtifactRole,
  permitted: readonly string[] | 'whole-file'
): ContextPacketArtifact | null {
  if (permitted === 'whole-file') return readArtifact(controlRoot, repoPath, role, 'whole-file');
  const absolutePath = path.join(controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) return null;
  const bytes = fs.readFileSync(absolutePath);
  return {
    role,
    path: repoPath,
    hash: contentDigest(bytes),
    sections: extractPlanSections(bytes.toString('utf8'), permitted)
  };
}

// The rows a scoped round owes the peer an answer on, expressed as fork ids in the peer's own table:
// a conflict names the peer's side of the pair, an unmatched row names the peer's row when the peer
// is the slot that carries it. Rows the active slot owns are already in its own artifact.
function peerContestedForkIds(alignment: Alignment, slot: RunStatusSlot): readonly DecisionForkId[] {
  const peer = peerSlot(slot);
  return alignmentContestedRows(alignment).flatMap((row) =>
    row.verdict === 'unmatched'
      ? row.slot === peer && row.source.kind === 'fork'
        ? [row.source.fork]
        : []
      : [peer === 'a' ? row.a : row.b]
  );
}

function slotContestedRows(alignment: Alignment, slot: RunStatusSlot): Alignment['rows'] {
  const peer = peerSlot(slot);
  return alignmentContestedRows(alignment).filter((row) =>
    row.verdict === 'unmatched' ? row.slot === peer : row.verdict === 'conflict'
  );
}

interface PositionDecisionSource {
  repoPath: string;
  bytes: Buffer;
  markdown: string;
  table: DecisionTable;
}

function readPositionDecisionSource(controlRoot: string, repoPath: string): PositionDecisionSource | null {
  const absolutePath = path.join(controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) return null;
  const bytes = fs.readFileSync(absolutePath);
  const markdown = bytes.toString('utf8');
  const table = parseDecisionTableOrNull(markdown, repoPath);
  return table === null ? null : { repoPath, bytes, markdown, table };
}

function readRequiredPositionDecisionSource(controlRoot: string, repoPath: string): PositionDecisionSource {
  const absolutePath = path.join(controlRoot, repoPath);
  if (!fs.existsSync(absolutePath)) throw new DecisionTableError(repoPath, 'to exist for Risk Claims');
  const bytes = fs.readFileSync(absolutePath);
  const markdown = bytes.toString('utf8');
  const table = parseDecisionTable(markdown, repoPath);
  if (!table.present) throw new DecisionTableError(repoPath, 'to contain a decision table for Risk Claims');
  return { repoPath, bytes, markdown, table };
}

// The alignment artifact and the peer claim bodies its contested rows cite. Both are fail-closed: a
// missing or refused alignment yields no artifact at all, which is the same evidence the reducer
// reads as "run the full round" — a packet never repairs what the codec would not accept.
export function contestedRowArtifacts(
  controlRoot: string,
  artifactRoot: string,
  phaseFolder: ContextPacketPhaseFolder,
  slot: RunStatusSlot
): readonly ContextPacketArtifact[] {
  const repoPath = `${artifactRoot}/${phaseFolder}/${ALIGNMENT_FILE_NAME}`;
  const artifact = readArtifact(controlRoot, repoPath, 'alignment', 'whole-file');
  if (artifact === null) return [];
  const alignment = parseAlignmentOrNull(artifact.sections.map((section) => section.body).join('\n'), repoPath);
  if (alignment === null) return [];
  const sources = {
    a: readPositionDecisionSource(controlRoot, `${artifactRoot}/${phaseFolder}/a.md`),
    b: readPositionDecisionSource(controlRoot, `${artifactRoot}/${phaseFolder}/b.md`)
  };
  if (sources.a === null || sources.b === null) return [];
  try {
    assertAlignmentSources(alignment, { a: sources.a.table, b: sources.b.table }, repoPath);
  } catch (error) {
    if (error instanceof AlignmentError) return [];
    throw error;
  }
  const scopedRows = slotContestedRows(alignment, slot);
  const scopedArtifact: ContextPacketArtifact = {
    ...artifact,
    sections: [{ heading: '', body: renderAlignmentRows('contested_rows', scopedRows) }]
  };
  const forkIds = peerContestedForkIds(alignment, slot);
  if (forkIds.length === 0) return [scopedArtifact];
  const peerSource = peerSlot(slot) === 'a' ? sources.a : sources.b;
  const claims = peerClaimArtifact(peerSource, forkIds);
  return claims === null ? [] : [scopedArtifact, claims];
}

// The judge's settled input: the alignment artifact whole plus the `## Decisions` section the merge
// renders from its agreed rows. Fail-closed on the same terms as `contestedRowArtifacts` — a missing
// or refused input attaches nothing, so the judge rules on every row rather than on a partial merge.
export function mergedDecisionArtifacts(controlRoot: string, artifactRoot: string): readonly ContextPacketArtifact[] {
  const repoPath = `${artifactRoot}/planning/${ALIGNMENT_FILE_NAME}`;
  const artifact = readArtifact(controlRoot, repoPath, 'alignment', 'whole-file');
  if (artifact === null) return [];
  const alignment = parseAlignmentOrNull(artifact.sections.map((section) => section.body).join('\n'), repoPath);
  if (alignment === null) return [];
  const sources = {
    a: readPositionDecisionSource(controlRoot, `${artifactRoot}/planning/a.md`),
    b: readPositionDecisionSource(controlRoot, `${artifactRoot}/planning/b.md`)
  };
  if (sources.a === null || sources.b === null) return [];
  try {
    assertAlignmentSources(alignment, { a: sources.a.table, b: sources.b.table }, repoPath);
    const decisions = mergeAgreedDecisions(alignment, { a: sources.a.table, b: sources.b.table }, repoPath);
    const mergedBody = renderMergedDecisionBody(decisions);
    return [
      artifact,
      {
        role: 'merged-decisions',
        path: repoPath,
        hash: contentDigest(Buffer.from(`${MERGED_DECISIONS_HEADING}\n${mergedBody}`, 'utf8')),
        sections: [{ heading: MERGED_DECISIONS_HEADING, body: mergedBody }]
      }
    ];
  } catch (error) {
    if (error instanceof AlignmentError || error instanceof DecisionsMergeError) return [];
    throw error;
  }
}

// The fork census a binary classification answers over: every row's verdict, every recorded
// response, and the escalation record, validated against the two tables it cites. Fail-closed on the
// same terms as the other derived blocks — a missing or refused alignment attaches nothing, which is
// the same evidence the reducer reads as "no mechanical answer exists, run the model turn".
export function alignmentCensusArtifacts(controlRoot: string, artifactRoot: string): readonly ContextPacketArtifact[] {
  const repoPath = `${artifactRoot}/planning/${ALIGNMENT_FILE_NAME}`;
  const artifact = readArtifact(controlRoot, repoPath, 'alignment', 'whole-file');
  if (artifact === null) return [];
  const alignment = parseAlignmentOrNull(artifact.sections.map((section) => section.body).join('\n'), repoPath);
  if (alignment === null) return [];
  const sources = {
    a: readPositionDecisionSource(controlRoot, `${artifactRoot}/planning/a.md`),
    b: readPositionDecisionSource(controlRoot, `${artifactRoot}/planning/b.md`)
  };
  if (sources.a === null || sources.b === null) return [];
  try {
    assertAlignmentSources(alignment, { a: sources.a.table, b: sources.b.table }, repoPath);
  } catch (error) {
    if (error instanceof AlignmentError) return [];
    throw error;
  }
  return [artifact];
}

// The check phase's claim block: a genuinely legacy issue with no alignment has no claims block, but
// every alignment and source it names must parse and resolve before the block is built. A review is
// never handed a partial claim list dressed as the whole one.
export function riskClaimArtifacts(controlRoot: string, artifactRoot: string): readonly ContextPacketArtifact[] {
  const repoPath = `${artifactRoot}/planning/${ALIGNMENT_FILE_NAME}`;
  const artifact = readArtifact(controlRoot, repoPath, 'alignment', 'whole-file');
  if (artifact === null) return [];
  const alignment = parseAlignment(artifact.sections.map((section) => section.body).join('\n'), repoPath);
  const sources = {
    a: readRequiredPositionDecisionSource(controlRoot, `${artifactRoot}/planning/a.md`),
    b: readRequiredPositionDecisionSource(controlRoot, `${artifactRoot}/planning/b.md`)
  };
  const tables = { a: sources.a.table, b: sources.b.table };
  assertAlignmentSources(alignment, tables, repoPath);
  const body = renderRiskClaimsBody(collectRiskClaims(alignment, tables, repoPath));
  return [
    {
      role: 'risk-claims',
      path: repoPath,
      hash: contentDigest(Buffer.from(`${RISK_CLAIMS_HEADING}\n${body}`, 'utf8')),
      sections: [{ heading: RISK_CLAIMS_HEADING, body }]
    }
  ];
}

function parseAlignmentOrNull(raw: string, label: string): Alignment | null {
  try {
    return parseAlignment(raw, label);
  } catch (error) {
    if (error instanceof AlignmentError) return null;
    throw error;
  }
}

// The peer's own table resolves fork ids to claim ids; the peer's `# Position` resolves those to
// bodies. A peer whose table the codec refuses contributes no claims, for the same reason a refused
// alignment contributes no rows.
function peerClaimArtifact(
  source: PositionDecisionSource,
  forkIds: readonly DecisionForkId[]
): ContextPacketArtifact | null {
  if (!source.table.present) return null;
  const claimIds = source.table.rows.filter((row) => forkIds.includes(row.id)).flatMap((row) => row.claims);
  const claims = extractDeclaredClaims(source.markdown, claimIds);
  return claims.length === 0
    ? null
    : {
        role: 'peer-claims',
        path: source.repoPath,
        hash: contentDigest(source.bytes),
        sections: claims.map((claim) => ({ heading: claim.heading, body: claim.body }))
      };
}

function parseDecisionTableOrNull(markdown: string, label: string): DecisionTable | null {
  try {
    return parseDecisionTable(markdown, label);
  } catch (error) {
    if (error instanceof DecisionTableError) return null;
    throw error;
  }
}

export function planMarkdown(planArtifact: ContextPacketArtifact | undefined): string {
  return planArtifact === undefined ? '' : planArtifact.sections.map((section) => section.body).join('\n');
}

// The raw phase plan, read before the packet's read rule resolves artifacts: the check-review shape
// depends on the plan's review subsections, and the shape decides which artifact set is read at all.
export function phasePlanMarkdown(
  controlRoot: string,
  artifactRoot: string,
  folder: ContextPacketPhaseFolder | null
): string {
  if (folder === null) return '';
  const absolutePath = path.join(controlRoot, artifactRoot, folder, 'plan.md');
  return fs.existsSync(absolutePath) ? fs.readFileSync(absolutePath, 'utf8') : '';
}

// A pass after planning may cite an inherited anchor without reopening it, so the packet restates
// each anchor with the hash the generator observed — a changed hash is the instruction to reopen the
// live surface.
export function groundingAnchors(controlRoot: string, markdown: string): readonly ContextPacketGroundingAnchor[] {
  return parseGroundingAnchorRows(markdown).map((row) => ({
    ...row,
    hash: pathContentDigest(path.join(controlRoot, row.path))
  }));
}

// The configured index reduced to the scopes the issue's observed paths fall under: the anchors the
// plan already recorded, plus the changed files when the step's read rules include the diff. With no
// observed path the slice is empty and the pass reads `grounding.indexPath` whole, which is what it
// did before this existed.
export function groundingIndexArtifact(
  controlRoot: string,
  touchedPaths: readonly string[]
): ContextPacketArtifact | null {
  const grounding = readConfig(controlRoot).grounding;
  if (grounding === 'none' || grounding.index === undefined) return null;
  const absolutePath = path.join(controlRoot, grounding.index);
  if (!fs.existsSync(absolutePath)) return null;
  const bytes = fs.readFileSync(absolutePath);
  const slice = sliceGroundingIndex({
    markdown: bytes.toString('utf8'),
    indexedScopes: grounding.indexed_scopes ?? [],
    touchedPaths
  });
  return slice.sections.length === 0
    ? null
    : { role: 'grounding-index', path: grounding.index, hash: contentDigest(bytes), sections: slice.sections };
}
