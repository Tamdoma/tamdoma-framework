#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

import { test, finish } from './harness/test-harness';
import { assert, assertEqual } from './harness/asserts';
import { runCliHook } from './harness/run-hook';

const INSTRUCTION = "If your received context does not contain `<!-- BEGIN INJECTED LIBRARIES -->` and you have a handoff path, read the handoff's `.libraries.md` sibling in full before dispatching to any subroutine.";
const repoRoot = path.resolve(__dirname, '../../..');

console.log('SubagentStart Library Discovery Tests');
console.log('====================================\n');

test('adapter emits one typed hook output with the exact conditional instruction', () => {
  const result = runCliHook('subagentstart/subagentstart-libraries.ts', {
    session_id: 'session-1',
    agent_id: 'agent-1',
    agent_type: 'general-purpose',
    prompt_id: 'prompt-1'
  });
  assertEqual(result.exitCode, 0, `Expected adapter success: ${result.stderr}`);
  const lines = result.stdout.trim().split(/\r?\n/);
  assertEqual(lines.length, 1, 'Expected one-line hook JSON');
  const output = JSON.parse(lines[0]) as {
    hookSpecificOutput: { hookEventName: string; additionalContext: string };
  };
  assertEqual(output.hookSpecificOutput.hookEventName, 'SubagentStart', 'Expected typed event name');
  assertEqual(output.hookSpecificOutput.additionalContext, INSTRUCTION, 'Expected exact instruction payload');
});

test('settings registers one matcher-less SubagentStart command', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(repoRoot, '.claude', 'settings.json'), 'utf8')) as {
    hooks: { SubagentStart: Array<{ matcher?: string; hooks: Array<{ command: string }> }> };
  };
  assertEqual(settings.hooks.SubagentStart.length, 1, 'Expected one SubagentStart registration');
  assertEqual(settings.hooks.SubagentStart[0].matcher, undefined, 'Expected matcher-less registration');
  assert(settings.hooks.SubagentStart[0].hooks[0].command.endsWith('/.claude/hooks/subagentstart/subagentstart-libraries.ts\"'), 'Expected adapter command path');
});

test('spawn runbooks describe the Skill lane injection contract and shape contract carries Step 0 semantics', () => {
  const invokeContract = fs.readFileSync(path.join(repoRoot, '.claude', 'workflow', 'orchestrator', 'invoke-contract.md'), 'utf8');
  const parallel = fs.readFileSync(path.join(repoRoot, '.claude', 'workflow', 'orchestrator', 'parallel.md'), 'utf8');
  const shapeContract = fs.readFileSync(path.join(repoRoot, '.claude', 'workflow', 'skill-shape-contract.md'), 'utf8');
  assert(invokeContract.includes('inject-context.ts'), 'Expected invoke contract to name the injector');
  assert(invokeContract.includes('`Skill` tool'), 'Expected invoke contract to name the Skill tool');
  assert(parallel.includes('`Skill` calls'), 'Expected parallel runbook to dispatch through Skill calls');
  assert(shapeContract.includes('### Step 0 Library Discovery'), 'Expected normative Step 0 heading');
  assert(shapeContract.includes('inject-context.ts'), 'Expected normative injector rule');
});

finish();
