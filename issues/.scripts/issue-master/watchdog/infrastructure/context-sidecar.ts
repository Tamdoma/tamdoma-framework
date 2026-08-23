import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import type { ContextMetric } from '../../../issue-master-session-rotation';

class ContextSidecarParseError extends Error {
  constructor(source: string, message: string) {
    super(`context sidecar boundary error at ${source}: ${message}`);
    this.name = 'ContextSidecarParseError';
  }
}

type SidecarFields =
  | { kind: 'null-usage' }
  | { kind: 'invalid' }
  | { kind: 'valid'; tokens: number; updated: string; used: number; window: number };

function sidecarFields(record: object): SidecarFields {
  const values = record as Record<string, unknown>;
  const used = values.used_percentage;
  const tokens = values.total_input_tokens;
  const window = values.context_window_size;
  const updated = values.updated;
  if (used === null || tokens === null) return { kind: 'null-usage' };
  if (typeof used !== 'number') return { kind: 'invalid' };
  if (typeof tokens !== 'number') return { kind: 'invalid' };
  if (typeof window !== 'number' || window <= 0) return { kind: 'invalid' };
  if (typeof updated !== 'string') return { kind: 'invalid' };
  return { kind: 'valid', tokens, updated, used, window };
}

function parseContextSidecarRecord(raw: string, source: string): object {
  let record: unknown;
  try {
    record = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) throw new ContextSidecarParseError(source, error.message);
    throw error;
  }
  if (typeof record !== 'object' || record === null || Array.isArray(record)) {
    throw new ContextSidecarParseError(source, 'expected an object');
  }
  return record;
}

export function parseContextSidecarMetric(raw: string, source: string, sessionId: string): ContextMetric | null {
  const fields = sidecarFields(parseContextSidecarRecord(raw, source));
  if (fields.kind === 'null-usage') return null;
  if (fields.kind === 'invalid') throw new ContextSidecarParseError(source, `invalid fields in ${raw.slice(0, 200)}`);
  return {
    sessionId,
    contextWindow: {
      totalInputTokens: fields.tokens,
      totalOutputTokens: 0,
      usedPercentage: fields.used,
      contextWindowSize: fields.window
    },
    updatedAt: fields.updated
  };
}

export function readDefaultContextSidecar(sessionId: string): ContextMetric | null {
  const sidecarPath = path.join(os.homedir(), '.claude', 'context-window', `${sessionId}.json`);
  if (!fs.existsSync(sidecarPath)) return null;
  return parseContextSidecarMetric(fs.readFileSync(sidecarPath, 'utf8'), sidecarPath, sessionId);
}
