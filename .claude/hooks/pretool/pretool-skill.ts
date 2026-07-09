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

import { readHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { classifyBrowserSkillName } from '../infrastructure/browser-policy';
import { getSkillByName } from '../infrastructure/skill-registry';
import type { EnforcementResult, NormalizedInvocation } from '../types';

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  try {
    const { toolName, toolInput } = hookData;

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

    const { formatResult, normalizeInvocation, runEnforcement } = require('../infrastructure/enforcement');

    const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);
    try {
      const result: EnforcementResult = await runEnforcement(invocation, { phase: 'pre' });

      // Handle blocks
      if (!result.allowed) {
        exitBlock(formatResult(result));
      }

      exitAllow();
    } catch (enforcementErr) {
      // Enforcement errors (including state write failures) fail closed
      console.error(`[pretool-skill] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
      exitBlock();
    }

  } catch (e) {
    // Pre-enforcement errors (parse, registry, module load) fail open
    console.log(`[pretool-skill] Warning: ${(e as Error).message}`);
    exitAllow();
  }
}

main();
