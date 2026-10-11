#!/usr/bin/env bun
/**
 * RUN SLOT SCRATCH - spawns a scratch claude -p session that invokes
 * meta-batch-slot-1 from a contrasting model/effort session, then writes a
 * receipt tying the session to the captured hook payloads. Launch and capture
 * collection delegate to lib/session-trace.
 *
 * Usage: bun .claude/workflow/scripts/run-slot-scratch.ts --consumer <dir> [--receipt <path>]
 * Writes the run receipt to --receipt, or a fresh mkdtemp dir under os.tmpdir() when omitted.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { launchSkillSession, type SessionRecord } from './lib/session-trace';

const SLOT = 'meta-batch-slot-1';
const HANDOFF_REL = '/.spec/orchestrator/handoffs/live-effort-001.json';
const RECEIPT_NAME = 'run-receipt.json';
const PROMPT = 'Invoke the Skill tool with skill "' + SLOT + '" and args "' + HANDOFF_REL + '". Then stop.';

interface RunReceipt {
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

function fail(message: string): never {
  console.error('run-slot-scratch: ' + message);
  process.exit(1);
}

function argValue(args: string[], flag: string): string {
  const index = args.indexOf(flag);
  if (index < 0 || index + 1 >= args.length) {
    fail('missing ' + flag + ' <dir>');
  }
  return args[index + 1];
}

function flagValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index >= 0 && index + 1 < args.length ? args[index + 1] : null;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const consumer = path.resolve(argValue(args, '--consumer'));
  if (!fs.existsSync(path.join(consumer, '.claude', 'skills', SLOT, 'SKILL.md'))) {
    fail('consumer missing ' + SLOT + ': ' + consumer);
  }
  const handoffAbs = path.join(consumer, HANDOFF_REL);
  if (!fs.existsSync(handoffAbs)) {
    fail('consumer missing handoff: ' + handoffAbs);
  }
  const worker = (JSON.parse(fs.readFileSync(handoffAbs, 'utf8')) as { skill?: string }).skill;
  if (typeof worker !== 'string' || worker === '') {
    fail('handoff skill missing: ' + handoffAbs);
  }

  let session: SessionRecord;
  try {
    session = await launchSkillSession({ consumer, prompt: PROMPT, model: 'sonnet', effort: 'high' });
  } catch (error) {
    fail((error as Error).message);
  }
  if (session.dispatches.length !== 1 || session.dispatches[0].skill !== SLOT) {
    fail('expected exactly one ' + SLOT + ' dispatch, got ' + JSON.stringify(session.dispatches));
  }
  const dispatch = session.dispatches[0];

  const receipt: RunReceipt = {
    argv: session.argv,
    cwd: session.cwd,
    session_id: session.session_id,
    slot: SLOT,
    worker,
    handoff_path: HANDOFF_REL,
    tool_use_id: dispatch.tool_use_id,
    agent_id: dispatch.agent_id,
    child_transcript_path: dispatch.child_transcript_path,
  };
  const receiptPath = path.resolve(
    flagValue(args, '--receipt')
      ?? path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'slot-scratch-receipt-')), RECEIPT_NAME)
  );
  fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(receipt));
}

if (import.meta.main) {
  await main();
}
