#!/usr/bin/env bun

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { extractMockupCorpus } from '../../_shared/libraries/mockup-paragraph-coverage/scripts/lib/mockup-extractor';
import { normalizeText } from '../../_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer';
import { extractWriterFiles } from '../../_shared/libraries/mockup-paragraph-coverage/scripts/lib/writer-extractor';

const DISPOSITIONS = ['applied_design', 'applied_content', 'needs_operator', 'out_of_scope', 'already_applied'] as const;
type Disposition = (typeof DISPOSITIONS)[number];

interface SnapshotAnnotation {
  id: string;
  pageUrl: string;
  targetType: string;
  target: Record<string, unknown>;
  comment: string;
}

interface Snapshot {
  pulledAtIso: string;
  annotations: SnapshotAnnotation[];
}

interface ManifestEntry {
  id: string;
  fingerprint: string;
  disposition: Disposition;
  reason?: string;
  previous_fingerprint?: string;
  applied_text?: string;
  section_ids?: string[];
}

interface ManifestRound {
  round: number;
  base_file: string;
  snapshot_pulled_at: string;
  page_scope: string;
  entries: ManifestEntry[];
  touched_files: string[];
}

interface AppliedAnnotationsManifest {
  $schema: 'applied-annotations-v1';
  rounds: ManifestRound[];
}

interface ExpectedRound {
  round: number;
  snapshot: string;
  dispositions: Record<string, Disposition>;
}

interface ExpectedFixture {
  variant_sha256: string;
  rounds: ExpectedRound[];
}

interface FixtureResult {
  name: string;
  failures: string[];
}

const fixtureRoot = '.claude/skills/design-create-mockup/test/refine-fixtures';

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    const entries = Object.keys(value as Record<string, unknown>).sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson((value as Record<string, unknown>)[key])}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value);
}

export function annotationFingerprint(annotation: Pick<SnapshotAnnotation, 'comment' | 'targetType' | 'target'>): string {
  return createHash('sha256')
    .update(canonicalJson({ comment: annotation.comment, targetType: annotation.targetType, target: annotation.target }))
    .digest('hex');
}

export function normalizedTextSha256(content: string): string {
  return createHash('sha256').update(content.replace(/\r\n/g, '\n')).digest('hex');
}

function isDisposition(value: unknown): value is Disposition {
  return typeof value === 'string' && (DISPOSITIONS as readonly string[]).includes(value);
}

function isManifestEntry(value: unknown): value is ManifestEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.id === 'string'
    && typeof entry.fingerprint === 'string'
    && isDisposition(entry.disposition)
    && (entry.reason === undefined || typeof entry.reason === 'string')
    && (entry.previous_fingerprint === undefined || typeof entry.previous_fingerprint === 'string')
    && (entry.applied_text === undefined || typeof entry.applied_text === 'string')
    && (entry.section_ids === undefined || (Array.isArray(entry.section_ids) && entry.section_ids.every((id) => typeof id === 'string')));
}

function isManifestRound(value: unknown): value is ManifestRound {
  if (typeof value !== 'object' || value === null) return false;
  const round = value as Record<string, unknown>;
  return typeof round.round === 'number'
    && typeof round.base_file === 'string'
    && typeof round.snapshot_pulled_at === 'string'
    && typeof round.page_scope === 'string'
    && Array.isArray(round.entries) && round.entries.every(isManifestEntry)
    && Array.isArray(round.touched_files) && round.touched_files.every((file) => typeof file === 'string');
}

function isManifest(value: unknown): value is AppliedAnnotationsManifest {
  if (typeof value !== 'object' || value === null) return false;
  const manifest = value as Record<string, unknown>;
  return manifest.$schema === 'applied-annotations-v1'
    && Array.isArray(manifest.rounds) && manifest.rounds.every(isManifestRound);
}

function fixtureDirectories(root: string): string[] {
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = join(root, entry.name);
    if (!entry.isDirectory()) return [];
    if (existsSync(join(path, 'expected.json'))) return [path];
    return fixtureDirectories(path);
  });
}

function verifyRoundAgainstSnapshot(round: ManifestRound, snapshot: Snapshot, expected: ExpectedRound, failures: string[]): void {
  if (round.snapshot_pulled_at !== snapshot.pulledAtIso) {
    failures.push(`round ${round.round}: snapshot_pulled_at ${round.snapshot_pulled_at} != snapshot pulledAtIso ${snapshot.pulledAtIso}`);
  }
  const entryIds = round.entries.map((entry) => entry.id);
  if (new Set(entryIds).size !== entryIds.length) {
    failures.push(`round ${round.round}: duplicate entry ids`);
  }
  const snapshotIds = snapshot.annotations.map((annotation) => annotation.id).sort();
  if (JSON.stringify([...entryIds].sort()) !== JSON.stringify(snapshotIds)) {
    failures.push(`round ${round.round}: entry ids [${entryIds.join(', ')}] do not cover snapshot ids [${snapshotIds.join(', ')}] exactly (annotations must never be silently dropped)`);
  }
  for (const annotation of snapshot.annotations) {
    const entry = round.entries.find((candidate) => candidate.id === annotation.id);
    if (entry === undefined) continue;
    const recomputed = annotationFingerprint(annotation);
    if (entry.fingerprint !== recomputed) {
      failures.push(`round ${round.round} ${entry.id}: recorded fingerprint ${entry.fingerprint} != recipe fingerprint ${recomputed}`);
    }
    const wanted = expected.dispositions[annotation.id];
    if (entry.disposition !== wanted) {
      failures.push(`round ${round.round} ${entry.id}: disposition ${entry.disposition} != expected ${wanted}`);
    }
    if (entry.disposition === 'needs_operator' && (entry.reason === undefined || entry.reason.trim() === '')) {
      failures.push(`round ${round.round} ${entry.id}: needs_operator entry is missing a reason`);
    }
    if (entry.disposition === 'applied_content' && (entry.applied_text === undefined || entry.applied_text.trim() === '')) {
      failures.push(`round ${round.round} ${entry.id}: applied_content entry is missing applied_text`);
    }
  }
}

function verifyReentryRouting(rounds: ManifestRound[], failures: string[]): void {
  const seen = new Map<string, string>();
  for (const round of rounds) {
    for (const entry of round.entries) {
      const prior = seen.get(entry.id);
      if (prior !== undefined) {
        if (entry.fingerprint === prior && entry.disposition !== 'already_applied') {
          failures.push(`round ${round.round} ${entry.id}: identical fingerprint must route to already_applied, got ${entry.disposition}`);
        }
        if (entry.fingerprint !== prior) {
          if (entry.disposition !== 'needs_operator') {
            failures.push(`round ${round.round} ${entry.id}: changed fingerprint must route to needs_operator, got ${entry.disposition}`);
          }
          if (entry.previous_fingerprint !== prior) {
            failures.push(`round ${round.round} ${entry.id}: previous_fingerprint ${entry.previous_fingerprint} != prior recorded fingerprint ${prior}`);
          }
        }
      }
      seen.set(entry.id, entry.fingerprint);
    }
  }
}

function verifyVariantSourcesUnchanged(path: string, expected: ExpectedFixture, rounds: ManifestRound[], failures: string[]): void {
  const variantFiles = readdirSync(join(path, 'variants'));
  for (const file of variantFiles) {
    const digest = normalizedTextSha256(readFileSync(join(path, 'variants', file), 'utf8'));
    if (digest !== expected.variant_sha256) {
      failures.push(`variant source ${file} sha256 ${digest} != expected ${expected.variant_sha256} (base variants must stay unchanged)`);
    }
  }
  for (const round of rounds) {
    for (const touched of round.touched_files) {
      if (variantFiles.includes(touched)) {
        failures.push(`round ${round.round}: touched_files includes base variant source ${touched}`);
      }
    }
    if (!round.touched_files.includes('final.html')) {
      failures.push(`round ${round.round}: touched_files must include final.html`);
    }
  }
}

function verifySharedStringParity(path: string, rounds: ManifestRound[], failures: string[]): void {
  const corpus = extractMockupCorpus(join(path, 'deliverable', 'final.html'));
  const writerFiles = extractWriterFiles(join(path, 'content'));
  for (const round of rounds) {
    for (const entry of round.entries) {
      if (entry.disposition !== 'applied_content' || entry.applied_text === undefined) continue;
      const normalized = normalizeText(entry.applied_text);
      if (!corpus.normalized_text.includes(normalized)) {
        failures.push(`round ${round.round} ${entry.id}: applied_text is missing from final.html`);
      }
      const inWriter = writerFiles.some((file) => file.paragraphs.some((paragraph) => paragraph.normalized.includes(normalized)));
      if (!inWriter) {
        failures.push(`round ${round.round} ${entry.id}: applied_text is missing from the writer deliverable (shared-string parity)`);
      }
    }
  }
}

function runFixture(path: string): FixtureResult {
  const failures: string[] = [];
  const expected = JSON.parse(readFileSync(join(path, 'expected.json'), 'utf8')) as ExpectedFixture;
  const manifestRaw: unknown = JSON.parse(readFileSync(join(path, 'deliverable', '_applied-annotations.json'), 'utf8'));
  if (!isManifest(manifestRaw)) {
    return { name: path, failures: ['_applied-annotations.json does not match the applied-annotations-v1 round-block schema'] };
  }
  const rounds = manifestRaw.rounds;
  rounds.forEach((round, index) => {
    if (round.round !== index + 1) {
      failures.push(`round block at position ${index} carries round ${round.round}; rounds must append sequentially from 1`);
    }
  });
  if (rounds.length !== expected.rounds.length) {
    failures.push(`manifest has ${rounds.length} rounds, expected ${expected.rounds.length}`);
  }
  for (const expectedRound of expected.rounds) {
    const round = rounds.find((candidate) => candidate.round === expectedRound.round);
    if (round === undefined) {
      failures.push(`expected round ${expectedRound.round} is missing from the manifest`);
      continue;
    }
    const snapshot = JSON.parse(readFileSync(join(path, expectedRound.snapshot), 'utf8')) as Snapshot;
    verifyRoundAgainstSnapshot(round, snapshot, expectedRound, failures);
  }
  verifyReentryRouting(rounds, failures);
  verifyVariantSourcesUnchanged(path, expected, rounds, failures);
  verifySharedStringParity(path, rounds, failures);
  return { name: path, failures };
}

if (normalizedTextSha256('line one\r\nline two\r\n') !== normalizedTextSha256('line one\nline two\n')) {
  throw new Error('normalized text SHA-256 must be invariant across LF and CRLF checkouts');
}

const results = fixtureDirectories(fixtureRoot).map(runFixture);
const failed = results.filter((result) => result.failures.length > 0);
for (const result of results) {
  console.log(`${result.failures.length === 0 ? 'PASS' : 'FAIL'} ${result.name}`);
  for (const failure of result.failures) console.log(`  - ${failure}`);
}
if (failed.length > 0) throw new Error(`mockup refine fixture failures: ${failed.map((result) => result.name).join(', ')}`);
