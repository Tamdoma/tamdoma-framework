#!/usr/bin/env bun

import {
  exitAllow,
  exitBlock,
  readHookStdinJson,
  writeHookSpecificOutput,
} from '../infrastructure/hook-logger';
import type { EnforcementResult, NormalizedInvocation } from '../types';

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow();

  const { toolName, toolInput } = hookData;
  const { formatResult, normalizeInvocation, runEnforcement } = require('../infrastructure/enforcement');
  const invocation: NormalizedInvocation = normalizeInvocation(toolName, toolInput);

  try {
    const result: EnforcementResult = await runEnforcement(invocation, { phase: 'pre' });
    if (!result.allowed) {
      exitBlock();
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
