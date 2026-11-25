/**
 * batch-scratch-completion Test (per-batch-scratch leaf, criterion 4 and
 * criterion 1's no-delete clause)
 *
 * At the real completeDispatch terminal boundary, over a completion-side
 * handoff (the shape the posttool hooks parse at completion time):
 * - a completed batch handoff's own outputs.scratch_dir is gone, content
 *   included, while a sibling batch's folder survives untouched
 * - a completion-time handoff whose scratch_dir is not a strict child of
 *   .temp/batch-scratch/ (a repo path like src/, or the root itself) deletes
 *   nothing
 * - a handoff without scratch_dir completes with no scratch effect
 *
 * The fixture records the admitted scratch path before terminal completion.
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { mutateHookStateStrict } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

const SESSION = 'sess-pbs-completion';
const SKILL = 'test-pbs-completion-worker';

let project: TempProjectRoot;
let previousCwd = '';

beforeAll(() => {
  project = createTempProjectRoot('batch-scratch-completion-');
  resetWorkspaceCache();
  previousCwd = process.cwd();
  process.chdir(project.root);
  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n',
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
  fs.rmSync(path.join(project.root, '.temp'), { recursive: true, force: true });
  fs.rmSync(path.join(project.root, 'src'), { recursive: true, force: true });
});

function writeRepoFile(rel: string, content: string): void {
  const absolute = path.join(project.root, rel.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, content);
}

function seedDispatch(label: string, scratchDir: string | undefined): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/pbs-' + label + '.json';
  const dispatch: SkillDispatch = {
    session_id: SESSION,
    tool_use_id: 'tu-' + label,
    skill: SKILL,
    handoff_path: handoffPath,
    log_path: '.spec/testing/logs/' + SKILL + '/pbs-' + label + '.md',
    window_key: normalizeRepoRelative(handoffPath),
    opened_at: Date.now() - 1000,
    work_identity: {
      skill: SKILL, handoff_path: handoffPath, blueprint: null, bindings: {},
      phase: null, phase_entered_at: null, units: [], scratch_dir: scratchDir,
    },
  };
  mutateHookStateStrict((state) => {
    state.skill_dispatches = state.skill_dispatches || {};
    state.skill_dispatches[dispatch.window_key] = dispatch;
  });
  return dispatch;
}

function writePassingLog(logPath: string): void {
  writeRepoFile(logPath, '---\nskill: ' + SKILL + '\nresult: DONE\ncoverage: complete\nunits: []\ninventory: []\n---\n\n# Execution Log\n');
}

function complete(label: string, outputs: Record<string, string>, withLog = true): string | null {
  const dispatch = seedDispatch(label, outputs.scratch_dir);
  if (withLog) writePassingLog(dispatch.log_path);
  const handoff: ParsedHandoff = {
    id: 'pbs-' + label,
    skill: SKILL,
    mode: 'direct',
    inputs: {},
    outputs: { log_path: dispatch.log_path, deliverable_dir: 'deliverables/pbs-' + label + '/', ...outputs },
  };
  writeRepoFile('deliverables/pbs-' + label + '/out.md', '# Ok\n');
  return completeDispatch(dispatch, { skillName: SKILL, argsPath: dispatch.handoff_path, handoff });
}

test('completion removes the completing handoff scratch folder and keeps sibling batches', () => {
  const ownDir = '.temp/batch-scratch/pbs-own-r1-b1/';
  writeRepoFile(ownDir + 'helper.sh', '# helper\n');
  writeRepoFile(ownDir + 'notes.txt', 'notes\n');
  writeRepoFile('.temp/batch-scratch/pbs-sib-r1-b2/helper.sh', '# sibling\n');

  const line = complete('own-r1-b1', { scratch_dir: ownDir });
  expect(fs.existsSync(path.join(project.root, '.temp/batch-scratch/pbs-sib-r1-b2/helper.sh')), 'sibling batch scratch file survives completion').toBe(true);
  expect(fs.existsSync(path.join(project.root, ownDir)), 'own scratch folder gone after completion').toBe(false);
  expect(line).toContain('passed');
});

test('completion deletes nothing when scratch_dir is a repo path outside .temp/batch-scratch/', () => {
  writeRepoFile('src/keep.txt', 'keep\n');
  complete('outside', { scratch_dir: 'src/' });
  expect(fs.existsSync(path.join(project.root, 'src/keep.txt')), 'src/ survives completion').toBe(true);
});

test('completion deletes nothing when scratch_dir is the .temp/batch-scratch/ root itself', () => {
  writeRepoFile('.temp/batch-scratch/pbs-sib-r1-b2/helper.sh', '# sibling\n');
  complete('root', { scratch_dir: '.temp/batch-scratch/' });
  expect(fs.existsSync(path.join(project.root, '.temp/batch-scratch/pbs-sib-r1-b2/helper.sh')), 'batch-scratch root survives completion').toBe(true);
});

test('completion deletes nothing when the scratch root resolves outside the scratch lane', () => {
  writeRepoFile('src/pbs-linked/keep.txt', 'keep\n');
  fs.mkdirSync(path.join(project.root, '.temp'), { recursive: true });
  fs.symlinkSync(path.join(project.root, 'src'), path.join(project.root, '.temp/batch-scratch'), 'dir');
  complete('linked', { scratch_dir: '.temp/batch-scratch/pbs-linked/' });
  expect(fs.existsSync(path.join(project.root, 'src/pbs-linked/keep.txt')), 'resolved outside file survives completion').toBe(true);
});

test('terminal completion without a log removes its own scratch folder', () => {
  const ownDir = '.temp/batch-scratch/pbs-no-log/';
  writeRepoFile(ownDir + 'notes.txt', 'notes\n');
  const line = complete('no-log', { scratch_dir: ownDir }, false);
  expect(fs.existsSync(path.join(project.root, ownDir)), 'own scratch folder gone after terminal completion without a log').toBe(false);
  expect(line).toContain('NO_LOG');
});

test('a handoff without scratch_dir completes with no scratch effect', () => {
  writeRepoFile('.temp/batch-scratch/pbs-sib-r1-b2/helper.sh', '# sibling\n');
  const line = complete('none', {});
  expect(line, 'completion passes: ' + line).toContain('passed');
  expect(
    fs.readFileSync(path.join(project.root, '.temp/batch-scratch/pbs-sib-r1-b2/helper.sh'), 'utf8'),
    'unrelated scratch content untouched',
  ).toBe('# sibling\n');
});
