/**
 * Hook-boundary helpers for prove-live-build.ts. Imported dynamically AFTER
 * the driver rebinds CLAUDE_PROJECT_DIR/TAMDOMA_TEST_SPEC_ROOT, so cached
 * repo paths resolve inside the temp root.
 */

import { mock } from 'bun:test';
import { completeDispatch } from '../../../../posttool/skill-completion';
import {
  getPendingVerificationGate,
  mutateHookStateStrict,
  readHookState,
  type SkillDispatch,
} from '../../../../infrastructure/hook-state';
import { normalizeRepoRelative } from '../../../../infrastructure/paths';
import type { ParsedHandoff } from '../../../../types';

export interface SpawnRow {
  argv: string[];
  status: number | null;
}

// One-shot tap on spawnSync inside the hook: records argv + exit status for
// every spawned process, then calls through to the real implementation.
// realSpawn is captured before the mock registers so the tap never recurses.
export function mockModuleSpawnTap(): { rows: SpawnRow[]; restore: () => void } {
  const rows: SpawnRow[] = [];
  const cp = require('node:child_process') as typeof import('node:child_process');
  const realSpawn = cp.spawnSync;
  mock.module('node:child_process', () => ({
    ...cp,
    spawnSync: (cmd: string, argv: string[], opts?: unknown) => {
      const result = realSpawn(cmd, argv, opts as never);
      rows.push({ argv: argv as string[], status: result.status });
      return result;
    },
  }));
  return {
    rows,
    restore: () => mock.restore(),
  };
}

export const completeDispatchNow = {
  seedDispatch(openedAt: number, handoffRel: string, logRel: string): SkillDispatch {
    const dispatch: SkillDispatch = {
      session_id: 'gate-live-build',
      tool_use_id: 'live-build',
      skill: 'dev-build-astro',
      handoff_path: handoffRel,
      log_path: logRel,
      window_key: normalizeRepoRelative(handoffRel),
      opened_at: openedAt,
    };
    mutateHookStateStrict((state): void => {
      state.skill_dispatches = { ...state.skill_dispatches, [dispatch.window_key]: dispatch };
    });
    return dispatch;
  },
  run(dispatch: SkillDispatch, handoff: ParsedHandoff): { ok: boolean; pendingGate: unknown; failure: unknown } {
    completeDispatch(dispatch, { skillName: 'dev-build-astro', argsPath: dispatch.handoff_path, handoff });
    const post = readHookState(true);
    const failure = post.skill_dispatches?.[dispatch.window_key]?.failure_evidence ?? null;
    return { ok: getPendingVerificationGate() === null && failure === null, pendingGate: getPendingVerificationGate(), failure };
  },
};
