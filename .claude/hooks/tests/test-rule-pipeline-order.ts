#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { test, finish } from './harness/test-harness';
import { assertEqual } from './harness/asserts';
import { repoRelativePath, rootSpecDir } from '../infrastructure/paths';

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

const SPEC_ROOT = rootSpecDir();
const STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', '.hook-state.json');
const STATE_BACKUP = STATE_PATH + '.pipeline-order-backup';
const STATE_ATOMIC_BACKUP_PATH = STATE_PATH + '.bak';
const STATE_ATOMIC_BACKUP_SAVED = STATE_ATOMIC_BACKUP_PATH + '.pipeline-order-backup';
const ROOT_STATE_PATH = path.join(SPEC_ROOT, 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.pipeline-order-backup';
const CONFIG_PATH = path.join(SPEC_ROOT, 'config.md');
const CONFIG_BACKUP = CONFIG_PATH + '.pipeline-order-backup';
const TEST_ROOT = path.join(SPEC_ROOT, '_test-rule-pipeline');
const TEST_SKILL_NAME = 'test-rule-pipeline-skill';
const TEST_SKILL_ROOT = path.join(process.cwd(), '.claude', 'skills', TEST_SKILL_NAME);

function backupState(): void {
  if (fs.existsSync(STATE_PATH)) {
    fs.mkdirSync(path.dirname(STATE_BACKUP), { recursive: true });
    fs.copyFileSync(STATE_PATH, STATE_BACKUP);
  }
  if (fs.existsSync(STATE_ATOMIC_BACKUP_PATH)) {
    fs.copyFileSync(STATE_ATOMIC_BACKUP_PATH, STATE_ATOMIC_BACKUP_SAVED);
  }
  if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.mkdirSync(path.dirname(ROOT_STATE_BACKUP), { recursive: true });
    fs.copyFileSync(ROOT_STATE_PATH, ROOT_STATE_BACKUP);
  }
  if (fs.existsSync(CONFIG_PATH)) {
    fs.mkdirSync(path.dirname(CONFIG_BACKUP), { recursive: true });
    fs.copyFileSync(CONFIG_PATH, CONFIG_BACKUP);
  }
}

function restoreState(): void {
  if (fs.existsSync(STATE_BACKUP)) {
    fs.copyFileSync(STATE_BACKUP, STATE_PATH);
    fs.unlinkSync(STATE_BACKUP);
  } else if (fs.existsSync(STATE_PATH)) {
    fs.unlinkSync(STATE_PATH);
  }

  if (fs.existsSync(STATE_ATOMIC_BACKUP_SAVED)) {
    fs.copyFileSync(STATE_ATOMIC_BACKUP_SAVED, STATE_ATOMIC_BACKUP_PATH);
    fs.unlinkSync(STATE_ATOMIC_BACKUP_SAVED);
  } else if (fs.existsSync(STATE_ATOMIC_BACKUP_PATH)) {
    fs.unlinkSync(STATE_ATOMIC_BACKUP_PATH);
  }

  if (fs.existsSync(ROOT_STATE_BACKUP)) {
    fs.copyFileSync(ROOT_STATE_BACKUP, ROOT_STATE_PATH);
    fs.unlinkSync(ROOT_STATE_BACKUP);
  } else if (fs.existsSync(ROOT_STATE_PATH)) {
    fs.unlinkSync(ROOT_STATE_PATH);
  }

  if (fs.existsSync(CONFIG_BACKUP)) {
    fs.copyFileSync(CONFIG_BACKUP, CONFIG_PATH);
    fs.unlinkSync(CONFIG_BACKUP);
  } else if (fs.existsSync(CONFIG_PATH)) {
    fs.unlinkSync(CONFIG_PATH);
  }
}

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
  restoreState();
  fs.rmSync(TEST_ROOT, { recursive: true, force: true });
  fs.rmSync(TEST_SKILL_ROOT, { recursive: true, force: true });
  const orchestratorDirectory = path.dirname(STATE_PATH);
  const specDirectory = path.dirname(CONFIG_PATH);
  if (fs.existsSync(orchestratorDirectory) && fs.readdirSync(orchestratorDirectory).length === 0) {
    fs.rmdirSync(orchestratorDirectory);
  }
  if (fs.existsSync(specDirectory) && fs.readdirSync(specDirectory).length === 0) {
    fs.rmdirSync(specDirectory);
  }
  invalidateCache();
}

function repoRelative(filePath: string): string {
  return repoRelativePath(filePath);
}

console.log('Rule Pipeline Order Tests');
console.log('=========================\n');

backupState();
fs.rmSync(TEST_ROOT, { recursive: true, force: true });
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
