#!/usr/bin/env bun
/**
 * PRE-READ HOOK (PreToolUse)
 *
 * 1. Warns when orchestrator reads artifact deliverables instead of logs
 * 2. R4: Gates large artifact reads by file size
 *
 * Pattern to encourage:
 * - Agent returns -> Orchestrator reads LOG (lightweight summary)
 * - If review needed -> Spawn QA skill to verify artifact
 *
 * Pattern to discourage:
 * - Agent returns -> Orchestrator reads full artifact (context pollution)
 *
 * Configuration:
 * - TAMDOMA_MAX_ARTIFACT_READ_BYTES: Threshold for large artifact warning (default: 12000)
 * - TAMDOMA_BLOCK_ARTIFACT_READ: Set to '1' to block large artifact reads
 * - TAMDOMA_ALLOW_ARTIFACT_READ: Set to '1' to bypass all checks (escape hatch)
 */

import * as fs from 'fs';
import * as path from 'path';
import { resolveInRepo } from '../infrastructure/paths';
import { getLastTaskArtifact, updateToolCallCount, shouldEmitNotice } from '../infrastructure/hook-state';
import { emit, readHookStdinJson, exitAllow, exitBlock } from '../infrastructure/hook-logger';

// R4: File size thresholds for artifact reads
const MAX_ARTIFACT_BYTES: number = Number(process.env.TAMDOMA_MAX_ARTIFACT_READ_BYTES ?? 12000);
const BLOCK_LARGE_READS: boolean = process.env.TAMDOMA_BLOCK_ARTIFACT_READ === '1';
const ALLOW_ALL_READS: boolean = process.env.TAMDOMA_ALLOW_ARTIFACT_READ === '1';

/** Shape of the Read tool_input fields this hook consumes. */
interface ReadToolInput {
  file_path?: string;
  path?: string;
}

/**
 * Check if path is a deliverable (artifact) path
 */
function isDeliverablePath(filePath: string): boolean {
  const normalized = filePath.replace(/\\/g, '/');
  return /\.spec\/[^/]+\/deliverables\//i.test(normalized);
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

    // Increment tool call counter for pending log enforcement
    updateToolCallCount();

    // Check if this is a deliverable path
    if (!isDeliverablePath(filePath)) {
      exitAllow();
    }

    // R4: Escape hatch - allow all reads if env var set
    if (ALLOW_ALL_READS) {
      exitAllow();
    }

    // R4: Check file size for large artifact gating
    // B1: Handle repo-relative pseudo-paths (/.spec/... or .spec/...) on Windows
    let fileSize: number = 0;
    try {
      let statPath: string = filePath;
      try {
        fs.statSync(filePath);
      } catch {
        // Try resolving repo-relative pseudo-path
        if (/^[\\/]?\.spec\//.test(filePath)) {
          statPath = resolveInRepo(filePath.replace(/^[\\/]+/, ''));
        }
      }
      const stats = fs.statSync(statPath);
      fileSize = stats.size;
    } catch {
      // File doesn't exist or can't be accessed - let Read tool handle the error
      exitAllow();
    }

    // R4: Gate large artifact reads
    if (fileSize > MAX_ARTIFACT_BYTES) {
      emit('WARN', 'artifact-size', `Large deliverable (${fileSize} bytes); prefer log/QA`, { path: filePath, size: fileSize });
      if (BLOCK_LARGE_READS) {
        emit('BLOCK', 'artifact-size', `Blocked large artifact read (${fileSize} > ${MAX_ARTIFACT_BYTES} bytes)`, { path: filePath });
        exitBlock();
      }
    }

    // Check if this was a recent Agent artifact (within 60 seconds)
    const lastArtifact = getLastTaskArtifact();
    const recentArtifactTime: number | null =
      lastArtifact !== null &&
      lastArtifact.path === filePath &&
      (Date.now() - lastArtifact.time) < 60000
        ? lastArtifact.time
        : null;

    // R2: Rate-limit artifact read warnings (30s interval)
    if (shouldEmitNotice('artifact-read', 30000)) {
      if (recentArtifactTime !== null) {
        // Reading artifact immediately after Agent returned it
        const secondsAgo: number = Math.round((Date.now() - recentArtifactTime) / 1000);
        emit('WARN', 'artifact-read', `Reading artifact ${secondsAgo}s after Agent; prefer reading the log`, { path: filePath });
      } else {
        // Reading any deliverable path
        emit('WARN', 'artifact-read', 'Reading deliverable directly; prefer logs or QA skill', { path: filePath });
      }
    }

    // Advisory only - allow (unless BLOCK_LARGE_READS triggered above)
    exitAllow();

  } catch {
    // On any error, fail silently and allow the operation
    exitAllow();
  }
}

main();
