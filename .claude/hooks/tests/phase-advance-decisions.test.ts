import { test, expect } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * phase-advance-decisions Test
 *
 * In-process coverage of advance-phase.ts's decide(): every refused /
 * advanced / cohort-waiting / already-left outcome the spawned replay file
 * used to prove per case is asserted here against the exported decision
 * function inside withLeaseLock(withProgression(...)). Real spawned runs for
 * the process boundary itself (usage exit 2, step-commit stdout, lease-lock
 * races, checkpoint approval) stay in phase-advance-replays.test.ts.
 *
 * Synthesis seed: one refused-with-message case proving the export exists.
 * Implement extends this file with the full outcome table from plan.md.
 */

const SOURCE_ROOT = process.cwd();
const TEMP_ROOT = fs.mkdtempSync(path.join(process.env.TMPDIR || '/tmp', 'phase-advance-decisions-'));
const TEST_SPEC_ROOT = path.join(TEMP_ROOT, '.spec');
process.env.CLAUDE_PROJECT_DIR = TEMP_ROOT;
process.env.TAMDOMA_TEST_SPEC_ROOT = TEST_SPEC_ROOT;
delete process.env.CLAUDE_CODE_EFFORT_LEVEL;
delete process.env.CLAUDE_CODE_MODEL;

const { resetRepoRootCache, setRepoRootOverride } = require('../../skills/_shared/libraries/repo-paths');
const { withProgression } = require('../infrastructure/hook-state-checkpoint');
const { withLeaseLock } = require('../infrastructure/session-lease');
const { decide } = require('../../workflow/scripts/advance-phase');

function writeState(fm: string): void {
  const dir = path.join(TEST_SPEC_ROOT, 'orchestrator');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'state.md'), '---\n' + fm + '\n---\n# state\n');
}

test('decide refuses a close when no current phase is recorded', () => {
  setRepoRootOverride(TEMP_ROOT);
  try {
    writeState('mode: blueprint\nblueprint: test-adv-basic\nphase: a2\ncurrent_phase_index: 1\nphase_entered_at: ' + Date.now() + '\n');
    const outcome = withLeaseLock(null, () =>
      withProgression((state, snapshot, content) =>
        decide({ from: 'a1', manifest: null, gateHandoff: null }, state, snapshot, content)));
    expect(outcome.status).toBe('refused');
    expect(outcome.message).toContain('a1');
  } finally {
    resetRepoRootCache();
  }
});
