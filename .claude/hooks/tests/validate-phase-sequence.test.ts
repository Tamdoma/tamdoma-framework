/**
 * Owner file for validation/validate-phase-sequence.ts.
 *
 * Case folded from effective-phases.test.ts (1) — plan D3, brief-3.
 * The case asserts four modules; it lands here because the primary
 * assertion is the validatePhaseSequence block (recorded in the
 * brief-3 mapping).
 */

import * as fs from 'fs';
import * as path from 'path';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test';
import { createTempProjectRoot, type TempProjectRoot } from './harness/temp-project-root';

const sourceRoot = path.resolve(__dirname, '../../..');
let project: TempProjectRoot;
let tempRoot: string;
let ROOT_STATE_PATH: string;
let WORKSPACE_STATE_PATH: string;
let invalidatePhaseSkillCache: typeof import('../infrastructure/phase-actor').invalidatePhaseSkillCache;
let draft: typeof import('../infrastructure/handoff-resolver').draft;
let validateHandoffSchema: typeof import('../validation/validate-handoff-schema').validateHandoffSchema;
let validateParallelExecution: typeof import('../validation/validate-parallel-execution').validateParallelExecution;
let validatePhaseSequence: typeof import('../validation/validate-phase-sequence').validatePhaseSequence;
let ensureSpecExists: () => { created: boolean; warning?: string };
let hookStateInvalidateCache: () => void;
let skillRegistryInvalidateCache: () => void;
let resetWorkspaceCache: () => void;

function resetCaches(): void {
  resetWorkspaceCache();
  invalidatePhaseSkillCache();
}

function activateFixtureState(phase: string, phaseIndex: number, selectedExtensionIds: string[]): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(ROOT_STATE_PATH, `---
workspace: global
---
`, 'utf8');
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, `---
mode: blueprint
blueprint: global/fixture-extension-proof
phase: ${phase}
current_phase_index: ${phaseIndex}
selected_extension_ids: [${selectedExtensionIds.join(', ')}]
---
`, 'utf8');
  resetCaches();
}

// Small subtrees copied verbatim; validators read these under tempRoot/.claude.
const COPIED_SUBTREES: string[][] = [
  ['extensions'],
  ['schemas'],
  ['workflow', '.spec-template'],
  ['workflow', 'templates'],
  ['workspaces', 'global'],
  ['workspaces', 'website']
];

// Skills the cases name; symlinked into sourceRoot instead of copied (~99 MiB
// for the whole skills dir). resetRepo() clears .claude, so every seed rebuilds
// the links.
const LINKED_SKILLS = [
  'test-verify',
  'dev-build-astro',
  'dev-assemble-batch',
  'write-satellite-content',
  'write-satellite-batch'
];

function seedClaude(): void {
  const claudeRoot = path.join(tempRoot, '.claude');
  fs.rmSync(claudeRoot, { recursive: true, force: true });
  for (const subtree of COPIED_SUBTREES) {
    fs.cpSync(
      path.join(sourceRoot, '.claude', ...subtree),
      path.join(claudeRoot, ...subtree),
      { recursive: true }
    );
  }
  const skillsDir = path.join(claudeRoot, 'skills');
  fs.mkdirSync(skillsDir, { recursive: true });
  for (const name of LINKED_SKILLS) {
    fs.symlinkSync(path.join(sourceRoot, '.claude', 'skills', name), path.join(skillsDir, name), 'dir');
  }
  // write-content stays a real dir: resetRepo writes its SKILL.md into it.
  const writeContentDir = path.join(skillsDir, 'write-content');
  fs.mkdirSync(writeContentDir, { recursive: true });
  fs.cpSync(
    path.join(sourceRoot, '.claude', 'skills', 'write-content', 'SKILL.md'),
    path.join(writeContentDir, 'SKILL.md')
  );
}

beforeAll(() => {
  project = createTempProjectRoot('validate-phase-sequence-');
  tempRoot = project.root;
  seedClaude();
  ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'global', 'orchestrator', 'state.md');
  invalidatePhaseSkillCache = (require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor')).invalidatePhaseSkillCache;
  draft = (require('../infrastructure/handoff-resolver') as typeof import('../infrastructure/handoff-resolver')).draft;
  validateHandoffSchema = (require('../validation/validate-handoff-schema') as typeof import('../validation/validate-handoff-schema')).validateHandoffSchema;
  validateParallelExecution = (require('../validation/validate-parallel-execution') as typeof import('../validation/validate-parallel-execution')).validateParallelExecution;
  validatePhaseSequence = (require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence')).validatePhaseSequence;
  ensureSpecExists = (require('../infrastructure/ensure-spec-exists') as typeof import('../infrastructure/ensure-spec-exists')).ensureSpecExists;
  hookStateInvalidateCache = (require('../infrastructure/hook-state') as { invalidateCache: () => void }).invalidateCache;
  skillRegistryInvalidateCache = (require('../infrastructure/skill-registry') as { invalidateCache: () => void }).invalidateCache;
  resetWorkspaceCache = (require('../infrastructure/paths') as typeof import('../infrastructure/paths')).resetWorkspaceCache;
});

test('the shared .claude fixture materializes a minimal private tree', () => {
  const walk = (dir: string): number => {
    let bytes = 0;
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) continue;
      bytes += st.isDirectory() ? walk(abs) : st.size;
    }
    return bytes;
  };
  const copied = walk(path.join(tempRoot, '.claude'));
  expect(
    copied,
    'fixture copies ' + (copied / 1048576).toFixed(1) + ' MiB of .claude; minimal fixtures stay under 25 MiB',
  ).toBeLessThan(25 * 1048576);
});

test('invalid selection blocks phase validation, handoff validation, drafting, and parallel inference', () => {
  activateFixtureState('fixture-setup', 0, ['not-offered']);
  const phaseResult = validatePhaseSequence({ skillName: 'manual', phaseName: 'fixture-setup' });
  expect(!phaseResult.allowed && phaseResult.message.includes('Invalid extension selection'), 'phase validator must block invalid selection').toBe(true);

  const handoffResult = validateHandoffSchema({
    $schema: 'handoff-v1',
    skill: 'test-verify',
    mode: 'blueprint',
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-setup',
    inputs: {},
    outputs: { log_path: '.spec/testing/logs/test-verify/2026-11-12-fixture-setup.md' },
    user_confirmation: { proceed: true }
  }, 'test-verify');
  expect(handoffResult.errors.some((error) => error.includes('handoff-invalid: Invalid extension selection')), 'handoff validator must block invalid selection').toBe(true);

  let draftError = '';
  try {
    draft({
      skillName: 'test-verify',
      mode: 'blueprint',
      blueprint: 'global/fixture-extension-proof',
      phase: 'fixture-setup',
      manifest: null,
      fileExists: () => true,
      loadInvariants: () => []
    });
  } catch (error) {
    draftError = (error as Error).message;
  }
  expect(draftError.includes('Invalid extension selection'), `handoff drafting must stop: ${draftError}`).toBe(true);

  const parallelResult = validateParallelExecution({
    taskContent: '',
    fullSkillPath: './.claude/skills/write-content/SKILL.md',
    skillName: 'write-content',
    workItems: ['fixture'],
    handoffInputs: {},
    blueprint: 'global/fixture-extension-proof',
    phase: 'fixture-setup'
  });
  expect(!parallelResult.allowed && parallelResult.message?.includes('extension-selection-invalid') === true, 'parallel inference must block invalid selection').toBe(true);
});

describe('workspace-state-scoping', () => {
  function invalidateCaches(): void {
    resetWorkspaceCache();
    hookStateInvalidateCache();
    invalidatePhaseSkillCache();
    skillRegistryInvalidateCache();
  }

  function resetRepo(): void {
    for (const entry of ['.spec', 'website']) {
      fs.rmSync(path.join(tempRoot, entry), { recursive: true, force: true });
    }
    seedClaude();

    fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'patches'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workflow', 'templates'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces', 'global', 'blueprints'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, '.claude', 'skills', 'write-content'), { recursive: true });

    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'config.md'), `---
mode: direct
---

# Config
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'orchestrator', 'state.md'), `---
last_updated: null
workspace:
---

# Project State
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', 'templates', 'workspace-state-template.md'), `---
mode: direct
workspace: null
phase: null
active_agent: null
blocked: false
last_updated: null
---

# Workspace State
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workflow', '.spec-template', 'patches', '.gitkeep'), '', 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'manifest.yaml'), `name: website
scope: named
default_artifact_root: website/
default_planning_root: .spec/workspaces/website/
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'global', 'manifest.yaml'), `name: global
scope: global
default_artifact_root: null
default_planning_root: .spec/workspaces/global/
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints', 'mini-workspace.md'), `---
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: content-writing-prep
    skill: write-content
    checkpoint: false
  - name: approval
    skill: manual
    checkpoint: true
    actor: user
---

# Mini Workspace Blueprint
`, 'utf8');
    fs.writeFileSync(path.join(tempRoot, '.claude', 'skills', 'write-content', 'SKILL.md'), `---
name: write-content
argument-kind: handoff
---

# Skill
`, 'utf8');

    invalidateCaches();
  }

  function writeRootState(frontmatter: string): void {
    const target = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Root State\n`, 'utf8');
    invalidateCaches();
  }

  function writeWorkspaceState(frontmatter: string, workspace = 'website'): void {
    const target = path.join(tempRoot, '.spec', 'workspaces', workspace, 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, `---\n${frontmatter}\n---\n\n# Workspace State\n`, 'utf8');
    invalidateCaches();
  }

  beforeEach(() => {
    resetRepo();
  });

  test('phase-sequence validator reads workspace-package blueprint instead of the root sentinel', () => {
    ensureSpecExists();
    writeRootState(`last_updated: null
workspace: website`);
    writeWorkspaceState(`mode: blueprint
blueprint: mini-workspace
phase: content-writing-prep
current_phase_index: 0
active_skill: write-content
blocked: false`);

    const result = validatePhaseSequence({ phaseName: 'approval' });
    expect(result.allowed, 'workspace validator should block skipped phases').toBe(false);
    expect(result.message, 'block message should mention the skipped phase').toContain('Skipped');
  });
});

describe('repair-skill-admission', () => {
  // seo/satellite-network-v2: content-verify repairs_with write-satellite-batch,
  // whose own phase content-writing is earlier. A repair handoff naming the gate
  // phase resolves the gate phase, not an unknown-phase or skill-mismatch refusal.

  function activateSeoState(phase: string): void {
    // resetRepo clears .claude per test; restore the seo package first.
    fs.cpSync(
      path.join(sourceRoot, '.claude', 'workspaces', 'seo'),
      path.join(tempRoot, '.claude', 'workspaces', 'seo'),
      { recursive: true }
    );
    const phases = (require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor'))
      .parseBlueprintPhases('seo/satellite-network-v2');
    const index = phases?.findIndex((candidate) => candidate.name === phase) ?? -1;
    fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
    fs.writeFileSync(ROOT_STATE_PATH, '---\nworkspace: seo\n---\n', 'utf8');
    const seoStatePath = path.join(tempRoot, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
    fs.mkdirSync(path.dirname(seoStatePath), { recursive: true });
    fs.writeFileSync(seoStatePath, `---
mode: blueprint
blueprint: seo/satellite-network-v2
phase: ${phase}
current_phase_index: ${index}
selected_extension_ids: []
---
`, 'utf8');
    resetCaches();
  }

  test('repairs_with skill resolves the named gate phase', () => {
    activateSeoState('content-verify');
    const { resolveCanonicalPhaseTarget } = require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
    const target = resolveCanonicalPhaseTarget({
      skillName: 'write-satellite-batch',
      blueprintName: 'seo/satellite-network-v2',
      phaseName: 'content-verify'
    });
    expect(target.kind === 'resolved' ? 'resolved' : `not resolved: ${(target as { message?: string }).message ?? target.kind}`).toBe('resolved');
    if (target.kind !== 'resolved') return;
    expect(target.phase.name).toBe('content-verify');
  });

  test('repairs_with repair dispatch to the gate phase validates at the gate phase', () => {
    activateSeoState('content-verify');
    const result = validatePhaseSequence({
      skillName: 'write-satellite-batch',
      blueprintName: 'seo/satellite-network-v2',
      phaseName: 'content-verify'
    });
    expect(result.allowed, 'same-phase repair dispatch validates: ' + result.message).toBe(true);
  });

  test('the phase own skill stays admitted at the gate phase', () => {
    activateSeoState('content-verify');
    const result = validatePhaseSequence({
      skillName: 'write-satellite-content',
      blueprintName: 'seo/satellite-network-v2',
      phaseName: 'content-verify'
    });
    expect(result.allowed, 'own-skill dispatch validates: ' + result.message).toBe(true);
  });

  test('a foreign skill naming the gate phase is refused naming both admitted skills', () => {
    activateSeoState('content-verify');
    const { resolveCanonicalPhaseTarget } = require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
    const target = resolveCanonicalPhaseTarget({
      skillName: 'write-content',
      blueprintName: 'seo/satellite-network-v2',
      phaseName: 'content-verify'
    });
    expect(target.kind === 'unresolved' ? 'unresolved' : `expected unresolved: ${target.kind}`).toBe('unresolved');
    if (target.kind !== 'unresolved') return;
    expect(target.message.includes('write-satellite-content'), 'refusal names the phase skill: ' + target.message).toBe(true);
    expect(target.message.includes('write-satellite-batch'), 'refusal names the phase repairs_with: ' + target.message).toBe(true);
  });

  test('an unknown phase stays refused', () => {
    activateSeoState('content-verify');
    const { resolveCanonicalPhaseTarget } = require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
    const target = resolveCanonicalPhaseTarget({
      skillName: 'write-satellite-batch',
      blueprintName: 'seo/satellite-network-v2',
      phaseName: 'no-such-phase'
    });
    expect(target.kind === 'unresolved' ? 'unresolved' : `expected unresolved: ${target.kind}`).toBe('unresolved');
    if (target.kind !== 'unresolved') return;
    expect(target.message.includes('no-such-phase'), 'refusal names the unknown phase: ' + target.message).toBe(true);
  });

  test('phase-less skill-only resolution still picks the skill own phase, not the repairs_with gate', () => {
    activateSeoState('content-writing');
    const { resolveCanonicalPhaseTarget } = require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
    const target = resolveCanonicalPhaseTarget({
      skillName: 'write-satellite-batch',
      blueprintName: 'seo/satellite-network-v2'
    });
    expect(target.kind === 'resolved' ? 'resolved' : `not resolved: ${target.kind}`).toBe('resolved');
    if (target.kind !== 'resolved') return;
    expect(target.phase.name, 'skill-only inference resolves content-writing').toBe('content-writing');
  });
});

describe('phase-sequence-done-log', () => {
let ROOT_STATE_PATH = '';
let WORKSPACE_STATE_PATH = '';
let HANDOFFS_DIR = '';
let LOG_PATH = '';
const LOG_PATH_FIELD = '/.spec/workspaces/website/logs/development/dev-build-astro/2026-11-12-development-data-extraction.md';
const ORIGINAL_STATE_ENV = process.env.TAMDOMA_STATE_PATH;

beforeAll(() => {
  seedClaude();
  ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
  WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');
  HANDOFFS_DIR = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs');
  LOG_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'logs', 'development', 'dev-build-astro', '2026-11-12-development-data-extraction.md');
  activateWebsiteWorkspace();
  process.env.TAMDOMA_STATE_PATH = WORKSPACE_STATE_PATH;
});

function resetWorkspaceCache(): void {
  const pathsModule = require('../infrastructure/paths') as typeof import('../infrastructure/paths');
  pathsModule.resetWorkspaceCache();
}

function cleanupFixture(): void {
  fs.rmSync(path.join(tempRoot, '.spec'), { recursive: true, force: true });
  resetWorkspaceCache();
}

function activateWebsiteWorkspace(): void {
  fs.mkdirSync(path.dirname(ROOT_STATE_PATH), { recursive: true });
  fs.writeFileSync(path.join(tempRoot, '.spec', 'config.md'), `---
mode: blueprint
---
`, 'utf8');
  fs.writeFileSync(ROOT_STATE_PATH, `---
workspace: website
---
`, 'utf8');
  resetWorkspaceCache();
}

function writeWorkspaceStateMd(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function writeStateAtPhase(phase: string): void {
  writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: ${phase}
---
`);
}

function writeDoneHandoff(phase: string): void {
  fs.mkdirSync(HANDOFFS_DIR, { recursive: true });
  fs.writeFileSync(path.join(HANDOFFS_DIR, 'handoff-done.json'), JSON.stringify({
    blueprint: 'website/local-business-website',
    skill: 'dev-build-astro',
    phase,
    outputs: { log_path: LOG_PATH_FIELD }
  }), 'utf8');
}

function writeLog(status: string, body: string = '## Summary\n\nDid the thing.\n\nCoverage: complete'): void {
  fs.mkdirSync(path.dirname(LOG_PATH), { recursive: true });
  fs.writeFileSync(LOG_PATH, `---
skill: dev-build-astro
status: ${status}
---

${body}
`, 'utf8');
}

function removeLog(): void {
  fs.rmSync(LOG_PATH, { force: true });
}

function removeHandoffs(): void {
  fs.rmSync(HANDOFFS_DIR, { recursive: true, force: true });
}

function loadPhaseSequence(): typeof import('../validation/validate-phase-sequence') {
  delete require.cache[require.resolve('../validation/validate-phase-sequence')];
  return require('../validation/validate-phase-sequence') as typeof import('../validation/validate-phase-sequence');
}

afterAll(() => {
  if (ORIGINAL_STATE_ENV === undefined) {
    delete process.env.TAMDOMA_STATE_PATH;
  } else {
    process.env.TAMDOMA_STATE_PATH = ORIGINAL_STATE_ENV;
  }
  cleanupFixture();
});

  test('1. Next slot allowed when current phase has a DONE log', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'Next slot should be allowed with a DONE log for the current phase').toBe(true);
  });

  test('2. Next slot blocked when the DONE log is missing', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    removeLog();

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'Next slot should stay blocked without a DONE log').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('3. Next slot blocked when the log status is failed', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('failed');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'status: failed must not count as DONE').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('4. Next slot blocked when no handoff exists for the current phase', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    removeHandoffs();
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'A DONE log without a matching handoff must not count').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('5. Next slot blocked when the handoff names a different phase', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-component-build');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'Handoff for another phase must not count').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('6. Skipping two slots stays blocked even with a DONE log', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-assemble-batch',
      phaseName: 'development-page-assembly'
    });
    expect(result.allowed, 'Skipping 2+ slots stays blocked').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('7. partial status counts as DONE', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('partial');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'status: partial should count as DONE').toBe(true);
  });

  test('8. Multi-slot skip allowed when skippedPhases covers the intermediate slot', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-assemble-batch',
      phaseName: 'development-page-assembly',
      skippedPhases: ['development-data-extraction-finalize', 'development-foundation-data-verify', 'development-foundation-component-verify', 'development-page-assembly-prep']
    });
    expect(result.allowed, 'Recorded skip of the intermediate slots should allow the jump').toBe(true);
    expect(result.message, 'Allow message should name the recorded skip').toContain('development-foundation-data-verify');
  });

  test('9. Multi-slot skip blocked naming the uncovered phase when skippedPhases is empty', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-assemble-batch',
      phaseName: 'development-page-assembly',
      skippedPhases: []
    });
    expect(result.allowed, 'Empty skippedPhases must not cover the intermediate slot').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
    expect(result.message, 'Block message should name the uncovered phase').toContain('development-foundation-data-verify');
  });

  test('10. Adjacent move allowed when the current phase is listed in skippedPhases', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    removeHandoffs();
    removeLog();

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize',
      skippedPhases: ['development-data-extraction']
    });
    expect(result.allowed, 'Current phase listed in skippedPhases should satisfy the adjacent move').toBe(true);
  });

  test('11. Forward jump blocked naming uncovered expected-slot phases without a DONE log', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    removeHandoffs();
    removeLog();

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-assemble-batch',
      phaseName: 'development-page-assembly',
      skippedPhases: ['development-data-extraction-finalize', 'development-foundation-data-verify', 'development-foundation-component-verify', 'development-page-assembly-prep']
    });
    expect(result.allowed, 'Covering only the intermediate slots must not allow the jump').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
    expect(result.message, 'Block message should name the uncovered current phase').toContain('development-data-extraction');
    expect(result.message, 'Block message should name the uncovered cohort phase').toContain('development-component-build');
  });

  test('12. Stale skippedPhases entries warn but never block', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-assemble-batch',
      phaseName: 'development-page-assembly',
      skippedPhases: ['development-data-extraction-finalize', 'development-foundation-data-verify', 'development-foundation-component-verify', 'development-page-assembly-prep', 'wireframing']
    });
    expect(result.allowed, 'A stale listed name outside the required set must not block').toBe(true);
  });

  test('13. Residue log with partial status does not count as DONE', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('partial', '## Summary\n\nCoverage: residue: header checks');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'A residue log must not count as DONE').toBe(false);
    expect(result.message, 'Block message should mention skipping').toContain('Skipped');
  });

  test('14b. A saved index naming another phase blocks and names reconcile-phase', () => {
    const phaseSeq = loadPhaseSequence();
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: development-page-assembly-finalize
current_phase_index: 3
---
`);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-page-assembly-finalize'
    });
    expect(result.allowed, 'a stale phase tuple must block, not remap on read').toBe(false);
    expect(result.message).toContain('reconcile-phase');
  });

  test('14. partial status with Coverage: complete still counts as DONE', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhase('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('partial', '## Summary\n\nCoverage: complete');

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'status: partial with Coverage: complete should count as DONE').toBe(true);
  });

  // walk-rewind criterion 3: after a rewind stamps a fresh phase_entered_at,
  // a DONE handoff/log pair left from the previous entry must not admit the
  // next slot. Evidence postdates phase_entered_at or it does not count.

  const PHASE_ENTERED_AT = 1750000000000;
  const STALE_MTIME = new Date(PHASE_ENTERED_AT - 60_000);
  const FRESH_MTIME = new Date(PHASE_ENTERED_AT + 60_000);

  function writeStateAtPhaseWithEntry(phase: string): void {
    writeWorkspaceStateMd(`---
mode: blueprint
blueprint: website/local-business-website
phase: ${phase}
phase_entered_at: ${PHASE_ENTERED_AT}
---
`);
  }

  function handoffPath(): string {
    return path.join(HANDOFFS_DIR, 'handoff-done.json');
  }

  test('15. Next slot blocked when the DONE handoff predates phase_entered_at', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhaseWithEntry('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');
    fs.utimesSync(handoffPath(), STALE_MTIME, STALE_MTIME);
    fs.utimesSync(LOG_PATH, FRESH_MTIME, FRESH_MTIME);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'a stale handoff must not count as fresh DONE evidence').toBe(false);
    expect(result.message).toContain('Skipped');
  });

  test('16. Next slot blocked when the DONE log predates phase_entered_at', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhaseWithEntry('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');
    fs.utimesSync(handoffPath(), FRESH_MTIME, FRESH_MTIME);
    fs.utimesSync(LOG_PATH, STALE_MTIME, STALE_MTIME);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'a stale log must not count as fresh DONE evidence').toBe(false);
    expect(result.message).toContain('Skipped');
  });

  test('17. Next slot allowed when handoff and log postdate phase_entered_at', () => {
    const phaseSeq = loadPhaseSequence();
    writeStateAtPhaseWithEntry('development-data-extraction');
    writeDoneHandoff('development-data-extraction');
    writeLog('success');
    fs.utimesSync(handoffPath(), FRESH_MTIME, FRESH_MTIME);
    fs.utimesSync(LOG_PATH, FRESH_MTIME, FRESH_MTIME);

    const result = phaseSeq.validatePhaseSequence({
      skillName: 'dev-build-astro',
      phaseName: 'development-data-extraction-finalize'
    });
    expect(result.allowed, 'fresh DONE evidence admits the next slot').toBe(true);
  });
});

afterAll(() => {
  resetCaches();
  project.cleanup();
});
