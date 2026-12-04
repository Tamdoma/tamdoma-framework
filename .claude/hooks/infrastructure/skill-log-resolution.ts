// Skill log resolution shared by completion and the exit-refusal obligation
// check: the reply's Log: line first, then the handoff's declared path,
// existence on disk, and staleness against the dispatch's opened_at. One
// rule, one module: the refusal check judges the log exactly as completion
// judges it, so a divergence between the two cannot exist.

import * as fs from 'fs';
import { resolveRepoPathField } from './paths';
import { sidecarPathFor } from './log-facts';
import type { ParsedHandoff } from '../types';

export function resolveSkillLogPath(handoff: ParsedHandoff | null, toolOutput: string | undefined): string | null {
  return toolOutput?.match(/Log:\s*(\/?.spec\/[^\s]+\.md)/i)?.[1]
    || (typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null);
}

// A log file is stale when its modification time predates the moment this
// dispatch opened: nothing this run did can have written it, so reading its
// verdict would judge an earlier run. Filesystem clocks quantize writes onto
// a millisecond grid that can stamp a same-instant fresh write fractionally
// behind opened_at, so the comparison carries a tolerance far below any real
// run's duration: a genuinely stale log is a previous run's product and
// predates this dispatch by seconds at minimum, never by sub-second noise.
const STALE_LOG_TOLERANCE_MS = 100;
export function isStaleLog(logPath: string, openedAt: number): boolean {
  try {
    if (fs.statSync(resolveRepoPathField(logPath)).mtimeMs < openedAt - STALE_LOG_TOLERANCE_MS) {
      return true;
    }
    // A script outcome lives in the sidecar, and a same-handoff retry carries
    // the same handoff id, so the sidecar's mtime is the only staleness
    // signal for the outcome itself: an agent touch refreshing the log body
    // cannot make an old sidecar this run's product.
    const sidecarPath = sidecarPathFor(logPath);
    if (fs.existsSync(sidecarPath) && fs.statSync(sidecarPath).mtimeMs < openedAt - STALE_LOG_TOLERANCE_MS) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function resolveExistingSkillLogPath(logPath: string | null, handoff: ParsedHandoff | null): string | null {
  const declared = typeof handoff?.outputs?.log_path === 'string' ? handoff.outputs.log_path : null;
  if (logPath && fs.existsSync(resolveRepoPathField(logPath))) {
    return logPath;
  }
  if (declared && fs.existsSync(resolveRepoPathField(declared))) {
    return declared;
  }
  return null;
}
