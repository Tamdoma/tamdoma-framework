#!/usr/bin/env bun

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { test as runTest, finish } from './harness/test-harness';
import { assertEqual, assertTrue, assertContains } from './harness/asserts';
import { setTestSpecRoot } from '../infrastructure/paths';

function test(name: string, fn: () => void): void {
  runTest(name, () => {
    resetRepo();
    fn();
  });
}

const originalProjectDir = process.env.CLAUDE_PROJECT_DIR;
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-mode-source-'));
process.env.CLAUDE_PROJECT_DIR = tempRoot;
setTestSpecRoot(path.join(tempRoot, '.spec'));
fs.mkdirSync(path.join(tempRoot, '.claude', 'schemas'), { recursive: true });
for (const schemaName of ['agent.schema.yaml', 'skill.schema.yaml', 'state-root.schema.yaml', 'state-workspace.schema.yaml']) {
  fs.copyFileSync(
    path.join(__dirname, '..', '..', 'schemas', schemaName),
    path.join(tempRoot, '.claude', 'schemas', schemaName)
  );
}

const pathsModule = require(path.join(__dirname, '..', 'infrastructure', 'paths.ts')) as {
  resetWorkspaceCache: () => void;
};
const modeSourceModule = require(path.join(__dirname, '..', 'validation', 'validate-mode-source.ts')) as {
  MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD: string;
  MODE_DRIFT_WORKSPACE_VS_CONFIG: string;
  validateModeSource: () => { allowed: boolean; code: string | null; message: string };
};
const yamlFrontmatterModule = require(path.join(__dirname, '..', 'validation', 'validate-yaml-frontmatter.ts')) as {
  validateYamlFrontmatter: (filePath: string, content: string) => { allowed: boolean; message: string };
};

function writeFile(filePath: string, content: string): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, 'utf8');
}

function writeState(relativePath: string, frontmatter: string): void {
  writeFile(path.join(tempRoot, relativePath), `---\n${frontmatter}\n---\n\n# State\n`);
}

function writeConfig(mode: 'direct' | 'blueprint'): void {
  writeFile(path.join(tempRoot, '.spec', 'config.md'), `---\nmode: ${mode}\nstarted: null\n---\n\n# Config\n`);
}

function resetRepo(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  pathsModule.resetWorkspaceCache();
}

console.log('\nMode Source Validator Tests');
console.log('='.repeat(50));

try {
  test('allows clean fresh direct-mode root without active workspace', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: null`);

    const result = modeSourceModule.validateModeSource();
    assertTrue(result.allowed, result.message);
  });

  test('blocks legacy root sentinel mode field', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: null`);

    const result = modeSourceModule.validateModeSource();
    assertEqual(result.allowed, false, 'legacy root mode should block');
    assertEqual(result.code, modeSourceModule.MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD, 'stable legacy code');
    assertTrue(result.message.includes('mode: direct'), 'message should include offending value');
  });

  test('allows workspace mode matching authoritative config', () => {
    writeConfig('blueprint');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: blueprint
phase: drafting
active_agent: null
blocked: false
last_updated: null`);

    const result = modeSourceModule.validateModeSource();
    assertTrue(result.allowed, result.message);
  });

  test('blocks workspace runtime mode drifting from config', () => {
    writeConfig('blueprint');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: website`);
    writeState('.spec/workspaces/website/orchestrator/state.md', `mode: direct
phase: drafting
active_agent: null
blocked: false
last_updated: null`);

    const result = modeSourceModule.validateModeSource();
    assertEqual(result.allowed, false, 'workspace/config mismatch should block');
    assertEqual(result.code, modeSourceModule.MODE_DRIFT_WORKSPACE_VS_CONFIG, 'stable mismatch code');
  });

  test('allows active workspace before runtime state exists', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: website`);

    const result = modeSourceModule.validateModeSource();
    assertTrue(result.allowed, result.message);
  });

  test('routes root state.md to the root schema before basename lookup', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.0.0"
_created_with: "tamdoma-framework/1.0.0"
last_updated: null
workspace: null
---

# Root State
`
    );

    assertTrue(result.allowed, result.message);
  });

  test('root state schema accepts current blueprint_call frame', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.1.0"
_created_with: "tamdoma-framework/1.0.0"
last_updated: null
workspace: website
blueprint_call:
  caller_workspace: website
  caller_blueprint: local-business-website
  caller_phase: seo-audit-call
  caller_phase_index: 28
  callee_workspace: seo
  callee_blueprint: technical-seo-audit
  opened_at: "2026-06-11T00:00:00.000Z"
---

# Root State
`
    );

    assertTrue(result.allowed, result.message);
    assertEqual(result.message, 'Frontmatter valid', 'current frame should fully validate');
  });

  test('root state schema leaves legacy blueprint_call frame in compatibility mode', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.0.0"
_created_with: "tamdoma-framework/1.0.0"
last_updated: null
workspace: website
blueprint_call:
  caller_workspace: website
  caller_blueprint: local-business-website
  caller_phase: seo-audit-call
  caller_phase_index: 28
  callee_workspace: seo
  callee_blueprint: technical-seo-audit
  opened_at: "2026-06-11T00:00:00.000Z"
---

# Root State
`
    );

    assertTrue(result.allowed, result.message);
    assertContains(result.message, '[COMPATIBILITY]', 'legacy frame should warn');
  });

  test('root state schema blocks malformed current blueprint_call frame', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.1.0"
_created_with: "tamdoma-framework/1.0.0"
last_updated: null
workspace: website
blueprint_call: "not an object"
---

# Root State
`
    );

    assertEqual(result.allowed, false, 'malformed frame should block');
    assertContains(result.message, 'blueprint_call: must be an object', 'malformed frame message');
  });

  test('workspace state template validates against the workspace schema', () => {
    const template = fs.readFileSync(path.join(__dirname, '..', '..', 'workflow', 'templates', 'workspace-state-template.md'), 'utf8');
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      template
    );

    assertTrue(result.allowed, result.message);
    assertEqual(result.message, 'Frontmatter valid', 'workspace template should use the current schema version');
  });

  test('skill schema rejects current-version retired prefix', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.claude', 'skills', 'improve-harden-hooks', 'SKILL.md'),
      `---
name: improve-harden-hooks
version: "1.0.0"
_schema_version: "3.0.1"
description: Retired-category fixture with enough semantic detail to satisfy the description length contract while proving that current skill frontmatter rejects improve-prefixed names instead of entering compatibility mode and silently accepting the removed framework category.
---

# Fixture Skill
`
    );

    assertEqual(result.allowed, false, 'retired current-version skill prefix should block');
    assertContains(result.message, 'name: doesn\'t match pattern', 'retired skill prefix message');
  });

  test('skill schema strictly validates current-version surviving prefix', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.claude', 'skills', 'dev-harden-hooks', 'SKILL.md'),
      `---
name: dev-harden-hooks
version: "1.0.0"
_schema_version: "3.0.1"
description: Surviving-category fixture with enough semantic detail to satisfy the description length contract while proving that current skill frontmatter reaches strict validation for a live development prefix rather than returning a compatibility-mode warning.
---

# Fixture Skill
`
    );

    assertTrue(result.allowed, result.message);
    assertEqual(result.message, 'Frontmatter valid', 'surviving skill prefix should fully validate');
  });

  test('agent schema rejects current-version retired prefix', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.claude', 'agents', 'improve-harden-hooks', 'agent.md'),
      `---
_schema_version: "2.0.2"
name: improve-harden-hooks
description: Retired-category fixture with enough semantic detail to satisfy the agent description length contract while proving that current agent frontmatter rejects improve-prefixed names instead of entering compatibility mode and silently accepting the removed framework category.
tools: Read, Write
model: sonnet
---

# Fixture Agent
`
    );

    assertEqual(result.allowed, false, 'retired current-version agent prefix should block');
    assertContains(result.message, 'name: doesn\'t match pattern', 'retired agent prefix message');
  });

  test('agent schema strictly validates current-version surviving prefix', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.claude', 'agents', 'dev-harden-hooks', 'agent.md'),
      `---
_schema_version: "2.0.2"
name: dev-harden-hooks
description: Surviving-category fixture with enough semantic detail to satisfy the agent description length contract while proving that current agent frontmatter reaches strict validation for a live development prefix rather than returning a compatibility-mode warning.
tools: Read, Write
model: sonnet
---

# Fixture Agent
`
    );

    assertTrue(result.allowed, result.message);
    assertEqual(result.message, 'Frontmatter valid', 'surviving agent prefix should fully validate');
  });

  test('agent authoring surfaces carry the current schema stamp', () => {
    const agentTemplate = fs.readFileSync(path.join(__dirname, '..', '..', 'agents', '_template', 'agent.md'), 'utf8');
    const agentGuide = fs.readFileSync(path.join(__dirname, '..', '..', 'guides', 'creating-agents.md'), 'utf8');

    assertContains(agentTemplate, '_schema_version: "2.0.2"', 'agent template schema stamp');
    assertContains(agentGuide, '_schema_version: "2.0.2"', 'agent guide schema stamp');
  });

  test('workspace state schema allows current-version state without extension selection fields', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.1.1"
_created_with: "tamdoma-framework/1.0.0"
mode: blueprint
workflow_state: ready
phase: planning
active_agent: null
blocked: false
last_updated: "2026-06-13T10:00:00Z"
---

# Workspace State
`
    );

    assertTrue(result.allowed, result.message);
  });

  test('workspace state schema rejects current-version retired active agent prefix', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.1.1"
_created_with: "tamdoma-framework/1.0.0"
mode: blueprint
workflow_state: phase_active
phase: planning
active_agent: improve-harden-hooks
blocked: false
last_updated: "2026-06-13T10:00:00Z"
---

# Workspace State
`
    );

    assertEqual(result.allowed, false, 'retired current-version workspace agent prefix should block');
    assertContains(result.message, 'active_agent: doesn\'t match pattern', 'retired workspace agent prefix message');
  });

  test('workspace state schema strictly validates current-version surviving agent prefix', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.1.1"
_created_with: "tamdoma-framework/1.0.0"
mode: blueprint
workflow_state: phase_active
phase: planning
active_agent: dev-harden-hooks
blocked: false
last_updated: "2026-06-13T10:00:00Z"
---

# Workspace State
`
    );

    assertTrue(result.allowed, result.message);
    assertEqual(result.message, 'Frontmatter valid', 'surviving workspace agent prefix should fully validate');
  });

  test('workspace state schema allows current-version extension selection fields', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.1.1"
_created_with: "tamdoma-framework/1.0.0"
mode: blueprint
workflow_state: ready
phase: planning
active_agent: null
blocked: false
last_updated: "2026-06-13T10:00:00Z"
selected_extension_ids: ["ext-alpha"]
extension_selection_log:
  - action: add
    extension_id: ext-alpha
    recorded_at: "2026-06-13T10:00:00Z"
  - action: remove
    extension_id: ext-alpha
    recorded_at: "2026-06-13T10:01:00Z"
---

# Workspace State
`
    );

    assertTrue(result.allowed, result.message);
  });

  test('workspace state schema blocks malformed extension selection action', () => {
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      `---
_schema_version: "1.1.1"
_created_with: "tamdoma-framework/1.0.0"
mode: blueprint
workflow_state: ready
phase: planning
active_agent: null
blocked: false
last_updated: "2026-06-13T10:00:00Z"
selected_extension_ids: ["ext-alpha"]
extension_selection_log:
  - action: toggle
    extension_id: ext-alpha
    recorded_at: "2026-06-13T10:00:00Z"
---

# Workspace State
`
    );

    assertEqual(result.allowed, false, 'malformed extension selection action should block');
    assertContains(result.message, 'extension_selection_log[0].action: must be one of [add, remove]', 'malformed action message');
  });
} finally {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
}

finish();
