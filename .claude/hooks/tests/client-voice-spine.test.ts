/**
 * client-voice writing chain spine test
 *
 * Six-stage spine. Stage 1 (research write gate) runs the real
 * pretool/pretool-skill.ts and the real index.ts in a temp project root:
 * a dispatched skill's declared business outputs open exact-file write
 * authority, anything else under the business folder stays refused.
 *
 * Stages 2-6 depend on leaves that are not merged yet. They are test.todo
 * entries so they report blocked, never passed.
 */
import * as fs from 'fs';
import * as path from 'path';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('client-voice-spine-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas'],
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { runCliHook } = require('./harness/run-hook') as typeof import('./harness/run-hook');
const { closeDeclaredOutputWindow } = require('../infrastructure/hook-state-tracking') as typeof import('../infrastructure/hook-state-tracking');
const { normalizeRepoRelative } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');

const SPEC_ROOT = path.join(tempRoot, '.spec');
const ROOT_STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(SPEC_ROOT, 'workspaces', 'website', 'orchestrator', 'state.md');

const RESEARCH_SKILL = 'test-business-research';
const RESEARCH_HANDOFF_PATH = '/.spec/orchestrator/handoffs/business-research.json';
const RESEARCH_LOG_PATH = '/.spec/testing/logs/test-business-research/2026-10-08-research.md';
const VOC_PATH = '/.spec/shared/business/voc/research.md';
const FACTS_PATH = '/.spec/shared/business/facts/local.md';
const VOICE_PATH = '/.spec/shared/business/brand/voice.md';

type HookResult = { exitCode: number | null; stdout: string; stderr: string };

function writeTempFile(rel: string, content: string): void {
  const abs = path.join(tempRoot, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function hookEnv(): Record<string, string> {
  return { CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: '1', TAMDOMA_TEST_SPEC_ROOT: SPEC_ROOT };
}

function activateInformationArchitecture(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(SPEC_ROOT, 'config.md'), '---\nmode: blueprint\n---\n', 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, '---\nworkspace: website\n---\n', 'utf8');
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(
    WORKSPACE_STATE_PATH,
    '---\nmode: blueprint\nblueprint: local-business-website\ncurrent_phase_index: 2\nphase: information-architecture\n---\n',
    'utf8'
  );
  resetWorkspaceCache();
}

function dispatchResearch(businessPaths: string[]): HookResult {
  writeTempFile(RESEARCH_HANDOFF_PATH.slice(1), JSON.stringify({
    $schema: 'handoff-v1',
    id: 'business-research',
    mode: 'direct',
    skill: RESEARCH_SKILL,
    objective: 'Research client voice',
    inputs: {},
    verified_inputs: [],
    outputs: { log_path: RESEARCH_LOG_PATH, business_paths: businessPaths },
    user_confirmation: { proceed: true },
  }, null, 2) + '\n');
  return runCliHook(
    'pretool/pretool-skill.ts',
    { tool_name: 'Skill', tool_input: { skill: RESEARCH_SKILL, args: RESEARCH_HANDOFF_PATH } },
    { cwd: tempRoot, env: hookEnv() }
  );
}

function writeAsForkedAgent(repoPath: string): HookResult {
  return runCliHook(
    'index.ts',
    { tool_name: 'Write', tool_input: { file_path: repoPath.slice(1), content: '# research' }, cwd: tempRoot, agent_id: 'spine-agent-1' },
    { cwd: tempRoot, env: hookEnv() }
  );
}

writeTempFile(
  '.claude/skills/' + RESEARCH_SKILL + '/SKILL.md',
  '---\nname: ' + RESEARCH_SKILL + '\nargument-kind: handoff\noutput-type: log\nproduces:\n'
    + [['voc_research', VOC_PATH], ['local_facts', FACTS_PATH]]
      .map(([key, pattern]) => '  - key: ' + key + '\n    output_path_pattern: "' + pattern + '"\n    format: markdown\n').join('')
    + '---\n# Fixture\n'
);
activateInformationArchitecture();

test('stage 1 research: declared business_paths opens exact-file authority and nothing else', () => {
  const dispatch = dispatchResearch([VOC_PATH]);
  expect(dispatch.exitCode, 'declared dispatch exit ' + dispatch.stderr.slice(0, 400)).toBe(0);
  try {
    const declared = writeAsForkedAgent(VOC_PATH);
    expect(declared.exitCode, 'declared Write exit ' + declared.stderr.slice(0, 400)).toBe(0);

    const sibling = writeAsForkedAgent(VOICE_PATH);
    expect(sibling.exitCode, 'undeclared sibling exit').toBe(2);
    expect((sibling.stdout + '\n' + sibling.stderr).includes('[tamdoma][BLOCK][user-phase-write]'), 'sibling block code').toBe(true);
  } finally {
    closeDeclaredOutputWindow(normalizeRepoRelative(RESEARCH_HANDOFF_PATH));
  }
}, { timeout: 60000 });

test('stage 1 research: dispatch listing a path outside produces is refused', () => {
  const dispatch = dispatchResearch([VOICE_PATH]);
  expect(dispatch.exitCode, 'undeclared dispatch exit').toBe(2);
  expect((dispatch.stdout + '\n' + dispatch.stderr).includes('handoff-business-path-undeclared'), 'undeclared code').toBe(true);
}, { timeout: 60000 });

test.todo('stage 2 research: blocked: voc-research-step, local-area-facts unmerged');
test.todo('stage 3 prep: blocked: website-writing-brief, voc-research-step, local-area-facts, selected-page-rewrite unmerged');
test.todo('stage 4 write: blocked: website-, landing-, pitch-, satellite-writing-brief unmerged');
test.todo('stage 5 review: blocked: copy-review-step unmerged');
test.todo('stage 6 verify: blocked: copy-gates-cleanup unmerged');

afterAll(() => {
  resetWorkspaceCache();
  project.cleanup();
});
