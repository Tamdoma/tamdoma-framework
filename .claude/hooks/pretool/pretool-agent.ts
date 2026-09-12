#!/usr/bin/env bun
/**
 * PRETOOL AGENT HOOK
 *
 * Validates Agent tool invocations using the v2 consolidated enforcement engine.
 * Extracts shared logic into modular rules for easier maintenance.
 *
 * This is a PreToolUse hook that runs before every Agent tool invocation.
 */

import { emit, readRequiredHookStdinJson, writeHookSpecificOutput, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { ensureSpecExists } from '../infrastructure/ensure-spec-exists';
import type { EnforcementResult, NormalizedInvocation } from '../types';

type RunEnforcement = (
  invocation: NormalizedInvocation,
  context: { phase: 'pre'; sessionId: string | null }
) => Promise<EnforcementResult>;

function prepareAgentInvocation(
  toolName: string,
  toolInput: Record<string, unknown>
): { invocation: NormalizedInvocation; runEnforcement: RunEnforcement; formatResult: (result: EnforcementResult) => string } {
  const specResult = ensureSpecExists();
  if (specResult.warning) throw new Error(`Spec initialization failed: ${specResult.warning}`);

  const { normalizeInvocation, runEnforcement, formatResult, isAllowedSkillSubagentType } = require('../infrastructure/enforcement');
  const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);
  const subagentType: string = invocation.subagentType || '';
  if (invocation.skillName && !isAllowedSkillSubagentType(subagentType)) {
    console.error(
      `[tamdoma][BLOCK][subagent-skill-bypass] Execute skill spawns must use general-purpose subagent_type. got=${subagentType}`
    );
    exitBlock();
  }

  const { validateResumeDispatch } = require('../validation/validate-orchestrator-work');
  const resumeSkillName: string | null = invocation.skillName || invocation.skillNameFromText || null;
  const resumeDispatchResult = validateResumeDispatch(invocation.handoffPath, resumeSkillName);
  if (!resumeDispatchResult.allowed) {
    console.error(resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Agent dispatch blocked by Workspace Resume State freshness gate');
    exitBlock();
  }
  return { invocation, runEnforcement, formatResult };
}

async function enforceAgentInvocation(
  invocation: NormalizedInvocation,
  runEnforcement: RunEnforcement,
  formatResult: (result: EnforcementResult) => string,
  sessionId: string | null
): Promise<void> {
  try {
    const result = await runEnforcement(invocation, { phase: 'pre', sessionId });
    if (!result.allowed) exitBlock(formatResult(result));
    if (invocation.handoffPath && invocation.handoff) {
      const { openDeclaredOutputAuthority } = require('./declared-output-window') as typeof import('./declared-output-window');
      openDeclaredOutputAuthority(invocation.handoffPath, invocation.handoff);
    }
    if (result.updatedInput) {
      writeHookSpecificOutput('PreToolUse', {
        permissionDecision: 'allow',
        updatedInput: result.updatedInput
      });
    }
    exitAllow();
  } catch (enforcementErr) {
    console.error(`[pretool-agent] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
    exitBlock();
  }
}

async function main(): Promise<void> {
  const stdinResult = await readRequiredHookStdinJson();
  if (!stdinResult.ok) {
    emit('BLOCK', 'hook-input-invalid', 'Agent enforcement hook received invalid stdin JSON', {
      script: 'pretool-agent.ts',
      error: stdinResult.error.message
    });
    exitBlock();
  }

  try {
    const { toolName, toolInput } = stdinResult.data;

    // Only validate Agent tool
    if (toolName !== 'Agent') {
      exitAllow();
    }

    const { invocation, runEnforcement, formatResult } = prepareAgentInvocation(toolName, toolInput);
    await enforceAgentInvocation(invocation, runEnforcement, formatResult, stdinResult.data.sessionId);

  } catch (error) {
    emit('BLOCK', 'pretool-agent-error', 'Agent pre-enforcement error, blocking', {
      script: 'pretool-agent.ts',
      error: (error as Error).message
    });
    exitBlock();
  }
}

main();
