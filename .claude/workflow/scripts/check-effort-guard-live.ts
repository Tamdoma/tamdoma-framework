#!/usr/bin/env bun
/**
 * CHECK EFFORT GUARD LIVE - correlates live-run receipts with each run's own
 * exported consumer: its hook state, effort-evidence.jsonl,
 * effort-guard-decisions.jsonl and the consumer main transcript under
 * ~/.claude/projects/ using the original transcript consumer path. A verified
 * run needs one verified evidence record; each
 * blocked run needs a block decision with the expected reason and
 * slot_claimed false, an error tool_result naming the reason, and no
 * slot_dispatches entry for the session. Raw captured hook stdin never counts
 * as evidence. Exits 0 only on full match.
 *
 * Usage: bun .claude/workflow/scripts/check-effort-guard-live.ts --scratch-root <dir> --receipts <runs.json> [--artifact <path>]
 * Default artifact: live-run.json inside a fresh mkdtemp under os.tmpdir().
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { defaultRoot } from './shared-utils';

const DEFAULT_SCRATCH = '.temp/effort-dispatch-guard-live';
const DEFAULT_RECEIPTS = path.join('.temp', 'effort-dispatch-guard', 'runs.json');
const ARTIFACT_NAME = 'live-run.json';
const TRANSCRIPT_WAIT_MS = 30_000;

interface RunReceipt {
  run: string;
  argv: string[];
  env_overrides: Record<string, string>;
  settings_local: { maxEffortLevel: string } | null;
  session_id: string;
  expected: string;
  handoff_path: string;
  exit_code: number;
  consumer?: string;
  transcript_consumer?: string;
}

interface DecisionRecord {
  session_id?: string;
  tool_use_id?: string | null;
  decision?: string;
  reason?: string | null;
  slot_claimed?: boolean;
}

interface EvidenceRecord {
  session_id?: string;
  dispatch_id?: string;
  status?: string;
}

interface TranscriptEntry {
  type?: string;
  message?: { content?: unknown };
}

interface RunCheck {
  run: string;
  session_id: string;
  expected: string;
  consumer: string;
  transcript_path: string | null;
  pass: boolean;
  failures: string[];
}

function fail(message: string): never {
  console.error('check-effort-guard-live: ' + message);
  process.exit(2);
}

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  if (index < 0) return null;
  if (index + 1 >= args.length) fail('missing ' + flag + ' <path>');
  return args[index + 1];
}

function parseJsonl(filePath: string): Record<string, unknown>[] {
  if (!fs.existsSync(filePath)) return [];
  return fs.readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .flatMap((line) => {
      try {
        return [JSON.parse(line) as Record<string, unknown>];
      } catch {
        return [];
      }
    });
}

function projectSlug(scratch: string): string {
  return scratch.replace(/[^A-Za-z0-9]/g, '-');
}

function transcriptCandidates(scratch: string, sessionId: string): string[] {
  const projectsDir = path.join(os.homedir(), '.claude', 'projects');
  const candidates = [path.join(projectsDir, projectSlug(scratch), sessionId + '.jsonl')];
  try {
    for (const dir of fs.readdirSync(projectsDir, { withFileTypes: true })) {
      if (!dir.isDirectory() || !dir.name.includes('effort-dispatch-guard')) continue;
      candidates.push(path.join(projectsDir, dir.name, sessionId + '.jsonl'));
    }
  } catch {
    // projects dir unreadable: only the slug candidate remains
  }
  return candidates;
}

async function findTranscript(scratch: string, sessionId: string): Promise<string | null> {
  const deadline = Date.now() + TRANSCRIPT_WAIT_MS;
  for (;;) {
    for (const candidate of transcriptCandidates(scratch, sessionId)) {
      if (fs.existsSync(candidate)) return candidate;
    }
    if (Date.now() > deadline) return null;
    await Bun.sleep(500);
  }
}

function toolResultText(block: Record<string, unknown>): string {
  const content = block.content;
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .filter((part): part is Record<string, unknown> => part !== null && typeof part === 'object')
    .map((part) => (typeof part.text === 'string' ? part.text : ''))
    .join('\n');
}

function errorToolResults(entries: TranscriptEntry[]): Record<string, unknown>[] {
  const results: Record<string, unknown>[] = [];
  for (const entry of entries) {
    const content = entry.message?.content;
    if (!Array.isArray(content)) continue;
    for (const block of content) {
      if (block === null || typeof block !== 'object') continue;
      const candidate = block as Record<string, unknown>;
      if (candidate.type === 'tool_result' && candidate.is_error === true) {
        results.push(candidate);
      }
    }
  }
  return results;
}

function checkReceipt(
  receipt: RunReceipt,
  consumer: string,
  transcriptPath: string | null,
  entries: TranscriptEntry[],
  decisions: DecisionRecord[],
  evidence: EvidenceRecord[],
  slotDispatches: Record<string, { session_id?: string }>
): RunCheck {
  const failures: string[] = [];
  const sid = receipt.session_id;

  if (!fs.existsSync(consumer)) {
    failures.push('consumer-missing');
  }

  if (transcriptPath === null) {
    failures.push('transcript-missing');
  }

  if (receipt.expected === 'verified') {
    const verified = evidence.filter((record) => (
      record.session_id === sid
      && record.status === 'verified'
      && typeof record.dispatch_id === 'string'
      && record.dispatch_id.startsWith(sid + ':')
    ));
    if (verified.length === 0) {
      failures.push('missing-verified-evidence');
    }
  } else {
    const blocks = decisions.filter((decision) => (
      decision.session_id === sid
      && decision.decision === 'block'
      && decision.reason === receipt.expected
      && decision.slot_claimed === false
    ));
    if (blocks.length === 0) {
      failures.push('missing-block-decision:' + receipt.expected);
    }
    const blockedToolUseIds = new Set(
      blocks.map((decision) => decision.tool_use_id).filter((id): id is string => typeof id === 'string' && id !== '')
    );
    const errorProof = errorToolResults(entries).filter((block) => (
      typeof block.tool_use_id === 'string'
      && blockedToolUseIds.has(block.tool_use_id)
      && toolResultText(block).includes(receipt.expected)
    ));
    if (errorProof.length === 0) {
      failures.push('missing-error-tool_result:' + receipt.expected);
    }
    if (Object.values(slotDispatches).some((dispatch) => dispatch.session_id === sid)) {
      failures.push('slot-dispatch-present');
    }
  }

  return {
    run: receipt.run,
    session_id: sid,
    expected: receipt.expected,
    consumer,
    transcript_path: transcriptPath,
    pass: failures.length === 0,
    failures
  };
}

// Omitted --artifact writes live-run.json into a fresh mkdtemp under os.tmpdir().
export function resolveArtifactPath(args: string[]): string {
  return path.resolve(
    argValue(args, '--artifact')
      ?? path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'effort-guard-artifact-')), ARTIFACT_NAME)
  );
}

async function main(): Promise<void> {
  const root = defaultRoot();
  const args = process.argv.slice(2);
  const scratch = path.resolve(argValue(args, '--scratch-root') ?? path.join(root, DEFAULT_SCRATCH));
  const receiptsPath = path.resolve(argValue(args, '--receipts') ?? path.join(root, DEFAULT_RECEIPTS));

  if (!fs.existsSync(receiptsPath)) fail('receipts missing: ' + receiptsPath);
  const receipts = JSON.parse(fs.readFileSync(receiptsPath, 'utf8')) as RunReceipt[];
  if (!Array.isArray(receipts) || receipts.length === 0) fail('receipts empty: ' + receiptsPath);

  const runs: RunCheck[] = [];
  for (const receipt of receipts) {
    const consumer = typeof receipt.consumer === 'string' && receipt.consumer !== ''
      ? receipt.consumer
      : path.join(scratch, receipt.run);
    const orchestratorDir = path.join(consumer, '.spec', 'orchestrator');
    const decisions = parseJsonl(path.join(orchestratorDir, 'effort-guard-decisions.jsonl')) as unknown as DecisionRecord[];
    const evidence = parseJsonl(path.join(orchestratorDir, 'effort-evidence.jsonl')) as unknown as EvidenceRecord[];
    const statePath = path.join(orchestratorDir, '.hook-state.json');
    const state = fs.existsSync(statePath)
      ? JSON.parse(fs.readFileSync(statePath, 'utf8')) as { slot_dispatches?: Record<string, { session_id?: string }> }
      : {};
    const slotDispatches = state.slot_dispatches ?? {};
    const transcriptPath = await findTranscript(receipt.transcript_consumer ?? consumer, receipt.session_id);
    const entries = transcriptPath === null ? [] : parseJsonl(transcriptPath) as unknown as TranscriptEntry[];
    runs.push(checkReceipt(receipt, consumer, transcriptPath, entries, decisions, evidence, slotDispatches));
  }

  const artifact = {
    scratch_root: scratch,
    receipts_path: receiptsPath,
    pass: runs.every((run) => run.pass),
    runs
  };
  const artifactPath = resolveArtifactPath(args);
  fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
  fs.writeFileSync(artifactPath, JSON.stringify(artifact, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({ pass: artifact.pass, runs: runs.map((run) => ({ run: run.run, pass: run.pass, failures: run.failures })) }));
  console.log('artifact: ' + artifactPath);
  process.exit(artifact.pass ? 0 : 1);
}

if (import.meta.main) {
  await main();
}
