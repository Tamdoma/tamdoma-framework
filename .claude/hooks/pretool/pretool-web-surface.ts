#!/usr/bin/env bun

import {
  exitAllow,
  exitBlock,
  emit,
  readHookStdinJsonResult,
  writeHookSpecificOutput,
} from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';
import type { EnforcementResult, NormalizedInvocation } from '../types';

async function main(): Promise<void> {
  const hookResult = await readHookStdinJsonResult();
  if (!hookResult.ok) {
    emit('BLOCK', 'hook-input-invalid', 'PreToolUse hook input rejected', {
      error: hookResult.error.message
    });
    exitBlock();
  }
  const hookData = hookResult.data;

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }

  const { toolName, toolInput } = hookData;
  const { formatResult, normalizeInvocation, runEnforcement } = require('../infrastructure/enforcement');
  const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);

  try {
    const result: EnforcementResult = await runEnforcement(invocation, {
      phase: 'pre',
      sessionId: hookData.sessionId,
      agentId: hookData.agentId ?? undefined
    });
    if (!result.allowed) {
      exitBlock(formatResult(result));
    }
    if (result.warnings.length > 0) {
      const diagnostic = formatResult(result);
      writeHookSpecificOutput('PreToolUse', { additionalContext: diagnostic }, diagnostic);
    }
    exitAllow();
  } catch (error) {
    console.error(`[pretool-web-surface] Enforcement error, blocking: ${(error as Error).message}`);
    exitBlock();
  }
}

main();
