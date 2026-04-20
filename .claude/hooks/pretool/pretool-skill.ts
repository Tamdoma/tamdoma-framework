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
import { getSkillByName } from '../infrastructure/skill-registry';

async function main(): Promise<void> {
  const hookData: any = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  try {
    const { toolName, toolInput } = hookData;

    // Only validate Skill tool
    if (toolName !== 'Skill') {
      exitAllow();
    }

    const skillName: string = toolInput.skill || '';

    // Must be a framework skill (registry-based check)
    const skill: any = getSkillByName(skillName);
    if (!skill) {
      exitAllow(); // Allow non-framework skills without enforcement
    }

    const { normalizeInvocation, runEnforcement } = require('../infrastructure/enforcement');

    const invocation: any = normalizeInvocation(toolName, toolInput);
    try {
      const result: any = await runEnforcement(invocation, { phase: 'pre' });

      // Handle blocks
      if (!result.allowed) {
        exitBlock();
      }

      exitAllow();
    } catch (enforcementErr: any) {
      // Enforcement errors (including state write failures) fail closed
      console.error(`[pretool-skill] Enforcement error, blocking: ${enforcementErr.message}`);
      exitBlock();
    }

  } catch (e: any) {
    // Pre-enforcement errors (parse, registry, module load) fail open
    console.log(`[pretool-skill] Warning: ${e.message}`);
    exitAllow();
  }
}

main();
