#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';

const { getApplicableRules, runEnforcement } = require('../infrastructure/enforcement/engine');
const { setSpawnOverride, clearSpawnOverride } = require('../infrastructure/hook-state');
const { invalidateCache } = require('../infrastructure/skill-registry');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => Promise<void> | void): Promise<void> | void {
  try {
    const result = fn();
    if (result && typeof (result as Promise<void>).then === 'function') {
      return (result as Promise<void>)
        .then(() => {
          passed++;
          console.log(`  [PASS] ${name}`);
        })
        .catch((e) => {
          failed++;
          console.log(`  [FAIL] ${name}`);
          console.log(`    ${(e as Error).message}`);
        });
    }

    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  [FAIL] ${name}`);
    console.log(`    ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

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

const STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', '.hook-state.json');
const STATE_BACKUP = STATE_PATH + '.pipeline-order-backup';
const ROOT_STATE_PATH = path.join(process.cwd(), '.spec', 'orchestrator', 'state.md');
const ROOT_STATE_BACKUP = ROOT_STATE_PATH + '.pipeline-order-backup';
const CONFIG_PATH = path.join(process.cwd(), '.spec', 'config.md');
const CONFIG_BACKUP = CONFIG_PATH + '.pipeline-order-backup';
const TEST_ROOT = path.join(process.cwd(), '.spec', '_test-rule-pipeline');
const TEST_SKILL_NAME = 'test-rule-pipeline-skill';
const TEST_SKILL_ROOT = path.join(process.cwd(), '.claude', 'skills', TEST_SKILL_NAME);

function backupState(): void {
  if (fs.existsSync(STATE_PATH)) {
    fs.mkdirSync(path.dirname(STATE_BACKUP), { recursive: true });
    fs.copyFileSync(STATE_PATH, STATE_BACKUP);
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
  invalidateCache();
}

function repoRelative(filePath: string): string {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}

console.log('Rule Pipeline Order Tests');
console.log('=========================\n');

backupState();
fs.rmSync(TEST_ROOT, { recursive: true, force: true });
process.on('exit', cleanup);

async function main(): Promise<void> {
  await test('engine exposes schema/contract rule order as 22 -> 23 -> 24', async () => {
    const ruleIds = getApplicableRules('Task', 'pre').map((rule: any) => rule.id);
    assertOrderedSubset(ruleIds, ['library-injection', 'manifest-enforcement', 'context-embed'], 'Expected schema/contract ordering');

    const files = setupFiles();
    setupSkill();
    setSpawnOverride('NO PROCEED');

    const handoff = {
      $schema: 'handoff-v1',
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
      raw: {}
    }, { phase: 'pre' });

    assertEqual(result.blocks.length, 0, 'Expected no blocks when spawn override is active');
    assertOrderedSubset(
      result.notices.map((notice: any) => notice.code),
      ['library-injected', 'manifest-validated', 'context-embed-validated'],
      'Expected ordered notices from the schema/contract rule band'
    );
  });

  console.log(`\nResults: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => {
  console.log(`  [FAIL] test runner`);
  console.log(`    ${(e as Error).message}`);
  process.exit(1);
});
