#!/usr/bin/env bun
/**
 * RUN SLOT SCRATCH - spawns a scratch claude -p session that invokes
 * meta-batch-slot-1 from a contrasting model/effort session, then writes a
 * receipt tying the session to the captured hook payloads.
 *
 * Usage: bun .claude/workflow/scripts/run-slot-scratch.ts --consumer <dir>
 * Writes .temp/opus-effort-pins/run-receipt.json relative to cwd.
 */

import * as fs from 'fs';
import * as path from 'path';

const SLOT = 'meta-batch-slot-1';
const HANDOFF_REL = '/.spec/orchestrator/handoffs/live-effort-001.json';
const CAPTURE_REL = path.join('.temp', 'hook-capture');
const RECEIPT_REL = path.join('.temp', 'opus-effort-pins', 'run-receipt.json');
const PROMPT = 'Invoke the Skill tool with skill "' + SLOT + '" and args "' + HANDOFF_REL + '". Then stop.';
const STOP_WAIT_MS = 120_000;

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

function readCapture(captureDir: string, file: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(captureDir, file), 'utf8')) as Record<string, unknown>;
}

async function waitForFile(filePath: string): Promise<void> {
  const deadline = Date.now() + STOP_WAIT_MS;
  while (!fs.existsSync(filePath)) {
    if (Date.now() > deadline) fail('timed out waiting for ' + filePath);
    await Bun.sleep(1000);
  }
}

async function main(): Promise<void> {
  const consumer = path.resolve(argValue(process.argv.slice(2), '--consumer'));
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

  const argv = [
    'claude', '-p', '--output-format', 'json',
    '--model', 'sonnet', '--effort', 'high',
    PROMPT, '--dangerously-skip-permissions',
  ];
  const proc = Bun.spawnSync(argv, {
    cwd: consumer,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, TAMDOMA_CAPTURE_HOOK_STDIN: '1' },
  });
  if (proc.exitCode !== 0) {
    fail('claude exited ' + proc.exitCode + ': ' + proc.stderr.toString().slice(0, 2000));
  }
  const result = JSON.parse(proc.stdout.toString()) as { session_id?: string; is_error?: boolean };
  if (typeof result.session_id !== 'string' || result.session_id === '') {
    fail('claude result missing session_id: ' + proc.stdout.toString().slice(0, 2000));
  }

  const captureDir = path.join(consumer, CAPTURE_REL);
  if (!fs.existsSync(captureDir)) {
    fail('no hook captures at ' + captureDir);
  }
  const pretoolFile = fs
    .readdirSync(captureDir)
    .filter((file) => file.startsWith('pretool-'))
    .sort()
    .find((file) => {
      const payload = readCapture(captureDir, file);
      const input = payload.tool_input as { skill?: string } | undefined;
      return payload.session_id === result.session_id && input?.skill === SLOT;
    });
  if (!pretoolFile) {
    fail('no PreToolUse capture for skill ' + SLOT + ' in ' + captureDir);
  }
  const toolUseId = readCapture(captureDir, pretoolFile).tool_use_id as string;

  const posttool = readCapture(captureDir, 'posttool-' + toolUseId + '.json');
  const toolResponse = posttool.tool_response as { agentId?: string } | undefined;
  if (typeof toolResponse?.agentId !== 'string' || toolResponse.agentId === '') {
    fail('posttool receipt missing tool_response.agentId for ' + toolUseId);
  }
  const agentId = toolResponse.agentId;

  const stopPath = path.join(captureDir, 'subagentstop-' + agentId + '.json');
  await waitForFile(stopPath);
  const stop = readCapture(captureDir, 'subagentstop-' + agentId + '.json');
  const childTranscriptPath = stop.agent_transcript_path;
  if (typeof childTranscriptPath !== 'string' || childTranscriptPath === '') {
    fail('subagentstop capture missing agent_transcript_path: ' + stopPath);
  }

  const receipt: RunReceipt = {
    argv,
    cwd: consumer,
    session_id: result.session_id,
    slot: SLOT,
    worker,
    handoff_path: HANDOFF_REL,
    tool_use_id: toolUseId,
    agent_id: agentId,
    child_transcript_path: childTranscriptPath,
  };
  const receiptPath = path.resolve(RECEIPT_REL);
  fs.mkdirSync(path.dirname(receiptPath), { recursive: true });
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify(receipt));
}

if (import.meta.main) {
  await main();
}
