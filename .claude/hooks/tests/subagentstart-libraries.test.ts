import * as fs from 'fs';
import * as path from 'path';

import { expect, test } from 'bun:test';
import { runCliHook } from './harness/run-hook';

const INSTRUCTION = "If your received context does not contain `<!-- BEGIN INJECTED LIBRARIES -->` and you have a handoff path, read the handoff's `.libraries.md` sibling in full before dispatching to any subroutine.";
const repoRoot = path.resolve(__dirname, '../../..');

test('adapter emits one typed hook output with the exact conditional instruction', () => {
  const result = runCliHook('subagentstart/subagentstart-libraries.ts', {
    session_id: 'session-1',
    agent_id: 'agent-1',
    agent_type: 'general-purpose',
    prompt_id: 'prompt-1'
  });
  expect(result.exitCode, `Expected adapter success: ${result.stderr}`).toBe(0);
  const lines = result.stdout.trim().split(/\r?\n/);
  expect(lines.length, 'Expected one-line hook JSON').toBe(1);
  const output = JSON.parse(lines[0]) as {
    hookSpecificOutput: { hookEventName: string; additionalContext: string };
  };
  expect(output.hookSpecificOutput.hookEventName, 'Expected typed event name').toBe('SubagentStart');
  expect(output.hookSpecificOutput.additionalContext, 'Expected exact instruction payload').toBe(INSTRUCTION);
});

test('settings registers one matcher-less SubagentStart command', () => {
  const settings = JSON.parse(fs.readFileSync(path.join(repoRoot, '.claude', 'settings.json'), 'utf8')) as {
    hooks: { SubagentStart: Array<{ matcher?: string; hooks: Array<{ command: string }> }> };
  };
  expect(settings.hooks.SubagentStart.length, 'Expected one SubagentStart registration').toBe(1);
  expect(settings.hooks.SubagentStart[0].matcher, 'Expected matcher-less registration').toBe(undefined);
  expect(settings.hooks.SubagentStart[0].hooks[0].command.endsWith('/.claude/hooks/subagentstart/subagentstart-libraries.ts"'), 'Expected adapter command path').toBe(true);
});

test('spawn runbooks describe the Skill lane injection contract and shape contract carries Step 0 semantics', () => {
  const invokeContract = fs.readFileSync(path.join(repoRoot, '.claude', 'workflow', 'orchestrator', 'invoke-contract.md'), 'utf8');
  const parallel = fs.readFileSync(path.join(repoRoot, '.claude', 'workflow', 'orchestrator', 'parallel.md'), 'utf8');
  const shapeContract = fs.readFileSync(path.join(repoRoot, '.claude', 'workflow', 'skill-shape-contract.md'), 'utf8');
  expect(invokeContract.includes('inject-context.ts'), 'Expected invoke contract to name the injector').toBe(true);
  expect(invokeContract.includes('`Skill` tool'), 'Expected invoke contract to name the Skill tool').toBe(true);
  expect(parallel.includes('`Skill` calls'), 'Expected parallel runbook to dispatch through Skill calls').toBe(true);
  expect(shapeContract.includes('### Step 0 Library Discovery'), 'Expected normative Step 0 heading').toBe(true);
  expect(shapeContract.includes('inject-context.ts'), 'Expected normative injector rule').toBe(true);
});
