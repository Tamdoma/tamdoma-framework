// Shared page-evidence check (plan D1): one function answering "does this
// satellite page unit's own evidence file truthfully describe the page body
// at its path". Called by the unit-outcomes evaluator, finalize-network's
// EVIDENCE_UNSTAMPED preflight, and verify-network; each caller hashes the
// page body itself, so the page hash arrives as an argument.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';

export interface PageEvidenceCheck {
  slug: string;
  evidencePath: string;
  pageBodySha256: string | null;
  // Pinned bytes win over the path read: callers that hash the same bytes
  // into a recorded revision pass them here so a write between validation
  // and hashing cannot swap the file under the check.
  evidenceBytes?: Buffer | null;
}

export interface ParsedPageEvidence {
  slug?: string;
  meta_description?: unknown;
  generation?: { body_sha256?: string } | undefined;
  anchor_judgments_body_sha256?: string;
  anchor_judgments?: unknown;
  claim_bindings?: unknown;
  topic_bindings?: unknown;
  refusals?: unknown;
  applied_ideas?: unknown;
  [key: string]: unknown;
}

export interface PageEvidenceResult { ok: boolean; reasons: string[]; doc: ParsedPageEvidence | null }

// The schema lives under the owning skill's data dir, so it is read by path
// (no JSON import) and compiled once at module load — the same Ajv2020
// construction verify-network.ts uses.
const validatePageEvidence = new Ajv2020({ allErrors: true, strict: false }).compile<ParsedPageEvidence>(
  JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../write-satellite-content/data/page-evidence.schema.json'), 'utf8')) as object
);

const EVIDENCE_DIR_MARKER = '/04-content/evidence/';
const NON_PAGE_UNIT_TYPES = ['dilutor_choice', 'chrome', 'display'];

// A satellite page unit: the write-satellite-batch skill, a unit_type other
// than the non-page kinds (absent unit_type counts as a page), and an
// evidence_path under a site's 04-content/evidence/ dir.
export function isSatellitePageUnit(unit: { skill?: unknown; unit_type?: unknown; evidence_path?: unknown }): boolean {
  return unit.skill === 'write-satellite-batch'
    && !NON_PAGE_UNIT_TYPES.includes(String(unit.unit_type ?? ''))
    && String(unit.evidence_path ?? '').includes(EVIDENCE_DIR_MARKER);
}

// The unit's slug is the evidence_path tail between /04-content/evidence/ and
// the trailing .json; nested slugs (contact/thank-you) keep the full tail.
// Callers run this under the isSatellitePageUnit branch; an unselected unit
// yields null.
export function unitSlug(unit: { evidence_path?: unknown }): string | null {
  const evidencePath = String(unit.evidence_path ?? '');
  const marker = evidencePath.indexOf(EVIDENCE_DIR_MARKER);
  if (marker === -1 || !evidencePath.endsWith('.json')) return null;
  const slug = evidencePath.slice(marker + EVIDENCE_DIR_MARKER.length, -'.json'.length);
  return slug === '' ? null : slug;
}

// evidence_missing covers absent, unreadable, and schema-invalid files (one
// reason for all three). page_unreadable (null page hash) short-circuits
// alone, skipping the hash comparisons. doc is the parsed object whenever it
// validated, even when content reasons fail the check.
export function checkPageEvidence(opts: PageEvidenceCheck): PageEvidenceResult {
  if (opts.pageBodySha256 === null) {
    return { ok: false, reasons: ['page_unreadable'], doc: null };
  }
  if (opts.evidenceBytes === null) {
    return { ok: false, reasons: ['evidence_missing'], doc: null };
  }
  let value: unknown;
  try {
    value = JSON.parse(opts.evidenceBytes !== undefined
      ? opts.evidenceBytes.toString('utf8')
      : readFileSync(opts.evidencePath, 'utf8'));
  } catch {
    return { ok: false, reasons: ['evidence_missing'], doc: null };
  }
  if (!validatePageEvidence(value)) {
    return { ok: false, reasons: ['evidence_missing'], doc: null };
  }
  const doc = value;
  const reasons: string[] = [];
  if (doc.slug !== opts.slug) reasons.push('slug_mismatch');
  if (doc.generation === undefined) {
    reasons.push('generation_missing');
  } else if (doc.generation.body_sha256 !== opts.pageBodySha256) {
    reasons.push('body_hash_mismatch');
  }
  if (doc.anchor_judgments_body_sha256 !== opts.pageBodySha256) {
    reasons.push('anchor_judgment_body_mismatch');
  }
  return { ok: reasons.length === 0, reasons, doc };
}
