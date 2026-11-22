/**
 * Batch-Completion Line on Fork Notification Tests
 *
 * Validates batchCompletionLine in userprompt-controls.ts: one status line
 * per completed batch when a <task-notification> arrives via UserPromptSubmit.
 * Approve-shaped prompts are not notifications: they return null here so the
 * hook's checkpoint stamping path sees them.
 */

import { expect, test } from 'bun:test';
import { batchCompletionLine } from '../userprompt/userprompt-controls';

const LOG_PATH = '/.spec/workspaces/website/logs/writing/write-content/2026-01-27-batch-3.md';
// The bare-path pattern only matches the legacy two-segment logs/<skill>/<date>-<name>.md shape.
const LEGACY_LOG_PATH = '/.spec/workspaces/website/logs/write-content/2026-01-27-batch-3.md';

test('notification with Log: line produces batch-completion line', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-003',
    `Log: ${LOG_PATH}`,
    '</task-notification>'
  ].join('\n');
  expect(
    batchCompletionLine(prompt),
    'log-path notification'
  ).toBe(`Batch 2026-01-27-batch-3 complete — log: ${LOG_PATH}`);
});

test('notification with Log written to: line produces batch-completion line', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-004',
    `Log written to: ${LOG_PATH}`,
    '</task-notification>'
  ].join('\n');
  expect(
    batchCompletionLine(prompt),
    'log-written-to notification'
  ).toBe(`Batch 2026-01-27-batch-3 complete — log: ${LOG_PATH}`);
});

test('notification with bare .spec logs path produces batch-completion line', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-003',
    `wrote ${LEGACY_LOG_PATH}`,
    '</task-notification>'
  ].join('\n');
  expect(
    batchCompletionLine(prompt),
    'bare-path notification'
  ).toBe(`Batch 2026-01-27-batch-3 complete — log: ${LEGACY_LOG_PATH}`);
});

test('notification without log path falls back to task id', () => {
  const prompt = [
    '<task-notification>',
    'task_id: batch-007',
    'completed with no log output',
    '</task-notification>'
  ].join('\n');
  expect(
    batchCompletionLine(prompt),
    'task-id fallback'
  ).toBe('Batch batch-007 complete');
});

test('prompt without a task notification returns null', () => {
  expect(batchCompletionLine('PROCEED'), 'plain prompt').toBeNull();
  expect(batchCompletionLine(''), 'empty prompt').toBeNull();
});

test('approve-shaped prompts return null so they reach the checkpoint stamping path', () => {
  for (const prompt of ['A', 'Approve', 'APPROVE', 'approved.']) {
    expect(batchCompletionLine(prompt), 'approval prompt is not a notification: ' + prompt).toBeNull();
  }
});

test('malformed notification does not throw', () => {
  expect(batchCompletionLine('<task-notification>'), 'unclosed empty tag').toBeNull();
  expect(
    batchCompletionLine('<task-notification>\n???\n</task-notification>'),
    'notification with no path or task id'
  ).toBeNull();
});
