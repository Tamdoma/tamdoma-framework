/**
 * LOG SIZE VALIDATION (R3)
 *
 * Enforces execution log size limits to keep orchestrator context clean.
 * Universal logs are mandatory reads, so log size directly impacts context.
 *
 * Thresholds (configurable via env vars):
 * - TAMDOMA_LOG_SOFT_MAX_CHARS: 1500 (soft warning)
 * - TAMDOMA_LOG_MAX_CHARS: 2400 (hard block)
 *
 * Target log size: 500-1500 characters
 * Logs should contain summaries with pointers to deliverables, not full content.
 */

import { emit } from '../infrastructure/hook-logger';

export const SOFT_MAX_CHARS: number = Number(process.env.TAMDOMA_LOG_SOFT_MAX_CHARS ?? 1500);
export const MAX_CHARS: number = Number(process.env.TAMDOMA_LOG_MAX_CHARS ?? 2400);

// Matches /.spec/[category]/logs/... or .spec/[category]/logs/...
const LOG_PATH_PATTERN = /(^|\/)\.spec\/[^/]+\/logs\//i;

/**
 * Check if path is a log path
 */
export function isLogPath(filePath: string): boolean {
  return LOG_PATH_PATTERN.test(filePath.replace(/\\/g, '/'));
}

interface LogSizeResult {
  allowed: boolean;
  message?: string;
  warnings?: string[];
}

/**
 * Validate log file size
 */
export function validateLogSize(filePath: string, content: string): LogSizeResult {
  if (!isLogPath(filePath)) {
    return { allowed: true };
  }

  const charCount = content.length;

  if (charCount <= SOFT_MAX_CHARS) {
    return { allowed: true };
  }

  // Between soft and hard limit: warn but allow
  if (charCount <= MAX_CHARS) {
    emit('WARN', 'log-size', `Log is large (${charCount} chars); target is 500-1500`, { path: filePath });
    return {
      allowed: true,
      warnings: [
        `[tamdoma][WARN][log-size] Log is ${charCount} chars (target: 500-1500)`,
        `Move detailed content to deliverable; keep log as summary with pointers`
      ]
    };
  }

  emit('BLOCK', 'log-size', `Log too large (${charCount} chars; max ${MAX_CHARS})`, { path: filePath });
  return {
    allowed: false,
    message: `[tamdoma][BLOCK][log-size] Log too large (${charCount} chars; max ${MAX_CHARS}). Move details to deliverable, keep only summary + pointers in log.`
  };
}
