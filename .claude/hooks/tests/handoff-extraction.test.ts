
const { extractHandoffPathFromText } = require('../infrastructure/handoff');

import { test, expect } from 'bun:test';

console.log('Handoff Path Extraction Tests');
console.log('=============================');
console.log('');

test('matches root handoff paths', () => {
  const input = 'Handoff ($ARGUMENTS): /.spec/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json';
  expect(extractHandoffPathFromText(input), 'Root handoff path should be returned verbatim').toBe('/.spec/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json');
});

test('matches workspace handoff paths', () => {
  const input = 'Verify: /.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json';
  expect(extractHandoffPathFromText(input), 'Workspace handoff path should be returned verbatim').toBe('/.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json');
});

test('normalizes Windows path separators', () => {
  const input = 'Handoff ($ARGUMENTS): \\.spec\\workspaces\\website\\orchestrator\\handoffs\\2026-03-18T10-00-00Z__skill.json';
  expect(extractHandoffPathFromText(input), 'Windows separators should normalize to forward slashes').toBe('/.spec/workspaces/website/orchestrator/handoffs/2026-03-18T10-00-00Z__skill.json');
});

test('returns null for non-handoff text', () => {
  expect(extractHandoffPathFromText('No handoff path is present here'), 'Non-handoff text should not match').toBe(null);
});

test('does not mistake a library sidecar for a handoff JSON path', () => {
  expect(extractHandoffPathFromText('Read /.spec/orchestrator/handoffs/worker.libraries.md'), 'Library sidecar should not match the handoff extractor').toBe(null);
});

test('returns null for null input', () => {
  expect(extractHandoffPathFromText(null), 'Null input should return null').toBe(null);
});

test('returns null for empty input', () => {
  expect(extractHandoffPathFromText(''), 'Empty input should return null').toBe(null);
});

