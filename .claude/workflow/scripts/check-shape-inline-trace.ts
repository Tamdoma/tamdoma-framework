#!/usr/bin/env bun
/**
 * CHECK SHAPE INLINE TRACE - verifies a shape-inline trace receipt against the
 * D8/D9 condition set: live HEAD match, receipt shape, exactly one Skill
 * dispatch naming design-create-components, zero dispatches to the retired
 * design-shape-extraction-batch worker, zero child tool_use naming
 * compute-batch-assignments or writing _batch-assignments.yaml, a replayed
 * _sample-list.yaml holding the five stem-sampled unit ids with stem_totals
 * over all completed manifest units, five shape-manifests/*.yaml, one
 * _section-inventory.yaml written exactly once (one merge), checkChildTier
 * against the design-create-components frontmatter pin read from the current
 * checkout, and recorded artifact sha256s. First failure wins; the failure
 * name is stable kebab-case. Prints {"pass":bool,"failure":name|null}; exit 0
 * only when all conditions hold. No artifact file: stdout is the contract.
 *
 * Every path the receipt records is resolved relative to the receipt file's
 * directory, so a committed fixture dir replays after the recorded consumer is
 * gone (plan D9).
 *
 * Usage: bun .claude/workflow/scripts/check-shape-inline-trace.ts --receipt <path>
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import {
  checkChildTier,
  type SkillDispatchRecord,
  type TierCheck,
  type TraceReceipt,
  type TranscriptEntry,
} from './lib/session-trace';
import { extractFrontmatter, isFrontmatterError } from '../../hooks/infrastructure/frontmatter-utils';
import { defaultRoot } from './shared-utils';

export interface ShapeInlineExtension {
  fixture: 'stem-sampling';
  capture_command: string[];           // recorded argv verbatim
  claude_version: string;              // recorded at run time
  captured_at: string;                 // ISO UTC
  handoff_path: string;                // consumer-relative handoff
  expected_samples: string[];          // homepage, about, service-a, location-a, product-a
  sampled_unit_ids: string[];          // read from written _sample-list.yaml
  stem_totals: Record<string, number>;
  shape_manifest_paths: string[];      // five receipt-relative files under artifacts/shape-manifests/
  section_inventory_path: string;      // one merge output, receipt-relative
  section_inventory_write_count: number;
  child_tier: { model: string; effort: string; source: 'frontmatter-pin' };
  artifact_sha256: Record<string, string>; // transcript, sample list, manifests, inventory, manifest, handoff
}

export interface CheckResult {
  pass: boolean;
  failure: string | null;
}

type Receipt = TraceReceipt<ShapeInlineExtension>;

export const EXPECTED_SAMPLES = ['homepage', 'about', 'service-a', 'location-a', 'product-a'];

const SAMPLE_LIST_BASENAME = '_sample-list.yaml';
const SKILL_NAME = 'design-create-components';
const RETIRED_WORKER = 'design-shape-extraction-batch';
const RETIRED_SUBROUTINE = 'compute-batch-assignments';
const RETIRED_ASSIGNMENTS = '_batch-assignments.yaml';

const PASS: CheckResult = { pass: true, failure: null };

function fail(failure: string): CheckResult {
  return { pass: false, failure };
}

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export function readTranscriptEntries(filePath: string): TranscriptEntry[] {
  return fs
    .readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function liveHead(): string {
  const proc = Bun.spawnSync(['git', '-C', defaultRoot(), 'rev-parse', 'HEAD'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (proc.exitCode !== 0) {
    console.error('check-shape-inline-trace: git rev-parse HEAD failed: ' + proc.stderr.toString().trim());
    process.exit(2);
  }
  return proc.stdout.toString().trim();
}

function isAncestor(revision: string): boolean {
  const proc = Bun.spawnSync(['git', '-C', defaultRoot(), 'merge-base', '--is-ancestor', revision, 'HEAD'], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  return proc.exitCode === 0;
}

// Tree hash of <commit>:<path>, or null when the commit/path pair does not
// resolve in this object store.
function subtreeHash(commit: string, dir: string): string | null {
  const proc = Bun.spawnSync(['git', '-C', defaultRoot(), 'ls-tree', commit, '--', dir], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  if (proc.exitCode !== 0) return null;
  const line = proc.stdout.toString().trim();
  const match = line.match(/^\d+\s+tree\s+([0-9a-f]{40})\t/);
  return match ? match[1] : null;
}

const RECORDED_SKILL_DIR = '.claude/skills/' + SKILL_NAME;

function sourceBindingValid(sourceRevision: string): boolean {
  if (sourceRevision === liveHead() || isAncestor(sourceRevision)) return true;
  const recordedTree = subtreeHash(sourceRevision, RECORDED_SKILL_DIR);
  const headTree = subtreeHash('HEAD', RECORDED_SKILL_DIR);
  return recordedTree !== null && recordedTree === headTree;
}

// Receipt paths are receipt-relative (committed fixture) or absolute (live run
// dir); absolutes pass through unchanged.
function resolveReceiptPath(receiptDir: string, recorded: string): string {
  return path.isAbsolute(recorded) ? recorded : path.resolve(receiptDir, recorded);
}

function checkShape(receipt: Receipt): CheckResult | null {
  const ext = receipt.extension;
  if (!receipt.sessions || !receipt.gates || !ext) return fail('shape-invalid');
  if (receipt.sessions.length !== 1) return fail('shape-invalid');
  if (receipt.gates.length !== 0) return fail('shape-invalid');
  if (ext.fixture !== 'stem-sampling') return fail('shape-invalid');
  if (!Array.isArray(ext.capture_command) || ext.capture_command.length === 0) return fail('shape-invalid');
  if (typeof ext.claude_version !== 'string' || ext.claude_version === '') return fail('shape-invalid');
  if (typeof ext.captured_at !== 'string' || ext.captured_at === '') return fail('shape-invalid');
  if (typeof ext.handoff_path !== 'string' || ext.handoff_path === '') return fail('shape-invalid');
  if (!Array.isArray(ext.sampled_unit_ids) || ext.sampled_unit_ids.length !== EXPECTED_SAMPLES.length) return fail('shape-invalid');
  if (!ext.stem_totals || typeof ext.stem_totals !== 'object') return fail('shape-invalid');
  if (!Array.isArray(ext.shape_manifest_paths) || ext.shape_manifest_paths.length !== EXPECTED_SAMPLES.length) return fail('shape-invalid');
  if (ext.shape_manifest_paths.some((p) => typeof p !== 'string' || !p.endsWith('.yaml'))) return fail('shape-invalid');
  if (typeof ext.section_inventory_path !== 'string' || ext.section_inventory_path === '') return fail('shape-invalid');
  if (typeof ext.section_inventory_write_count !== 'number') return fail('shape-invalid');
  if (ext.child_tier?.source !== 'frontmatter-pin') return fail('shape-invalid');
  if (typeof ext.child_tier.model !== 'string' || typeof ext.child_tier.effort !== 'string') return fail('shape-invalid');
  if (!ext.artifact_sha256 || typeof ext.artifact_sha256 !== 'object') return fail('shape-invalid');
  return null;
}

export interface ToolUse { name: string; file_path: string | null; inputText: string }

// Every assistant tool_use block in a child transcript. file_path is set when
// the tool input carries one; inputText is the serialized input for substring
// scans. Same content shape run-context-acceptance.ts reads.
export function collectToolUses(entries: TranscriptEntry[]): ToolUse[] {
  const uses: ToolUse[] = [];
  for (const entry of entries) {
    if (entry.type !== 'assistant') continue;
    const content = (entry.message as { content?: unknown } | undefined)?.content;
    if (!Array.isArray(content)) continue;
    for (const block of content as Record<string, unknown>[]) {
      if (block.type !== 'tool_use' || typeof block.name !== 'string') continue;
      const input = block.input as { file_path?: unknown } | undefined;
      uses.push({
        name: block.name,
        file_path: typeof input?.file_path === 'string' ? input.file_path : null,
        inputText: JSON.stringify(block.input ?? {}),
      });
    }
  }
  return uses;
}

export function countWritesToPath(uses: ToolUse[], basename: string): number {
  return uses.filter((use) => use.name === 'Write' && use.file_path !== null && use.file_path.endsWith('/' + basename)).length;
}

// Completed-unit count in the recorded content manifest: stem_totals must
// aggregate every completed unit, not just the five sampled pages.
export function completedUnitCount(manifestYamlPath: string): number {
  const doc = yaml.load(fs.readFileSync(manifestYamlPath, 'utf8')) as { units?: { status?: unknown }[] };
  if (!Array.isArray(doc?.units)) throw new Error('manifest.yaml has no units array');
  return doc.units.filter((unit) => unit.status === 'complete').length;
}

export function summarizeSampleList(sampleListPath: string): { sampledUnitIds: string[]; stemTotals: Record<string, number> } {
  const doc = yaml.load(fs.readFileSync(sampleListPath, 'utf8')) as {
    samples?: { unit_id?: unknown }[];
    stem_totals?: Record<string, unknown>;
  };
  if (!Array.isArray(doc?.samples) || doc.samples.length === 0) {
    throw new Error('_sample-list.yaml holds no samples array');
  }
  const sampledUnitIds = doc.samples.map((sample) => {
    if (typeof sample.unit_id !== 'string') throw new Error('_sample-list.yaml sample missing unit_id');
    return sample.unit_id;
  });
  if (!doc.stem_totals || typeof doc.stem_totals !== 'object') {
    throw new Error('_sample-list.yaml holds no stem_totals map');
  }
  const stemTotals: Record<string, number> = {};
  for (const [stem, count] of Object.entries(doc.stem_totals)) {
    if (typeof count !== 'number') throw new Error('_sample-list.yaml stem_totals[' + stem + '] is not a number');
    stemTotals[stem] = count;
  }
  return { sampledUnitIds, stemTotals };
}

// The declared pin is read from the current checkout's SKILL.md frontmatter so
// the replayed child is compared against committed skill files, not recorded
// values (same rule as check-batch-lane-trace.ts). Exported for the run
// script, which reads the same pin from the consumer's SKILL.md copy.
export function skillPinFromFile(file: string): { model: string; effort: string } {
  const fm = extractFrontmatter(fs.readFileSync(file, 'utf8'));
  if (fm === null || isFrontmatterError(fm) || typeof fm.model !== 'string' || typeof fm.effort !== 'string') {
    throw new Error('check-shape-inline-trace: cannot read model/effort pin from ' + file);
  }
  return { model: fm.model, effort: fm.effort };
}

function designSkillPin(): { model: string; effort: string } {
  return skillPinFromFile(path.join(defaultRoot(), '.claude', 'skills', SKILL_NAME, 'SKILL.md'));
}

function checkTranscript(receipt: Receipt, transcriptPath: string): CheckResult | null {
  if (!fs.existsSync(transcriptPath)) return fail('transcript-missing');
  const uses = collectToolUses(readTranscriptEntries(transcriptPath));

  if (uses.some((use) => use.inputText.includes(RETIRED_SUBROUTINE))) return fail('batch-tool-use');
  if (uses.some((use) => use.inputText.includes(RETIRED_ASSIGNMENTS))) return fail('batch-tool-use');

  const inventoryWrites = countWritesToPath(uses, path.basename(receipt.extension.section_inventory_path));
  if (receipt.extension.section_inventory_write_count !== inventoryWrites) return fail('inventory-count-mismatch');
  if (inventoryWrites !== 1) return fail('inventory-write-count');
  return null;
}

function checkSampleArtifacts(receipt: Receipt, receiptDir: string): CheckResult | null {
  const sampleListKey = Object.keys(receipt.extension.artifact_sha256).find((key) => key.endsWith(SAMPLE_LIST_BASENAME));
  if (sampleListKey === undefined) return fail('shape-invalid');
  const sampleListPath = resolveReceiptPath(receiptDir, sampleListKey);

  let summary: { sampledUnitIds: string[]; stemTotals: Record<string, number> };
  try {
    summary = summarizeSampleList(sampleListPath);
  } catch {
    return fail('sample-list-invalid');
  }

  const expected = JSON.stringify(EXPECTED_SAMPLES);
  if (JSON.stringify(receipt.extension.expected_samples) !== expected) return fail('sample-mismatch');
  if (JSON.stringify(receipt.extension.sampled_unit_ids) !== expected) return fail('sample-mismatch');
  if (JSON.stringify(summary.sampledUnitIds) !== expected) return fail('sample-mismatch');

  const recordedTotals = receipt.extension.stem_totals;
  const replayedKeys = Object.keys(summary.stemTotals);
  const recordedKeys = Object.keys(recordedTotals);
  if (replayedKeys.length !== recordedKeys.length || replayedKeys.some((key) => recordedTotals[key] !== summary.stemTotals[key])) {
    return fail('stem-totals-mismatch');
  }

  const manifestKey = Object.keys(receipt.extension.artifact_sha256).find(
    (key) => key.endsWith('manifest.yaml') && !key.includes('shape-manifests'),
  );
  if (manifestKey === undefined) return fail('shape-invalid');
  try {
    const completed = completedUnitCount(resolveReceiptPath(receiptDir, manifestKey));
    const total = Object.values(summary.stemTotals).reduce((sum, count) => sum + count, 0);
    if (total !== completed) return fail('stem-totals-mismatch');
  } catch {
    return fail('stem-totals-mismatch');
  }
  return null;
}

function checkOutputArtifacts(receipt: Receipt, receiptDir: string): CheckResult | null {
  for (const recorded of receipt.extension.shape_manifest_paths) {
    if (!fs.existsSync(resolveReceiptPath(receiptDir, recorded))) return fail('manifest-missing');
  }
  if (!fs.existsSync(resolveReceiptPath(receiptDir, receipt.extension.section_inventory_path))) return fail('inventory-missing');
  return null;
}

export function checkShapeInlineTrace(receipt: Receipt, receiptDir: string): CheckResult {
  // A committed receipt binds to the skill source it recorded, not to commit
  // identity: a merge rebase rewrites every commit SHA on the branch, so a
  // literal revision/ancestor pin can never survive the required solo merge.
  // `git ls-tree` at the recorded commit and at HEAD yields identical subtree
  // hashes whenever the skill source under test is unchanged — which is the
  // invariant that makes the recording valid evidence. A rebase that actually
  // changes the skill source produces a different tree hash and still fails.
  if (!sourceBindingValid(receipt.source_revision)) {
    return fail('revision-mismatch');
  }

  const shape = checkShape(receipt);
  if (shape) return shape;

  const dispatches = receipt.sessions.flatMap((session) => session.dispatches);
  if (dispatches.some((dispatch) => dispatch.skill === RETIRED_WORKER)) return fail('batch-skill-dispatch');
  if (dispatches.length !== 1 || dispatches[0].skill !== SKILL_NAME) return fail('dispatch-count');

  const dispatch = dispatches[0];
  const transcriptPath = resolveReceiptPath(receiptDir, dispatch.child_transcript_path);
  const transcript = checkTranscript(receipt, transcriptPath);
  if (transcript) return transcript;

  const pin = designSkillPin();
  if (receipt.extension.child_tier.model !== pin.model || receipt.extension.child_tier.effort !== pin.effort) {
    return fail('child-tier-mismatch');
  }
  const tier: TierCheck = checkChildTier(
    { ...dispatch, child_transcript_path: transcriptPath },
    { path: transcriptPath, entries: readTranscriptEntries(transcriptPath) },
    pin,
  );
  if (!tier.pass) return tier;

  const samples = checkSampleArtifacts(receipt, receiptDir);
  if (samples) return samples;

  const outputs = checkOutputArtifacts(receipt, receiptDir);
  if (outputs) return outputs;

  for (const [recorded, expected] of Object.entries(receipt.extension.artifact_sha256)) {
    const abs = resolveReceiptPath(receiptDir, recorded);
    if (!fs.existsSync(abs) || sha256File(abs) !== expected) return fail('artifact-changed');
  }

  return PASS;
}

function argValue(args: string[], flag: string): string {
  const index = args.indexOf(flag);
  if (index < 0 || index + 1 >= args.length) {
    console.error('check-shape-inline-trace: missing ' + flag + ' <path>');
    process.exit(2);
  }
  return args[index + 1];
}

export function main(): void {
  const receiptPath = argValue(process.argv.slice(2), '--receipt');
  if (!fs.existsSync(receiptPath)) {
    console.log(JSON.stringify(fail('missing committed receipt')));
    process.exit(1);
  }
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as Receipt;
  const result = checkShapeInlineTrace(receipt, path.dirname(path.resolve(receiptPath)));
  console.log(JSON.stringify(result));
  process.exit(result.pass ? 0 : 1);
}

if (import.meta.main) {
  main();
}
