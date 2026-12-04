// Live check that a forked handoff run's paged context arrived whole in its
// first prompt. Reads the fork transcript for the first sidechain user prompt,
// then classifies the documented failure shapes (persisted output, disabled
// shell, fingerprint disagreement, incomplete pages). Fail-closed: every
// transcript or classification failure is a verdict, never a pass.
import * as fs from 'fs';
import { createHash } from 'node:crypto';
import type { TranscriptEntry } from './effort-evidence';

// Untyped require: context-pages sits under skills/_shared/scripts, outside
// the hooks tsconfig's checked set; a static import would pull that module's
// pending type errors into this program. Same precedent as
// validate-handoff-schema.ts.
const { PAGE_COUNT, FINGERPRINT_PATTERN } = require('../../skills/_shared/scripts/context-pages') as {
  PAGE_COUNT: number;
  FINGERPRINT_PATTERN: RegExp;
};

export const DELIVERY_REASONS = ['shell-disabled', 'persisted', 'pages-differ', 'incomplete', 'transcript-unreadable', 'prompt-ambiguous', 'check-error'] as const;
export type DeliveryReason = (typeof DELIVERY_REASONS)[number];
export type DeliveryVerdict = { status: 'ok' } | { status: 'fail'; evidence: string };

const fail = (reason: DeliveryReason, detail: string): DeliveryVerdict => ({
  status: 'fail',
  evidence: `context-delivery ${reason} (${detail})`,
});

interface TranscriptLine {
  parsed: TranscriptEntry | null;
}

interface Fingerprint {
  line: string;
  offset: number;
  page: number;
  of: number;
  length: number;
  sha256: string;
}

// Whole fingerprint-shape plus field captures: test gate is the imported
// FINGERPRINT_PATTERN; this is the same format spelled once for parsing.
const FINGERPRINT_CAPTURE = /^<!-- tamdoma-context page (\d+) of (\d+) length=(\d+) sha256=([0-9a-f]{64}) -->$/;

function messageContent(entry: TranscriptEntry): unknown {
  const message = entry.message;
  if (message === null || typeof message !== 'object') return undefined;
  return (message as { content?: unknown }).content;
}

function promptText(entry: TranscriptEntry): string | null {
  const content = messageContent(entry);
  if (typeof content === 'string') return content.length > 0 ? content : null;
  if (!Array.isArray(content)) return null;
  const text = content
    .filter((block): block is { type: 'text'; text: string } =>
      block !== null && typeof block === 'object'
      && (block as { type?: unknown }).type === 'text'
      && typeof (block as { text?: unknown }).text === 'string')
    .map((block) => block.text)
    .join('');
  return text.length > 0 ? text : null;
}

function hasToolResultBlock(entry: TranscriptEntry): boolean {
  const content = messageContent(entry);
  return Array.isArray(content) && content.some(
    (block) => block !== null && typeof block === 'object' && (block as { type?: unknown }).type === 'tool_result',
  );
}

const SYSTEM_REMINDER_CLOSE = '</system-reminder>';
// A sidechain user entry whose whole text is one <system-reminder> block is a
// host-injected notice (#225), not a fork prompt: excluded from candidate
// counting and first-entry ordering. Any other text or a second block keeps it
// a candidate.
function isHostReminder(entry: TranscriptEntry): boolean {
  const text = promptText(entry);
  if (text === null) return false;
  const trimmed = text.trim();
  return trimmed.startsWith('<system-reminder>')
    && trimmed.endsWith(SYSTEM_REMINDER_CLOSE)
    && trimmed.indexOf(SYSTEM_REMINDER_CLOSE) === trimmed.length - SYSTEM_REMINDER_CLOSE.length;
}

// The host marks the skill-injected first prompt isMeta: true (real transcript
// shape, context-acceptance near-limit run), so isMeta does not disqualify; only
// compaction summaries and tool_result entries do.
function isPromptCandidate(entry: TranscriptEntry, agentId: string): boolean {
  return entry.type === 'user'
    && entry.isSidechain === true
    && entry.agentId === agentId
    && entry.isCompactSummary !== true
    && !hasToolResultBlock(entry)
    && promptText(entry) !== null;
}

// Reads the transcript once, stopping at the first assistant entry. The first
// prompt is usable only when it is the first non-tool_result sidechain user
// entry for the agent, is the sole candidate before that assistant entry, and
// no malformed line precedes it.
export function firstWorkerPromptText(content: string, agentId: string): { prompt: string } | { verdict: DeliveryVerdict } {
  let entryCount = 0;
  let firstIdentityLine = -1;
  let promptLine = -1;
  let prompt: string | null = null;
  let candidates = 0;
  let malformedBeforePrompt = false;
  const lines = content.split('\n');
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    if (line.trim() === '') continue;
    let entry: TranscriptEntry;
    try {
      entry = JSON.parse(line) as TranscriptEntry;
    } catch {
      if (promptLine < 0) malformedBeforePrompt = true;
      continue;
    }
    entryCount++;
    if (entry.type === 'assistant') break;
    // The host marks the skill-injected first prompt isMeta: true; do not skip it.
    if (entry.type !== 'user' || entry.isSidechain !== true || entry.agentId !== agentId) continue;
    if (hasToolResultBlock(entry)) continue;
    if (isHostReminder(entry)) continue;
    if (firstIdentityLine < 0) firstIdentityLine = lineIndex;
    if (!isPromptCandidate(entry, agentId)) continue;
    if (promptLine < 0) {
      promptLine = lineIndex;
      prompt = promptText(entry);
    }
    candidates++;
  }
  if (entryCount === 0) return { verdict: fail('transcript-unreadable', agentId) };
  if (prompt === null || promptLine < 0) return { verdict: fail('prompt-ambiguous', 'no usable first prompt') };
  if (malformedBeforePrompt) return { verdict: fail('prompt-ambiguous', 'malformed line before first prompt') };
  if (candidates > 1) return { verdict: fail('prompt-ambiguous', 'more than one candidate prompt') };
  if (promptLine !== firstIdentityLine) return { verdict: fail('prompt-ambiguous', 'first prompt is not the first non-tool_result user entry') };
  return { prompt };
}

// Fingerprint lines divide the prompt: body_i is the text strictly between
// fingerprint i's terminating newline and fingerprint i+1's start; body_1 is
// the last (declaredLength - sum of bodies 2..N) characters before fingerprint
// 1's preceding newline. Joined bodies must re-hash to the declared sha256.
function joinBodies(prompt: string, fingerprints: Fingerprint[], declaredLength: number): string {
  const bodies: string[] = [];
  for (let i = 1; i < fingerprints.length; i++) {
    const region = prompt.slice(fingerprints[i - 1].offset + fingerprints[i - 1].line.length, fingerprints[i].offset);
    bodies.push(region.slice(1, -1));
  }
  const head = prompt.slice(0, fingerprints[0].offset - 1);
  const firstBodyLength = declaredLength - bodies.reduce((sum, body) => sum + body.length, 0);
  bodies.unshift(head.slice(Math.max(0, head.length - firstBodyLength)));
  return bodies.join('');
}

export function classifyDelivery(prompt: string): DeliveryVerdict {
  if (prompt.includes('<persisted-output>')) {
    return fail('persisted', 'bashOutputMaxChars below 28,000 or a host output-persistence change');
  }
  const lines = prompt.split('\n');
  if (prompt.includes('[shell command execution disabled by policy]')
    || lines.some((line) => line.startsWith('!`bun') && line.includes('inject-context.ts'))) {
    return fail('shell-disabled', 'disableSkillShellExecution');
  }
  const fingerprints: Fingerprint[] = [];
  let offset = 0;
  for (const line of lines) {
    if (FINGERPRINT_PATTERN.test(line)) {
      const m = FINGERPRINT_CAPTURE.exec(line);
      if (m !== null) {
        fingerprints.push({ line, offset, page: Number(m[1]), of: Number(m[2]), length: Number(m[3]), sha256: m[4] });
      }
    }
    offset += line.length + 1;
  }
  const distinct = new Set(fingerprints.map((f) => `${f.sha256}:${f.length}`));
  if (distinct.size > 1) {
    return fail('pages-differ', `${fingerprints.length} fingerprints, ${distinct.size} distinct`);
  }
  if (fingerprints.length !== PAGE_COUNT) {
    return fail('incomplete', `expected ${PAGE_COUNT}, found ${fingerprints.length}`);
  }
  const badOf = fingerprints.find((f) => f.of !== PAGE_COUNT);
  if (badOf !== undefined) {
    return fail('incomplete', `of count ${badOf.of}, expected ${PAGE_COUNT}`);
  }
  if (!fingerprints.every((f, i) => f.page === i + 1)) {
    return fail('incomplete', `order: ${fingerprints.map((f) => f.page).join(',')}`);
  }
  const declared = fingerprints[0];
  const joined = joinBodies(prompt, fingerprints, declared.length);
  if (joined.length !== declared.length
    || createHash('sha256').update(joined, 'utf8').digest('hex') !== declared.sha256) {
    return fail('incomplete', 'joined-body mismatch');
  }
  return { status: 'ok' };
}

export function checkContextDelivery(input: { transcriptPath: string | null; agentId: string | null }): DeliveryVerdict {
  try {
    if (input.agentId === null) return fail('prompt-ambiguous', 'null agentId');
    let content: string;
    try {
      if (input.transcriptPath === null) throw new Error('no-path');
      content = fs.readFileSync(input.transcriptPath, 'utf8');
    } catch {
      return fail('transcript-unreadable', input.transcriptPath === null ? 'no-path' : input.agentId);
    }
    const first = firstWorkerPromptText(content, input.agentId);
    if ('verdict' in first) return first.verdict;
    return classifyDelivery(first.prompt);
  } catch (error) {
    return fail('check-error', error instanceof Error ? error.message : String(error));
  }
}
