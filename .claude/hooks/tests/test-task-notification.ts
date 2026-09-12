#!/usr/bin/env bun
/**
 * Batch-Completion Line on Fork Notification Tests
 *
 * Validates batchCompletionLine in userprompt-controls.ts: one status line
 * per completed batch when a <task-notification> arrives via UserPromptSubmit.
 */

import { assertEqual, assertNull } from './harness/asserts';
import { batchCompletionLine } from '../userprompt/userprompt-controls';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

const LOG_PATH = '/.spec/workspaces/website/logs/write-content/2026-01-27-batch-3.md';

test('notification with Log: line produces batch-completion line', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-003',
    `Log: ${LOG_PATH}`,
    '</task-notification>'
  ].join('\n');
  assertEqual(
    batchCompletionLine(prompt),
    `Batch 2026-01-27-batch-3 complete \u2014 log: ${LOG_PATH}`,
    'log-path notification'
  );
});

test('notification with Log written to: line produces batch-completion line', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-004',
    `Log written to: ${LOG_PATH}`,
    '</task-notification>'
  ].join('\n');
  assertEqual(
    batchCompletionLine(prompt),
    `Batch 2026-01-27-batch-3 complete \u2014 log: ${LOG_PATH}`,
    'log-written-to notification'
  );
});

test('notification with bare .spec logs path produces batch-completion line', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-003',
    `wrote ${LOG_PATH}`,
    '</task-notification>'
  ].join('\n');
  assertEqual(
    batchCompletionLine(prompt),
    `Batch 2026-01-27-batch-3 complete \u2014 log: ${LOG_PATH}`,
    'bare-path notification'
  );
});

test('notification without log path falls back to task id', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-007',
    'completed with no log output',
    '</task-notification>'
  ].join('\n');
  assertEqual(
    batchCompletionLine(prompt),
    'Batch batch-007 complete',
    'task-id fallback'
  );
});

test('prompt without a task notification returns null', () => {
  assertNull(batchCompletionLine('PROCEED'), 'plain prompt');
  assertNull(batchCompletionLine(''), 'empty prompt');
});

test('malformed notification does not throw', () => {
  assertNull(batchCompletionLine('<task-notification>'), 'unclosed empty tag');
  assertNull(
    batchCompletionLine('<task-notification>\n???\n</task-notification>'),
    'notification with no path or task id'
  );
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
