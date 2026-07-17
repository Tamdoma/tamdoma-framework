#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test, finish } from './harness/test-harness';
import { assertEqual } from './harness/asserts';

const sourceRoot = path.resolve(__dirname, '../../..');
const originalCwd = process.cwd();
const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'rule-pipeline-order-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
for (const subtree of [
  ['schemas'],
  ['workflow'],
  ['skills', '_principles'],
  ['skills', 'dev-lens-connector']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}
process.chdir(tempRoot);

const { getApplicableRules, listRules, runEnforcement } = require('../infrastructure/enforcement/engine');
const { setSpawnOverride, clearSpawnOverride } = require('../infrastructure/hook-state');
const { invalidateCache } = require('../infrastructure/skill-registry');

function assertOrderedSubset(haystack: string[], expected: string[], msg: string): void {
  let cursor = -1;
  for (const item of expected) {
    const nextIndex = haystack.indexOf(item, cursor + 1);
    if (nextIndex < 0) {
      throw new Error(`${msg}: missing ${item} in ${JSON.stringify(haystack)}`);
    }
    cursor = nextIndex;
  }
}

const STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', '.hook-state.json');
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const CONFIG_PATH = path.join(tempRoot, '.spec', 'config.md');
const TEST_ROOT = path.join(tempRoot, '.spec', '_test-rule-pipeline');
const TEST_SKILL_NAME = 'test-rule-pipeline-skill';
const TEST_SKILL_ROOT = path.join(tempRoot, '.claude', 'skills', TEST_SKILL_NAME);

function setupFiles(): Record<string, string> {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(CONFIG_PATH, `---
mode: direct
started: null
---

# Config
`, 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, `---
last_updated: null
workspace: null
---

# Root State
`, 'utf8');
  fs.mkdirSync(TEST_ROOT, { recursive: true });

  const outputDir = path.join(TEST_ROOT, 'output');
  fs.mkdirSync(outputDir, { recursive: true });

  const files = {
    outputDir,
    iaPath: path.join(TEST_ROOT, 'ia.md'),
    wireframesPath: path.join(TEST_ROOT, 'wireframes.md'),
    brandVoicePath: path.join(TEST_ROOT, 'brand-voice.md'),
    unitSpecPath: path.join(TEST_ROOT, 'unit-spec.md'),
    manifestPath: path.join(TEST_ROOT, 'manifest.yaml'),
    handoffPath: path.join(TEST_ROOT, 'handoff.json')
  };

  fs.writeFileSync(files.iaPath, '# ia\n', 'utf8');
  fs.writeFileSync(files.wireframesPath, '# wireframes\n', 'utf8');
  fs.writeFileSync(files.brandVoicePath, '# voice\n', 'utf8');
  fs.writeFileSync(
    files.unitSpecPath,
    `---
inputs:
  voice: "Embedded voice"
---
`,
    'utf8'
  );
  fs.writeFileSync(
    files.manifestPath,
    `units:
  - unit_id: home
    status: pending
`,
    'utf8'
  );

  return files;
}

function setupSkill(): void {
  fs.rmSync(TEST_SKILL_ROOT, { recursive: true, force: true });
  fs.mkdirSync(path.join(TEST_SKILL_ROOT, 'libraries'), { recursive: true });
  fs.mkdirSync(path.join(TEST_SKILL_ROOT, 'subroutines', 'units'), { recursive: true });
  fs.writeFileSync(path.join(TEST_SKILL_ROOT, 'libraries', 'target.md'), '# target\n', 'utf8');
  fs.writeFileSync(path.join(TEST_SKILL_ROOT, 'subroutines', 'units', 'service-page.md'), '# service page\n', 'utf8');
  fs.writeFileSync(path.join(TEST_SKILL_ROOT, 'SKILL.md'), `---
name: ${TEST_SKILL_NAME}
version: "1.0.0"
description: "Temporary pipeline order test skill"
model: opus
tools: Read
output-type: artifact
context: fork
allowed-tools: [Read]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
workspace: testing
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write deliverables"
  optional:
    - key: brand_voice_path
      type: path
      description: "Brand voice"
      embed_as: "inputs.voice"
    - key: unit_spec_path
      type: path
      description: "Unit spec"
context_loading:
  mode: conditional
  targets:
    subroutines:
      units/service-page:
        libraries:
          - libraries/target.md
---

# Test Rule Pipeline Skill
`, 'utf8');
  invalidateCache();
}

function cleanup(): void {
  clearSpawnOverride();
  invalidateCache();
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }
  process.chdir(originalCwd);
  fs.rmSync(tempRoot, { recursive: true });
}

function repoRelative(filePath: string): string {
  return path.relative(tempRoot, filePath).replace(/\\/g, '/');
}

console.log('Rule Pipeline Order Tests');
console.log('=========================\n');

process.on('exit', cleanup);

async function main(): Promise<void> {
  await test('engine keeps the existing rule order and inserts browser policy before canonical Skill enforcement', () => {
    assertEqual(
      listRules().map((rule: { id: string }) => rule.id).join(','),
      [
        'pending-log-read',
        'checkpoint-gate',
        'pending-halt',
        'user-phase-gate',
        'verification-gate-failure',
        'integration-write-non-canonical',
        'browser-path-policy',
        'skill-invocation-non-canonical',
        'handoff-schema',
        'phase-sequence',
        'library-injection',
        'manifest-enforcement',
        'context-embed',
        'mode-drift',
        'parallel-execution',
        'haiku-model-guard',
        'spawn-gate',
      ].join(','),
      'Expected full rule priority order'
    );
  });

  await test('engine exposes schema/contract rule order as 22 -> 23 -> 24', async () => {
    const ruleIds = getApplicableRules('Task', 'pre').map((rule: any) => rule.id);
    assertOrderedSubset(ruleIds, ['library-injection', 'manifest-enforcement', 'context-embed'], 'Expected schema/contract ordering');

    const files = setupFiles();
    setupSkill();
    setSpawnOverride('NO PROCEED');

    const handoff = {
      $schema: 'handoff-v1',
      id: 'rule-pipeline-order',
      skill: TEST_SKILL_NAME,
      mode: 'direct',
      subroutines: ['units/service-page'],
      inputs: {
        output_path: repoRelative(files.outputDir),
        brand_voice_path: repoRelative(files.brandVoicePath),
        unit_spec_path: repoRelative(files.unitSpecPath),
        manifest_path: repoRelative(files.manifestPath),
        unit_id: 'home',
        business_data_path: '.spec/shared/business/'
      },
      outputs: {
        deliverable_dir: '.spec/writing/deliverables/test-rule-pipeline/',
        log_path: '.spec/writing/logs/test-rule-pipeline.md'
      },
      verified_inputs: [
        'output_path',
        'brand_voice_path',
        'unit_spec_path'
      ],
      user_confirmation: { proceed: true }
    };
    fs.writeFileSync(files.handoffPath, JSON.stringify(handoff, null, 2), 'utf8');

    const result = await runEnforcement({
      tool: 'Task',
      skillName: TEST_SKILL_NAME,
      skillNameFromText: null,
      subagentType: 'general-purpose',
      taskPrompt: `${TEST_SKILL_NAME} units/service-page handoff`,
      handoffPath: repoRelative(files.handoffPath),
      handoff,
      skillPath: `.claude/skills/${TEST_SKILL_NAME}/SKILL.md`,
      filePath: null,
      content: null,
      model: null,
      command: null,
      raw: {}
    }, { phase: 'pre', sessionId: null });

    assertEqual(result.blocks.length, 0, 'Expected no blocks when spawn override is active');
    assertOrderedSubset(
      result.notices.map((notice: any) => notice.code),
      ['library-injected', 'manifest-validated', 'context-embed-validated'],
      'Expected ordered notices from the schema/contract rule band'
    );
  });

  await test('engine omits advisory output from the fail-fast blocking rule', async () => {
    setupSkill();
    const invocation = {
      tool: 'Task',
      skillName: TEST_SKILL_NAME,
      skillNameFromText: null,
      subagentType: 'general-purpose',
      taskPrompt: `${TEST_SKILL_NAME} invalid handoff`,
      handoffPath: '.spec/_test-rule-pipeline/invalid-handoff.json',
      handoff: {
        skill: TEST_SKILL_NAME,
        mode: 'direct',
        objective: ''
      },
      skillPath: `.claude/skills/${TEST_SKILL_NAME}/SKILL.md`,
      filePath: null,
      content: null,
      model: null,
      command: null,
      raw: {}
    };
    const context = { phase: 'pre', sessionId: null };
    const handoffSchemaRule = require('../infrastructure/enforcement/rules/handoff-schema').default;
    const ruleResult = handoffSchemaRule.run(invocation, context);

    assertEqual(ruleResult.blocks.length > 0, true, 'Expected the fixture rule result to block');
    assertEqual(ruleResult.warnings.length > 0, true, 'Expected the fixture rule result to carry a warning');

    const result = await runEnforcement(invocation, context);

    assertEqual(result.blocks.length, 1, 'Expected the engine to retain the fail-fast block');
    assertEqual(result.warnings.length, 0, 'Expected the engine to omit the blocking rule warning');
    assertEqual(result.notices.length, 0, 'Expected the engine to omit the blocking rule notices');
  });

  finish();
}

main().catch((e) => {
  console.log(`  [FAIL] test runner`);
  console.log(`    ${(e as Error).message}`);
  process.exit(1);
});
