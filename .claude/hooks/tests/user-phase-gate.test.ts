/**
 * User Phase Gate Tests
 *
 * Tests the user-phase-gate enforcement rule logic and
 * validate-orchestrator-work /.spec/shared/business/ matrix:
 * - Business Write/Edit allow only during resolved info-gathering
 *   (outside from-client/) plus blank-template Write during project-init.
 * - Every other phase, mode, or unresolved state denies.
 */

import * as path from 'path';
import * as fs from 'fs';
import { afterAll, test, expect } from 'bun:test';
import { createTempProjectRoot } from './harness/temp-project-root';
import { blueprintPhaseIndex, resetWorkspaceCache } from './harness/state-fixtures';

const sourceRoot = path.resolve(__dirname, '../../..');
const project = createTempProjectRoot('user-phase-gate-');
const tempRoot = project.root;
for (const subtree of [
  ['workspaces', 'website'],
  ['workspaces', 'landing-pages'],
  ['extensions'],
  ['schemas']
]) {
  fs.cpSync(
    path.join(sourceRoot, '.claude', ...subtree),
    path.join(tempRoot, '.claude', ...subtree),
    { recursive: true }
  );
}

const { getCurrentPhaseActor: resolveCurrentPhaseActor, parseBlueprintPhases } = require('../infrastructure/phase-actor') as typeof import('../infrastructure/phase-actor');
const { validateOrchestratorWork } = require('../validation/validate-orchestrator-work') as typeof import('../validation/validate-orchestrator-work');
const ROOT_STATE_PATH = path.join(tempRoot, '.spec', 'orchestrator', 'state.md');
const WORKSPACE_STATE_PATH = path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'state.md');

function getCurrentPhaseActor() {
  const resolution = resolveCurrentPhaseActor();
  return resolution.status === 'resolved' ? resolution.value : null;
}

function cleanupFixture(): void {
  resetWorkspaceCache();
  project.cleanup();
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

function writeWorkspaceState(content: string): void {
  fs.mkdirSync(path.dirname(WORKSPACE_STATE_PATH), { recursive: true });
  fs.writeFileSync(WORKSPACE_STATE_PATH, content, 'utf8');
  resetWorkspaceCache();
}

function removeState(): void {
  if (fs.existsSync(WORKSPACE_STATE_PATH)) {
    fs.unlinkSync(WORKSPACE_STATE_PATH);
  }
  resetWorkspaceCache();
}

console.log('\nUser Phase Gate Tests');
console.log('='.repeat(50));

activateWebsiteWorkspace();

console.log('\nRule Logic (via getCurrentPhaseActor):');

test('detects user phase and would block Agent/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'info-gathering')}
phase: info-gathering
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Actor should be user').toBe('user');
  expect(phaseInfo!.phase, 'Phase name').toBe('info-gathering');
  expect(phaseInfo!.actor === 'user', 'Would trigger block').toBe(true);
});

test('detects system phase and would allow Agent/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'project-init')}
phase: project-init
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Actor should be system').toBe('system');
  expect(phaseInfo!.actor !== 'user', 'Would not trigger block').toBe(true);
});

test('detects skill phase and would allow Agent/Skill', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'information-architecture')}
phase: information-architecture
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Actor should be skill').toBe('skill');
  expect(phaseInfo!.actor !== 'user', 'Would not trigger block').toBe(true);
});

test('returns null when not in Blueprint mode and would allow', () => {
  writeWorkspaceState(`---
mode: single
blueprint: local-business-website
current_phase_index: 1
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo, 'Should return null').toBeNull();
});

test('returns null when workspace state.md is missing and would allow', () => {
  removeState();
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo, 'Should return null').toBeNull();
});

test('returns invalid-selection instead of null for a broken selected extension', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'project-init')}
phase: project-init
selected_extension_ids: [not-offered]
---
`);
  const resolution = resolveCurrentPhaseActor();
  expect(resolution.status, 'Broken selection must remain distinguishable').toBe('invalid-selection');
});

test('detects skill phase in advertising-landing-page deployment prep', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: advertising-landing-page
current_phase_index: ${blueprintPhaseIndex('advertising-landing-page', 'deployment-prep')}
phase: deployment-prep
---
`);
  const phaseInfo = getCurrentPhaseActor();
  expect(phaseInfo !== null, 'Should detect phase').toBe(true);
  expect(phaseInfo!.actor, 'Deployment prep actor should be skill').toBe('skill');
  expect(phaseInfo!.phase, 'Phase name').toBe('deployment-prep');
  expect(phaseInfo!.blueprint, 'Blueprint name').toBe('advertising-landing-page');
});

test('rule registered at priority 13 in engine', () => {
  const { getRulePriority } = require('../infrastructure/enforcement/engine') as typeof import('../infrastructure/enforcement/engine');
  expect(getRulePriority('user-phase-gate'), 'Rule should be at priority 13').toBe(13);
});

function setPhase(blueprint: string, index: number, phase: string, extra = ""): void {
  writeWorkspaceState(`---\nmode: blueprint\nblueprint: ${blueprint}\ncurrent_phase_index: ${index}\nphase: ${phase}\n${extra}---\n`);
}

function expectUserPhaseDeny(result: { allowed: boolean; type?: string; message?: string }, phaseOrReason: string, label: string): void {
  expect(result.allowed, `${label} denies`).toBe(false);
  expect(result.type, `${label} code`).toBe('user-phase-write');
  const msg = result.message ?? '';
  expect(msg.includes('[tamdoma][BLOCK][user-phase-write]'), `${label} keeps block code`).toBe(true);
  expect(msg.includes(phaseOrReason), `${label} names ${phaseOrReason}`).toBe(true);
  expect(msg.toLowerCase().includes('open only during info-gathering'), `${label} states info-gathering window`).toBe(true);
}

function businessRootDir(): string {
  return path.join(tempRoot, '.spec', 'shared', 'business');
}

function ensureBusinessFile(rel: string, content = '# fixture\n'): string {
  const abs = path.join(businessRootDir(), rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
  return abs;
}

console.log('\nOrchestrator Work Validation:');

test('AC1 allows business Write/Edit outside from-client during info-gathering', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'info-gathering'), 'info-gathering');
  expect(getCurrentPhaseActor()?.phase, 'resolved phase').toBe('info-gathering');
  const w = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' });
  expect(w.allowed, 'Write allows').toBe(true);
  const e = validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' });
  expect(e.allowed, 'Edit allows').toBe(true);
});

test('AC2 denies from-client Write/Edit during info-gathering', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'info-gathering'), 'info-gathering');
  const w = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/from-client/logo.png' });
  expectUserPhaseDeny(w, 'info-gathering', 'from-client Write');
  const e = validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/from-client/logo.png' });
  expectUserPhaseDeny(e, 'info-gathering', 'from-client Edit');
});

test('AC5 project-init blank Write to missing allows, rest denies', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'project-init'), 'project-init');
  expect(getCurrentPhaseActor()?.phase, 'resolved phase').toBe('project-init');
  const blank = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md', content: '', target_exists: false });
  expect(blank.allowed, 'empty blank allows').toBe(true);
  const ws = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/tone.md', content: '   \n\t  ', target_exists: false });
  expect(ws.allowed, 'whitespace blank allows').toBe(true);
  const populated = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md', content: '# hello', target_exists: false });
  expectUserPhaseDeny(populated, 'project-init', 'populated new');
  const overwrite = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md', content: '', target_exists: true });
  expectUserPhaseDeny(overwrite, 'project-init', 'overwrite blank');
  const overwriteFull = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md', content: '# hi', target_exists: true });
  expectUserPhaseDeny(overwriteFull, 'project-init', 'overwrite populated');
  const edit = validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md', content: '', target_exists: true });
  expectUserPhaseDeny(edit, 'project-init', 'Edit');
  const fc = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/from-client/logo.png', content: '', target_exists: false });
  expectUserPhaseDeny(fc, 'project-init', 'from-client blank');
});

test('AC3 denies business Write/Edit in system phase other than project-init', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'seo-audit-call'), 'seo-audit-call');
  expect(getCurrentPhaseActor()?.phase, 'resolved phase').toBe('seo-audit-call');
  const w = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' });
  expectUserPhaseDeny(w, 'seo-audit-call', 'system-other Write');
  const e = validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' });
  expectUserPhaseDeny(e, 'seo-audit-call', 'system-other Edit');
});

test('AC3 denies business Write/Edit in single mode, missing, unreadable, and no-current-phase', () => {
  writeWorkspaceState(`---\nmode: single\n---\n`);
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/goals/conversion.md' }), 'non-blueprint-mode', 'single Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/goals/conversion.md' }), 'non-blueprint-mode', 'single Edit');
  removeState();
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }), 'missing-state', 'missing Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }), 'missing-state', 'missing Edit');
  writeWorkspaceState(`---\nmode: blueprint\nblueprint: does-not-exist\ncurrent_phase_index: 1\nphase: info-gathering\n---\n`);
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }), 'unreadable-blueprint', 'unreadable Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }), 'unreadable-blueprint', 'unreadable Edit');
  writeWorkspaceState(`---\nmode: blueprint\nblueprint: local-business-website\nphase: info-gathering\n---\n`);
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }), 'no-current-phase', 'no-phase Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }), 'no-current-phase', 'no-phase Edit');
});

test('AC3 denies business Write/Edit in another user phase and skill phase', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'deployment-intake'), 'deployment-intake');
  expect(getCurrentPhaseActor()?.phase, 'resolved user-other').toBe('deployment-intake');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }), 'deployment-intake', 'user-other Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }), 'deployment-intake', 'user-other Edit');
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'information-architecture'), 'information-architecture');
  expect(getCurrentPhaseActor()?.phase, 'resolved skill').toBe('information-architecture');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }), 'information-architecture', 'skill Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }), 'information-architecture', 'skill Edit');
});

test('AC4 state-index name mismatch denies', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'project-init'), 'info-gathering');
  expect(getCurrentPhaseActor(), 'mismatch resolves null').toBeNull();
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }), 'no-current-phase', 'mismatch Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }), 'no-current-phase', 'mismatch Edit');
});

test('AC3 invalid selection keeps extension-selection-invalid for Write/Edit', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'project-init'), 'project-init', 'selected_extension_ids: [not-offered]\n');
  const w = validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' });
  expect(w.allowed, 'Write blocks').toBe(false);
  expect(w.type, 'Write code').toBe('extension-selection-invalid');
  const e = validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' });
  expect(e.allowed, 'Edit blocks').toBe(false);
  expect(e.type, 'Edit code').toBe('extension-selection-invalid');
});

test('AC4 info-gathering allows at another index in second blueprint', () => {
  const bpPath = path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints', 'second-blueprint.md');
  fs.writeFileSync(bpPath, `---\nname: second-blueprint\nworkspace_package: website\nworkspace_scope: named\nartifact_root: website/\nplanning_root: .spec/workspaces/website/\nphases:\n  - name: project-init\n    skill: manual\n    checkpoint: false\n    actor: system\n  - name: extra-setup\n    skill: manual\n    checkpoint: false\n    actor: system\n  - name: info-gathering\n    skill: manual\n    checkpoint: true\n    actor: user\n  - name: information-architecture\n    skill: arch-create-ia\n    checkpoint: true\n---\n\n# Second\n`, 'utf8');
  resetWorkspaceCache();
  setPhase('second-blueprint', 2, 'info-gathering');
  expect(getCurrentPhaseActor()?.phase, 'resolved shifted').toBe('info-gathering');
  expect(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }).allowed, 'shifted Write allows').toBe(true);
  expect(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }).allowed, 'shifted Edit allows').toBe(true);
});

test('AC4 info-gathering allows when extension shifts its index', () => {
  const bpPath = path.join(tempRoot, '.claude', 'workspaces', 'website', 'blueprints', 'ext-shift-test.md');
  fs.writeFileSync(bpPath, `---\nname: ext-shift-test\nworkspace_package: website\nworkspace_scope: named\nartifact_root: website/\nplanning_root: .spec/workspaces/website/\nphases:\n  - name: project-init\n    skill: manual\n    checkpoint: false\n    actor: system\n  - name: info-gathering\n    skill: manual\n    checkpoint: true\n    actor: user\n  - name: information-architecture\n    skill: arch-create-ia\n    checkpoint: true\nextension_points:\n  - after_phase: project-init\n    extension_ids:\n      - test-shift-ext\n---\n\n# Shift\n`, 'utf8');
  const extDir = path.join(tempRoot, '.claude', 'extensions', 'test-shift-ext');
  fs.mkdirSync(extDir, { recursive: true });
  fs.writeFileSync(path.join(extDir, 'extension.yaml'), `id: test-shift-ext\nversion: "1.0.0"\ndescription: shift fixture\nactivation_mode: insert-or-skip\nnesting: forbidden\nphases:\n  - name: inserted-phase\n    skill: manual\n    checkpoint: false\n    actor: system\ncontributions: []\n`, 'utf8');
  fs.writeFileSync(path.join(extDir, 'extension.md'), '# shift\n', 'utf8');
  resetWorkspaceCache();
  setPhase('ext-shift-test', 2, 'info-gathering', 'selected_extension_ids: [test-shift-ext]\n');
  expect(getCurrentPhaseActor()?.phase, 'resolved ext-shifted').toBe('info-gathering');
  expect(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/voice.md' }).allowed, 'ext-shifted Write allows').toBe(true);
  expect(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/voice.md' }).allowed, 'ext-shifted Edit allows').toBe(true);
});

test('AC7 symlink, relative, and lookalike business paths deny during info-gathering', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'info-gathering'), 'info-gathering');
  ensureBusinessFile('brand/voice.md', '# voice\n');
  ensureBusinessFile('from-client/secret.md', 'orig\n');
  const outsideAbs = path.join(tempRoot, 'outside.txt');
  fs.writeFileSync(outsideAbs, 'outside\n', 'utf8');
  const linkInside = path.join(businessRootDir(), 'brand', 'alias-inside.md');
  try { fs.unlinkSync(linkInside); } catch {}
  fs.symlinkSync(path.join(businessRootDir(), 'brand', 'voice.md'), linkInside, 'file');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/alias-inside.md' }), 'info-gathering', 'alias inside');
  const linkFc = path.join(businessRootDir(), 'brand', 'evil-fc.md');
  try { fs.unlinkSync(linkFc); } catch {}
  fs.symlinkSync(path.join(businessRootDir(), 'from-client', 'secret.md'), linkFc, 'file');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business/brand/evil-fc.md' }), 'info-gathering', 'alias into from-client');
  const linkOut = path.join(businessRootDir(), 'escape.md');
  try { fs.unlinkSync(linkOut); } catch {}
  fs.symlinkSync(outsideAbs, linkOut, 'file');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/escape.md' }), 'info-gathering', 'alias outside');
  const outsideLink = path.join(tempRoot, 'outside-link.md');
  try { fs.unlinkSync(outsideLink); } catch {}
  fs.symlinkSync(path.join(businessRootDir(), 'brand', 'voice.md'), outsideLink, 'file');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: outsideLink }), 'info-gathering', 'outside alias into root');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/brand/../from-client/secret.md' }), 'info-gathering', 'relative into from-client');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business/../business/brand/voice.md' }), 'info-gathering', 'relative dotdot');
  expectUserPhaseDeny(validateOrchestratorWork('Write', { file_path: '.spec/shared/business-x/evil.md' }), 'info-gathering', 'lookalike Write');
  expectUserPhaseDeny(validateOrchestratorWork('Edit', { file_path: '.spec/shared/business-x/evil.md' }), 'info-gathering', 'lookalike Edit');
});

test('non-business dotdot paths fall through to spec-path handling', () => {
  setPhase('local-business-website', blueprintPhaseIndex('local-business-website', 'information-architecture'), 'information-architecture');
  const result = validateOrchestratorWork('Write', { file_path: '.spec/design/../design/homepage/wireframe.md' });
  expect(result.allowed, 'business gate must not answer non-business paths').toBe(true);
});

test('still blocks deliverables path during user phase', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'info-gathering')}
phase: info-gathering
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/architecture/deliverables/ia/test.md' });
  expect(result.allowed, 'Should block deliverables').toBe(false);
});

test('still allows orchestrator paths during user phase', () => {
  writeWorkspaceState(`---
mode: blueprint
blueprint: local-business-website
current_phase_index: ${blueprintPhaseIndex('local-business-website', 'info-gathering')}
phase: info-gathering
---
`);
  const result = validateOrchestratorWork('Write', { file_path: '.spec/orchestrator/state.md' });
  expect(result.allowed, 'Should allow orchestrator paths').toBe(true);
});

afterAll(() => {
  cleanupFixture();
});

