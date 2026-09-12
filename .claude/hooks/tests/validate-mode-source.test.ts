
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, test as runTest, expect } from 'bun:test';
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

  test('allows clean fresh direct-mode root without active workspace', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: null`);

    const result = modeSourceModule.validateModeSource();
    expect(result.allowed, result.message).toBe(true);
  });

  test('blocks legacy root sentinel mode field', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `mode: direct
last_updated: null
workspace: null`);

    const result = modeSourceModule.validateModeSource();
    expect(result.allowed, 'legacy root mode should block').toBe(false);
    expect(result.code, 'stable legacy code').toBe(modeSourceModule.MODE_DRIFT_LEGACY_ROOT_SENTINEL_FIELD);
    expect(result.message.includes('mode: direct'), 'message should include offending value').toBe(true);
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
    expect(result.allowed, result.message).toBe(true);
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
    expect(result.allowed, 'workspace/config mismatch should block').toBe(false);
    expect(result.code, 'stable mismatch code').toBe(modeSourceModule.MODE_DRIFT_WORKSPACE_VS_CONFIG);
  });

  test('allows active workspace before runtime state exists', () => {
    writeConfig('direct');
    writeState('.spec/orchestrator/state.md', `last_updated: null
workspace: website`);

    const result = modeSourceModule.validateModeSource();
    expect(result.allowed, result.message).toBe(true);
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

    expect(result.allowed, result.message).toBe(true);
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

    expect(result.allowed, result.message).toBe(true);
    expect(result.message, 'current frame should fully validate').toBe('Frontmatter valid');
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

    expect(result.allowed, result.message).toBe(true);
    expect(result.message, 'legacy frame should warn').toContain('[COMPATIBILITY]');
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

    expect(result.allowed, 'malformed frame should block').toBe(false);
    expect(result.message, 'malformed frame message').toContain('blueprint_call: must be an object');
  });

  test('workspace state template validates against the workspace schema', () => {
    const template = fs.readFileSync(path.join(__dirname, '..', '..', 'workflow', 'templates', 'workspace-state-template.md'), 'utf8');
    const result = yamlFrontmatterModule.validateYamlFrontmatter(
      path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md'),
      template
    );

    expect(result.allowed, result.message).toBe(true);
    expect(result.message, 'workspace template should use the current schema version').toBe('Frontmatter valid');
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

    expect(result.allowed, 'retired current-version skill prefix should block').toBe(false);
    expect(result.message, 'retired skill prefix message').toContain('name: doesn\'t match pattern');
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

    expect(result.allowed, result.message).toBe(true);
    expect(result.message, 'surviving skill prefix should fully validate').toBe('Frontmatter valid');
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

    expect(result.allowed, 'retired current-version agent prefix should block').toBe(false);
    expect(result.message, 'retired agent prefix message').toContain('name: doesn\'t match pattern');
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

    expect(result.allowed, result.message).toBe(true);
    expect(result.message, 'surviving agent prefix should fully validate').toBe('Frontmatter valid');
  });

  test('agent authoring surfaces carry the current schema stamp', () => {
    const agentTemplate = fs.readFileSync(path.join(__dirname, '..', '..', 'agents', '_template', 'agent.md'), 'utf8');
    const agentGuide = fs.readFileSync(path.join(__dirname, '..', '..', 'guides', 'creating-agents.md'), 'utf8');

    expect(agentTemplate, 'agent template schema stamp').toContain('_schema_version: "2.0.2"');
    expect(agentGuide, 'agent guide schema stamp').toContain('_schema_version: "2.0.2"');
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

    expect(result.allowed, result.message).toBe(true);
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

    expect(result.allowed, 'retired current-version workspace agent prefix should block').toBe(false);
    expect(result.message, 'retired workspace agent prefix message').toContain('active_agent: doesn\'t match pattern');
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

    expect(result.allowed, result.message).toBe(true);
    expect(result.message, 'surviving workspace agent prefix should fully validate').toBe('Frontmatter valid');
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

    expect(result.allowed, result.message).toBe(true);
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

    expect(result.allowed, 'malformed extension selection action should block').toBe(false);
    expect(result.message, 'malformed action message').toContain('extension_selection_log[0].action: must be one of [add, remove]');
  });
afterAll(() => {
  if (originalProjectDir === undefined) {
    delete process.env.CLAUDE_PROJECT_DIR;
  } else {
    process.env.CLAUDE_PROJECT_DIR = originalProjectDir;
  }

  fs.rmSync(tempRoot, { recursive: true, force: true });
});

