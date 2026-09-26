#!/usr/bin/env bun
/**
 * POST-READ HOOK (PostToolUse)
 *
 * Clears pending_log_read flag when orchestrator reads the expected log.
 * This completes the log read enforcement cycle.
 *
 * Flow:
 * 1. Skill returns -> posttool-skill.ts sets pending_log_read
 * 2. Orchestrator reads log -> posttool-read.js clears pending_log_read
 * 3. Orchestrator can now spawn more Tasks
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import { findMatchingPendingLogPath, clearPendingLogRead, recordReadAcknowledgment } from '../infrastructure/hook-state';
import { resolveRepoPathField } from '../infrastructure/paths';
import { splitFrontmatter } from '../infrastructure/frontmatter-utils';
import { emit, readHookStdinJson, exitAllow } from '../infrastructure/hook-logger';
import { leaseNow, refreshLease } from '../infrastructure/session-lease';

/** Shape of the Read tool_input fields this hook consumes. */
export interface ReadToolInput {
  file_path?: string;
  path?: string;
  offset?: number;
  limit?: number;
}

/**
 * A pending log read only counts when the Read covers the frontmatter block:
 * the read must start at the top of the file and, when bounded, reach the
 * closing frontmatter fence. Logs without frontmatter require a full
 * unbounded read. Unreadable files never clear.
 */
export function readCoversLogFrontmatter(filePath: string, readInput: ReadToolInput): boolean {
  let content: string;
  try {
    content = fs.readFileSync(resolveRepoPathField(filePath), 'utf8');
  } catch {
    return false;
  }
  return readCoversLogFrontmatterContent(content, readInput);
}

function readCoversLogFrontmatterContent(content: string, readInput: ReadToolInput): boolean {
  const offset = typeof readInput.offset === 'number' ? readInput.offset : 1;
  if (offset > 1) {
    return false;
  }

  const limit = typeof readInput.limit === 'number' ? readInput.limit : undefined;
  if (limit === undefined) {
    return true;
  }

  const split = splitFrontmatter(content);
  if (!split) {
    return false;
  }
  const frontmatterEndLine = split.frontmatter.split('\n').length + 2;
  return offset + limit - 1 >= frontmatterEndLine;
}

async function main(): Promise<void> {
  const hookData = await readHookStdinJson();
  if (!hookData) exitAllow(); // Fail-open on parse error

  if (hookData.sessionId !== null) {
    try { refreshLease(hookData.sessionId, leaseNow()); } catch {}
  }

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

    let content: string | null = null;
    try {
      content = fs.readFileSync(resolveRepoPathField(filePath), 'utf8');
    } catch {
      content = null;
    }
    const covers = content !== null && readCoversLogFrontmatterContent(content, readInput);
    if (covers && content !== null) {
      try {
        recordReadAcknowledgment(filePath, crypto.createHash('sha256').update(content, 'utf8').digest('hex'));
      } catch {
        // Acknowledgment recording never blocks the read path.
      }
    }

    // Check if this read matches any pending log, and clear that specific entry
    // only when the read covers the log's frontmatter.
    const matchingPath = findMatchingPendingLogPath(filePath);
    if (matchingPath) {
      if (covers) {
        clearPendingLogRead(matchingPath);
        emit('INFO', 'log-cleared', 'Pending log read cleared', { path: matchingPath });
      } else {
        emit('INFO', 'pending-log-partial-read', 'Read matched a pending log but did not cover its frontmatter; entry kept', { path: matchingPath });
      }
    }

    exitAllow();

  } catch (e) {
    // PostToolUse hooks should fail open
    emit('WARN', 'posttool-read', (e as Error).message);
    exitAllow();
  }
}

if (require.main === module) {
  main();
}
