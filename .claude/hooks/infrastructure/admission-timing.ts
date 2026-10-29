/**
 * ADMISSION TIMING
 *
 * One structured warning when a Skill admission that returns to the host
 * crossed WARN_FRACTION of its configured timeout. The timeout mirrors the
 * Skill hook's `timeout: 8` in .claude/settings.json — a test asserts the
 * values stay equal, so changing the settings timeout changes this budget.
 * No logging guarantee exists after host cancellation; emit only on paths
 * that return.
 */

import { emit as emitLog } from './hook-logger';

// .claude/settings.json PreToolUse Skill hook timeout, seconds.
export const ADMISSION_TIMEOUT_MS = 8000;
export const WARN_FRACTION = 0.75;
export const WARN_THRESHOLD_MS = WARN_FRACTION * ADMISSION_TIMEOUT_MS;
const STARTED_AT_ENV = 'TAMDOMA_TEST_ADMISSION_STARTED_MS';

export type EmitFn = (level: 'WARN' | 'BLOCK' | 'ERROR' | 'NOTICE' | 'INFO', code: string, message: string, meta?: Record<string, unknown>) => void;

// Admission start in epoch ms. TAMDOMA_TEST_ADMISSION_STARTED_MS pins it
// for spawned timing tests when set to a finite number; anything else
// falls back to Date.now(), matching session-lease's TAMDOMA_TEST_NOW_MS.
export function admissionStartedAt(): number {
  const raw = process.env[STARTED_AT_ENV];
  if (raw !== undefined) {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return Date.now();
}

// Each mark is a stage name and the timestamp its stage ended; a stage's
// duration runs from the previous mark (or startedAt) to its mark.
// Disjoint by construction, so their sum can never exceed elapsed.
export function stageDurations(startedAt: number, marks: ReadonlyArray<readonly [string, number]>): Record<string, number> {
  const stages: Record<string, number> = {};
  let previous = startedAt;
  for (const [name, at] of marks) {
    stages[name] = Math.max(0, at - previous);
    previous = at;
  }
  return stages;
}

export function warnAdmissionTiming(options: {
  startedAt: number;
  now: number;
  marks: ReadonlyArray<readonly [string, number]>;
  emit?: EmitFn;
}): void {
  const duration = options.now - options.startedAt;
  if (duration < WARN_THRESHOLD_MS) return;
  (options.emit ?? emitLog)('WARN', 'admission-timing', 'Skill admission reached 75% of its 8s timeout', {
    duration_ms: duration,
    timeout_ms: ADMISSION_TIMEOUT_MS,
    stage_durations_ms: JSON.stringify(stageDurations(options.startedAt, options.marks))
  });
}
