import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync, type SpawnSyncReturns } from 'child_process';
import { afterAll, describe, test as runTest, expect } from 'bun:test';
import { resetHookState } from './harness/index';

const { sha256Digest } = require('../validation/freshness-predicates') as {
  sha256Digest: (content: string) => string;
};

describe('pretool-skill-resume-gate', () => {
  const sourceRoot = path.resolve(__dirname, '..', '..', '..');
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pretool-skill-resume-gate-'));
  const pretoolSkillPath = path.join(sourceRoot, '.claude', 'hooks', 'pretool', 'pretool-skill.ts');

  const HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/next-phase.json';
  const RECOVERY_HANDOFF_REL = '.spec/workspaces/website/orchestrator/handoffs/admin-create-resume-state.json';
  const RESUME_STATE_REL = '.spec/workspaces/website/orchestrator/resume-state.md';
  const WORKSPACE_STATE_REL = '.spec/workspaces/website/orchestrator/state.md';

  function test(name: string, fn: () => void): void {
    runTest(name, () => {
      resetFixture();
      fn();
    }, { timeout: 120000 });
  }

  function writeFile(relativePath: string, content: string): void {
    const fullPath = path.join(tempRoot, relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, content, 'utf8');
  }

  function writeSkillFixtures(): void {
    writeFile('.claude/skills/test-resume-gate/SKILL.md', `---
name: test-resume-gate
version: "1.0.0"
description: "Fixture skill for resume gate tests"
output-type: log
---

# test-resume-gate
`);
    const adminSkillDir = path.join(tempRoot, '.claude', 'skills', 'admin-create-resume-state');
    fs.mkdirSync(adminSkillDir, { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
    fs.copyFileSync(
      path.join(sourceRoot, '.claude', 'skills', 'admin-create-resume-state', 'SKILL.md'),
      path.join(adminSkillDir, 'SKILL.md')
    );
    for (const schema of ['resume-state.schema.yaml', 'state-workspace.schema.yaml', 'operator-invariant.schema.yaml']) {
      fs.copyFileSync(
        path.join(sourceRoot, '.claude', 'schemas', schema),
        path.join(tempRoot, '.claude', 'schemas', schema)
      );
    }
  }

  function writeRootState(): void {
    writeFile('.spec/orchestrator/state.md', '---\nworkspace: website\nlast_updated: null\n---\n\n# Root State\n');
  }

  function writeWorkspaceState(workflowState = 'awaiting_operator_resume'): void {
    writeFile(WORKSPACE_STATE_REL, `---
mode: direct
workspace: website
workflow_state: ${workflowState}
resume_state_path: .spec/workspaces/website/orchestrator/resume-state.md
phase: resumed-phase-startup
active_agent: null
blocked: false
last_updated: 2026-05-24T10:00:00.000Z
---

# Workspace State
`);
  }

  function writeHandoff(): string {
    const content = `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'next-phase',
      mode: 'direct',
      skill: 'test-resume-gate',
      inputs: {},
      outputs: {
        log_path: '.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md'
      },
      user_confirmation: {
        proceed: false
      }
    }, null, 2)}\n`;
    writeFile(HANDOFF_REL, content);
    return content;
  }

  function writeHandoffWithDeliverableDir(): string {
    const deliverableDir = '.spec/workspaces/website/deliverables/testing/next-phase/';
    const content = `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'next-phase',
      mode: 'direct',
      skill: 'test-resume-gate',
      inputs: {},
      outputs: {
        deliverable_dir: deliverableDir,
        log_path: '.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md'
      },
      user_confirmation: {
        proceed: false
      }
    }, null, 2)}\n`;
    writeFile(HANDOFF_REL, content);
    writeResumeState(sha256Digest(content));
    return deliverableDir;
  }

  function writeRecoveryHandoff(): void {
    writeFile(RECOVERY_HANDOFF_REL, `${JSON.stringify({
      $schema: 'handoff-v1',
      id: 'admin-create-resume-state',
      mode: 'direct',
      skill: 'admin-create-resume-state',
      inputs: {
        workspace: 'website',
        next_phase_handoff_path: HANDOFF_REL,
        parked_handoff_role: 'armed_gate'
      },
      verified_inputs: ['workspace', 'next_phase_handoff_path', 'parked_handoff_role'],
      outputs: {
        log_path: '.spec/workspaces/website/logs/administration/admin-create-resume-state/2026-05-24-recovery.md'
      },
      user_confirmation: {
        proceed: true
      }
    }, null, 2)}\n`);
  }

  function writeResumeState(digest: string): void {
    writeFile(RESUME_STATE_REL, `---
_schema_version: "1.0.0"
prepared_at: 2026-05-24T10:01:00.000Z
session_id_at_prep: null
source_state_evidence:
  state_last_updated: "2026-05-24T10:00:00.000Z"
last_green_verdicts: []
next_phase_handoff_path: .spec/workspaces/website/orchestrator/handoffs/next-phase.json
next_phase_handoff_digest: ${digest}
next_phase_dispatch_cue: "Ask operator to authorize next-phase-dispatch."
open_items_register: []
operator_authorizations_carried_forward: []
mini_blueprints_completed: []
---

# Workspace Resume State
`);
  }

  function resetFixture(): void {
    resetHookState();
    fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
    fs.rmSync(path.join(tempRoot, '.claude'), { recursive: true, force: true });
    writeSkillFixtures();
    writeFile('.spec/config.md', '---\nmode: direct\n---\n\n# Config\n');
    writeRootState();
    writeWorkspaceState();
    const handoffContent = writeHandoff();
    writeResumeState(sha256Digest(handoffContent));
  }

  function runSkill(skill: string, handoffPath: string): SpawnSyncReturns<string> {
    return spawnSync('bun', [pretoolSkillPath], {
      cwd: tempRoot,
      input: JSON.stringify({
        tool_name: 'Skill',
        tool_input: { skill, args: handoffPath }
      }),
      encoding: 'utf8',
      timeout: 15000,
      env: {
        ...process.env,
        CLAUDE_PROJECT_DIR: tempRoot,
        TAMDOMA_TEST_SPEC_ROOT: path.join(tempRoot, '.spec'),
        TAMDOMA_TEST_MODE: 'true'
      }
    });
  }

  function expectResumeBlock(result: SpawnSyncReturns<string>, predicate: string): void {
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][resume-dispatch]');
    expect(result.stderr).toContain(`predicate=${predicate}`);
  }

  test('blocks Skill dispatch when the resume-state artifact is missing', () => {
    fs.rmSync(path.join(tempRoot, RESUME_STATE_REL), { force: true });
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(result, 'resume_state_artifact');
    expect(
      fs.existsSync(path.join(tempRoot, '.spec/workspaces/website/logs')),
      'blocked dispatch must not create declared output directories'
    ).toBe(false);
  });

  test('blocks Skill dispatch when the resume-state artifact is schema-invalid', () => {
    writeFile(RESUME_STATE_REL, '---\n_schema_version: "1.0.0"\n---\n');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(result, 'resume_state_artifact');
  });

  test('blocks Skill dispatch when the parked handoff digest mismatches', () => {
    fs.appendFileSync(path.join(tempRoot, HANDOFF_REL), '\n', 'utf8');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expectResumeBlock(result, 'parked_handoff_digest');
  });

  test('allows Skill dispatch with a fresh valid resume-state artifact', () => {
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('allows admin-create-resume-state regardless of artifact state', () => {
    fs.rmSync(path.join(tempRoot, RESUME_STATE_REL), { force: true });
    writeRecoveryHandoff();
    const result = runSkill('admin-create-resume-state', RECOVERY_HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('gate is inactive when workflow_state is not awaiting_operator_resume', () => {
    fs.rmSync(path.join(tempRoot, RESUME_STATE_REL), { force: true });
    writeWorkspaceState('ready');
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  test('blocks Skill dispatch when log_path already holds a DONE log', () => {
    const deliverableDir = writeHandoffWithDeliverableDir();
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md', `---
skill: test-resume-gate
status: success
result: DONE
---

# Execution Log
`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][log-collision]');
    expect(result.stderr).toContain('next-phase.md');
    expect(
      fs.existsSync(path.join(tempRoot, deliverableDir)),
      'blocked dispatch must not create declared output directories'
    ).toBe(false);
  });

  test('blocks Skill dispatch when log_path holds a legacy partial-status log', () => {
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md', `---
skill: test-resume-gate
status: partial
---

# Execution Log
`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 2, got ${result.status} stderr=${result.stderr}`).toBe(2);
    expect(result.stderr).toContain('[tamdoma][BLOCK][log-collision]');
  });

  test('allows Skill dispatch when log_path holds a failed log', () => {
    writeFile('.spec/workspaces/website/logs/testing/test-resume-gate/next-phase.md', `---
skill: test-resume-gate
status: failed
result: FAILED
---

# Execution Log
`);
    const result = runSkill('test-resume-gate', HANDOFF_REL);
    expect(result.status, `expected exit 0, got ${result.status} stderr=${result.stderr}`).toBe(0);
  });

  afterAll(() => {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  });
});
