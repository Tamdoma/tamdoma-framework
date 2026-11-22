
import { spawnSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { copySkillDefinitions } from './harness/skill-definitions';
import type { WriteLaneContract, WriteLaneEvaluator, WriteLaneProbe } from '../validation/validate-write-lane-reachability';
import { afterAll, test, expect } from 'bun:test';
import { resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('write-lane-reachability-');
const tempRoot = project.root;
copySkillDefinitions(sourceRoot, tempRoot);
for (const subtree of [['workspaces'], ['schemas'], ['workflow'], ['extensions'], ['browser-packs']]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { preWriteValidation } = require('../index') as typeof import('../index');
const {
  getSkillContract,
  getSkillByExactName,
  getSkillByName,
  getSkillRegistry,
  invalidateCache
} = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const { decideSkillOutputPath } = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const { decideSpecPath } = require('../validation/validate-spec-path') as typeof import('../validation/validate-spec-path');
const { PREFIX_TO_CATEGORY } = require('../infrastructure/skill-registry') as typeof import('../infrastructure/skill-registry');
const LOG_CATEGORIES: ReadonlySet<string> = new Set(Object.values(PREFIX_TO_CATEGORY));
const { TEST_SPEC_ROOT_ENV } = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
const { validateYamlFrontmatter } = require('../validation/validate-yaml-frontmatter') as typeof import('../validation/validate-yaml-frontmatter');
const {
  checkSkillWriteLanes,
  evaluateLiveWriteLaneProbe,
  scanLiveWriteLaneReachability
} = require('../validation/validate-write-lane-reachability') as typeof import('../validation/validate-write-lane-reachability');

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
}

const RESUME_CONTRACT: WriteLaneContract = {
  name: 'admin-create-resume-state',
  category: 'administration',
  outputType: 'log',
  produces: [
    { key: 'resume_state_path', output_path_pattern: '/.spec/workspaces/[workspace]/orchestrator/resume-state.md' },
    { key: 'workspace_state_path', output_path_pattern: '/.spec/workspaces/[workspace]/orchestrator/state.md' }
  ]
};

const allowEvaluator: WriteLaneEvaluator = () => ({ allowed: true });
const VALID_RESUME_STATE = `---
_schema_version: "1.0.0"
prepared_at: "2026-07-15T10:00:00.000Z"
source_state_evidence: {}
last_green_verdicts: []
next_phase_handoff_path: .spec/workspaces/website/orchestrator/handoffs/next.json
next_phase_handoff_digest: sha256:${'a'.repeat(64)}
next_phase_dispatch_cue: Ask the operator before dispatch.
open_items_register: []
operator_authorizations_carried_forward: []
mini_blueprints_completed: []
---

# Resume State`;
console.log('Write Lane Reachability Tests');
console.log('================================');
console.log('');

test('explicit-workspace spec core allows resume and state paths', () => {
  expect(decideSpecPath('.spec/workspaces/website/orchestrator/resume-state.md', 'website', LOG_CATEGORIES).allowed, 'Expected workspace resume-state to allow').toBe(true);
  expect(decideSpecPath('.spec/orchestrator/resume-state.md', 'website', LOG_CATEGORIES).allowed, 'Expected root resume-state to allow').toBe(true);
  expect(decideSpecPath('.spec/workspaces/website/orchestrator/state.md', 'website', LOG_CATEGORIES).allowed, 'Expected workspace state to allow').toBe(true);
  expect(decideSpecPath('.spec/schema.md', 'website', LOG_CATEGORIES).allowed, 'Expected derived blueprint schema to allow').toBe(true);
  expect(decideSpecPath('.spec/shared/infrastructure/partner.yaml', 'website', LOG_CATEGORIES).allowed, 'Expected partner identity to allow').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/foo.md', 'website', LOG_CATEGORIES).allowed, 'Expected unknown orchestrator path to block').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/../foo.md', 'website', LOG_CATEGORIES).allowed, 'Expected traversal to block').toBe(true);
});

test('root patch archive exposes only flat patch and placeholder lanes', () => {
  for (const path of ['.spec/patches/local.patch', '.spec/patches/.gitkeep']) {
    const result = decideSpecPath(path, 'website', LOG_CATEGORIES);
    expect(result.allowed && result.advisory === undefined, `Expected root patch lane to allow silently: ${path}`).toBe(true);
  }

  for (const path of ['.spec/patches/nested/local.patch', '.spec/workspaces/website/patches/local.patch']) {
    const result = decideSpecPath(path, 'website', LOG_CATEGORIES);
    expect(!result.allowed && result.message.includes('Malformed framework-owned patches path'), `Expected malformed patch lane to block: ${path}`).toBe(true);
  }

  const legacy = decideSpecPath('.spec/learnings/corrections.md', 'website', LOG_CATEGORIES);
  expect(legacy.allowed && legacy.advisory?.includes('ADVISORY') === true, 'Expected retired learnings path to default-allow with advisory').toBe(true);
});

test('contract-bound log lane allows only exact canonical owner', () => {
  invalidateCache();
  const valid = decideSkillOutputPath(
    '.spec/workspaces/website/logs/administration/admin-create-resume-state/recovery.md',
    'website'
  );
  expect(!valid.blocked, 'Expected canonical resume-state log to allow').toBe(true);
  for (const path of [
    '.spec/workspaces/website/logs/admin/admin-create-resume-state/recovery.md',
    '.spec/workspaces/website/administration/logs/admin-create-resume-state/recovery.md',
    '.spec/workspaces/website/logs/administration/unknown-skill/recovery.md',
    '.spec/workspaces/website/logs/administration/admin-launch-workspace/recovery.md'
  ]) {
    expect(decideSkillOutputPath(path, 'website').blocked, `Expected ${path} to block`).toBe(true);
  }
  expect(getSkillByName('admin-launch-workspace')?.resolvedFromAlias === 'admin-launch-workspace', 'Expected alias-aware lookup fixture').toBe(true);
  expect(getSkillByExactName('admin-launch-workspace') === null, 'Expected exact lookup to reject alias').toBe(true);
});

test('artifact-typed contracts authorize canonical logs while malformed contracts do not', () => {
  const artifact = decideSkillOutputPath(
    '.spec/workspaces/website/logs/architecture/arch-create-ia/run.md',
    'website'
  );
  expect(!artifact.blocked, 'Expected artifact-typed skill canonical log to allow').toBe(true);
  const malformed = decideSkillOutputPath(
    '.spec/workspaces/website/logs/administration/admin-create-resume-state/run.md',
    'website',
    () => null
  );
  expect(malformed.blocked, 'Expected malformed registry entry to block').toBe(true);
  for (const path of [
    '.spec/workspaces/website/deliverables/architecture/arch-create-ia/output.md',
    '.spec/workspaces/website/qa/testing/2026-07-15-run.md',
    '.spec/workspaces/website/browser-automation/runs/run/manifest.json'
  ]) {
    expect(decideSkillOutputPath(path, 'website').blocked, `Expected existing guarded output to remain blocked: ${path}`).toBe(true);
  }
});

test('malformed skill frontmatter cannot grant a log lane', () => {
  const fixtureDir = path.join(tempRoot, '.claude', 'skills', 'test-malformed-log-contract');
  fs.mkdirSync(fixtureDir, { recursive: true });
  fs.writeFileSync(path.join(fixtureDir, 'SKILL.md'), '---\nname: test-malformed-log-contract\noutput-type: log\nbroken: [\n---\n', 'utf8');
  try {
    invalidateCache();
    const skill = getSkillByExactName('test-malformed-log-contract');
    expect(skill?.outputType === null, `Expected malformed fallback outputType null, got ${skill?.outputType}`).toBe(true);
    const result = decideSkillOutputPath(
      '.spec/workspaces/website/logs/testing/test-malformed-log-contract/2026-07-15-run.md',
      'website'
    );
    expect(result.blocked, 'Expected malformed-frontmatter skill path to block').toBe(true);
  } finally {
    fs.rmSync(fixtureDir, { recursive: true, force: true });
    invalidateCache();
  }
});

test('pure checker exposes all four violation codes', () => {
  const unmaterializable = checkSkillWriteLanes([{
    ...RESUME_CONTRACT,
    outputType: null,
    produces: [{ key: 'bad', output_path_pattern: '/.spec/x-[kind]-y/file.md' }]
  }], allowEvaluator);
  expect(unmaterializable.violations[0]?.code === 'DECLARATION_UNMATERIALIZABLE', 'Expected unmaterializable declaration').toBe(true);
  const reasons = ['path-rejected', 'direct-log-missing', 'authority-only'] as const;
  const expected = ['PATH_ALLOWLIST_REJECTED', 'DIRECT_LOG_CONTRACT_MISSING', 'AUTHORITY_ONLY_DEAD_END'];
  reasons.forEach((reason, index) => {
    const result = checkSkillWriteLanes(
      [{ ...RESUME_CONTRACT, produces: index === 0 ? RESUME_CONTRACT.produces : null }],
      (probe) => probe.kind === (index === 0 ? 'declared-output' : 'direct-log')
        ? { allowed: false, reason }
        : { allowed: true }
    );
    expect(result.violations.some((entry) => entry.code === expected[index]), `Expected ${expected[index]}`).toBe(true);
  });
});

test('live direct-log evaluator requires both ordered Write decisions', () => {
  const invalidFilename = evaluateLiveWriteLaneProbe({
    kind: 'direct-log',
    path: '.spec/workspaces/fixture-workspace/logs/administration/admin-create-resume-state/fixture.md',
    contract: RESUME_CONTRACT
  });
  expect(!invalidFilename.allowed && invalidFilename.reason === 'path-rejected', 'Expected spec-path rejection to fail the direct-log probe').toBe(true);

  const invalidContract = evaluateLiveWriteLaneProbe({
    kind: 'direct-log',
    path: '.spec/workspaces/fixture-workspace/logs/administration/admin-create-resume-state/2026-07-15-fixture.md',
    contract: { ...RESUME_CONTRACT, outputType: 'artifact' }
  });
  expect(invalidContract.allowed, 'Expected artifact-typed contract to pass the direct-log probe').toBe(true);

  const malformedContract = evaluateLiveWriteLaneProbe({
    kind: 'direct-log',
    path: '.spec/workspaces/fixture-workspace/logs/administration/admin-create-resume-state/2026-07-15-fixture.md',
    contract: { ...RESUME_CONTRACT, outputType: null }
  });
  expect(!malformedContract.allowed && malformedContract.reason === 'direct-log-missing', 'Expected malformed contract to fail the direct-log probe').toBe(true);
});

test('resume-state declaration inventory is complete', () => {
  invalidateCache();
  const contract = getSkillContract('admin-create-resume-state');
  const keys = new Set(contract?.produces?.map((entry) => entry.key) ?? []);
  expect(keys.has('resume_state_path'), 'Expected resume_state_path declaration').toBe(true);
  expect(keys.has('workspace_state_path'), 'Expected workspace_state_path declaration').toBe(true);
});

test('live declaration keys have unique producers', () => {
  invalidateCache();
  const producersByKey = new Map<string, string[]>();
  for (const skill of getSkillRegistry().skills) {
    for (const declaration of skill.produces ?? []) {
      producersByKey.set(declaration.key, [...(producersByKey.get(declaration.key) ?? []), skill.name]);
    }
  }
  const duplicates = [...producersByKey].filter(([, producers]) => producers.length > 1);
  expect(duplicates.length === 0, `Expected unique declaration keys, got ${JSON.stringify(duplicates)}`).toBe(true);
  expect(producersByKey.get('workspace_state_path')?.[0] === 'admin-create-resume-state', 'Expected resume skill to own workspace_state_path').toBe(true);
  expect(producersByKey.get('blueprint_workspace_state_path')?.[0] === 'admin-select-blueprint', 'Expected blueprint skill to own blueprint_workspace_state_path').toBe(true);
});

test('live evaluator accepts only exact declared business outputs outside from-client', () => {
  const businessContract = (patterns: string[]): WriteLaneContract => ({
    name: 'fixture-business-writer',
    category: 'write',
    outputType: null,
    produces: patterns.map((pattern, index) => ({ key: `business_${index}`, output_path_pattern: pattern }))
  });

  const declared = checkSkillWriteLanes(
    [businessContract(['/.spec/shared/business/voc/research.md', '/.spec/shared/business/facts/local.md'])],
    evaluateLiveWriteLaneProbe
  );
  expect(declared.violations, 'Expected declared business files to be reachable').toEqual([]);

  for (const pattern of ['/.spec/shared/business/from-client/x.md', '/.spec/shared/business/voc/']) {
    const rejected = checkSkillWriteLanes([businessContract([pattern])], evaluateLiveWriteLaneProbe);
    expect(
      rejected.violations.map((violation) => violation.code),
      `Expected ${pattern} to be unreachable`
    ).toEqual(['PATH_ALLOWLIST_REJECTED']);
  }

  const undeclared = evaluateLiveWriteLaneProbe({
    kind: 'declared-output',
    path: '.spec/shared/business/brand/voice.md',
    contract: businessContract(['/.spec/shared/business/voc/research.md'])
  });
  expect(undeclared, 'Expected undeclared business path to be rejected').toEqual({ allowed: false, reason: 'path-rejected' });
});

test('live repository has no unreachable declared write lanes', () => {
  invalidateCache();
  const result = scanLiveWriteLaneReachability();
  expect(result.violations.length === 0, `Expected no live violations, got ${JSON.stringify(result.violations, null, 2)}`).toBe(true);
});

test('mapped schema load failures block with original context', () => {
  const result = validateYamlFrontmatter(
    '.spec/workspaces/website/orchestrator/resume-state.md',
    VALID_RESUME_STATE,
    () => { throw new Error('fixture schema read failed'); }
  );
  expect(!result.allowed, 'Expected mapped schema load failure to block').toBe(true);
  expect(result.message.includes('resume-state.schema.yaml'), 'Expected mapped schema name in diagnostic').toBe(true);
  expect(result.message.includes('fixture schema read failed'), 'Expected original schema error in diagnostic').toBe(true);
});

test('unmatched consumer spec paths allow with catalog-derived advisory', () => {
  for (const path of [
    '.spec/design/homepage/wireframe.md',
    '.spec/misc/notes.txt',
    '.spec/designs/anything.md',
    '.spec/workspaces/website/scratch.md'
  ]) {
    const result = decideSpecPath(path, 'website', LOG_CATEGORIES);
    expect(result.allowed, `Expected unmatched consumer path to allow: ${path}`).toBe(true);
    expect(result.advisory?.includes('user/[path]') === true, `Expected user lane advisory: ${path}`).toBe(true);
  }

  const root = decideSpecPath('.spec/design/homepage/wireframe.md', 'website', LOG_CATEGORIES);
  expect(root.advisory?.includes('.spec/[category]/deliverables/') === true, 'Expected relevant root catalog lanes').toBe(true);
  const workspace = decideSpecPath('.spec/workspaces/website/scratch.md', 'website', LOG_CATEGORIES);
  expect(workspace.advisory?.includes('.spec/workspaces/[workspace]/deliverables/') === true, 'Expected workspace catalog lanes').toBe(true);
  expect(workspace.advisory?.includes('.spec/workspaces/website/user/[path]') === true, 'Expected active workspace user recommendation').toBe(true);
  const nearAgent = decideSpecPath('.spec/designs/anything.md', 'website', LOG_CATEGORIES);
  expect(nearAgent.advisory?.includes('Did you mean') !== true, 'Expected no agent-distance suggestion after the helper removal').toBe(true);
  expect(decideSpecPath('.spec/schema.md', 'website', LOG_CATEGORIES).advisory === undefined, 'Expected exact structured path to stay silent').toBe(true);
});

test('framework patch documentation stays bound to reachable lanes and snapshot update recovery', () => {
  const factorySkill = fs.readFileSync(
    path.join(sourceRoot, '.claude', 'skills', 'admin-factory-update', 'SKILL.md'),
    'utf8',
  );

  expect(factorySkill.includes('bun run framework:update'), 'Expected factory update entry to name the snapshot command').toBe(true);
  expect(factorySkill.includes('/seed-issue'), 'Expected factory update recovery to name the seed-issue path').toBe(true);
  expect(decideSpecPath('.spec/patches/lowercase-name.patch', 'website', LOG_CATEGORIES).allowed, 'Expected the documented patch lane example to be writable').toBe(true);
  expect(decideSpecPath('.spec/user/framework-patch-bootstrap.patch', 'website', LOG_CATEGORIES).allowed, 'Expected the bootstrap patch to remain writable through the root user lane').toBe(true);
});

test('catalog guidance preserves family-specific gitkeep lanes', () => {
  const rootQa = decideSpecPath('.spec/testing/qa/not-valid.txt', 'website', LOG_CATEGORIES);
  const workspaceQa = decideSpecPath('.spec/workspaces/website/qa/testing/not-valid.txt', 'website', LOG_CATEGORIES);
  const rootDeliverables = decideSpecPath('.spec/testing/deliverables/not-valid.txt', 'website', LOG_CATEGORIES);
  const workspaceDeliverables = decideSpecPath('.spec/workspaces/website/deliverables/testing/not-valid.txt', 'website', LOG_CATEGORIES);
  expect(rootQa.message.includes('.spec/[category]/qa/[skill?]/.gitkeep'), 'Expected root QA gitkeep guidance').toBe(true);
  expect(workspaceQa.message.includes('.spec/workspaces/[workspace]/qa/[category]/[skill?]/.gitkeep'), 'Expected workspace QA gitkeep guidance').toBe(true);
  expect(rootDeliverables.message.includes('.spec/[category]/deliverables/[skill?]/.gitkeep'), 'Expected root deliverables gitkeep guidance').toBe(true);
  expect(workspaceDeliverables.message.includes('.spec/workspaces/[workspace]/deliverables/[category]/[skill?]/.gitkeep'), 'Expected workspace deliverables gitkeep guidance').toBe(true);
  for (const path of [
    '.spec/testing/qa/.gitkeep',
    '.spec/testing/deliverables/.gitkeep',
    '.spec/workspaces/website/qa/testing/.gitkeep',
    '.spec/workspaces/website/deliverables/testing/.gitkeep'
  ]) {
    const result = decideSpecPath(path, 'website', LOG_CATEGORIES);
    expect(result.allowed && result.advisory === undefined, `Expected exact gitkeep lane to allow silently: ${path}`).toBe(true);
  }
});

test('framework-family catalog guidance stays within the requested scope', () => {
  const root = decideSpecPath('.spec/orchestrator/not-valid.md', 'website', LOG_CATEGORIES).message;
  const workspace = decideSpecPath('.spec/workspaces/website/orchestrator/not-valid.md', 'website', LOG_CATEGORIES).message;
  expect(root.includes('  - .spec/orchestrator/(state|decisions).md'), 'Expected root orchestrator guidance').toBe(true);
  expect(!root.includes('.spec/workspaces/[workspace]/orchestrator/'), 'Expected root guidance to omit workspace lanes').toBe(true);
  expect(workspace.includes('  - .spec/workspaces/[workspace]/orchestrator/(state|decisions).md'), 'Expected workspace orchestrator guidance').toBe(true);
  expect(!workspace.includes('  - .spec/orchestrator/'), 'Expected workspace guidance to omit root lanes').toBe(true);
  expect(root.includes('.spec/user/[path]') && workspace.includes('.spec/workspaces/website/user/[path]'), 'Expected scope-specific user recommendations').toBe(true);
});

test('protected spec core blocks every high-confidence class', () => {
  const cases = [
    { path: '.spec/workspaces/website/orchestrator/../foo.md', workspace: 'website' },
    { path: '.spec/workspaces/other-ws/notes.md', workspace: 'website' },
    { path: '.spec/workspaces/any/notes.md', workspace: null },
    { path: '.spec/workspaces/website/orchestrator/foo.md', workspace: 'website' },
    { path: '.spec/browser-automation/foo.md', workspace: 'website' },
    { path: '.spec/data-led-pr-campaign/foo.md', workspace: 'website' },
    { path: '.spec/workspaces/website/patches/foo.md', workspace: 'website' },
    { path: '.spec/workspaces/website/shared/infrastructure/partner.yaml', workspace: 'website' },
    { path: '.spec/development/deliverables/x.md', workspace: 'website' },
    { path: '.spec/deliverable/foo.md', workspace: 'website' },
    { path: '.spec/workspaces/website/development/deliverables/x.md', workspace: 'website' },
    { path: '.spec/workspaces/deliverables/dev/x.md', workspace: 'website' },
    { path: '.spec/user/deliverables/dev/x.md', workspace: 'website' },
    { path: '.spec/orchestrator/deliverables/dev/x.md', workspace: 'website' }
  ];
  for (const fixture of cases) {
    const result = decideSpecPath(fixture.path, fixture.workspace, LOG_CATEGORIES);
    expect(!result.allowed, `Expected protected-core block: ${fixture.path}`).toBe(true);
  }
  expect(decideSpecPath('.spec/deliverable/foo.md', 'website', LOG_CATEGORIES).message.includes('should be "deliverables/"'), 'Expected typo correction on protected-core block').toBe(true);
  expect(decideSpecPath('.spec/workspaces/website/development/deliverables/x.md', 'website', LOG_CATEGORIES).message.includes('deliverables-first layout'), 'Expected workspace-layout correction on protected-core block').toBe(true);
});

test('handoff library sidecars are blocked without opening unrelated markdown writes', () => {
  expect(!decideSpecPath('.spec/orchestrator/handoffs/root.libraries.md', null, LOG_CATEGORIES).allowed, 'Expected root sidecar lane to block').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/handoffs/workspace.libraries.md', 'website', LOG_CATEGORIES).allowed, 'Expected workspace sidecar lane to block').toBe(true);
  expect(!decideSpecPath('.spec/orchestrator/handoffs/unrelated.md', null, LOG_CATEGORIES).allowed, 'Expected unrelated root markdown block').toBe(true);
  expect(!decideSpecPath('.spec/workspaces/website/orchestrator/handoffs/unrelated.md', 'website', LOG_CATEGORIES).allowed, 'Expected unrelated workspace markdown block').toBe(true);
});

test('workspace namespace boundaries block directly and through the Write hook', () => {
  const cases = [
    { path: '.spec/workspaces', workspace: 'website' },
    { path: '.spec/workspaces/', workspace: 'website' },
    { path: '.spec/workspaces/website', workspace: 'website' },
    { path: '.spec/workspaces/other-ws', workspace: 'website' }
  ];
  for (const fixture of cases) {
    expect(!decideSpecPath(fixture.path, fixture.workspace, LOG_CATEGORIES).allowed, `Expected namespace path block: ${fixture.path}`).toBe(true);
  }

  const statePath = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  fs.mkdirSync(path.dirname(statePath), { recursive: true });
  fs.writeFileSync(statePath, '---\n_schema_version: "1.1.0"\nworkspace: website\n---\n');
  try {
    const environment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
    for (const fixture of cases) {
      const write = spawnSync('bun', ['.claude/hooks/index.ts'], {
        cwd: sourceRoot,
        input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: fixture.path, content: 'fixture' } }),
        encoding: 'utf8',
        env: environment
      });
      expect(write.status === 2, `Expected spawned Write namespace block: ${fixture.path}`).toBe(true);
    }
  } finally {
    fs.rmSync(statePath, { force: true });
    resetWorkspaceCache();
  }
});

test('pre-write pipeline preserves orchestrator-work gate precedence', () => {
  const result = preWriteValidation('.spec/development/deliverables/x.md', 'fixture');
  expect(!result.allowed, 'Expected guarded deliverable bucket to block').toBe(true);
  expect(result.results[0]?.hook === 'orchestrator-work', 'Expected orchestrator-work to answer before spec-path').toBe(true);
  expect(result.results.length === 1, 'Expected pipeline to stop at the first gate').toBe(true);
});

test('spawned Write and Edit hooks emit structured unmatched-path advisory', () => {
  const environment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
  for (const toolName of ['Write', 'Edit']) {
    const toolInput = toolName === 'Write'
      ? { file_path: '.spec/design/homepage/wireframe.md', content: 'fixture' }
      : { file_path: '.spec/design/homepage/wireframe.md', new_content: 'fixture' };
    const result = spawnSync('bun', ['.claude/hooks/index.ts'], {
      cwd: sourceRoot,
      input: JSON.stringify({ tool_name: toolName, tool_input: toolInput }),
      encoding: 'utf8',
      env: environment
    });
    expect(result.status === 0, `Expected ${toolName} advisory path to allow: ${result.stderr}`).toBe(true);
    expect(result.stdout.includes('hookSpecificOutput'), `Expected ${toolName} structured hook output`).toBe(true);
    expect(result.stdout.includes('additionalContext'), `Expected ${toolName} advisory additionalContext`).toBe(true);
    expect(result.stdout.includes('systemMessage'), `Expected ${toolName} advisory systemMessage`).toBe(true);
    expect(result.stdout.includes('Unmatched .spec/ path is allowed'), `Expected ${toolName} advisory text`).toBe(true);
  }
});

test('enforcement PreToolUse entrypoints block malformed JSON and protocol shapes', () => {
  const scripts = [
    { path: '.claude/hooks/index.ts', toolName: 'Write' },
    { path: '.claude/hooks/pretool/pretool-skill.ts', toolName: 'Skill' }
  ];
  for (const script of scripts) {
    const invalidInputs = [
      { input: '{', error: null },
      { input: '{}', error: 'tool name' },
      { input: '42', error: 'root must be an object' },
      { input: '[]', error: 'root must be an object' },
      { input: JSON.stringify({ tool_name: 123, tool_input: {} }), error: 'tool name (tool_name)' },
      { input: JSON.stringify({ tool_name: script.toolName, tool_input: 'invalid' }), error: 'tool input (tool_input)' }
    ];
    for (const invalid of invalidInputs) {
      const result = spawnSync('bun', [script.path], { cwd: sourceRoot, input: invalid.input, encoding: 'utf8' });
      expect(result.status === 2, `Expected malformed stdin to block in ${script.path}, got ${result.status}`).toBe(true);
      expect(result.stderr.includes('hook-input-invalid'), `Expected structured malformed-stdin code from ${script.path}`).toBe(true);
      if (invalid.error) {
        expect(result.stderr.includes(invalid.error), `Expected preserved ${invalid.error} error from ${script.path}`).toBe(true);
      }
    }
  }
});

test('hook stdin aliases preserve precedence and observational readers stay fail-open', () => {
  const environment = { ...process.env, CLAUDE_PROJECT_DIR: tempRoot, TAMDOMA_TEST_MODE: 'true' };
  const snakeCase = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-lease.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({
      tool_name: 'Bash',
      toolName: 'Read',
      tool_input: { command: 'FOO=1 /bin/cp source.json .spec/workspaces/website/orchestrator/foo.md' },
      toolInput: {}
    }),
    encoding: 'utf8',
    env: environment
  });
  expect(snakeCase.status === 0, 'Expected observer to allow snake_case payload').toBe(true);

  const camelCase = spawnSync('bun', ['.claude/hooks/pretool/pretool-bash-lease.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ toolName: 'Bash', toolInput: { command: 'echo hello' } }),
    encoding: 'utf8',
    env: environment
  });
  expect(camelCase.status === 0, `Expected camelCase hook aliases to remain valid: ${camelCase.stderr}`).toBe(true);

  const observational = spawnSync('bun', ['.claude/hooks/pretool/pretool-read.ts'], {
    cwd: sourceRoot,
    input: '42',
    encoding: 'utf8'
  });
  expect(observational.status === 0, 'Expected nullable observational reader to remain fail-open').toBe(true);

  const userPrompt = spawnSync('bun', ['.claude/hooks/userprompt/userprompt-controls.ts'], {
    cwd: sourceRoot,
    input: JSON.stringify({ prompt: 'PARALLEL OVERRIDE: ALLOW_SEQUENTIAL' }),
    encoding: 'utf8',
    env: environment
  });
  expect(userPrompt.status === 0, 'Expected tool-less UserPromptSubmit input to remain valid').toBe(true);
  expect(userPrompt.stdout.includes('PARALLEL OVERRIDE accepted'), 'Expected valid UserPromptSubmit input to reach prompt controls').toBe(true);
});

test('enforcement entrypoints block framework resolution failures', () => {
  const invalidRoot = path.join(tempRoot, 'package.json');
  const invalidEnvironment = { ...process.env };
  invalidEnvironment[TEST_SPEC_ROOT_ENV] = invalidRoot;
  const cases = [
    {
      script: '.claude/hooks/index.ts',
      input: JSON.stringify({ tool_name: 'Write', tool_input: { file_path: '.spec/orchestrator/state.md', content: 'x' } }),
      code: 'pretool-write-error'
    }
  ];
  for (const fixture of cases) {
    const result = spawnSync('bun', [fixture.script], {
      cwd: sourceRoot,
      input: fixture.input,
      encoding: 'utf8',
      env: { ...invalidEnvironment, CLAUDE_PROJECT_DIR: invalidRoot }
    });
    expect(result.status === 2, `Expected resolution failure to block in ${fixture.script}, got ${result.status}`).toBe(true);
    expect(result.stderr.includes(fixture.code), `Expected ${fixture.code} from ${fixture.script}, got ${result.stderr}`).toBe(true);
  }
});

test('#231 blocked paths are allowed through decideSpecPath', () => {
  for (const { path, workspace } of [
    { path: '.spec/workspaces/seo/deliverables/seo/technical-seo-audit/acme/report.md', workspace: 'seo' },
    { path: '.spec/workspaces/strategy/deliverables/audit/journey-strategy/acme/intake.md', workspace: 'strategy' },
    { path: '.spec/shared/deliverables/seo/backlink-portfolio-audit/acme/report.md', workspace: 'seo' },
    { path: '.spec/shared/deliverables/design/brand-tokens/acme/tokens.yaml', workspace: null },
    { path: '.spec/shared/deliverables/voice/voice-engine/acme/elevenlabs.yaml', workspace: null }
  ]) {
    const result = decideSpecPath(path, workspace, LOG_CATEGORIES);
    expect(result.allowed, `Expected #231 path to allow: ${path}: ${result.message}`).toBe(true);
    expect(result.advisory, `Expected matched lane to stay silent: ${path}`).toBeUndefined();
  }
});

test('unused category names are accepted in every open lane shape', () => {
  const allowed = [
    { path: '.spec/workspaces/website/deliverables/neverused/newskill/name.md', workspace: 'website' },
    { path: '.spec/workspaces/website/qa/neverused/2026-01-01-task.md', workspace: 'website' },
    { path: '.spec/workspaces/website/context/neverused/proj/unit-specs/unit-1.yaml', workspace: 'website' },
    { path: '.spec/neverused/deliverables/newskill/name.md', workspace: 'website' },
    { path: '.spec/neverused/qa/2026-01-01-task.md', workspace: 'website' },
    { path: '.spec/neverused/context/proj/unit-specs/unit-1.yaml', workspace: 'website' },
    { path: '.spec/shared/deliverables/neverused/newskill/name.md', workspace: 'website' }
  ];
  for (const { path, workspace } of allowed) {
    const result = decideSpecPath(path, workspace, LOG_CATEGORIES);
    expect(result.allowed, `Expected open category to allow: ${path}: ${result.message}`).toBe(true);
    expect(result.advisory, `Expected matched lane to stay silent: ${path}`).toBeUndefined();
  }
  const unmatched = decideSpecPath('.spec/not-real/deliverables/example/file.md', 'website', LOG_CATEGORIES);
  expect(unmatched.allowed && unmatched.advisory === undefined, 'Expected non-reserved category-first root to allow silently through the open lane').toBe(true);
});

test('log lanes keep the registered-category check naming the log contract', () => {
  const unknown = decideSpecPath('.spec/workspaces/website/logs/neverused/some-skill/2026-01-01-task.md', 'website', LOG_CATEGORIES);
  expect(unknown.allowed, 'Expected unregistered log category to block').toBe(false);
  expect(unknown.message.includes('log'), 'Expected block reason to name the log contract').toBe(true);
  expect(unknown.message.includes('contract'), 'Expected block reason to name the log contract').toBe(true);
  expect(unknown.message.includes('agent'), 'Expected no agent wording in block reason').toBe(false);
  const registered = decideSpecPath('.spec/workspaces/website/logs/testing/test-audit-deliverable/2026-01-01-task.md', 'website', LOG_CATEGORIES);
  expect(registered.allowed, 'Expected registered log category to allow').toBe(true);
  const rootUnknown = decideSpecPath('.spec/neverused/logs/some-skill/2026-01-01-task.md', 'website', LOG_CATEGORIES);
  expect(rootUnknown.allowed, 'Expected root log lane to keep the category check').toBe(false);
});

test('live scan probes subroutine outputs_written and blueprint literal spec paths', () => {
  invalidateCache();
  const result = scanLiveWriteLaneReachability();
  expect(result.violations.length === 0, `Expected no live violations, got ${JSON.stringify(result.violations, null, 2)}`).toBe(true);
  expect(result.placeholderRooted > 0, 'Expected placeholder-rooted declarations to be counted, not probed').toBe(true);
});

test('blocked subroutine and blueprint probes each produce a labelled violation with source', () => {
  const subroutineProbe: WriteLaneProbe = {
    kind: 'subroutine-output',
    path: '.spec/workspaces/fixture-workspace/orchestrator/blocked.md',
    contract: { name: 'fixture-subroutine-owner', category: 'testing', outputType: null, produces: null },
    source: { file: '.claude/skills/test-fixture/subroutines/finalize/blocked.md', line: 12 }
  };
  const blueprintProbe: WriteLaneProbe = {
    kind: 'blueprint-path',
    path: '.spec/workspaces/fixture-workspace/orchestrator/blocked.md',
    contract: { name: '<blueprint>', category: 'testing', outputType: null, produces: null },
    source: { file: '.claude/workspaces/fixture-workspace/blueprints/fixture.md', line: 40 }
  };
  const result = checkSkillWriteLanes([], evaluateLiveWriteLaneProbe, [subroutineProbe, blueprintProbe]);
  expect(result.violations.length === 2, `Expected both deliberate blocks, got ${JSON.stringify(result.violations)}`).toBe(true);
  const labels = result.violations.map((violation) => violation.label).sort();
  expect(labels, 'Expected writer-contract and blueprint labels').toEqual(['blueprint', 'writer contract']);
  for (const violation of result.violations) {
    expect(violation.source?.file !== undefined && violation.source?.line !== undefined, 'Expected violation source file and line').toBe(true);
  }
});

test('live collectors report blocked declarations at their source file lines', () => {
  const sources: { file: string; original: string; blocked: string; label: 'writer contract' | 'blueprint' }[] = [
    {
      file: '.claude/skills/test-audit-backlink-portfolio/subroutines/finalize/promote-deliverable.md',
      original: '.spec/shared/deliverables/seo/backlink-portfolio-audit/[site_slug]/report-team.md',
      blocked: '.spec/orchestrator/blocked-subroutine.md',
      label: 'writer contract'
    },
    {
      file: '.claude/workspaces/seo/blueprints/technical-seo-audit.md',
      original: '.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/',
      blocked: '.spec/workspaces/seo/orchestrator/blocked-blueprint.md',
      label: 'blueprint'
    }
  ];
  for (const source of sources) {
    const file = path.join(tempRoot, source.file);
    const content = fs.readFileSync(file, 'utf8');
    const changed = content.replace(source.original, source.blocked);
    expect(changed).not.toBe(content);
    fs.writeFileSync(file, changed);
    try {
      const result = scanLiveWriteLaneReachability();
      const violation = result.violations.find((entry) => entry.path === source.blocked);
      expect(violation).toEqual({
        code: 'PATH_ALLOWLIST_REJECTED',
        skill: source.label === 'blueprint' ? '<blueprint>' : 'test-audit-backlink-portfolio',
        path: source.blocked,
        label: source.label,
        source: {
          file: source.file,
          line: changed.split('\n').findIndex((line) => line.includes(source.blocked)) + 1
        }
      });
    } finally {
      fs.writeFileSync(file, content);
    }
  }
});

test('live scan counts each blueprint template once without probing it', () => {
  const file = path.join(tempRoot, '.claude/workspaces/global/blueprints/_template.md');
  const content = fs.readFileSync(file, 'utf8');
  const baseline = scanLiveWriteLaneReachability();
  fs.unlinkSync(file);
  try {
    const withoutTemplate = scanLiveWriteLaneReachability();
    expect(baseline.placeholderRooted).toBe(withoutTemplate.placeholderRooted + 1);
    fs.writeFileSync(file, '.spec/orchestrator/blocked-template.md\n.spec/orchestrator/another-blocked-template.md\n');
    const blockedTemplate = scanLiveWriteLaneReachability();
    expect(blockedTemplate.placeholderRooted).toBe(baseline.placeholderRooted);
    expect(blockedTemplate.violations).toEqual(baseline.violations);
  } finally {
    fs.writeFileSync(file, content);
  }
});

test('placeholder-rooted declarations are counted once and never probed', () => {
  const contracts: WriteLaneContract[] = [
    { name: 'fixture', category: 'testing', outputType: null, produces: [
      { key: 'a', output_path_pattern: '[deliverable_dir]/findings.json' },
      { key: 'b', output_path_pattern: '/.spec/[cat]/deliverables/x.md' }
    ] }
  ];
  let probes = 0;
  const result = checkSkillWriteLanes(contracts, () => { probes++; return { allowed: true }; });
  expect(result.violations.length === 0, 'Expected no violations for counted declarations').toBe(true);
  expect(result.placeholderRooted === 2, `Expected 2 placeholder-rooted declarations, got ${result.placeholderRooted}`).toBe(true);
  expect(probes === 0, `Expected counted declarations to skip evaluation, got ${probes}`).toBe(true);
});

test('derived root schema passes pre-write validation', () => {
  const content = '# Schema\nUpdated [YYYY-MM-DD]\nlorem ipsum\n';
  expect(preWriteValidation('.spec/schema.md', content).allowed, 'Expected preWriteValidation to allow root schema.md').toBe(true);
});

afterAll(() => {
  cleanupFixture();
});
