#!/usr/bin/env bun

import type {
  ContextPacket,
  ContextPacketArtifact,
  ContextPacketSection,
  ContextPacketSizeReport
} from './context-packet-model';
import {
  CONTEXT_PACKET_ADVISORY_BYTES,
  CONTEXT_PACKET_MAX_BYTES,
  CONTEXT_PACKET_PROTOCOL,
  CONTEXT_PACKET_SLOT_SECTIONS,
  CONTEXT_PACKET_STALENESS_CONTRACT,
  ContextPacketSizeError
} from './context-packet-model';
import type { ContextPacketSlotSection } from './context-packet-model';
import { renderExecutionPolicyScopeNote } from './execution-policy';

// Pure rendering: no filesystem, no process, no clock. Two packets built from the same repository
// state render byte-identically, which is what lets a consumer compare hashes instead of prose.

const SECTION_HEADINGS: readonly string[] = CONTEXT_PACKET_SLOT_SECTIONS;

// A slot file's canonical headings, in the canonical order, so an extracted section list is a
// property of the file's content rather than of the order the reader asked for sections.
export function extractSlotSections(
  markdown: string,
  permitted: readonly ContextPacketSlotSection[]
): readonly ContextPacketSection[] {
  const lines = markdown.split(/\r?\n/);
  const starts = lines.flatMap((line, index) => {
    const heading = SECTION_HEADINGS.find((candidate) => line.trimEnd() === candidate);
    return heading === undefined ? [] : [{ heading, index }];
  });
  return starts
    .filter((start) => (permitted as readonly string[]).includes(start.heading))
    .map((start) => {
      const next = starts.find((candidate) => candidate.index > start.index);
      return {
        heading: start.heading,
        body: lines
          .slice(start.index + 1, next === undefined ? lines.length : next.index)
          .join('\n')
          .replace(/\s+$/, '')
      };
    });
}

// A phase brief's sections, unlike a slot file's, are not a closed list: a plan carries whatever
// headings its lane wrote. So the boundary is structural — every level-2 heading ends the previous
// section — and `### ` subsections stay inside the `## ` container that owns them, which is what
// keeps `### Review - A` and `### Review - B` attached to `## Review Addendum`.
export function extractPlanSections(markdown: string, permitted: readonly string[]): readonly ContextPacketSection[] {
  const lines = markdown.split(/\r?\n/);
  const starts = lines.flatMap((line, index) => (/^##\s+\S/.test(line) ? [{ heading: line.trimEnd(), index }] : []));
  return starts
    .filter((start) => permitted.includes(start.heading))
    .map((start) => {
      const next = starts.find((candidate) => candidate.index > start.index);
      return {
        heading: start.heading,
        body: lines
          .slice(start.index + 1, next === undefined ? lines.length : next.index)
          .join('\n')
          .replace(/\s+$/, '')
      };
    });
}

function renderJsonLine(label: string, value: unknown): string {
  return `${label} ${JSON.stringify(value)}`;
}

function renderArtifact(artifact: ContextPacketArtifact): string {
  const body = artifact.sections
    .map((section) => [section.heading, section.body].filter((part) => part.length > 0).join('\n'))
    .join('\n\n');
  return [
    `--- artifact ${artifact.role} ${artifact.path} ${artifact.hash} ---`,
    body,
    `--- end ${artifact.path} ---`
  ].join('\n');
}

// Ordered most-stable first so the rest of the pass appends monotonically to a cached prefix: the
// protocol line, then the two blocks that are pure functions of the step key, then the target, then
// the volatile evidence.
export function renderContextPacket(packet: ContextPacket): string {
  const executionPolicy = renderJsonLine('execution-policy', packet.executionPolicy);
  const scopeNote = renderExecutionPolicyScopeNote(packet.action.semanticKey);
  const blocks: string[] = [
    `=== ${CONTEXT_PACKET_PROTOCOL} ===`,
    renderJsonLine('action', packet.action),
    scopeNote === undefined ? executionPolicy : `${executionPolicy}\n${scopeNote}`,
    renderJsonLine('staleness', CONTEXT_PACKET_STALENESS_CONTRACT),
    renderJsonLine('target', packet.target),
    renderJsonLine('grounding', packet.grounding),
    renderJsonLine('run-status', packet.runStatus)
  ];
  if (packet.blockRecovery !== undefined) blocks.push(renderJsonLine('block-recovery', packet.blockRecovery));
  if (packet.diff !== undefined) blocks.push(renderJsonLine('diff', packet.diff));
  if (packet.recovery !== undefined) blocks.push(renderJsonLine('recovery', packet.recovery));
  if (packet.verification !== undefined) blocks.push(renderJsonLine('verification', packet.verification));
  blocks.push(
    renderJsonLine(
      'artifacts',
      packet.artifacts.map((artifact) => ({ role: artifact.role, path: artifact.path, hash: artifact.hash }))
    )
  );
  for (const artifact of packet.artifacts) blocks.push(renderArtifact(artifact));
  blocks.push(`=== end ${CONTEXT_PACKET_PROTOCOL} ===`);
  return `${blocks.join('\n\n')}\n`;
}

function sizeReportFor(packet: ContextPacket, rendered: string, maxBytes: number): ContextPacketSizeReport {
  const renderedBytes = Buffer.byteLength(rendered, 'utf8');
  return {
    renderedBytes,
    advisoryBytes: CONTEXT_PACKET_ADVISORY_BYTES,
    maxBytes,
    overAdvisory: renderedBytes > CONTEXT_PACKET_ADVISORY_BYTES,
    refused: renderedBytes > maxBytes,
    artifacts: packet.artifacts.map((artifact) => ({
      role: artifact.role,
      path: artifact.path,
      bytes: Buffer.byteLength(renderArtifact(artifact), 'utf8')
    }))
  };
}

// The single definition of what a packet costs, for callers that want the number without the packet.
// It renders, because the only honest measure of the wire form is the wire form.
export function measureContextPacket(
  packet: ContextPacket,
  maxBytes = CONTEXT_PACKET_MAX_BYTES
): ContextPacketSizeReport {
  return sizeReportFor(packet, renderContextPacket(packet), maxBytes);
}

// Only `maxBytes` gates delivery. Exceeding the advisory says the target's artifacts have outgrown a
// cheap bootstrap, which is a fact about the artifacts and not a reason to withhold input the step's
// read rules declare legal — refusing costs the pass more than delivering does.
export function renderBoundedContextPacket(packet: ContextPacket, maxBytes = CONTEXT_PACKET_MAX_BYTES): string {
  const rendered = renderContextPacket(packet);
  const size = sizeReportFor(packet, rendered, maxBytes);
  if (size.refused)
    throw new ContextPacketSizeError({
      stepKey: packet.action.stepKey,
      renderedBytes: size.renderedBytes,
      maxBytes: size.maxBytes,
      artifacts: size.artifacts
    });
  return rendered;
}
