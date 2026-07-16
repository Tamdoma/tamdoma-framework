#!/usr/bin/env bun
/**
 * PRETOOL TASK HOOK
 *
 * Validates Task tool invocations using the v2 consolidated enforcement engine.
 * Extracts shared logic into modular rules for easier maintenance.
 *
 * This is a PreToolUse hook that runs before every Task tool invocation.
 */

import { emit, readRequiredHookStdinJson, writeHookSpecificOutput, exitAllow, exitBlock } from '../infrastructure/hook-logger';
import { ensureSpecExists } from '../infrastructure/ensure-spec-exists';
import type { EnforcementResult, NormalizedInvocation } from '../types';

type RunEnforcement = (
  invocation: NormalizedInvocation,
  context: { phase: 'pre'; sessionId: string | null }
) => Promise<EnforcementResult>;

function prepareTaskInvocation(
  toolName: string,
  toolInput: Record<string, unknown>
): { invocation: NormalizedInvocation; runEnforcement: RunEnforcement } {
  const specResult = ensureSpecExists();
  if (specResult.warning) throw new Error(`Spec initialization failed: ${specResult.warning}`);

  const { normalizeInvocation, runEnforcement, isAllowedSkillSubagentType } = require('../infrastructure/enforcement');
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
  const resumeDispatchResult = validateResumeDispatch(toolInput, resumeSkillName);
  if (!resumeDispatchResult.allowed) {
    console.error(resumeDispatchResult.message || '[tamdoma][BLOCK][resume-dispatch] Task dispatch blocked by Workspace Resume State freshness gate');
    exitBlock();
  }
  return { invocation, runEnforcement };
}

async function enforceTaskInvocation(
  invocation: NormalizedInvocation,
  runEnforcement: RunEnforcement,
  sessionId: string | null
): Promise<void> {
  try {
    const result = await runEnforcement(invocation, { phase: 'pre', sessionId });
    if (!result.allowed) exitBlock();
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
    console.error(`[pretool-task] Enforcement error, blocking: ${(enforcementErr as Error).message}`);
    exitBlock();
  }
}

async function main(): Promise<void> {
  const stdinResult = await readRequiredHookStdinJson();
  if (!stdinResult.ok) {
    emit('BLOCK', 'hook-input-invalid', 'Task enforcement hook received invalid stdin JSON', {
      script: 'pretool-task.ts',
      error: stdinResult.error.message
    });
    exitBlock();
  }

  try {
    const { toolName, toolInput } = stdinResult.data;

    // Only validate Task tool
    if (toolName !== 'Task' && toolName !== 'Agent') {
      exitAllow();
    }

    const { invocation, runEnforcement } = prepareTaskInvocation(toolName, toolInput);
    await enforceTaskInvocation(invocation, runEnforcement, stdinResult.data.sessionId);

  } catch (error) {
    emit('BLOCK', 'pretool-task-error', 'Task pre-enforcement error, blocking', {
      script: 'pretool-task.ts',
      error: (error as Error).message
    });
    exitBlock();
  }
}

main();
