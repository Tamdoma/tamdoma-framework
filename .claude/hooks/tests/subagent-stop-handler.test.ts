import { test, expect } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { setTestSpecRoot } from '../infrastructure/paths';

/**
 * subagent-stop-handler Test
 *
 * In-process coverage of subagentstop-skill.ts's exported handleSubagentStop:
 * held/completed/noop outcomes, dispatch completion state, evidence records
 * and pending-stop bookkeeping, driven by seeded hook state instead of one
 * spawned bun process per case. Spawned contract runs (drain wiring,
 * taskstop matching, failure-hook text, userprompt dedup, the
 * verification-gate-pass print) stay in subagent-stop-completion.test.ts.
 *
 * Synthesis seed: an unbound stop returns 'held'/'noop' without throwing;
 * implement extends this file with the seeded-dispatch outcome table from
 * plan.md.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'subagent-stop-handler-'));
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
setTestSpecRoot(path.join(TEMP_ROOT, '.spec'));

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths');
const { handleSubagentStop } = require('../posttool/subagentstop-skill');
const { readHookState, invalidateCache } = require('../infrastructure/hook-state-core');

test('a stop for a session with no dispatches does not throw and leaves no dispatch state', async () => {
  setRepoRootOverride(TEMP_ROOT);
  try {
    const outcome = await handleSubagentStop({ session_id: 'sess-none', agent_id: 'agent-none' });
    expect(['held', 'noop']).toContain(outcome);
    invalidateCache();
    const state = readHookState(true);
    expect(state.skill_dispatches ?? {}).toEqual({});
  } finally {
    resetRepoRootCache();
  }
});
