#!/usr/bin/env bun
/**
 * POST-READ HOOK (PostToolUse)
 *
 * Clears pending_log_read flag when orchestrator reads the expected log.
 * This completes the log read enforcement cycle.
 *
 * Flow:
 * 1. Agent returns -> posttool-agent.ts sets pending_log_read
 * 2. Orchestrator reads log -> posttool-read.js clears pending_log_read
 * 3. Orchestrator can now spawn more Tasks
 */

import { findMatchingPendingLogPath, clearPendingLogRead } from '../infrastructure/hook-state';
import { emit, readHookStdinJson, exitAllow } from '../infrastructure/hook-logger';

/** Shape of the Read tool_input fields this hook consumes. */
interface ReadToolInput {
  file_path?: string;
  path?: string;
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  try {
    const { toolName, toolInput } = hookData;

    if (toolName !== 'Read') {
      exitAllow();
    }

    const readInput = toolInput as ReadToolInput;
    const filePath: string = readInput.file_path || readInput.path || '';

    if (!filePath) {
      exitAllow();
    }

    // Check if this read matches any pending log, and clear that specific entry
    const matchingPath = findMatchingPendingLogPath(filePath);
    if (matchingPath) {
      clearPendingLogRead(matchingPath);
      emit('INFO', 'log-cleared', 'Pending log read cleared', { path: matchingPath });
    }

    exitAllow();

  } catch (e) {
    // PostToolUse hooks should fail open
    emit('WARN', 'posttool-read', (e as Error).message);
    exitAllow();
  }
}

main();
