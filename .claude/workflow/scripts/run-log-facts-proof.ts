#!/usr/bin/env bun
/**
 * RUN LOG FACTS PROOF - live-proof driver for the log-facts reader
 * (plan D10/N4, done-criterion 7). Rebuilds the trusted consumer from the
 * committed lane HEAD via createAcceptanceConsumer (throws on a dirty source
 * tree; deleted when the run ends), writes a one-unit batch handoff at
 * .temp/log-facts-proof/handoffs/proof-1.json, and dispatches
 * test-context-probe-batch through the opus slot meta-batch-slot-1 (the
 * worker's model/effort pin must equal the slot pin or the effort guard
 * blocks with slot-worker-pin-mismatch) via launchSkillSession with
 * skipPermissions: false. After the session it reads the worker's declared
 * log, parses facts with the shared reader against contextFromHandoff, and
 * records evidence under <consumer>/.temp/log-facts-proof/evidence/
 * (evidence.json + log.md + handoff.json + the child transcript copy).
 * check-log-facts-proof.test.ts replays that dir without rerunning claude.
 *
 * Usage:
 *   bun .claude/workflow/scripts/run-log-facts-proof.ts
 *   bun .claude/workflow/scripts/run-log-facts-proof.ts --dry-run
 *   bun .claude/workflow/scripts/run-log-facts-proof.ts --help
 *
 * --dry-run prints the handoff JSON and the exact launch argv, then exits 0
 * without building the consumer or launching claude. Every other path runs
 * a live 'claude -p' session at the trusted consumer; the operator lane
 * runs it, workers never do. Exit 1 when the session, the tier check, or
 * the recorded facts deviate from the expected shape.
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import {
  buildArgv,
  checkChildTier,
  launchSkillSession,
  type SkillDispatchRecord,
  type SkillLaunch,
  type TranscriptEntry,
} from './lib/session-trace';
import { createAcceptanceConsumer, CONSUMER_ROOT } from './lib/context-acceptance-consumer';
import { readJsonl } from './run-context-acceptance';
import {
  contextFromHandoff,
  parseLogFacts,
  type LogFacts,
} from '../../hooks/infrastructure/log-facts';
import type { ParsedHandoff } from '../../hooks/types';

const PROOF_REL = '.temp/log-facts-proof';
const HANDOFF_REL = PROOF_REL + '/handoffs/proof-1.json';
const EVIDENCE_REL = PROOF_REL + '/evidence';
const WORKER_SKILL = 'test-context-probe-batch-sonnet';
// Sonnet-group slot: batch-slot-pool pins meta-batch-slot-6..10 to
// claude-sonnet-5-5/high, matching the worker frontmatter pin. The opus
// group (slots 1-5) would fail the slot-worker pin check for this worker;
// the brief requires the proof child on Sonnet 5.5.
const SLOT_SKILL = 'meta-batch-slot-6';
const EXPECTED_TIER = { model: 'claude-sonnet-5-5', effort: 'high' };
const PROMPT =
  'Invoke the Skill tool with skill "' + SLOT_SKILL + '" and args "'
  + HANDOFF_REL + '". Then stop.';
const LAUNCH_PIN = { model: 'claude-sonnet-5-5', effort: 'low' };

const USAGE = [
  'usage: run-log-facts-proof.ts [--dry-run]',
  '       run-log-facts-proof.ts --help',
  '',
  'Rebuilds the trusted consumer at ' + CONSUMER_ROOT + ' from the committed',
  'HEAD, dispatches ' + WORKER_SKILL + ' through ' + SLOT_SKILL + ' (Sonnet',
  '5.5 child per brief criterion 7), reads the',
  'worker log facts, and writes evidence to ' + PROOF_REL + '/evidence/.',
  '--dry-run prints the handoff and argv without launching.',
].join('\n');

function proofHandoff(date: string): ParsedHandoff {
  return {
    $schema: 'handoff-v1',
    id: 'log-facts-proof-1',
    skill: WORKER_SKILL,
    mode: 'direct',
    inputs: {},
    outputs: {
      log_path: PROOF_REL + '/logs/' + date + '-batch.md',
      deliverable_dir: PROOF_REL + '/deliverables',
    },
    work: { items: [{ unit_id: 'unit-1', unit_type: 'probe_unit' }] },
    user_confirmation: { proceed: true },
  };
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

// Same post-run lease release the acceptance driver uses (its launchCase
// finally): frees the consumer session lease before the run returns.
function releaseLease(consumerRoot: string): void {
  Bun.spawnSync(['bun', '.claude/workflow/scripts/release-session-lease.ts'], {
    cwd: consumerRoot,
    stdout: 'pipe',
    stderr: 'pipe',
  });
}

function childVersion(entries: TranscriptEntry[]): string {
  for (const entry of entries) {
    if (typeof entry.version === 'string' && entry.version !== '') return entry.version;
  }
  throw new Error('child transcript carries no version field');
}

interface ProofEvidence {
  argv: string[];
  cwd: string;
  claude_version: string;
  session_id: string;
  started_at: string;
  finished_at: string;
  wall_seconds: number;
  dispatch: SkillDispatchRecord;
  log_path: string;
  log_sha256: string | null;
  facts: LogFacts | null;
  model: string;
  effort: string;
  date: string;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    return;
  }
  const unknown = args.filter((a) => a !== '--dry-run');
  if (unknown.length > 0) {
    process.stderr.write('[run-log-facts-proof] unknown arg(s): ' + unknown.join(' ') + '\n' + USAGE + '\n');
    process.exit(2);
  }

  const date = new Date().toISOString().slice(0, 10);
  const handoff = proofHandoff(date);
  const launch: SkillLaunch = {
    consumer: CONSUMER_ROOT,
    prompt: PROMPT,
    model: LAUNCH_PIN.model,
    effort: LAUNCH_PIN.effort,
    skipPermissions: false,
  };

  if (args.includes('--dry-run')) {
    process.stdout.write('consumer: ' + CONSUMER_ROOT + ' (rebuilt from HEAD at run time)\n');
    process.stdout.write('handoff ' + HANDOFF_REL + ':\n' + JSON.stringify(handoff, null, 2) + '\n');
    process.stdout.write('argv: ' + buildArgv(launch).join(' ') + '\n');
    return;
  }

  const consumer = await createAcceptanceConsumer();
  try {
    // Pin the repo root to the consumer before any log-facts read so
    // resolveRepoPathField/local_plans lookups resolve inside the consumer.
    process.env.CLAUDE_PROJECT_DIR = consumer.root;

    const evidenceDir = path.join(consumer.root, EVIDENCE_REL);
    writeJson(path.join(consumer.root, HANDOFF_REL), handoff);
    writeJson(path.join(evidenceDir, 'handoff.json'), handoff);

    const startedAt = Date.now();
    const started_at = new Date(startedAt).toISOString();
    try {
      const record = await launchSkillSession({ ...launch, consumer: consumer.root });
      const finished_at = new Date().toISOString();
      const dispatch = record.dispatches[0];
      if (dispatch === undefined) {
        throw new Error('no Skill dispatch recorded for session ' + record.session_id);
      }
      if (dispatch.skill !== SLOT_SKILL) {
        throw new Error('dispatched skill recorded as ' + dispatch.skill + ' (expected ' + SLOT_SKILL + ')');
      }

      const transcriptPath = dispatch.child_transcript_path;
      if (!fs.existsSync(transcriptPath)) {
        throw new Error('child transcript missing at ' + transcriptPath);
      }
      const entries = readJsonl(transcriptPath) as TranscriptEntry[];
      const transcriptCopy = path.join(evidenceDir, path.basename(transcriptPath));
      fs.copyFileSync(transcriptPath, transcriptCopy);

      const logRel = handoff.outputs.log_path;
      const logAbs = path.join(consumer.root, logRel);
      const logBytes = fs.existsSync(logAbs) ? fs.readFileSync(logAbs) : null;
      if (logBytes !== null) fs.writeFileSync(path.join(evidenceDir, 'log.md'), logBytes);

      const context = contextFromHandoff(handoff, WORKER_SKILL);
      let facts: LogFacts | null = null;
      let factsError: string | null = null;
      if (logBytes !== null) {
        try {
          facts = parseLogFacts(logBytes.toString('utf8'), context);
        } catch (error) {
          factsError = (error as Error).message;
        }
      }

      const evidence: ProofEvidence = {
        argv: record.argv,
        cwd: record.cwd,
        claude_version: childVersion(entries),
        session_id: record.session_id,
        started_at,
        finished_at,
        wall_seconds: Math.round((Date.now() - startedAt) / 10) / 100,
        dispatch,
        log_path: logRel,
        log_sha256: logBytes === null ? null : crypto.createHash('sha256').update(logBytes).digest('hex'),
        facts,
        model: EXPECTED_TIER.model,
        effort: EXPECTED_TIER.effort,
        date,
      };
      writeJson(path.join(evidenceDir, 'evidence.json'), evidence);

      const tier = checkChildTier(dispatch, { path: transcriptPath, entries }, EXPECTED_TIER);
      const failures: string[] = [];
      if (!tier.pass) failures.push('child tier check recorded ' + String(tier.failure));
      if (logBytes === null) {
        failures.push('worker log missing at ' + logRel);
      } else if (factsError !== null) {
        failures.push('log facts unresolved: ' + factsError);
      } else if (facts !== null) {
        if (facts.coverage.kind !== 'complete') failures.push('coverage recorded as ' + facts.coverage.kind);
        if (facts.outcome !== 'DONE') failures.push('result recorded as ' + facts.outcome);
        const unit = facts.units[0];
        if (unit === undefined || unit.unit_id !== 'unit-1' || unit.result !== 'done') {
          failures.push('units[0] recorded as ' + JSON.stringify(unit ?? null) + ' (expected unit-1 done)');
        }
      }
      if (failures.length > 0) {
        process.stderr.write('[run-log-facts-proof] FAIL ' + failures.join('; ')
          + ' - evidence at ' + evidenceDir + '\n');
        process.exitCode = 1;
        return;
      }
      process.stdout.write('[run-log-facts-proof] PASS session ' + record.session_id
        + ' agent ' + dispatch.agent_id + ' evidence ' + evidenceDir + '\n');
    } finally {
      releaseLease(consumer.root);
    }
  } finally {
    consumer.dispose();
  }
}

if (import.meta.main) {
  main().catch((error) => {
    process.stderr.write('[run-log-facts-proof] FAILED: ' + ((error as Error).stack ?? String(error)) + '\n');
    process.exit(1);
  });
}
