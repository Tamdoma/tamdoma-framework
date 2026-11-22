#!/usr/bin/env bun
/**
 * CAPTURE PROJECTION - redact a real fork transcript into an effort fixture
 *
 * Usage: bun .claude/hooks/tests/fixtures/effort-from-transcript/capture-projection.ts \
 *          --input <real-subagent-transcript.jsonl> --output <fixture.jsonl>
 *
 * Writes a projection of the input transcript: the fields the effort
 * classifier and the context-delivery check read are kept, every piece of
 * text is blanked. Never hand-patch the output; re-run this command.
 *
 * Kept (effort evidence + delivery): type, sessionId, agentId, isSidechain,
 * isMeta, isCompactSummary, uuid, parentUuid, promptId, timestamp, version,
 * effort, origin, message.model, message.id, message.stop_reason,
 * tool_use and tool_result block shape (id, name, tool_use_id, input.message
 * blanked), toolUseResult.success and toolEndsTurn.
 * Blanked: every other string under message.content, toolUseResult.message
 * text, and any non-user/assistant entry (attachments, api-request lines)
 * is dropped.
 *
 * The first sidechain user prompt is the context-delivery boundary: its
 * text is replaced by the run's tamdoma-context fingerprint lines rewritten
 * to length=0 with the empty-string sha256, so a blanked prompt still
 * verifies delivery (zero-length bodies hash to the empty digest).
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

interface CliArgs {
  input: string;
  output: string;
}

function parseArgs(argv: string[]): CliArgs | null {
  let input: string | null = null;
  let output: string | null = null;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--input') input = argv[++i] ?? null;
    else if (argv[i] === '--output') output = argv[++i] ?? null;
    else return null;
  }
  return input !== null && output !== null ? { input, output } : null;
}

type Json = Record<string, unknown>;

const EMPTY_SHA256 = crypto.createHash('sha256').update('').digest('hex');
const FINGERPRINT_LINE = /^<!-- tamdoma-context page \d+ of \d+ length=\d+ sha256=[0-9a-f]{64} -->$/;
const REMINDER_OPEN = '<system-reminder>';
const REMINDER_CLOSE = '</system-reminder>';

function isRecord(value: unknown): value is Json {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function blankBlock(block: Json): Json | null {
  const type = block.type;
  if (type === 'tool_use') {
    const input = isRecord(block.input) ? { ...block.input } : {};
    if (typeof input.message === 'string') input.message = '[blanked]';
    for (const key of Object.keys(input)) {
      if (typeof input[key] === 'string') input[key] = '[blanked]';
    }
    return { type: 'tool_use', id: block.id, name: block.name, input };
  }
  if (type === 'tool_result') {
    return { type: 'tool_result', tool_use_id: block.tool_use_id, content: '[blanked]' };
  }
  if (type === 'text') {
    return { type: 'text', text: '[blanked]' };
  }
  return null;
}

function blankContent(content: unknown): unknown {
  if (typeof content === 'string') {
    return content.startsWith(REMINDER_OPEN) && content.endsWith(REMINDER_CLOSE)
      ? REMINDER_OPEN + '[blanked]' + REMINDER_CLOSE
      : '[blanked]';
  }
  if (!Array.isArray(content)) return content;
  const blocks: Json[] = [];
  for (const block of content) {
    if (!isRecord(block)) continue;
    const blanked = blankBlock(block);
    if (blanked !== null) blocks.push(blanked);
  }
  return blocks;
}

function isSystemReminderText(content: unknown): boolean {
  const text = typeof content === 'string'
    ? content
    : Array.isArray(content)
      ? content
          .filter((block): block is Json => isRecord(block) && block.type === 'text' && typeof block.text === 'string')
          .map((block) => block.text as string)
          .join('')
      : '';
  const trimmed = text.trim();
  return trimmed.startsWith(REMINDER_OPEN) && trimmed.endsWith(REMINDER_CLOSE);
}

function hasToolResultBlock(content: unknown): boolean {
  return Array.isArray(content)
    && content.some((block) => isRecord(block) && block.type === 'tool_result');
}

function promptReplacement(content: unknown): string {
  // The pages the host injected, as fingerprints only: one line each,
  // zero-length, empty digest. joinBodies counts the head plus bodies
  // between lines toward the declared length; declaring 0 with single
  // newlines between lines makes every body empty so the sha256 of the
  // empty string verifies.
  const text = typeof content === 'string' ? content : '';
  const count = text.split('\n').filter((line) => FINGERPRINT_LINE.test(line)).length;
  const lines: string[] = [];
  for (let page = 1; page <= count; page += 1) {
    lines.push(`<!-- tamdoma-context page ${page} of ${count} length=0 sha256=${EMPTY_SHA256} -->`);
  }
  return '[blanked first prompt]\n' + lines.join('\n');
}

function keepOrigin(origin: unknown): unknown {
  if (!isRecord(origin)) return origin;
  const kept: Json = {};
  for (const key of ['kind', 'producer']) {
    if (typeof origin[key] === 'string') kept[key] = origin[key];
  }
  return kept;
}

function projectEntry(entry: Json, promptSeen: boolean): { entry: Json; promptSeen: boolean } {
  const message = isRecord(entry.message) ? entry.message : {};
  const out: Json = {};
  for (const key of [
    'type', 'sessionId', 'agentId', 'isSidechain', 'isMeta', 'isCompactSummary',
    'uuid', 'parentUuid', 'promptId', 'timestamp', 'version', 'effort', 'toolEndsTurn'
  ]) {
    if (entry[key] !== undefined) out[key] = entry[key];
  }
  if (entry.origin !== undefined) out.origin = keepOrigin(entry.origin);
  const keptMessage: Json = {};
  for (const key of ['role', 'id', 'model', 'stop_reason', 'usage']) {
    if (message[key] !== undefined) keptMessage[key] = message[key];
  }
  let content = message.content;
  if (!promptSeen
    && entry.type === 'user'
    && entry.isSidechain === true
    && entry.agentId !== undefined
    && !hasToolResultBlock(content)
    && !isSystemReminderText(content)) {
    content = promptReplacement(content);
    promptSeen = true;
  } else {
    content = blankContent(content);
  }
  keptMessage.content = content;
  out.message = keptMessage;
  if (entry.toolUseResult !== undefined) {
    const result = entry.toolUseResult;
    // Only structured results keep their shape — the classifier reads
    // success/tool_use_id, nothing else. Scalar results carry raw tool
    // output and blank like every other text field.
    out.toolUseResult = isRecord(result)
      ? { ...result, message: '[blanked]' }
      : '[blanked]';
  }
  return { entry: out, promptSeen };
}

function main(): number {
  const args = parseArgs(process.argv.slice(2));
  if (args === null) {
    console.error('usage: capture-projection.ts --input <real-transcript.jsonl> --output <fixture.jsonl>');
    return 2;
  }
  const lines = fs.readFileSync(args.input, 'utf8').split('\n');
  const out: string[] = [];
  let promptSeen = false;
  for (const line of lines) {
    if (line.trim() === '') continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }
    if (!isRecord(parsed)) continue;
    const type = parsed.type;
    if (type !== 'user' && type !== 'assistant') continue;
    const projected = projectEntry(parsed, promptSeen);
    promptSeen = projected.promptSeen;
    out.push(JSON.stringify(projected.entry));
  }
  fs.mkdirSync(path.dirname(args.output), { recursive: true });
  fs.writeFileSync(args.output, out.join('\n') + '\n');
  console.log(`${out.length} entries -> ${args.output}`);
  return 0;
}

process.exit(main());
