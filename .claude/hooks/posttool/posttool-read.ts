#!/usr/bin/env bun
/**
 * POST-READ HOOK (PostToolUse)
 *
 * Clears pending_log_read flag when orchestrator reads the expected log.
 * This completes the log read enforcement cycle.
 *
 * Flow:
 * 1. Task returns -> posttool-task.js sets pending_log_read
 * 2. Orchestrator reads log -> posttool-read.js clears pending_log_read
 * 3. Orchestrator can now spawn more Tasks
 */

import { isMatchingPendingLog, findMatchingPendingLogPath, clearPendingLogRead } from '../infrastructure/hook-state';
import { emit, readHookStdinJson, exitAllow } from '../infrastructure/hook-logger';

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  try {
    const { toolName, toolInput } = hookData;

    if (toolName !== 'Read') {
      exitAllow();
    }

    const filePath: string = (toolInput as any).file_path || (toolInput as any).path || '';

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

  } catch (e: any) {
    // PostToolUse hooks should fail open
    emit('WARN', 'posttool-read', e.message);
    exitAllow();
  }
}

main();
