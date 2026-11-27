/**
 * MINI-BLUEPRINT HANDBACK TESTS (leaf: fold-mini-blueprint-planner, criterion 4)
 *
 * Proves completeDispatchResult's handback handling for the folded
 * positional+fork admin-mini-blueprint, whose run carries no handoff:
 *
 * - Output `Plan: <path>` resolves no log path, records no NO_LOG and passes
 *   with log: null — resolveSkillLogPath matches only the `Log:` label.
 * - Deliberate break: output `Log: <path>` naming the same path returns
 *   blocked with code NO_LOG and file <path>, because the label is the log
 *   contract and the file was never written.
 * - A `Log:` label anywhere in the output, even beside `Plan:`, resolves the
 *   log path and blocks the same way.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, test, expect, afterAll } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';

const SOURCE_ROOT = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('mini-blueprint-handback-');
const tempRoot = project.root;
copySkillDefinitions(SOURCE_ROOT, tempRoot);

const { completeDispatchResult } = require('../posttool/skill-completion') as typeof import('../posttool/skill-completion');

const PLAN_PATH = '.spec/user/mini-blueprint/2026-11-27-add-a-pricing-page.md';

function complete(output: string): ReturnType<typeof completeDispatchResult> {
  return completeDispatchResult(null, {
    skillName: 'admin-mini-blueprint',
    argsPath: '',
    handoff: null,
    toolOutput: output,
    terminalEvidence: output
  });
}

describe('mini-blueprint-handback', () => {
  test('Plan: <path> with no handoff passes with log null', () => {
    const result = complete(`Plan: ${PLAN_PATH}\nReply to start the approval step.\n`);
    expect(result, 'a null-dispatch completion returns a result').not.toBeNull();
    expect(result!.outcome, `Plan handback passes: ${JSON.stringify(result)}`).toBe('passed');
    expect((result as { log: string | null }).log, 'no Log: label resolves no log path').toBeNull();
  });

  test('deliberate break: Log: <path> on the same path blocks NO_LOG naming the file', () => {
    const result = complete(`Log: ${PLAN_PATH}\n`);
    expect(result).not.toBeNull();
    expect(result!.outcome, 'the Log: label is the log contract and blocks').toBe('blocked');
    const blocked = result as { code: string; file: string | null };
    expect(blocked.code, 'the block is the missing log').toBe('NO_LOG');
    expect(blocked.file, 'the block names the file the label promised').toBe(PLAN_PATH);
  });

  test('a Log: label anywhere in the output blocks even beside a Plan: label', () => {
    const result = complete(`Plan: ${PLAN_PATH}\nLog: ${PLAN_PATH}\n`);
    expect(result).not.toBeNull();
    expect(result!.outcome, 'the Log: label outranks the Plan: label').toBe('blocked');
    expect((result as { code: string }).code).toBe('NO_LOG');
  });
});

afterAll(() => {
  project.cleanup();
});
