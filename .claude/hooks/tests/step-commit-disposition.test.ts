/**
 * step-commit-disposition Test (step-commits fix1, review-A F1)
 *
 * A blocked verification disposition must skip the step commit entirely:
 * HEAD does not move and step_commits never marks the dispatch key.
 * Drives the real completeDispatch on real git in a temp repo with enabled
 * config; isolation follows dispatch-outcome.test.ts + step-commit.test.ts.
 */

import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';
import { resetHookState } from './harness/index';
import { normalizeRepoRelative, resetWorkspaceCache, specPath } from '../infrastructure/paths';
import { readHookState } from '../infrastructure/hook-state';
import type { SkillDispatch } from '../infrastructure/hook-state';
import { invalidateGitConfigCache } from '../infrastructure/git-config';
import { openDeclaredOutputAuthority } from '../pretool/declared-output-window';
import { completeDispatch } from '../posttool/skill-completion';
import type { ParsedHandoff } from '../types';

const SESSION = 'sess-stepcommit';
const SKILL = 'test-stepcommit-worker';
const BLUEPRINT = 'test-bp';
const OTHER_BLUEPRINT = 'other-bp';

let project: TempProjectRoot;
let previousCwd = '';

beforeAll(() => {
  project = createTempProjectRoot('step-commit-disposition-');
  resetWorkspaceCache();
  // skill.path is repo-relative; gate lookup resolves it against cwd.
  previousCwd = process.cwd();
  process.chdir(project.root);

  execFileSync('git', ['init', project.root], { stdio: 'pipe' });
  execFileSync('git', ['config', 'user.email', 'test@test.com'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: project.root, stdio: 'pipe' });
  fs.writeFileSync(path.join(project.root, 'README.md'), '# Test\n');
  execFileSync('git', ['add', '.'], { cwd: project.root, stdio: 'pipe' });
  execFileSync('git', ['commit', '-m', 'initial'], { cwd: project.root, stdio: 'pipe' });

  // Enabled git automation config (.spec is never a commit target).
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'git-config.yaml')), { recursive: true });
  fs.writeFileSync(specPath('orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: true\n');
  invalidateGitConfigCache();

  const skillDir = path.join(project.root, '.claude', 'skills', SKILL);
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(
    path.join(skillDir, 'SKILL.md'),
    '---\nname: ' + SKILL + '\nversion: "1.0.0"\ndescription: "Fixture skill"\nargument-kind: handoff\noutput-type: log\n---\n\n# ' + SKILL + '\n'
  );

  const pkgDir = path.join(project.root, '.claude', 'workspaces', 'global');
  fs.mkdirSync(path.join(pkgDir, 'blueprints'), { recursive: true });
  fs.writeFileSync(
    path.join(pkgDir, 'manifest.yaml'),
    'name: global\nscope: global\ndefault_planning_root: .spec/workspaces/global/\n'
  );
  fs.writeFileSync(
    path.join(pkgDir, 'blueprints', BLUEPRINT + '.md'),
    '---\nname: ' + BLUEPRINT + '\nversion: "1.0.0"\ntype: blueprint\nworkspace_package: global\nworkspace_scope: global\nartifact_root: test-bp/\nplanning_root: .spec/workspaces/global/\nphases:\n  - name: phase-a\n    skill: ' + SKILL + '\n    checkpoint: false\n---\n\n# test-bp\n'
  );
});

afterAll(() => {
  process.chdir(previousCwd);
  project.cleanup();
  resetWorkspaceCache();
  invalidateGitConfigCache();
});

beforeEach(() => {
  resetHookState();
  fs.rmSync(specPath('orchestrator', 'state.md'), { force: true });
});

function git(args: string[]): string {
  return execFileSync('git', args, { cwd: project.root, encoding: 'utf8' }).trim();
}

function headSha(): string {
  return git(['rev-parse', 'HEAD']);
}

function committedFiles(sha = 'HEAD'): string[] {
  const out = git(['show', '--format=', '--name-only', sha]);
  return out === '' ? [] : out.split('\n').filter(Boolean);
}

function stepCommits(): string[] {
  return readHookState(true).step_commits ?? [];
}

function commitKeyOf(dispatch: SkillDispatch): string {
  return 'dispatch:' + dispatch.window_key + ':' + dispatch.opened_at;
}

// Real admission: the handoff JSON must exist at its repo-relative path
// before openDeclaredOutputAuthority opens the window, so the record carries
// the captured baseline; files the step writes come after admission.
function seedDispatch(label: string, handoff: ParsedHandoff): SkillDispatch {
  const handoffPath = '.spec/orchestrator/handoffs/sc-' + label + '.json';
  const absolute = path.join(project.root, handoffPath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(absolute, JSON.stringify(handoff, null, 2));
  openDeclaredOutputAuthority(handoffPath, handoff, {
    sessionId: SESSION,
    skillName: SKILL,
    toolUseId: 'tu-' + label
  });
  const dispatch = readHookState(true).skill_dispatches?.[normalizeRepoRelative(handoffPath)];
  expect(dispatch, 'dispatch record for ' + handoffPath).toBeDefined();
  return dispatch!;
}

function writeLog(logPath: string): void {
  const absolute = path.join(project.root, logPath.replace(/^\/+/, ''));
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(
    absolute,
    '---\nskill: ' + SKILL + '\nstatus: success\n---\n\n# Execution Log\n\n## Summary\n\nDid the thing.\n\nCoverage: complete\n'
  );
}

function directHandoff(logPath: string, outputPath: string, deliverableDir?: string): ParsedHandoff {
  const outputs: ParsedHandoff['outputs'] = { log_path: logPath };
  if (deliverableDir !== undefined) {
    outputs.deliverable_dir = deliverableDir;
  }
  return {
    id: 'handoff-' + logPath,
    skill: SKILL,
    mode: 'direct',
    inputs: {},
    outputs,
    work: { items: [{ output_path: outputPath }] },
    user_confirmation: { proceed: true }
  } as ParsedHandoff;
}

function blueprintHandoff(logPath: string, outputPath: string, blueprint: string): ParsedHandoff {
  return {
    id: 'handoff-' + logPath,
    skill: SKILL,
    mode: 'blueprint',
    blueprint,
    phase: 'phase-a',
    inputs: {},
    outputs: { log_path: logPath },
    work: { items: [{ output_path: outputPath }] },
    user_confirmation: { proceed: true }
  } as ParsedHandoff;
}

function writeBlueprintState(phase: string): void {
  fs.mkdirSync(path.dirname(specPath('orchestrator', 'state.md')), { recursive: true });
  fs.writeFileSync(
    specPath('orchestrator', 'state.md'),
    '---\nmode: blueprint\nblueprint: ' + BLUEPRINT + '\nworkflow_state: ready\nphase: ' + phase + '\ncurrent_phase_index: 0\nphase_entered_at: 1\nblueprint_bindings: {}\nselected_extension_ids: []\n---\n\n# state\n'
  );
}

describe('step commit gated on verification disposition (F1)', () => {
  test('blocked direct completion commits nothing and leaves the key unmarked', () => {
    // deliverable_dir missing on disk fails runDeliverableVerification -> blocked.
    const logPath = '.spec/testing/logs/' + SKILL + '/sc-blocked-direct.md';
    const handoff = directHandoff(logPath, 'out-blocked/real.txt', 'missing-dir/out');
    const dispatch = seedDispatch('blocked-direct', handoff);
    writeLog(dispatch.log_path);
    fs.mkdirSync(path.join(project.root, 'out-blocked'), { recursive: true });
    fs.writeFileSync(path.join(project.root, 'out-blocked', 'real.txt'), 'real\n');
    const before = headSha();

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff
    });

    expect(headSha(), 'HEAD must not move on blocked disposition').toBe(before);
    expect(stepCommits(), 'commit key must stay unmarked').not.toContain(commitKeyOf(dispatch));
    expect(stepCommits()).toEqual([]);
  });

  test('passing direct control commits the declared output', () => {
    const logPath = '.spec/testing/logs/' + SKILL + '/sc-pass-direct.md';
    const handoff = directHandoff(logPath, 'out-pass/real.txt');
    const dispatch = seedDispatch('pass-direct', handoff);
    writeLog(dispatch.log_path);
    fs.mkdirSync(path.join(project.root, 'out-pass'), { recursive: true });
    fs.writeFileSync(path.join(project.root, 'out-pass', 'real.txt'), 'real\n');
    const before = headSha();

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff
    });

    expect(headSha(), 'passing completion commits').not.toBe(before);
    expect(committedFiles(), 'exactly the declared output').toEqual(['out-pass/real.txt']);
    expect(stepCommits()).toContain(commitKeyOf(dispatch));
  });

  test('blocked blueprint completion (handoff blueprint mismatch) commits nothing', () => {
    const logPath = '.spec/testing/logs/' + SKILL + '/sc-blocked-bp.md';
    const handoff = blueprintHandoff(logPath, 'bp-blocked/real.txt', OTHER_BLUEPRINT);
    const dispatch = seedDispatch('blocked-bp', handoff);
    writeLog(dispatch.log_path);
    writeBlueprintState('phase-a');
    fs.mkdirSync(path.join(project.root, 'bp-blocked'), { recursive: true });
    fs.writeFileSync(path.join(project.root, 'bp-blocked', 'real.txt'), 'real\n');
    const before = headSha();

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff
    });

    expect(headSha(), 'HEAD must not move on blueprint mismatch').toBe(before);
    expect(stepCommits(), 'commit key must stay unmarked').not.toContain(commitKeyOf(dispatch));
    expect(stepCommits()).toEqual([]);
  });

  test('passing blueprint control commits at the resolved position', () => {
    const logPath = '.spec/testing/logs/' + SKILL + '/sc-pass-bp.md';
    const handoff = blueprintHandoff(logPath, 'bp-pass/real.txt', BLUEPRINT);
    const dispatch = seedDispatch('pass-bp', handoff);
    writeLog(dispatch.log_path);
    writeBlueprintState('phase-a');
    fs.mkdirSync(path.join(project.root, 'bp-pass'), { recursive: true });
    fs.writeFileSync(path.join(project.root, 'bp-pass', 'real.txt'), 'real\n');

    completeDispatch(dispatch, {
      skillName: SKILL,
      argsPath: dispatch.handoff_path,
      handoff
    });

    expect(committedFiles(), 'exactly the declared output').toEqual(['bp-pass/real.txt']);
    expect(stepCommits()).toContain(commitKeyOf(dispatch));
  });
});
