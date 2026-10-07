/**
 * CHECK LOG FACTS PROOF - replays recorded log-facts proof evidence without
 * rerunning Claude Code. Default evidence dir is the committed fixture at
 * .claude/workflow/scripts/fixtures/log-facts-proof/; set LOG_FACTS_PROOF_DIR
 * to replay a live run's <consumer>/.temp/log-facts-proof/evidence/.
 *
 * The evidence dir carries evidence.json (the driver's record), handoff.json
 * (the dispatched handoff), log.md (the worker log bytes), and the child
 * transcript copy named by its recorded basename. The check verifies the
 * schema, replays checkChildTier against {claude-sonnet-5-5, high} (the
 * meta-batch-slot-6 pin the worker shares), hashes log.md against
 * log_sha256, and re-derives facts with parseLogFacts +
 * contextFromHandoff(recordedHandoff, 'test-context-probe-batch-sonnet').
 *
 *   bun test ./.claude/workflow/scripts/check-log-facts-proof.test.ts
 *   LOG_FACTS_PROOF_DIR=<dir> bun test ./.claude/workflow/scripts/check-log-facts-proof.test.ts
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';
import { checkChildTier, type SkillDispatchRecord, type TranscriptEntry } from './lib/session-trace';
import { contextFromHandoff, parseLogFacts } from '../../hooks/infrastructure/log-facts';
import type { ParsedHandoff } from '../../hooks/types';

const EXPECTED_TIER = { model: 'claude-sonnet-5-5', effort: 'high' };
const SLOT_SKILL = 'meta-batch-slot-6';
const WORKER_SKILL = 'test-context-probe-batch-sonnet';
const DEFAULT_DIR = path.resolve(import.meta.dir, 'fixtures', 'log-facts-proof');

function evidenceDir(): string {
  const override = process.env.LOG_FACTS_PROOF_DIR;
  return override === undefined ? DEFAULT_DIR : path.resolve(override);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const EVIDENCE_FIELDS = [
  'argv', 'cwd', 'claude_version', 'session_id', 'started_at', 'finished_at',
  'wall_seconds', 'dispatch', 'log_path', 'log_sha256', 'facts', 'model',
  'effort', 'date',
] as const;

const DISPATCH_FIELDS = [
  'session_id', 'skill', 'handoff_path', 'tool_use_id', 'agent_id',
  'child_transcript_path', 'dispatched_at', 'stopped_at',
] as const;

function schemaErrors(raw: unknown): string[] {
  const errors: string[] = [];
  if (!isRecord(raw)) return ['evidence.json is not an object'];
  for (const field of EVIDENCE_FIELDS) {
    if (!(field in raw)) errors.push('missing field ' + field);
  }
  if (errors.length > 0) return errors;
  if (!Array.isArray(raw.argv) || raw.argv.some((a) => typeof a !== 'string')) errors.push('argv must be a string array');
  for (const field of ['cwd', 'claude_version', 'session_id', 'started_at', 'finished_at', 'log_path', 'log_sha256', 'model', 'effort', 'date']) {
    if (typeof raw[field] !== 'string' || raw[field] === '') errors.push(field + ' must be a non-empty string');
  }
  if (typeof raw.wall_seconds !== 'number' || raw.wall_seconds < 0) errors.push('wall_seconds must be a non-negative number');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw.date as string)) errors.push('date must be YYYY-MM-DD');
  if (typeof raw.dispatch === 'object' && raw.dispatch !== null) {
    for (const field of DISPATCH_FIELDS) {
      if (typeof (raw.dispatch as Record<string, unknown>)[field] !== 'string'
          || (raw.dispatch as Record<string, unknown>)[field] === '') {
        errors.push('dispatch.' + field + ' must be a non-empty string');
      }
    }
  } else {
    errors.push('dispatch must be an object');
  }
  if (!isRecord(raw.facts)) errors.push('facts must be an object');
  return errors;
}

interface LoadedEvidence {
  dir: string;
  raw: Record<string, unknown>;
  errors: string[];
  dispatch: SkillDispatchRecord | null;
  transcriptPath: string | null;
  entries: TranscriptEntry[] | null;
  transcriptError: string | null;
  handoff: ParsedHandoff | null;
  handoffError: string | null;
  logBytes: Buffer | null;
}

function load(): LoadedEvidence {
  const dir = evidenceDir();
  const loaded: LoadedEvidence = {
    dir, raw: {}, errors: [], dispatch: null, transcriptPath: null,
    entries: null, transcriptError: null, handoff: null, handoffError: null, logBytes: null,
  };
  const evidencePath = path.join(dir, 'evidence.json');
  if (!fs.existsSync(evidencePath)) {
    loaded.errors.push('evidence.json missing at ' + evidencePath);
    return loaded;
  }
  try {
    loaded.raw = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as Record<string, unknown>;
  } catch (error) {
    loaded.errors.push('evidence.json unparseable: ' + (error as Error).message);
    return loaded;
  }
  loaded.errors = schemaErrors(loaded.raw);
  if (loaded.errors.length === 0) {
    loaded.dispatch = loaded.raw.dispatch as SkillDispatchRecord;

    const transcriptPath = path.join(dir, path.basename(loaded.dispatch.child_transcript_path));
    loaded.transcriptPath = transcriptPath;
    if (!fs.existsSync(transcriptPath)) {
      loaded.transcriptError = 'child transcript copy missing at ' + transcriptPath;
    } else {
      try {
        loaded.entries = fs.readFileSync(transcriptPath, 'utf8')
          .split('\n')
          .filter((line) => line.trim() !== '')
          .map((line) => JSON.parse(line) as TranscriptEntry);
      } catch (error) {
        loaded.transcriptError = 'child transcript unparseable: ' + (error as Error).message;
      }
    }

    const handoffPath = path.join(dir, 'handoff.json');
    if (!fs.existsSync(handoffPath)) {
      loaded.handoffError = 'handoff.json missing at ' + handoffPath;
    } else {
      try {
        loaded.handoff = JSON.parse(fs.readFileSync(handoffPath, 'utf8')) as ParsedHandoff;
      } catch (error) {
        loaded.handoffError = 'handoff.json unparseable: ' + (error as Error).message;
      }
    }

    const logPath = path.join(dir, 'log.md');
    loaded.logBytes = fs.existsSync(logPath) ? fs.readFileSync(logPath) : null;
  }
  return loaded;
}

const loaded = load();

describe('log-facts-proof evidence replay: ' + evidenceDir(), () => {
  test('evidence.json carries the full schema', () => {
    expect(loaded.errors, loaded.errors.join('; ')).toEqual([]);
    expect(loaded.raw.argv).not.toContain('--dangerously-skip-permissions');
    expect(loaded.raw.argv).toContain('--allowedTools');
    expect(loaded.raw.argv).toContain('Skill');
    expect(loaded.raw.model).toBe(EXPECTED_TIER.model);
    expect(loaded.raw.effort).toBe(EXPECTED_TIER.effort);
  });

  test('child tier and identity replay against the transcript copy', () => {
    expect(loaded.transcriptError).toBeNull();
    const dispatch = loaded.dispatch as SkillDispatchRecord;
    expect(dispatch.skill).toBe(SLOT_SKILL);
    expect(dispatch.session_id).toBe(loaded.raw.session_id as string);
    expect(loaded.entries).not.toBeNull();
    const version = (loaded.entries as TranscriptEntry[]).find((e) => typeof e.version === 'string')?.version;
    expect(version).toBe(loaded.raw.claude_version as string);
    const tier = checkChildTier(
      dispatch,
      { path: dispatch.child_transcript_path, entries: loaded.entries as TranscriptEntry[] },
      EXPECTED_TIER,
    );
    expect(tier.failure).toBeNull();
    expect(tier.pass).toBe(true);
  });

  test('recorded log bytes hash to log_sha256', () => {
    expect(loaded.logBytes).not.toBeNull();
    const digest = crypto.createHash('sha256').update(loaded.logBytes as Buffer).digest('hex');
    expect(digest).toBe(loaded.raw.log_sha256 as string);
  });

  test('parseLogFacts re-derives the recorded facts from handoff context', () => {
    expect(loaded.handoffError).toBeNull();
    const handoff = loaded.handoff as ParsedHandoff;
    expect(handoff.skill).toBe(WORKER_SKILL);
    expect(path.basename(handoff.outputs.log_path)).toBe(path.basename(loaded.raw.log_path as string));
    expect(/^\d{4}-\d{2}-\d{2}-/.test(path.basename(handoff.outputs.log_path))).toBe(true);
    expect(loaded.logBytes).not.toBeNull();
    const context = contextFromHandoff(handoff, WORKER_SKILL);
    expect(context.unit_ids).toEqual(['unit-1']);
    const facts = parseLogFacts((loaded.logBytes as Buffer).toString('utf8'), context);
    expect(facts.coverage).toEqual({ kind: 'complete' });
    expect(facts.outcome).toBe('DONE');
    expect(facts.units).toHaveLength(1);
    expect(facts.units[0].unit_id).toBe('unit-1');
    expect(facts.units[0].result).toBe('done');
    expect(JSON.parse(JSON.stringify(facts))).toEqual(loaded.raw.facts);
  });
});
