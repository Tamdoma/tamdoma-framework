#!/usr/bin/env bun
/**
 * CHECK CONTEXT ACCEPTANCE - re-verifies recorded scripted-run evidence without
 * rerunning Claude Code.
 *
 * Reads every <evidence-dir>/cases/<name>/evidence.json written by
 * run-context-acceptance.ts, validates the shared evidence schema, re-derives
 * each case's verdict from its recorded artifact by calling the REAL
 * context-delivery classifier (checkContextDelivery for transcripts; the same
 * classifier plus the inject-context refusal reasons over the Skill failure
 * text for failure records), runs the per-case extra checks, and optionally
 * exports the artifacts as committed replay fixtures with --record.
 *
 * Evidence schema (contract with the run driver): case, claude_version, argv,
 * cwd, started_at, finished_at (UTC ISO), wall_seconds, session_id,
 * tokens {input,output,cache_read,cache_creation} (each number|null),
 * transcript_path (string|null), failure_path (string|null),
 * observed {kind: transcript|skill-failure|launch-failure,
 *           verdict: string|null, detail: string}, passed (boolean), notes
 * (string|null). kind=transcript requires transcript_path + agent_id;
 * kind=skill-failure requires failure_path; kind=launch-failure derives from
 * failure_path when set else observed.detail.
 *
 * Extension fields required on cases named in evidence.case: near-limit needs
 * build_length (number in [270000,279900]) and fact_found (boolean true);
 * page-failure needs slot_released (boolean true) and hook_log_path. The hook
 * log is JSONL (or text) carrying the events authority-open and
 * fixture-grown, each with an ISO timestamp; the check passes when
 * authority-open precedes fixture-grown.
 *
 * Verdicts are exact strings: 'ok' or a bare reason word. checkContextDelivery
 * evidence strings "context-delivery <reason> (<detail>)" reduce to the
 * reason word. Failure text is classified by: reason=<word> (the
 * inject-context refusal format, e.g. context-over-limit), classifyDelivery
 * over the text (for failure records embedding prompt material such as the
 * shell-disabled policy line), a bare DELIVERY_REASONS substring scan, then
 * the host error word unrecognized_model; unclassifiable text derives null.
 *
 * --record copies each passing case's artifact to
 * .claude/hooks/tests/fixtures/context-delivery/recordings/<case-dir>/
 * transcript.jsonl (or failure.json for no-fork kinds), writes meta.json
 * (capture argv, claude version, UTC date, expected verdict) and refreshes
 * the recordings.json index. It runs only when every recorded case passes.
 *
 * Usage:
 *   bun .claude/workflow/scripts/check-context-acceptance.ts --evidence-dir <dir> [--record]
 *   bun .claude/workflow/scripts/check-context-acceptance.ts --help
 */

import * as fs from 'fs';
import * as path from 'path';
import {
  checkContextDelivery,
  classifyDelivery,
  DELIVERY_REASONS,
} from '../../hooks/infrastructure/context-delivery';
import { defaultRoot } from './shared-utils';
import { readJsonl, sumUsage, mergeTokens, phaseLogComplete, fontFileDecodes, type ArchivedDispatch } from './run-context-acceptance';

const RECORDINGS_ROOT = path.join(
  defaultRoot(),
  '.claude',
  'hooks',
  'tests',
  'fixtures',
  'context-delivery',
  'recordings',
);

const OBSERVED_KINDS = ['transcript', 'skill-failure', 'launch-failure'] as const;
type ObservedKind = (typeof OBSERVED_KINDS)[number];

const BUILD_LENGTH_MIN = 270000;
const BUILD_LENGTH_MAX = 279900;
const AUTHORITY_EVENT = 'authority-open';
const GROWTH_EVENT = 'fixture-grown';

const TOKEN_FIELDS = ['input', 'output', 'cache_read', 'cache_creation'] as const;
const EVIDENCE_FIELDS = [
  'case',
  'claude_version',
  'argv',
  'cwd',
  'started_at',
  'finished_at',
  'wall_seconds',
  'session_id',
  'tokens',
  'transcript_path',
  'failure_path',
  'observed',
  'passed',
  'notes',
] as const;

export interface CaseEvidence {
  case: string;
  claude_version: string;
  argv: string[];
  cwd: string;
  started_at: string;
  finished_at: string;
  wall_seconds: number;
  session_id: string;
  tokens: Record<(typeof TOKEN_FIELDS)[number], number | null>;
  transcript_path: string | null;
  failure_path: string | null;
  observed: { kind: ObservedKind; verdict: string | null; detail: string };
  passed: boolean;
  notes: string | null;
  agent_id?: string;
  build_length?: number;
  fact_found?: boolean;
  slot_released?: boolean;
  hook_log_path?: string;
  dispatches?: ArchivedDispatch[];
  parent_transcript_path?: string;
  late_token?: string;
  fresh_checks?: Record<string, boolean>;
  regroup?: {
    batches_before: number;
    batches_after: number;
    max_units_before: number;
    max_units_after: number;
    before_over_limit: boolean;
    fit_log: string;
    before_yaml: string;
    after_yaml: string;
  };
}

export interface CaseResult {
  name: string;
  dir: string;
  case: string;
  kind: string;
  recorded: string | null;
  derived: string | null;
  pass: boolean;
  failure: string | null;
  detail: string | null;
}

interface CaseOutcome {
  result: CaseResult;
  evidence: CaseEvidence | null;
}

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Named field errors; the driver writes every listed field or the case fails.
// caseName is evidence.case (falling back to the dir name before schema
// validation proves it) and selects the per-case extension requirements.
function schemaErrors(raw: Record<string, unknown>, caseName: string): string[] {
  const errors: string[] = [];
  for (const field of EVIDENCE_FIELDS) {
    if (!(field in raw)) errors.push(`missing field ${field}`);
  }
  if (errors.length > 0) return errors;

  if (typeof raw.case !== 'string' || raw.case === '') errors.push('case must be a non-empty string');
  if (typeof raw.claude_version !== 'string' || raw.claude_version === '') errors.push('claude_version must be a non-empty string');
  if (!Array.isArray(raw.argv) || raw.argv.some((a) => typeof a !== 'string')) errors.push('argv must be a string array');
  if (typeof raw.cwd !== 'string' || raw.cwd === '') errors.push('cwd must be a non-empty string');
  if (typeof raw.started_at !== 'string' || raw.started_at === '') errors.push('started_at must be a non-empty string');
  if (typeof raw.finished_at !== 'string' || raw.finished_at === '') errors.push('finished_at must be a non-empty string');
  if (typeof raw.wall_seconds !== 'number' || raw.wall_seconds < 0) errors.push('wall_seconds must be a non-negative number');
  if (typeof raw.session_id !== 'string' || raw.session_id === '') errors.push('session_id must be a non-empty string');
  if (raw.transcript_path !== null && typeof raw.transcript_path !== 'string') errors.push('transcript_path must be a string or null');
  if (raw.failure_path !== null && typeof raw.failure_path !== 'string') errors.push('failure_path must be a string or null');
  if (typeof raw.passed !== 'boolean') errors.push('passed must be a boolean');
  if (raw.notes !== null && typeof raw.notes !== 'string') errors.push('notes must be a string or null');

  if (!isRecord(raw.tokens)) {
    errors.push('tokens must be an object');
  } else {
    for (const field of TOKEN_FIELDS) {
      if (!(field in raw.tokens)) errors.push(`tokens missing ${field}`);
      else if (raw.tokens[field] !== null && typeof raw.tokens[field] !== 'number') errors.push(`tokens.${field} must be a number or null`);
    }
  }

  if (!isRecord(raw.observed)) {
    errors.push('observed must be an object');
  } else {
    if (typeof raw.observed.kind !== 'string' || !(OBSERVED_KINDS as readonly string[]).includes(raw.observed.kind)) {
      errors.push(`observed.kind must be one of ${OBSERVED_KINDS.join('|')}`);
    }
    if (raw.observed.verdict !== null && typeof raw.observed.verdict !== 'string') errors.push('observed.verdict must be a string or null');
    if (typeof raw.observed.detail !== 'string') errors.push('observed.detail must be a string');
  }
  if (errors.length > 0) return errors;

  const kind = (raw.observed as { kind: string }).kind;
  if (kind === 'transcript') {
    if (typeof raw.transcript_path !== 'string' || raw.transcript_path === '') errors.push('kind=transcript requires transcript_path');
    if (typeof raw.agent_id !== 'string' || raw.agent_id === '') errors.push('kind=transcript requires agent_id');
  }
  if (kind === 'skill-failure' && (typeof raw.failure_path !== 'string' || raw.failure_path === '')) {
    errors.push('kind=skill-failure requires failure_path');
  }
  if (caseName === 'near-limit') {
    if (typeof raw.build_length !== 'number') errors.push('near-limit requires build_length');
    if (raw.fact_found !== true) errors.push('near-limit requires fact_found');
  }
  if (caseName === 'page-failure') {
    if (typeof raw.slot_released !== 'boolean') errors.push('page-failure requires slot_released');
    if (typeof raw.hook_log_path !== 'string' || raw.hook_log_path === '') errors.push('page-failure requires hook_log_path');
  }
  if (caseName === 'combined') {
    if (kind !== 'transcript') errors.push('combined requires child transcripts');
    if (typeof raw.parent_transcript_path !== 'string' || raw.parent_transcript_path === '') {
      errors.push('combined requires parent_transcript_path');
    }
    if (!Array.isArray(raw.dispatches) || raw.dispatches.length !== 2) {
      errors.push('combined requires two archived dispatches');
    } else {
      for (const dispatch of raw.dispatches) {
        if (!isRecord(dispatch)) {
          errors.push('combined dispatch must be an object');
        } else {
          for (const field of ['skill', 'agent_id', 'transcript_path']) {
            if (typeof dispatch[field] !== 'string' || dispatch[field] === '') {
              errors.push(`combined dispatch requires ${field}`);
            }
          }
        }
      }
    }
  }
  if (caseName === 'oversize-handoff') {
    if (typeof raw.late_token !== 'string' || raw.late_token === '') errors.push('oversize-handoff requires late_token');
  }
  if (caseName === 'new-site') {
    const checks = raw.fresh_checks;
    if (!isRecord(checks)) {
      errors.push('new-site requires fresh_checks');
    } else {
      for (const key of ['scaffold', 'tailwind', 'collections', 'fonts', 'shared_data', 'assignments', 'phase_log']) {
        if (typeof checks[key] !== 'boolean') errors.push('new-site fresh_checks missing boolean ' + key);
      }
    }
  }
  if (caseName === 'batch-slot') {
    const regroup = raw.regroup;
    if (!isRecord(regroup)) {
      errors.push('batch-slot requires regroup');
    } else {
      for (const key of ['batches_before', 'batches_after', 'max_units_before', 'max_units_after']) {
        if (typeof regroup[key] !== 'number') errors.push('batch-slot regroup missing number ' + key);
      }
      if (regroup.before_over_limit !== true) errors.push('batch-slot regroup requires before_over_limit:true');
      for (const key of ['fit_log', 'before_yaml', 'after_yaml']) {
        if (typeof regroup[key] !== 'string' || (regroup[key] as string) === '') errors.push('batch-slot regroup missing path ' + key);
      }
    }
  }
  return errors;
}

// argv contract: the skip flag is forbidden and the Skill tool must be the
// only allowed tool argument (--allowedTools Skill as split or =joined args).
function argvError(argv: string[]): string | null {
  if (argv.includes('--dangerously-skip-permissions')) return 'argv carries --dangerously-skip-permissions';
  const joined = argv.join(' ');
  const allowed = /(?:^| )--allowedTools(?:=| )\S*\bSkill\b/.test(joined);
  if (!allowed) return 'argv lacks --allowedTools Skill';
  return null;
}

// ---------------------------------------------------------------------------
// Artifact resolution and verdict re-derivation
// ---------------------------------------------------------------------------

// Artifacts live beside evidence.json (the driver copies them in); absolute
// paths that still exist are used verbatim, other paths resolve against the
// case dir then the evidence dir.
function resolveArtifact(value: string, caseDir: string, evidenceDir: string): string {
  if (fs.existsSync(value)) return value;
  const inCase = path.resolve(caseDir, value);
  if (fs.existsSync(inCase)) return inCase;
  const byName = path.join(caseDir, path.basename(value));
  if (fs.existsSync(byName)) return byName;
  return path.resolve(evidenceDir, value);
}

// Verdict words out of a Skill/launch failure record, in precedence order:
// reason=<word> (inject-context refusal format), classifyDelivery over the
// text, a bare DELIVERY_REASONS substring scan, then unrecognized_model.
// Unclassifiable text derives null.
export function classifyFailureEvidence(text: string): string | null {
  const refusal = /reason=([a-z][a-z-]*)/.exec(text);
  if (refusal !== null) return refusal[1];
  const verdict = classifyDelivery(text);
  if (verdict.status === 'ok') return 'ok';
  const match = /^context-delivery ([a-z-]+)/.exec(verdict.evidence);
  if (match !== null && match[1] !== 'incomplete') return match[1];
  for (const reason of DELIVERY_REASONS) {
    if (reason !== 'incomplete' && text.includes(reason)) return reason;
  }
  if (text.includes('unrecognized_model')) return 'unrecognized_model';
  if (match !== null && match[1] === 'incomplete') return 'incomplete';
  return null;
}

function deriveVerdict(
  evidence: CaseEvidence,
  caseDir: string,
  evidenceDir: string,
): { derived: string | null; failure?: undefined } | { failure: string; detail: string } {
  if (evidence.observed.kind === 'transcript') {
    const transcriptPath = resolveArtifact(evidence.transcript_path as string, caseDir, evidenceDir);
    if (!fs.existsSync(transcriptPath)) return { failure: 'artifact-missing', detail: transcriptPath };
    const verdict = checkContextDelivery({ transcriptPath, agentId: evidence.agent_id ?? null });
    if (verdict.status === 'ok') return { derived: 'ok' };
    const match = /^context-delivery ([a-z-]+)/.exec(verdict.evidence);
    return { derived: match !== null ? match[1] : verdict.evidence };
  }
  let text: string;
  if (typeof evidence.failure_path === 'string' && evidence.failure_path !== '') {
    const failurePath = resolveArtifact(evidence.failure_path, caseDir, evidenceDir);
    if (!fs.existsSync(failurePath)) return { failure: 'artifact-missing', detail: failurePath };
    text = fs.readFileSync(failurePath, 'utf8');
  } else {
    text = evidence.observed.detail;
  }
  return { derived: classifyFailureEvidence(text) };
}

// ---------------------------------------------------------------------------
// Per-case extra checks
// ---------------------------------------------------------------------------

interface LogEvent {
  event: string;
  at: number;
}

const ISO_STAMP = /(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)/;

function hookLogEvents(logPath: string): LogEvent[] {
  const events: LogEvent[] = [];
  for (const line of fs.readFileSync(logPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    let event: string | null = null;
    let stamp: string | null = null;
    try {
      const parsed = JSON.parse(line) as Record<string, unknown>;
      if (typeof parsed.event === 'string') event = parsed.event;
      for (const key of ['at', 'ts', 'timestamp', 'time']) {
        if (typeof parsed[key] === 'string') stamp = parsed[key] as string;
      }
      if (stamp === null) {
        const m = ISO_STAMP.exec(line);
        if (m !== null) stamp = m[1];
      }
    } catch {
      const m = ISO_STAMP.exec(line);
      if (m !== null) stamp = m[1];
      if (line.includes(AUTHORITY_EVENT)) event = AUTHORITY_EVENT;
      else if (line.includes(GROWTH_EVENT)) event = GROWTH_EVENT;
    }
    if (event !== null && stamp !== null) {
      const at = Date.parse(stamp);
      if (!Number.isNaN(at)) events.push({ event, at });
    }
  }
  return events;
}

function checkPageFailure(evidence: CaseEvidence, caseDir: string, evidenceDir: string): { failure: string; detail: string } | null {
  if (evidence.slot_released !== true) return { failure: 'slot-not-released', detail: 'slot_released is not true' };
  const logPath = resolveArtifact(evidence.hook_log_path as string, caseDir, evidenceDir);
  if (!fs.existsSync(logPath)) return { failure: 'artifact-missing', detail: logPath };
  const events = hookLogEvents(logPath);
  const opened = events.find((e) => e.event === AUTHORITY_EVENT);
  const grown = events.find((e) => e.event === GROWTH_EVENT);
  if (opened === undefined || grown === undefined) {
    return { failure: 'authority-order', detail: `hook log lacks ${AUTHORITY_EVENT} or ${GROWTH_EVENT}` };
  }
  // Tie is admissible: equal timestamps still prove the authority opened
  // before or at fixture growth; only a strict inversion fails.
  if (opened.at > grown.at) {
    return {
      failure: 'authority-order',
      detail: `${AUTHORITY_EVENT} ${new Date(opened.at).toISOString()} after ${GROWTH_EVENT} ${new Date(grown.at).toISOString()}`,
    };
  }
  return null;
}

function checkNearLimit(evidence: CaseEvidence): { failure: string; detail: string } | null {
  const length = evidence.build_length as number;
  if (length < BUILD_LENGTH_MIN || length > BUILD_LENGTH_MAX) {
    return { failure: 'build-length-out-of-range', detail: `build_length ${length} outside [${BUILD_LENGTH_MIN}, ${BUILD_LENGTH_MAX}]` };
  }
  return null;
}

// First sidechain user prompt's text out of a transcript (the injected build
// the worker saw). Own entry->text mapping; the production promptText in
// context-delivery.ts is not exported.
function transcriptFirstPrompt(transcriptPath: string): string | null {
  for (const line of fs.readFileSync(transcriptPath, 'utf8').split('\n')) {
    if (line.trim() === '') continue;
    let entry: Record<string, unknown>;
    try {
      entry = JSON.parse(line) as Record<string, unknown>;
    } catch {
      continue;
    }
    if (entry.type !== 'user' || entry.isSidechain !== true) continue;
    const content = (entry.message as { content?: unknown } | undefined)?.content;
    if (typeof content === 'string') return content;
    if (!Array.isArray(content)) return null;
    return content
      .filter((b): b is { type: 'text'; text: string } =>
        typeof b === 'object' && b !== null
        && (b as { type?: unknown }).type === 'text'
        && typeof (b as { text?: unknown }).text === 'string')
      .map((b) => b.text)
      .join('');
  }
  return null;
}

// F3: the reported token must occur exactly once in the injected prompt and
// only after the page-1 fingerprint, or the worker could answer from page 1.
function checkOversizeHandoff(evidence: CaseEvidence, caseDir: string, evidenceDir: string): { failure: string; detail: string } | null {
  const token = evidence.late_token as string;
  const transcriptPath = resolveArtifact(evidence.transcript_path as string, caseDir, evidenceDir);
  if (!fs.existsSync(transcriptPath)) return { failure: 'artifact-missing', detail: transcriptPath };
  const prompt = transcriptFirstPrompt(transcriptPath);
  if (prompt === null) return { failure: 'token-position-unproven', detail: 'no sidechain prompt in transcript' };
  const page1End = prompt.indexOf('<!-- tamdoma-context page 1 of');
  if (page1End === -1) return { failure: 'token-position-unproven', detail: 'prompt lacks a page-1 fingerprint' };
  const firstAt = prompt.indexOf(token);
  const occurrences = prompt.split(token).length - 1;
  if (occurrences !== 1 || firstAt === -1 || firstAt <= page1End) {
    return { failure: 'token-position-unproven', detail: `token occurrences=${occurrences} first_at=${firstAt} page1_end=${page1End}` };
  }
  return null;
}

// F1: the fresh-site proof artifacts the driver copied under site-artifacts/
// must exist with plausible content, and every declared check is true.
function checkNewSite(evidence: CaseEvidence, caseDir: string, evidenceDir: string): { failure: string; detail: string } | null {
  const checks = evidence.fresh_checks as Record<string, boolean>;
  const failed = Object.entries(checks).filter(([, v]) => v !== true).map(([k]) => k);
  if (failed.length > 0) return { failure: 'fresh-site-checks-false', detail: failed.join(',') };
  const artifact = (name: string): string | { failure: string; detail: string } => {
    const p = resolveArtifact('site-artifacts/' + name, caseDir, evidenceDir);
    return fs.existsSync(p) && fs.statSync(p).size > 0 ? p : { failure: 'site-artifact-missing', detail: 'site-artifacts/' + name };
  };
  const fontNote = artifact('font-delivery.json');
  if (typeof fontNote !== 'string') return fontNote;
  const noteText: string = fs.readFileSync(fontNote, 'utf8');
  let note: { fonts?: unknown; assets_root?: unknown };
  try {
    note = JSON.parse(noteText) as { fonts?: unknown; assets_root?: unknown };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return { failure: 'site-artifact-invalid', detail: 'font-delivery.json is not JSON' };
  }
  if (!Array.isArray(note.fonts) || note.fonts.length === 0) return { failure: 'site-artifact-empty', detail: 'font-delivery.json has no fonts' };
  if (typeof note.assets_root !== 'string') return { failure: 'site-artifact-invalid', detail: 'font note lacks assets_root' };
  for (const font of note.fonts) {
    if (!isRecord(font) || !Array.isArray(font.files) || font.files.length === 0) {
      return { failure: 'site-artifact-invalid', detail: 'local font note lacks files' };
    }
    for (const file of font.files) {
      if (!isRecord(file) || typeof file.path !== 'string' || file.path === '') {
        return { failure: 'site-artifact-invalid', detail: 'font note lacks file path' };
      }
      const fontPath: string = path.join(path.dirname(fontNote), note.assets_root, file.path);
      if (!fs.existsSync(fontPath)) return { failure: 'site-artifact-missing', detail: fontPath };
      if (!fontFileDecodes(fontPath)) return { failure: 'site-artifact-invalid', detail: 'font cannot be decoded: ' + file.path };
    }
  }
  for (const name of ['content-config.ts', 'assignments.yaml', 'phase-log.md'] as const) {
    const p = artifact(name);
    if (typeof p !== 'string') return p;
    const text = fs.readFileSync(p, 'utf8');
    if (name === 'content-config.ts' && !/collection/i.test(text)) return { failure: 'site-artifact-invalid', detail: 'content config lacks a collection' };
    if (name === 'assignments.yaml' && !/batch_id/.test(text)) return { failure: 'site-artifact-invalid', detail: 'assignments lack batch_id' };
    if (name === 'phase-log.md' && /^HALT:/m.test(text)) return { failure: 'site-artifact-invalid', detail: 'phase log records a HALT' };
    if (name === 'phase-log.md' && !phaseLogComplete(text)) return { failure: 'site-artifact-incomplete', detail: 'phase log has no successful terminal status' };
  }
  return null;
}

// F2: the batch evidence must record a real regroup — the before partition
// tripped context-over-limit and the after partition strictly refines it with
// identical unit coverage.
function checkBatchRegroup(evidence: CaseEvidence, caseDir: string, evidenceDir: string): { failure: string; detail: string } | null {
  const regroup = evidence.regroup as NonNullable<CaseEvidence['regroup']>;
  if (!(regroup.batches_after > regroup.batches_before)) {
    return { failure: 'regroup-not-proven', detail: `batches ${regroup.batches_before} -> ${regroup.batches_after}` };
  }
  if (!(regroup.max_units_before > regroup.max_units_after)) {
    return { failure: 'regroup-not-proven', detail: `max_units ${regroup.max_units_before} -> ${regroup.max_units_after}` };
  }
  const load = (rel: string): string | { failure: string; detail: string } => {
    const p = resolveArtifact(rel, caseDir, evidenceDir);
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : { failure: 'regroup-artifact-missing', detail: rel };
  };
  const before = load(regroup.before_yaml);
  if (typeof before !== 'string') return before;
  const after = load(regroup.after_yaml);
  if (typeof after !== 'string') return after;
  const fitLog = load(regroup.fit_log);
  if (typeof fitLog !== 'string') return fitLog;
  if (!fitLog.includes('context-over-limit')) {
    return { failure: 'regroup-not-proven', detail: 'fit log lacks context-over-limit' };
  }
  const unitSet = (text: string): Set<string> =>
    new Set([...text.matchAll(/unit_ids:\s*\[([^\]]*)\]/g)]
      .flatMap((m) => m[1].split(',').map((s) => s.trim()).filter((s) => s !== '')));
  const beforeUnits = unitSet(before);
  const afterUnits = unitSet(after);
  if (beforeUnits.size === 0 || beforeUnits.size !== afterUnits.size) {
    return { failure: 'regroup-not-proven', detail: `unit coverage ${beforeUnits.size} -> ${afterUnits.size}` };
  }
  for (const unit of beforeUnits) {
    if (!afterUnits.has(unit)) return { failure: 'regroup-not-proven', detail: `unit ${unit} dropped by regroup` };
  }
  const batchCount = (text: string): number => (text.match(/batch_id:/g) ?? []).length;
  if (batchCount(before) !== regroup.batches_before || batchCount(after) !== regroup.batches_after) {
    return { failure: 'regroup-not-proven', detail: 'yaml batch counts disagree with recorded regroup numbers' };
  }
  return null;
}

function checkCombined(evidence: CaseEvidence, caseDir: string, evidenceDir: string): { failure: string; detail: string } | null {
  const dispatches: ArchivedDispatch[] = evidence.dispatches as ArchivedDispatch[];
  const skills: string[] = dispatches.map((dispatch) => dispatch.skill).sort();
  if (skills[0] !== 'dev-build-astro' || skills[1] !== 'meta-batch-slot-1'
    || new Set(dispatches.map((dispatch) => dispatch.agent_id)).size !== 2
    || new Set(dispatches.map((dispatch) => dispatch.transcript_path)).size !== 2) {
    return { failure: 'combined-dispatches', detail: 'requires a distinct real handoff and slot child' };
  }
  const parentPath: string = resolveArtifact(evidence.parent_transcript_path as string, caseDir, evidenceDir);
  if (!fs.existsSync(parentPath)) return { failure: 'artifact-missing', detail: parentPath };
  let tokens: CaseEvidence['tokens'] = sumUsage(readJsonl(parentPath));
  for (const dispatch of dispatches) {
    const transcriptPath: string = resolveArtifact(dispatch.transcript_path, caseDir, evidenceDir);
    if (!fs.existsSync(transcriptPath)) return { failure: 'artifact-missing', detail: transcriptPath };
    const verdict = checkContextDelivery({ transcriptPath, agentId: dispatch.agent_id });
    if (verdict.status === 'fail') return { failure: 'dispatch-delivery', detail: dispatch.skill + ': ' + verdict.evidence };
    tokens = mergeTokens(tokens, sumUsage(readJsonl(transcriptPath)));
  }
  for (const field of TOKEN_FIELDS) {
    if (tokens[field] !== evidence.tokens[field]) {
      return { failure: 'token-mismatch', detail: `${field} recorded=${evidence.tokens[field]} derived=${tokens[field]}` };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Case checking
// ---------------------------------------------------------------------------

function checkCase(caseDir: string, evidenceDir: string): CaseOutcome {
  const name = path.basename(caseDir);
  const done = (partial: Partial<CaseResult>, evidence: CaseEvidence | null = null): CaseOutcome => ({
    result: {
      name,
      dir: caseDir,
      case: '',
      kind: '',
      recorded: null,
      derived: null,
      pass: false,
      failure: null,
      detail: null,
      ...partial,
    },
    evidence,
  });

  const evidencePath = path.join(caseDir, 'evidence.json');
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as Record<string, unknown>;
  } catch (error) {
    return done({ failure: 'evidence-unreadable', detail: `${evidencePath}: ${(error as Error).message}` });
  }
  if (!isRecord(raw)) return done({ failure: 'schema-invalid', detail: 'evidence.json is not an object' });

  const caseName = typeof raw.case === 'string' && raw.case !== '' ? raw.case : name;
  const errors = schemaErrors(raw, caseName);
  if (errors.length > 0) return done({ failure: 'schema-invalid', detail: errors.join('; ') });

  const evidence = raw as unknown as CaseEvidence;
  const base = { case: evidence.case, kind: evidence.observed.kind, recorded: evidence.observed.verdict };

  const argErr = argvError(evidence.argv);
  if (argErr !== null) return done({ ...base, failure: 'argv-invalid', detail: argErr }, evidence);

  const derived = deriveVerdict(evidence, caseDir, evidenceDir);
  if (derived.failure !== undefined) return done({ ...base, failure: derived.failure, detail: derived.detail }, evidence);
  const verdict = derived.derived;
  if (verdict !== evidence.observed.verdict) {
    return done({
      ...base,
      derived: verdict,
      failure: 'verdict-mismatch',
      detail: `recorded=${JSON.stringify(evidence.observed.verdict)} derived=${JSON.stringify(verdict)}`,
    }, evidence);
  }

  if (evidence.passed !== true) {
    return done({ ...base, derived: verdict, failure: 'expectation-failed', detail: 'evidence records passed=false' }, evidence);
  }

  if (evidence.case === 'near-limit') {
    const extra = checkNearLimit(evidence);
    if (extra !== null) return done({ ...base, derived: verdict, failure: extra.failure, detail: extra.detail }, evidence);
  }
  if (evidence.case === 'page-failure') {
    const extra = checkPageFailure(evidence, caseDir, evidenceDir);
    if (extra !== null) return done({ ...base, derived: verdict, failure: extra.failure, detail: extra.detail }, evidence);
  }
  if (evidence.case === 'oversize-handoff') {
    const extra = checkOversizeHandoff(evidence, caseDir, evidenceDir);
    if (extra !== null) return done({ ...base, derived: verdict, failure: extra.failure, detail: extra.detail }, evidence);
  }
  if (evidence.case === 'new-site') {
    const extra = checkNewSite(evidence, caseDir, evidenceDir);
    if (extra !== null) return done({ ...base, derived: verdict, failure: extra.failure, detail: extra.detail }, evidence);
  }
  if (evidence.case === 'batch-slot') {
    const extra = checkBatchRegroup(evidence, caseDir, evidenceDir);
    if (extra !== null) return done({ ...base, derived: verdict, failure: extra.failure, detail: extra.detail }, evidence);
  }
  if (evidence.case === 'combined') {
    const extra = checkCombined(evidence, caseDir, evidenceDir);
    if (extra !== null) return done({ ...base, derived: verdict, failure: extra.failure, detail: extra.detail }, evidence);
  }

  return done({ ...base, derived: verdict, pass: true }, evidence);
}

// ---------------------------------------------------------------------------
// --record
// ---------------------------------------------------------------------------

interface RecordingEntry {
  recording: string;
  case: string;
  kind: string;
  artifact: string;
  expected_verdict: string | null;
  claude_version: string;
}

function writeRecordings(outcomes: CaseOutcome[], evidenceDir: string): void {
  fs.mkdirSync(RECORDINGS_ROOT, { recursive: true });
  const indexPath = path.join(RECORDINGS_ROOT, 'recordings.json');
  const index: { recordings: RecordingEntry[] } = { recordings: [] };
  if (fs.existsSync(indexPath)) {
    const parsed = JSON.parse(fs.readFileSync(indexPath, 'utf8')) as { recordings?: RecordingEntry[] };
    if (Array.isArray(parsed.recordings)) index.recordings = parsed.recordings;
  }
  for (const { result, evidence } of outcomes) {
    if (evidence === null) throw new Error(`case ${result.name}: no validated evidence`);
    const destDir = path.join(RECORDINGS_ROOT, result.name);
    fs.mkdirSync(destDir, { recursive: true });
    const artifact = evidence.observed.kind === 'transcript' ? 'transcript.jsonl' : 'failure.json';
    const recorded = evidence.observed.kind === 'transcript' ? evidence.transcript_path : evidence.failure_path;
    if (recorded === null) throw new Error(`case ${result.name}: no artifact to record (kind ${evidence.observed.kind}, artifact path null)`);
    const source = resolveArtifact(recorded, result.dir, evidenceDir);
    if (!fs.existsSync(source)) throw new Error(`case ${result.name}: recorded artifact missing at ${source}`);
    fs.copyFileSync(source, path.join(destDir, artifact));
    const dispatches: ArchivedDispatch[] = (evidence.dispatches ?? []).map((dispatch) => {
      const transcriptPath: string = 'child-' + dispatch.agent_id + '.jsonl';
      fs.copyFileSync(resolveArtifact(dispatch.transcript_path, result.dir, evidenceDir), path.join(destDir, transcriptPath));
      return { ...dispatch, transcript_path: transcriptPath };
    });
    const meta = {
      case: evidence.case,
      kind: evidence.observed.kind,
      capture_command: evidence.argv,
      claude_version: evidence.claude_version,
      captured_at: new Date().toISOString(),
      recorded_at_utc: new Date().toISOString(),
      ...(evidence.agent_id !== undefined ? { agent_id: evidence.agent_id } : {}),
      expected_verdict: evidence.observed.verdict,
      ...(evidence.case === 'combined' ? { dispatches } : {}),
    };
    fs.writeFileSync(path.join(destDir, 'meta.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
    index.recordings = index.recordings.filter((r) => r.recording !== result.name);
    index.recordings.push({
      recording: result.name,
      case: evidence.case,
      kind: evidence.observed.kind,
      artifact,
      expected_verdict: evidence.observed.verdict,
      claude_version: evidence.claude_version,
    });
  }
  index.recordings.sort((a, b) => a.recording.localeCompare(b.recording));
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n', 'utf8');
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

const USAGE = `Usage: bun .claude/workflow/scripts/check-context-acceptance.ts --evidence-dir <dir> [--record]

Re-verifies every cases/<name>/evidence.json under <dir>: schema fields, the
argv contract (no --dangerously-skip-permissions, --allowedTools Skill
present), verdict re-derivation through the real context-delivery classifier,
and per-case extras (near-limit build_length/fact_found, page-failure
slot_released/hook_log ordering). Exit 1 names the failing case and diff;
exit 0 prints the per-case pass table. --record exports passing artifacts to
.claude/hooks/tests/fixtures/context-delivery/recordings/ and refreshes its
index; it runs only when every recorded case passes.
`;

export function main(): void {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE);
    process.exit(0);
  }
  const dirIndex = args.indexOf('--evidence-dir');
  const record = args.includes('--record');
  const unknown = args.filter((a) => a.startsWith('--') && a !== '--evidence-dir' && a !== '--record');
  const dirValue = dirIndex >= 0 && dirIndex + 1 < args.length ? args[dirIndex + 1] : null;
  if (dirValue === null || dirValue.startsWith('--') || unknown.length > 0) {
    process.stderr.write(USAGE);
    process.exit(2);
  }
  const evidenceDir = path.resolve(dirValue);
  if (!fs.existsSync(evidenceDir) || !fs.statSync(evidenceDir).isDirectory()) {
    console.log(JSON.stringify({ pass: false, failure: 'evidence-dir-missing', detail: evidenceDir }));
    process.exit(1);
  }
  const casesDir = path.join(evidenceDir, 'cases');
  if (!fs.existsSync(casesDir)) {
    console.log(JSON.stringify({ pass: false, failure: 'evidence-dir-missing', detail: `no cases dir under ${evidenceDir}` }));
    process.exit(1);
  }
  const caseDirs = fs
    .readdirSync(casesDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(casesDir, e.name, 'evidence.json')))
    .map((e) => path.join(casesDir, e.name))
    .sort();
  if (caseDirs.length === 0) {
    console.log(JSON.stringify({ pass: false, failure: 'no-cases', detail: casesDir }));
    process.exit(1);
  }

  const outcomes = caseDirs.map((dir) => checkCase(dir, evidenceDir));

  process.stdout.write(`check-context-acceptance evidence-dir=${evidenceDir}\n`);
  for (const { result: r } of outcomes) {
    const status = r.pass ? 'PASS' : `FAIL(${r.failure})`;
    process.stdout.write(`${status}\t${r.name}\t${r.kind}\trecorded=${String(r.recorded)}\tderived=${String(r.derived)}${r.detail !== null ? `\t${r.detail}` : ''}\n`);
  }

  const firstFail = outcomes.find((o) => !o.result.pass);
  if (firstFail !== undefined) {
    console.log(JSON.stringify({
      pass: false,
      failure: firstFail.result.failure,
      case: firstFail.result.name,
      detail: firstFail.result.detail,
    }));
    process.exit(1);
  }

  if (record) {
    try {
      writeRecordings(outcomes, evidenceDir);
      process.stdout.write(`recorded ${outcomes.length} case(s) under ${RECORDINGS_ROOT}\n`);
    } catch (error) {
      console.log(JSON.stringify({ pass: false, failure: 'record-failed', detail: (error as Error).message }));
      process.exit(1);
    }
  }

  console.log(JSON.stringify({ pass: true, failure: null }));
  process.exit(0);
}

if (import.meta.main) {
  main();
}
