#!/usr/bin/env bun
/**
 * CHECK SLOT SCRATCH RUN - verifies a scratch slot dispatch ran children at the pinned tier.
 *
 * Reads the run receipt and the child transcript named by --child (must equal
 * receipt.child_transcript_path). Passes only when the receipt argv shows a
 * contrasting session (--model not claude-opus-5-5, --effort not medium), the
 * child transcript belongs to the receipt's session and agent, and every
 * assistant entry carries effort with message.model claude-opus-5-5 and
 * effort medium.
 *
 * Usage: bun .claude/workflow/scripts/check-slot-scratch-run.ts --receipt <path> --child <path>
 * Writes .temp/opus-effort-pins/slot-scratch-run.json relative to cwd.
 */

import * as fs from 'fs';
import * as path from 'path';

const EXPECTED_MODEL = 'claude-opus-5-5';
const EXPECTED_EFFORT = 'medium';
const SLOT = 'meta-batch-slot-1';
const ARTIFACT_REL = path.join('.temp', 'opus-effort-pins', 'slot-scratch-run.json');

export interface RunReceipt {
  argv: string[];
  cwd: string;
  session_id: string;
  slot: string;
  worker: string;
  handoff_path: string;
  tool_use_id: string;
  agent_id: string;
  child_transcript_path: string;
}

export interface TranscriptEntry {
  type?: string;
  agentId?: string;
  sessionId?: string;
  version?: string;
  effort?: string;
  message?: { model?: string };
}

export interface CheckResult {
  pass: boolean;
  failure: string | null;
}

interface AssistantEntry {
  model: string | null;
  effort: string | null;
  version: string | null;
}

interface CheckArtifact {
  receipt_path: string;
  argv: string[];
  session_id: string;
  agent_id: string;
  slot: string;
  worker: string;
  child_transcript_path: string;
  host_version: string | null;
  assistant_entries: AssistantEntry[];
  pass: boolean;
  failure: string | null;
}

function flagValue(argv: string[], flag: string): string | null {
  const index = argv.indexOf(flag);
  return index >= 0 && index + 1 < argv.length ? argv[index + 1] : null;
}

export function checkSlotScratchRun(
  receipt: RunReceipt,
  child: { path: string; entries: TranscriptEntry[] },
): CheckResult {
  if (path.resolve(child.path) !== path.resolve(receipt.child_transcript_path)) {
    return { pass: false, failure: 'unrelated-child' };
  }
  for (const entry of child.entries) {
    if (entry.agentId !== receipt.agent_id || entry.sessionId !== receipt.session_id) {
      return { pass: false, failure: 'unrelated-child' };
    }
  }
  const model = flagValue(receipt.argv, '--model');
  const effort = flagValue(receipt.argv, '--effort');
  if (model === null || model === EXPECTED_MODEL || effort === null || effort === EXPECTED_EFFORT) {
    return { pass: false, failure: 'no-contrasting-session' };
  }
  const assistant = child.entries.filter((entry) => entry.type === 'assistant');
  if (assistant.length === 0) {
    return { pass: false, failure: 'no-assistant-requests' };
  }
  for (const entry of assistant) {
    if (entry.effort === undefined) {
      return { pass: false, failure: 'effort-missing' };
    }
    if (entry.message?.model !== EXPECTED_MODEL) {
      return { pass: false, failure: 'model-mismatch' };
    }
    if (entry.effort !== EXPECTED_EFFORT) {
      return { pass: false, failure: 'effort-mismatch' };
    }
  }
  return { pass: true, failure: null };
}

function parseJsonl(filePath: string): TranscriptEntry[] {
  return fs
    .readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function argValue(args: string[], flag: string): string {
  const index = args.indexOf(flag);
  if (index < 0 || index + 1 >= args.length) {
    console.error(`check-slot-scratch-run: missing ${flag} <path>`);
    process.exit(2);
  }
  return args[index + 1];
}

export function main(): void {
  const args = process.argv.slice(2);
  const receiptPath = argValue(args, '--receipt');
  const childPath = argValue(args, '--child');
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as RunReceipt;
  const entries = parseJsonl(childPath);
  const result = checkSlotScratchRun(receipt, { path: childPath, entries });

  const assistant = entries.filter((entry) => entry.type === 'assistant');
  const artifact: CheckArtifact = {
    receipt_path: receiptPath,
    argv: receipt.argv,
    session_id: receipt.session_id,
    agent_id: receipt.agent_id,
    slot: SLOT,
    worker: receipt.worker,
    child_transcript_path: childPath,
    host_version: entries.find((entry) => typeof entry.version === 'string')?.version ?? null,
    assistant_entries: assistant.map((entry) => ({
      model: entry.message?.model ?? null,
      effort: entry.effort ?? null,
      version: entry.version ?? null,
    })),
    pass: result.pass,
    failure: result.failure,
  };
  const artifactPath = path.resolve(ARTIFACT_REL);
  fs.mkdirSync(path.dirname(artifactPath), { recursive: true });
  fs.writeFileSync(artifactPath, JSON.stringify(artifact, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(result));
  process.exit(result.pass ? 0 : 1);
}

if (import.meta.main) {
  main();
}
