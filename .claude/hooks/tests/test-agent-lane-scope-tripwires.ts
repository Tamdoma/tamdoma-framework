#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { test, finish } from './harness/test-harness';
import { assertDeepEqual, assertEqual } from './harness/asserts';

const libraryInjectionRule = require('../infrastructure/enforcement/rules/library-injection').default;
const spawnGateRule = require('../infrastructure/enforcement/rules/spawn-gate').default;

console.log('Agent Lane Scope Tripwire Tests');
console.log('==============================\n');

test('library-injection remains scoped to Agent only', () => {
  assertDeepEqual(libraryInjectionRule.appliesTo.tools, ['Agent'], 'library-injection tools');
});

test('spawn-gate remains scoped to Agent only', () => {
  assertDeepEqual(spawnGateRule.appliesTo.tools, ['Agent'], 'spawn-gate tools');
});

test('settings register exactly one Agent adapter per tool-use phase and no legacy matcher', () => {
  const settings = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../settings.json'), 'utf8')) as {
    hooks: Record<'PreToolUse' | 'PostToolUse', Array<{ matcher?: string; hooks: Array<{ command: string }> }>>;
  };
  const registrations = (phase: 'PreToolUse' | 'PostToolUse') =>
    settings.hooks[phase].filter((registration) => registration.matcher === 'Agent');

  assertEqual(registrations('PreToolUse').length, 1, 'Agent PreToolUse registration count');
  assertEqual(registrations('PostToolUse').length, 1, 'Agent PostToolUse registration count');
  assertEqual(registrations('PreToolUse')[0].hooks[0].command.includes('/pretool/pretool-agent.ts'), true, 'Agent pretool path');
  assertEqual(registrations('PostToolUse')[0].hooks[0].command.includes('/posttool/posttool-agent.ts'), true, 'Agent posttool path');
  assertEqual(
    [...settings.hooks.PreToolUse, ...settings.hooks.PostToolUse].some((registration) => registration.matcher === 'Task'),
    false,
    'legacy matcher absence'
  );
});

finish();
