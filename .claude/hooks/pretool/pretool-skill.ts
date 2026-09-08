#!/usr/bin/env bun
/**
 * PRETOOL SKILL HOOK (CC2.x Skill Tool Enforcement)
 *
 * Validates Skill tool invocations using the v2 consolidated enforcement engine.
 * Uses structured inputs (handoff JSON) for clean enforcement:
 * - No prompt text parsing (uses tool_input.skill and tool_input.args)
 * - Handoff JSON provides all context (phase, inputs, outputs)
 * - Same enforcement behaviors: checkpoint, log read, and phase sequence
 */

import { emit, readRequiredHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { classifyBrowserSkillName } from '../infrastructure/browser-policy';
import { getSkillByName } from '../infrastructure/skill-registry';
import type { EnforcementResult, NormalizedInvocation } from '../types';

async function main(): Promise<void> {
  const stdinResult = await readRequiredHookStdinJson();
  if (!stdinResult.ok) {
    emit('BLOCK', 'hook-input-invalid', 'Skill enforcement hook received invalid stdin JSON', {
      script: 'pretool-skill.ts',
      error: stdinResult.error.message
    });
    exitBlock();
  }

  try {
    const { toolName, toolInput, sessionId } = stdinResult.data;

    // Only validate Skill tool
    if (toolName !== 'Skill') {
      exitAllow();
    }

    const skillName: string = (toolInput.skill as string) || '';
    const browserDecision = classifyBrowserSkillName(skillName);

    // Must be a framework skill (registry-based check)
    const skill = getSkillByName(skillName);
    if (!skill && browserDecision.status !== 'blocked') {
      exitAllow(); // Allow non-framework skills without enforcement
    }

    const { normalizeInvocation, runEnforcement } = require('../infrastructure/enforcement');

    const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);
    try {
      const result: EnforcementResult = await runEnforcement(invocation, { phase: 'pre', sessionId });

      // Handle blocks
      if (!result.allowed) {
        exitBlock();
      }

      // Forked skill workers write declared outputs directly; grant the same window the Agent lane gets.
      if (invocation.handoffPath && invocation.handoff) {
        const { openDeclaredOutputAuthority } = require('./declared-output-window') as typeof import('./declared-output-window');
        openDeclaredOutputAuthority(invocation.handoffPath, invocation.handoff);
      }

      exitAllow();
    } catch (enforcementErr) {
      // Enforcement errors (including state write failures) fail closed
      console.error(`[pretool-skill] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
      exitBlock();
    }

  } catch (error) {
    emit('BLOCK', 'pretool-skill-error', 'Skill pre-enforcement error, blocking', {
      script: 'pretool-skill.ts',
      error: (error as Error).message
    });
    exitBlock();
  }
}

main();
