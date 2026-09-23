/**
 * TRANSCRIPT HOST - running-version lookup
 *
 * Finds the version of the host that is running this session by locating the
 * assistant transcript entry whose message.content holds this call's
 * tool_use_id, filtered by session_id. Transcripts lag, so the read polls
 * briefly. A missing entry means 'unknown'; earlier entries, including
 * resumed-session entries from an older host, never substitute.
 */

import * as fs from 'fs';

const POLL_INTERVAL_MS = 50;
const DEFAULT_WAIT_MS = 3000;

interface TranscriptEntry {
  type?: unknown;
  sessionId?: unknown;
  version?: unknown;
  message?: unknown;
}

function sleepSync(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function holdsToolUse(entry: TranscriptEntry, toolUseId: string): boolean {
  const message = entry.message;
  if (message === null || typeof message !== 'object') return false;
  const content = (message as { content?: unknown }).content;
  if (!Array.isArray(content)) return false;
  return content.some((block) => {
    if (block === null || typeof block !== 'object') return false;
    const candidate = block as { type?: unknown; id?: unknown };
    return candidate.type === 'tool_use' && candidate.id === toolUseId;
  });
}

/**
 * Returns the version string, 'unknown' when the attributable entry exists but
 * carries no version, or null when no entry holds the tool_use_id yet.
 */
function scan(transcriptPath: string, sessionId: string, toolUseId: string): string | 'unknown' | null {
  let content: string;
  try {
    content = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return null;
  }
  for (const line of content.split('\n')) {
    if (line.trim() === '') continue;
    let entry: TranscriptEntry;
    try {
      entry = JSON.parse(line) as TranscriptEntry;
    } catch {
      continue;
    }
    if (entry.type !== 'assistant' || entry.sessionId !== sessionId) continue;
    if (!holdsToolUse(entry, toolUseId)) continue;
    return typeof entry.version === 'string' && entry.version !== '' ? entry.version : 'unknown';
  }
  return null;
}

export function findRunningVersion(
  transcriptPath: string,
  sessionId: string,
  toolUseId: string,
  opts: { waitMs?: number } = {},
): string | 'unknown' {
  const deadline = Date.now() + (opts.waitMs ?? DEFAULT_WAIT_MS);
  for (;;) {
    const found = scan(transcriptPath, sessionId, toolUseId);
    if (found !== null) return found;
    const remaining = deadline - Date.now();
    if (remaining <= 0) return 'unknown';
    sleepSync(Math.min(POLL_INTERVAL_MS, remaining));
  }
}
