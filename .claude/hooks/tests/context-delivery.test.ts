/**
 * context-delivery.ts Test
 *
 * Covers the live delivery check on hand-written transcript files read by the
 * real reader (no mocked reader):
 * - a prompt holding ten fingerprint lines in order 1..10 with one shared
 *   (sha256, length) pair and a joined body that hash-matches returns 'ok',
 *   including short builds whose trailing pages are fingerprint-only
 * - failure reasons: persisted (<persisted-output>), shell-disabled (policy
 *   replacement or literal unexpanded page line), pages-differ (fingerprints
 *   disagree on sha256/length), incomplete (missing pages, wrong order,
 *   joined-body mismatch, zero fingerprints), transcript-unreadable (missing,
 *   unparseable or null path), prompt-ambiguous (no usable prompt, second
 *   candidate before the first assistant entry, malformed line before the
 *   prompt, null agentId, prompt that is not the first non-tool_result entry)
 * - scanning is bounded: a second candidate after the first assistant entry
 *   does not disqualify the prompt
 * - a recorded host-injected <system-reminder> entry counts neither as a
 *   prompt candidate nor as the first user entry (issue #225, criteria 1-5 of
 *   host-reminder-delivery); a reminder plus other text, two blocks, or two
 *   real prompts still refuse, and fingerprint/page refusals are unchanged
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { checkContextDelivery, classifyDelivery, DELIVERY_REASONS } from '../infrastructure/context-delivery';
import { paginate } from '../../skills/_shared/scripts/context-pages';

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'context-delivery-'));

afterAll(() => fs.rmSync(TMP, { recursive: true, force: true }));
const AGENT = 'agent-delivery-1';
let counter = 0;

function writeTranscript(entries: Array<Record<string, unknown>> | string): string {
  const filePath = path.join(TMP, `transcript-${counter}.jsonl`);
  counter += 1;
  const text = typeof entries === 'string'
    ? entries
    : entries.map((entry) => JSON.stringify(entry)).join('\n') + '\n';
  fs.writeFileSync(filePath, text, 'utf8');
  return filePath;
}

function promptEntry(content: unknown, agentId: string = AGENT): Record<string, unknown> {
  return { type: 'user', isSidechain: true, agentId, message: { role: 'user', content } };
}

function toolResultEntry(agentId: string = AGENT): Record<string, unknown> {
  return {
    type: 'user', isSidechain: true, agentId,
    message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'tu-1', content: 'ok' }] },
  };
}

// A sidechain user entry carrying no text content (attachments only): not a
// prompt candidate, but it still counts as the first user entry for ordering.
function noTextEntry(agentId: string = AGENT): Record<string, unknown> {
  return { type: 'user', isSidechain: true, agentId, message: { role: 'user', content: [] } };
}

function assistantEntry(agentId: string = AGENT): Record<string, unknown> {
  return {
    type: 'assistant', isSidechain: true, agentId,
    message: { role: 'assistant', content: [{ type: 'text', text: 'worker output' }] },
  };
}

function mustPaginate(build: string): string[] {
  const paged = paginate(build);
  if (paged.status !== 'ok') throw new Error(`paginate failed: ${paged.reason} at line ${paged.lineIndex}`);
  return paged.pages;
}

// Assembles a first-prompt the way the host would: surrounding skill text
// around the ten fingerprint-terminated pages.
function pagedPrompt(pages: string[]): string {
  return '<!-- handoff header -->\n' + pages.join('\n') + '\n<!-- skill footer -->';
}

// ~276KB of unique numbered lines: paginate yields exactly ten real pages.
function mkFullBuild(): string {
  const lines: string[] = [];
  for (let i = 0; i < 3000; i++) lines.push(`line-${i.toString().padStart(5, '0')}-${'x'.repeat(80)}`);
  return lines.join('\n') + '\n';
}

const FULL_PAGES = mustPaginate(mkFullBuild());
const SHORT_PAGES = mustPaginate('small build\nwith three lines\n');

function run(prompt: unknown, opts: { agentId?: string | null; entries?: Array<Record<string, unknown>> } = {}) {
  const transcriptPath = writeTranscript([promptEntry(prompt), ...(opts.entries ?? [])]);
  return checkContextDelivery({ transcriptPath, agentId: opts.agentId === undefined ? AGENT : opts.agentId });
}

function expectFail(verdict: { status: string; evidence?: string }, reason: string, detail: string): void {
  expect(verdict.status).toBe('fail');
  expect(verdict.evidence ?? '').toContain(`context-delivery ${reason}`);
  expect(verdict.evidence ?? '').toContain(detail);
}

test('reason words match the contract', () => {
  expect([...DELIVERY_REASONS]).toEqual([
    'shell-disabled', 'persisted', 'pages-differ', 'incomplete',
    'transcript-unreadable', 'prompt-ambiguous', 'check-error',
  ]);
});

test('good full-size build returns ok', () => {
  expect(FULL_PAGES.length).toBe(10);
  const verdict = run(pagedPrompt(FULL_PAGES));
  expect(verdict).toEqual({ status: 'ok' });
});

test('good padded build returns ok (trailing pages fingerprint-only)', () => {
  expect(SHORT_PAGES.length).toBe(10);
  const verdict = run(pagedPrompt(SHORT_PAGES));
  expect(verdict).toEqual({ status: 'ok' });
});

test('prompt carried as text blocks returns ok', () => {
  const prompt = pagedPrompt(SHORT_PAGES);
  const mid = Math.floor(prompt.length / 2);
  const verdict = run([{ type: 'text', text: prompt.slice(0, mid) }, { type: 'text', text: prompt.slice(mid) }]);
  expect(verdict).toEqual({ status: 'ok' });
});

test('persisted-output marker returns persisted naming bashOutputMaxChars', () => {
  const prompt = '<persisted-output>\nOutput too large (39KB). Full output saved to: /tmp/x.txt\nPreview:\n## Handoff\n</persisted-output>';
  expectFail(run(prompt), 'persisted', 'bashOutputMaxChars');
});

test('policy replacement returns shell-disabled naming disableSkillShellExecution', () => {
  const prompt = pagedPrompt(SHORT_PAGES) + '\n[shell command execution disabled by policy]';
  expectFail(run(prompt), 'shell-disabled', 'disableSkillShellExecution');
});

test('literal unexpanded page line returns shell-disabled', () => {
  const prompt = 'Use the Skill tool.\n!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" my-skill "$ARGUMENTS" --page 3`\nDone.';
  expectFail(run(prompt), 'shell-disabled', 'disableSkillShellExecution');
});

test('missing page returns incomplete with the count', () => {
  const pages = [...FULL_PAGES];
  pages.splice(6, 1);
  expectFail(run(pagedPrompt(pages)), 'incomplete', 'expected 10, found 9');
});

test('swapped pages return incomplete naming the order', () => {
  const pages = [...FULL_PAGES];
  [pages[2], pages[3]] = [pages[3], pages[2]];
  const verdict = run(pagedPrompt(pages));
  expectFail(verdict, 'incomplete', 'order');
  expect(verdict.status === 'fail' ? verdict.evidence : '').toContain('1,2,4,3');
});

test('fingerprints disagreeing on sha256 return pages-differ', () => {
  const pages = [...FULL_PAGES];
  pages[4] = pages[4].replace(/sha256=([0-9a-f])/, (_m, c: string) => `sha256=${c === 'a' ? 'b' : 'a'}`);
  expectFail(run(pagedPrompt(pages)), 'pages-differ', '10 fingerprints, 2 distinct');
});

test('body corruption under equal fingerprints returns joined-body mismatch', () => {
  const prompt = pagedPrompt(FULL_PAGES).replace('line-01500-', 'line-0150Z-');
  expectFail(run(prompt), 'incomplete', 'joined-body');
});

test('prompt with zero fingerprint lines returns incomplete', () => {
  expectFail(run('plain context with no fingerprint lines'), 'incomplete', 'expected 10, found 0');
});

test('missing transcript file returns transcript-unreadable', () => {
  const verdict = checkContextDelivery({ transcriptPath: path.join(TMP, 'no-such-file.jsonl'), agentId: AGENT });
  expectFail(verdict, 'transcript-unreadable', AGENT);
});

test('null transcript path returns transcript-unreadable', () => {
  const verdict = checkContextDelivery({ transcriptPath: null, agentId: AGENT });
  expectFail(verdict, 'transcript-unreadable', 'no-path');
});

test('unparseable transcript returns transcript-unreadable', () => {
  const transcriptPath = writeTranscript('{ not json\nalso not json\n');
  expectFail(checkContextDelivery({ transcriptPath, agentId: AGENT }), 'transcript-unreadable', AGENT);
});

test('malformed line before the prompt returns prompt-ambiguous', () => {
  const transcriptPath = writeTranscript('{corrupt\n' + JSON.stringify(promptEntry(pagedPrompt(SHORT_PAGES))) + '\n');
  expectFail(checkContextDelivery({ transcriptPath, agentId: AGENT }), 'prompt-ambiguous', 'malformed');
});

test('prompt without matching agentId returns prompt-ambiguous', () => {
  const transcriptPath = writeTranscript([promptEntry(pagedPrompt(SHORT_PAGES), 'agent-other')]);
  expectFail(checkContextDelivery({ transcriptPath, agentId: AGENT }), 'prompt-ambiguous', 'no usable');
});

test('null agentId returns prompt-ambiguous', () => {
  const transcriptPath = writeTranscript([promptEntry(pagedPrompt(SHORT_PAGES))]);
  expectFail(checkContextDelivery({ transcriptPath, agentId: null }), 'prompt-ambiguous', 'agentId');
});

test('two candidates before the first assistant entry return prompt-ambiguous', () => {
  const verdict = run(pagedPrompt(SHORT_PAGES), { entries: [promptEntry('second candidate prompt')] });
  expectFail(verdict, 'prompt-ambiguous', 'more than one candidate');
});

test('second candidate after the first assistant entry is ignored', () => {
  const verdict = run(pagedPrompt(SHORT_PAGES), { entries: [assistantEntry(), promptEntry('late candidate')] });
  expect(verdict).toEqual({ status: 'ok' });
});

test('tool_result user entry before the prompt does not disqualify it', () => {
  const transcriptPath = writeTranscript([toolResultEntry(), promptEntry(pagedPrompt(SHORT_PAGES)), assistantEntry()]);
  expect(checkContextDelivery({ transcriptPath, agentId: AGENT })).toEqual({ status: 'ok' });
});

test('prompt that is not the first non-tool_result user entry returns prompt-ambiguous', () => {
  const transcriptPath = writeTranscript([noTextEntry(), promptEntry(pagedPrompt(SHORT_PAGES)), assistantEntry()]);
  expectFail(checkContextDelivery({ transcriptPath, agentId: AGENT }), 'prompt-ambiguous', 'first');
});

test('isMeta flag on the first prompt does not disqualify it (real host shape)', () => {
  const metaPrompt = { ...promptEntry(pagedPrompt(SHORT_PAGES)), isMeta: true };
  const transcriptPath = writeTranscript([metaPrompt, assistantEntry()]);
  expect(checkContextDelivery({ transcriptPath, agentId: AGENT })).toEqual({ status: 'ok' });
});

test('classifyDelivery is exported for direct prompt checks', () => {
  const verdict = classifyDelivery('line\n<persisted-output>\nrest');
  expectFail(verdict, 'persisted', 'bashOutputMaxChars');
});

// --- host-reminder-delivery (issue #225) ---
// Hand-written edge inputs carrying a recorded host shape: the prompt is the
// first line of the committed batch-slot recording (expected verdict 'ok',
// isMeta: true); the reminder is the recorded Claude Code 2.1.274 host entry
// copied verbatim under fixtures/context-delivery/, with only agentId and
// sessionId rebound so the walk sees one agent.
const RECORDING_DIR = path.join(import.meta.dir, 'fixtures', 'context-delivery');

function recordedPromptEntry(): Record<string, unknown> {
  const firstLine = fs.readFileSync(path.join(RECORDING_DIR, 'recordings', 'batch-slot', 'transcript.jsonl'), 'utf8').split('\n')[0];
  return JSON.parse(firstLine) as Record<string, unknown>;
}

function hostReminderEntry(agentId: string, sessionId: string): Record<string, unknown> {
  const entry = JSON.parse(
    fs.readFileSync(path.join(RECORDING_DIR, 'host-reminder-entry.jsonl'), 'utf8').trim()
  ) as Record<string, unknown>;
  entry.agentId = agentId;
  entry.sessionId = sessionId;
  return entry;
}

function reminderContent(entry: Record<string, unknown>): string {
  const message = entry.message as { content: string };
  return message.content;
}

test('host reminder after the prompt returns the same verdict as without it', () => {
  const prompt = recordedPromptEntry();
  const agentId = prompt.agentId as string;
  const sessionId = prompt.sessionId as string;
  const assistant = { ...assistantEntry(agentId), sessionId };
  const without = writeTranscript([prompt, assistant]);
  const withReminder = writeTranscript([prompt, hostReminderEntry(agentId, sessionId), assistant]);
  const baseline = checkContextDelivery({ transcriptPath: without, agentId });
  expect(baseline).toEqual({ status: 'ok' });
  expect(checkContextDelivery({ transcriptPath: withReminder, agentId })).toEqual(baseline);
});

test('host reminder before the prompt is not the first user entry', () => {
  const prompt = recordedPromptEntry();
  const agentId = prompt.agentId as string;
  const sessionId = prompt.sessionId as string;
  const assistant = { ...assistantEntry(agentId), sessionId };
  const transcript = writeTranscript([hostReminderEntry(agentId, sessionId), prompt, assistant]);
  expect(checkContextDelivery({ transcriptPath: transcript, agentId })).toEqual({ status: 'ok' });
});

test('two real prompts before the first assistant entry still refuse with a reminder between', () => {
  const prompt = recordedPromptEntry();
  const agentId = prompt.agentId as string;
  const sessionId = prompt.sessionId as string;
  const second = { ...promptEntry('a real second prompt', agentId), sessionId };
  const assistant = { ...assistantEntry(agentId), sessionId };
  const without = writeTranscript([prompt, second, assistant]);
  const between = writeTranscript([prompt, hostReminderEntry(agentId, sessionId), second, assistant]);
  expectFail(checkContextDelivery({ transcriptPath: without, agentId }), 'prompt-ambiguous', 'more than one candidate');
  expectFail(checkContextDelivery({ transcriptPath: between, agentId }), 'prompt-ambiguous', 'more than one candidate');
});

test('a reminder block plus other text is still a prompt candidate', () => {
  const prompt = recordedPromptEntry();
  const agentId = prompt.agentId as string;
  const sessionId = prompt.sessionId as string;
  const reminder = hostReminderEntry(agentId, sessionId);
  (reminder.message as { content: string }).content = reminderContent(reminder) + '\nMore text from the worker.';
  const transcript = writeTranscript([prompt, reminder, { ...assistantEntry(agentId), sessionId }]);
  expectFail(checkContextDelivery({ transcriptPath: transcript, agentId }), 'prompt-ambiguous', 'more than one candidate');
});

test('an entry holding two reminder blocks is still a prompt candidate', () => {
  const prompt = recordedPromptEntry();
  const agentId = prompt.agentId as string;
  const sessionId = prompt.sessionId as string;
  const reminder = hostReminderEntry(agentId, sessionId);
  (reminder.message as { content: string }).content = reminderContent(reminder) + '\n' + reminderContent(reminder);
  const transcript = writeTranscript([prompt, reminder, { ...assistantEntry(agentId), sessionId }]);
  expectFail(checkContextDelivery({ transcriptPath: transcript, agentId }), 'prompt-ambiguous', 'more than one candidate');
});

test('corrupt fingerprints with the reminder present keep the same refusal', () => {
  const prompt = recordedPromptEntry();
  const agentId = prompt.agentId as string;
  const sessionId = prompt.sessionId as string;
  const corrupt = JSON.parse(JSON.stringify(prompt)) as Record<string, unknown>;
  const message = corrupt.message as { content: string };
  message.content = message.content.replace(/sha256=([0-9a-f])/, (_m, c: string) => `sha256=${c === 'a' ? 'b' : 'a'}`);
  const assistant = { ...assistantEntry(agentId), sessionId };
  const without = writeTranscript([corrupt, assistant]);
  const withReminder = writeTranscript([corrupt, hostReminderEntry(agentId, sessionId), assistant]);
  const baseline = checkContextDelivery({ transcriptPath: without, agentId });
  expect(baseline.status).toBe('fail');
  expect(baseline.status === 'fail' ? baseline.evidence : '').toContain('pages-differ');
  expect(checkContextDelivery({ transcriptPath: withReminder, agentId })).toEqual(baseline);
});

test('missing pages with the reminder present keep the same refusal', () => {
  const prompt = recordedPromptEntry();
  const agentId = prompt.agentId as string;
  const sessionId = prompt.sessionId as string;
  const missingPage = JSON.parse(JSON.stringify(prompt)) as Record<string, unknown>;
  const message = missingPage.message as { content: string };
  // Drop one whole fingerprint line plus its body: an 'incomplete' verdict.
  message.content = message.content.replace(/\n<!-- tamdoma-context page 3 of 10 [^\n]*-->\n/, '\n');
  const assistant = { ...assistantEntry(agentId), sessionId };
  const without = writeTranscript([missingPage, assistant]);
  const withReminder = writeTranscript([missingPage, hostReminderEntry(agentId, sessionId), assistant]);
  const baseline = checkContextDelivery({ transcriptPath: without, agentId });
  expect(baseline.status).toBe('fail');
  expect(baseline.status === 'fail' ? baseline.evidence : '').toContain('incomplete');
  expect(checkContextDelivery({ transcriptPath: withReminder, agentId })).toEqual(baseline);
});
