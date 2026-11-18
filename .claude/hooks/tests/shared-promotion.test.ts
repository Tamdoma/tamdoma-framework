import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawnSync } from 'child_process';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resolveEffectiveOwnership } from '../infrastructure/shared-promotion';
import { setTestSpecRoot } from '../infrastructure/paths';
import { afterAll, beforeAll, describe, test, expect } from 'bun:test';

const project = createTempProjectRoot('shared-promotion-');

const REPO_ROOT = resolve(import.meta.dir, '../../..');
const SATELLITE_SITE_ROOT = 'seo/satellite-network/example-network/example-site';
const SATELLITE_WORKSPACE = '__satellite-token-test__';

function satelliteHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'satellite-token-output-contract',
    skill: 'design-create-design-system',
    mode: 'blueprint',
    blueprint: 'satellite-network',
    phase: 'per-site-design-system',
    inputs: { output_path: SATELLITE_SITE_ROOT },
    outputs: { deliverable_dir: `${SATELLITE_SITE_ROOT}/05-design-system` }
  };
}

// Route resolution needs a blueprint phase carrying route: satellite. The
// shipped satellite-network blueprint is intentionally unconverted, so the
// test stages a temp workspace package with an equivalent fixture blueprint.
cpSync(
  join(REPO_ROOT, '.claude', 'skills', 'design-create-design-system'),
  join(project.root, '.claude', 'skills', 'design-create-design-system'),
  { recursive: true }
);
const satellitePackageDir = join(project.root, '.claude', 'workspaces', SATELLITE_WORKSPACE);
mkdirSync(join(satellitePackageDir, 'blueprints'), { recursive: true });
writeFileSync(
  join(satellitePackageDir, 'manifest.yaml'),
  `name: ${SATELLITE_WORKSPACE}\nscope: named\ndefault_artifact_root: ${SATELLITE_WORKSPACE}/\ndefault_planning_root: .spec/workspaces/${SATELLITE_WORKSPACE}/\n`,
  'utf8'
);
writeFileSync(
  join(satellitePackageDir, 'blueprints', 'satellite-network.md'),
  [
    '---',
    'name: satellite-network',
    'version: "1.0.0"',
    'type: blueprint',
    `workspace_package: ${SATELLITE_WORKSPACE}`,
    'workspace_scope: named',
    `artifact_root: ${SATELLITE_WORKSPACE}/`,
    `planning_root: .spec/workspaces/${SATELLITE_WORKSPACE}/`,
    'phases:',
    '  - name: per-site-design-system',
    '    skill: design-create-design-system',
    '    checkpoint: false',
    '    route: satellite',
    '---',
    ''
  ].join('\n'),
  'utf8'
);
mkdirSync(join(project.root, '.spec', 'orchestrator'), { recursive: true });
writeFileSync(join(project.root, '.spec', 'orchestrator', 'state.md'), `---\nworkspace: ${SATELLITE_WORKSPACE}\n---\n`, 'utf8');
const satelliteStateDir = join(project.root, '.spec', 'workspaces', SATELLITE_WORKSPACE, 'orchestrator');
mkdirSync(satelliteStateDir, { recursive: true });
writeFileSync(
  join(satelliteStateDir, 'state.md'),
  '---\nmode: blueprint\nblueprint: satellite-network\nphase: per-site-design-system\n---\n',
  'utf8'
);

test('a satellite handoff selecting that subroutine resolves workspace ownership from the subroutine', () => {
  const resolved = resolveEffectiveOwnership(satelliteHandoff() as never);
  expect(resolved.ownership, 'satellite dispatch must be workspace-owned').toBe('workspace');
  expect(resolved.source, 'ownership must come from the subroutine, not the manifest').toBe('subroutine');
});

test('the same skill on the default route keeps shared ownership for the client-brand dispatch', () => {
  const clientHandoff = {
    $schema: 'handoff-v1',
    id: 'client-brand-dispatch',
    skill: 'design-create-design-system',
    mode: 'direct',
    route: 'default',
    inputs: { output_path: '.spec/workspaces/website/deliverables/design/systems/acme' },
    outputs: { deliverable_dir: '.spec/workspaces/website/deliverables/design/systems/acme' }
  };
  const resolved = resolveEffectiveOwnership(clientHandoff as never);
  expect(resolved.ownership, 'the client-brand dispatch must stay shared').toBe('shared');
  expect(resolved.source, 'shared ownership must come from the default route brand-tokens subroutine').toBe('subroutine');
});

describe('shared-promotion-automation', () => {
const sourceRepoRoot = process.cwd();
const tempRoot = project.root;

const modulePath = path.join(__dirname, '..', 'infrastructure', 'shared-promotion.ts');
const promotionModule = require(modulePath) as {
  prepareHandoffOwnershipForExecution: (inputPath: string, skillName?: string) => { handoff: any; fullPath: string } | null;
  resolveEffectiveOwnership: (handoff: any, skillName?: string) => { ownership: 'workspace' | 'shared'; source: 'subroutine' | 'subroutine-conflict' | 'skill' | 'skill-manifest' | 'default' };
  promoteSharedDeliverableForHandoff: (inputPath: string) => { attempted: boolean; promoted: boolean; alreadyPromoted: boolean; error?: string };
  sharedPromotionRecordState: (sharedRootPath: string) => { state: 'absent' | 'unreadable' | 'present'; record: { originalPath: string } | null };
};

function writeFile(relativePath: string, content: string): void {
  const fullPath = path.join(tempRoot, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}

function writeState(): void {
  writeFile('.spec/orchestrator/state.md', `---
workspace: website
---

# State
`);
  writeFile('.spec/workspaces/website/orchestrator/state.md', `---
mode: blueprint
blueprint: local-business-website
phase: brand-system
current_phase_index: 0
---

# Workspace State
`);
}

function copyRepoFile(relativePath: string): void {
  const sourcePath = path.join(sourceRepoRoot, relativePath);
  const destinationPath = path.join(tempRoot, relativePath);
  fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
  fs.writeFileSync(destinationPath, fs.readFileSync(sourcePath, 'utf8'), 'utf8');
}

function writeGitRepo(root: string = tempRoot): void {
  const opts = { cwd: root, stdio: 'ignore' as const, shell: false };
  spawnSync('git', ['init'], opts);
  spawnSync('git', ['config', 'user.email', 'codex@example.com'], opts);
  spawnSync('git', ['config', 'user.name', 'Codex'], opts);
}

function writeRealSkillAndSubroutine(): void {
  writeFile('.claude/workflow/orchestrator.md', '# orchestrator\n');
  copyRepoFile('.claude/skills/design-create-design-system/SKILL.md');
  copyRepoFile('.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md');
  writeFile('.claude/skills/design-create-design-system/subroutines/finalize/workspace-conflict-test.md', `---
name: finalize/workspace-conflict-test
parent_skill: design-create-design-system
description: Temporary test subroutine with workspace ownership.
outputs_written:
  - path: "[output_path]"
    description: Temporary conflicting ownership target
    ownership: workspace
---

# Temporary Test Subroutine
`);
  // Route resolution needs a blueprint phase carrying a route. The shipped
  // blueprint is intentionally unconverted, so stage a fixture package.
  writeFile('.claude/workspaces/website/manifest.yaml', `name: website\nscope: named\ndefault_artifact_root: website/\ndefault_planning_root: .spec/workspaces/website/\n`);
  writeFile('.claude/workspaces/website/blueprints/local-business-website.md', `---
name: local-business-website
version: "1.0.0"
type: blueprint
workspace_package: website
workspace_scope: named
artifact_root: website/
planning_root: .spec/workspaces/website/
phases:
  - name: brand-system
    skill: design-create-design-system
    checkpoint: false
    route: default
  - name: conflict-run
    skill: design-create-design-system
    checkpoint: false
    route: conflict
---

# Fixture Blueprint
`);
  // Extend the copied skill routes map with a conflict route for the
  // cross-entry ownership test.
  const skillPath = path.join(tempRoot, '.claude/skills/design-create-design-system/SKILL.md');
  const skillSource = fs.readFileSync(skillPath, 'utf8');
  fs.writeFileSync(skillPath, skillSource.replace(
    '  targeted:\n    - targeted/apply-change',
    '  targeted:\n    - targeted/apply-change\n  conflict:\n    - finalize/brand-tokens\n    - finalize/workspace-conflict-test'
  ), 'utf8');
  require('../infrastructure/skill-registry').invalidateCache();
}

function writeWorkspaceDefaultSkill(): void {
  writeFile('.claude/skills/test-workspace-default/SKILL.md', `---
name: test-workspace-default
description: Test skill without shared output scope.
argument-kind: handoff
workspace: test
---

# Workspace Default Test Skill
`);
}

function writeLocalDeliverable(): void {
  writeFile('.spec/workspaces/website/deliverables/design/brand-tokens/tokens.yaml', 'meta:\n  project: test\n');
  writeFile('.spec/workspaces/website/logs/design/design-create-design-system/2026-11-12-run.md', '# log\n');
}

function writeTrackedHandoff(relativePath: string, ownership?: string): void {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'design-create-design-system',
    mode: 'blueprint',
    blueprint: 'local-business-website',
    phase: 'brand-system',
    inputs: {
      output_path: '.spec/workspaces/website/deliverables/design/brand-tokens/'
    },
    outputs: {
      deliverable_dir: '.spec/workspaces/website/deliverables/design/brand-tokens/',
      log_path: '.spec/workspaces/website/logs/design/design-create-design-system/2026-11-12-run.md',
      ...(ownership === undefined ? {} : { ownership })
    },
    user_confirmation: { proceed: true }
  };
  writeFile(relativePath, `${JSON.stringify(handoff, null, 2)}\n`);
}

function writeDesignSkillHandoff(relativePath: string, deliverableName: string, ownership?: string): void {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'design-create-design-system',
    mode: 'direct',
    route: 'default',
    inputs: {
      output_path: `.spec/workspaces/website/deliverables/design/${deliverableName}/`
    },
    outputs: {
      deliverable_dir: `.spec/workspaces/website/deliverables/design/${deliverableName}/`,
      log_path: `.spec/workspaces/website/logs/design/design-create-design-system/2026-11-12-${deliverableName}.md`,
      ...(ownership === undefined ? {} : { ownership })
    },
    user_confirmation: { proceed: true }
  };
  writeFile(relativePath, `${JSON.stringify(handoff, null, 2)}\n`);
}

function writeWorkspaceDefaultHandoff(relativePath: string, deliverableName: string): void {
  const handoff = {
    $schema: 'handoff-v1',
    skill: 'test-workspace-default',
    mode: 'direct',
    route: 'default',
    inputs: {
      output_path: `.spec/workspaces/website/deliverables/design/${deliverableName}/`
    },
    outputs: {
      deliverable_dir: `.spec/workspaces/website/deliverables/design/${deliverableName}/`,
      log_path: `.spec/workspaces/website/logs/design/design-create-design-system/2026-11-12-${deliverableName}.md`
    },
    user_confirmation: { proceed: true }
  };
  writeFile(relativePath, `${JSON.stringify(handoff, null, 2)}\n`);
}

beforeAll(() => {
  writeGitRepo();
  writeState();
  writeRealSkillAndSubroutine();
  writeWorkspaceDefaultSkill();
  writeLocalDeliverable();
  writeTrackedHandoff('.spec/workspaces/website/orchestrator/handoffs/shared.json', 'workspace');
  spawnSync('git', ['add', '.'], { cwd: tempRoot, stdio: 'ignore', shell: false });
  spawnSync('git', ['commit', '-m', 'test fixtures'], { cwd: tempRoot, stdio: 'ignore', shell: false });
  require('../infrastructure/skill-registry').invalidateCache();
  require('../infrastructure/paths').resetWorkspaceCache();
  require('../infrastructure/phase-actor').invalidatePhaseSkillCache();
});

  test('subroutine ownership wins over explicit handoff and skill manifest output scope', () => {
    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'shared.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    expect(resolved.ownership, 'Resolved ownership').toBe('shared');
    expect(resolved.source, 'Ownership source').toBe('subroutine');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution('.spec/workspaces/website/orchestrator/handoffs/shared.json', 'design-create-design-system');
    expect(prepared, 'Expected prepared handoff').toBeTruthy();

    const persisted = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'shared.json'), 'utf8'));
    expect(persisted.outputs.ownership, 'Preparation resolves ownership without mutating the handoff file').toBe('workspace');
  });

  test('cross-entry ownership conflict is detected without writeback', () => {
    const handoffPath = '.spec/workspaces/website/orchestrator/handoffs/conflict.json';
    const handoff = {
      $schema: 'handoff-v1',
      skill: 'design-create-design-system',
      mode: 'blueprint',
      blueprint: 'local-business-website',
      phase: 'conflict-run',
      inputs: {
        output_path: '.spec/workspaces/website/deliverables/design/brand-tokens/'
      },
      outputs: {
        deliverable_dir: '.spec/workspaces/website/deliverables/design/brand-tokens/',
        log_path: '.spec/workspaces/website/logs/design/design-create-design-system/2026-11-12-run.md'
      },
      user_confirmation: { proceed: true }
    };
    writeFile(handoffPath, `${JSON.stringify(handoff, null, 2)}\n`);

    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    expect(resolved.source, 'Ownership source').toBe('subroutine-conflict');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution(handoffPath, 'design-create-design-system');
    expect(prepared, 'Expected prepared conflict handoff').toBeTruthy();

    const persisted = JSON.parse(fs.readFileSync(path.join(tempRoot, handoffPath), 'utf8'));
    expect(persisted.outputs.ownership, 'Conflict should not write partial ownership state').toBe(undefined);
  });

  test('promoteSharedDeliverableForHandoff moves canonical deliverable to shared and leaves markers', () => {
    const result = promotionModule.promoteSharedDeliverableForHandoff('.spec/workspaces/website/orchestrator/handoffs/shared.json');
    expect(result.promoted || result.alreadyPromoted, `Promotion should succeed: ${result.error || 'unknown error'}`).toBe(true);

    const sharedRoot = path.join(tempRoot, '.spec/shared/deliverables/design/brand-tokens');
    const localRoot = path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'design', 'brand-tokens');

    expect(fs.existsSync(path.join(sharedRoot, 'tokens.yaml')), 'Shared tokens.yaml should exist').toBe(true);
    expect(fs.existsSync(path.join(sharedRoot, 'promotion.yaml')), 'promotion.yaml should exist').toBe(true);
    expect(fs.existsSync(path.join(localRoot, 'promoted-to.txt')), 'promoted-to.txt should exist').toBe(true);
  });

  test('default route subroutine ownership resolves and auto-promotes', () => {
    writeFile('.spec/workspaces/website/deliverables/design/direct-brand-tokens/tokens.yaml', 'meta:\n  project: direct\n');
    writeDesignSkillHandoff('.spec/workspaces/website/orchestrator/handoffs/direct-shared.json', 'direct-brand-tokens');

    spawnSync('git', ['add', '.'], { cwd: tempRoot, stdio: 'ignore', shell: false });

    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'direct-shared.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    expect(resolved.ownership, 'Resolved ownership').toBe('shared');
    expect(resolved.source, 'Ownership source').toBe('subroutine');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution('.spec/workspaces/website/orchestrator/handoffs/direct-shared.json', 'design-create-design-system');
    expect(prepared, 'Expected prepared direct handoff').toBeTruthy();
    expect(prepared!.handoff.outputs.ownership, 'Preparation resolves ownership without mutating the handoff file').toBe(undefined);

    const result = promotionModule.promoteSharedDeliverableForHandoff('.spec/workspaces/website/orchestrator/handoffs/direct-shared.json');
    expect(result.promoted || result.alreadyPromoted, `Direct-mode promotion should succeed: ${result.error || 'unknown error'}`).toBe(true);
    expect(fs.existsSync(path.join(tempRoot, '.spec/shared/deliverables/design/direct-brand-tokens/tokens.yaml')), 'Shared direct-mode tokens.yaml should exist').toBe(true);
  });

  test('explicit handoff ownership is ignored in favor of route subroutine ownership', () => {
    writeDesignSkillHandoff('.spec/workspaces/website/orchestrator/handoffs/explicit-workspace.json', 'explicit-workspace-brand-tokens', 'workspace');

    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'explicit-workspace.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'design-create-design-system');
    expect(resolved.ownership, 'Resolved ownership').toBe('shared');
    expect(resolved.source, 'Ownership source').toBe('subroutine');
  });

  test('a retry over a cut-off promotion preserves existing consumers entries', () => {
    const localRoot = '.spec/workspaces/website/deliverables/design/consumed-tokens';
    const sharedRoot = '.spec/shared/deliverables/design/consumed-tokens';
    writeDesignSkillHandoff('.spec/workspaces/website/orchestrator/handoffs/consumed.json', 'consumed-tokens');

    // Cut-off state: the folder was renamed to the shared root carrying its
    // record (with consumers), and the local root holds only a partial marker.
    writeFile(`${sharedRoot}/tokens.yaml`, 'meta:\n  project: consumed\n');
    writeFile(`${sharedRoot}/promotion.yaml`, [
      'promoted_from: website',
      'promoted_at: 2026-01-01T00:00:00.000Z',
      'promoted_by: shared-promotion-automation',
      'artifact_kind: directory',
      `original_path: ${localRoot}/`,
      'consumers:',
      '  - workspace: shop',
      '    consumed_at: 2026-01-02T00:00:00.000Z',
      ''
    ].join('\n'));
    fs.mkdirSync(path.join(tempRoot, localRoot), { recursive: true });
    writeFile(`${localRoot}/promoted-to.txt`, 'promoted-to:\n');

    const before = fs.readFileSync(path.join(tempRoot, sharedRoot, 'promotion.yaml'), 'utf8');
    const result = promotionModule.promoteSharedDeliverableForHandoff('.spec/workspaces/website/orchestrator/handoffs/consumed.json');
    expect(result.alreadyPromoted, `Record-matching cut-off state should repair and accept: ${result.error || 'no error'}`).toBe(true);
    const after = fs.readFileSync(path.join(tempRoot, sharedRoot, 'promotion.yaml'), 'utf8');
    expect(after, 'promotion.yaml must not be rewritten on repair').toBe(before);
    expect(after, 'consumers entries survive').toContain('workspace: shop');
    expect(fs.readFileSync(path.join(tempRoot, localRoot, 'promoted-to.txt'), 'utf8'), 'marker repaired')
      .toContain(`promoted-to: ${sharedRoot}/`);
  });

  test('sharedPromotionRecordState distinguishes an absent record file from an unreadable one and a readable one', () => {
    const probeRoot = path.join(tempRoot, '.spec/shared/deliverables/design/state-probe');
    fs.mkdirSync(probeRoot, { recursive: true });

    expect(promotionModule.sharedPromotionRecordState(probeRoot).state, 'no promotion.yaml at all reads absent').toBe('absent');

    writeFile('.spec/shared/deliverables/design/state-probe/promotion.yaml', '\ta: 1\n');
    expect(promotionModule.sharedPromotionRecordState(probeRoot).state, 'a record file that does not parse reads unreadable').toBe('unreadable');

    writeFile('.spec/shared/deliverables/design/state-probe/promotion.yaml', '- just\n- a\n- list\n');
    expect(promotionModule.sharedPromotionRecordState(probeRoot).state, 'a record that is not a mapping reads unreadable').toBe('unreadable');

    writeFile('.spec/shared/deliverables/design/state-probe/promotion.yaml', [
      'promoted_from: website',
      'promoted_at: 2026-01-01T00:00:00.000Z',
      'promoted_by: shared-promotion-automation',
      'artifact_kind: directory',
      'original_path: .spec/workspaces/website/deliverables/design/state-probe/',
      'consumers: []',
      ''
    ].join('\n'));
    const present = promotionModule.sharedPromotionRecordState(probeRoot);
    expect(present.state, 'a readable record reads present').toBe('present');
    expect(present.record?.originalPath).toBe('.spec/workspaces/website/deliverables/design/state-probe/');
  });

  test('a shared-owned handoff whose outputs derive no shared root refuses without naming a recovery command', () => {
    const handoffPath = '.spec/workspaces/website/orchestrator/handoffs/no-shared-root.json';
    writeFile(handoffPath, `${JSON.stringify({
      $schema: 'handoff-v1',
      skill: 'design-create-design-system',
      mode: 'direct',
      route: 'default',
      inputs: { output_path: 'elsewhere/outside/' },
      outputs: {
        deliverable_dir: 'elsewhere/outside/',
        log_path: '.spec/workspaces/website/logs/design/design-create-design-system/2026-11-12-outside.md'
      },
      user_confirmation: { proceed: true }
    }, null, 2)}\n`);

    const result = promotionModule.promoteSharedDeliverableForHandoff(handoffPath);
    expect(result.attempted, 'promotion attempted').toBe(true);
    expect(result.promoted, 'promotion refused').toBe(false);
    expect(result.error, 'non-canonical refusal names no recovery command').not.toContain('archive-unrecorded-shared-root');
  });

  test('workspace-owned outputs remain local when no output scope is declared', () => {
    writeFile('.spec/workspaces/website/deliverables/design/workspace-brand-tokens/tokens.yaml', 'meta:\n  project: workspace\n');
    writeWorkspaceDefaultHandoff('.spec/workspaces/website/orchestrator/handoffs/workspace-default.json', 'workspace-brand-tokens');

    const handoff = JSON.parse(fs.readFileSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'orchestrator', 'handoffs', 'workspace-default.json'), 'utf8'));
    const resolved = promotionModule.resolveEffectiveOwnership(handoff, 'test-workspace-default');
    expect(resolved.ownership, 'Resolved ownership').toBe('workspace');
    expect(resolved.source, 'Ownership source').toBe('default');

    const prepared = promotionModule.prepareHandoffOwnershipForExecution('.spec/workspaces/website/orchestrator/handoffs/workspace-default.json', 'test-workspace-default');
    expect(prepared, 'Expected prepared workspace handoff').toBeTruthy();
    expect(prepared!.handoff.outputs.ownership, 'Preparation resolves ownership without mutating the handoff file').toBe(undefined);

    const result = promotionModule.promoteSharedDeliverableForHandoff('.spec/workspaces/website/orchestrator/handoffs/workspace-default.json');
    expect(result.attempted, 'Workspace-owned outputs should not attempt promotion').toBe(false);
    expect(fs.existsSync(path.join(tempRoot, '.spec', 'workspaces', 'website', 'deliverables', 'design', 'workspace-brand-tokens', 'tokens.yaml')), 'Workspace-local deliverable should remain in place').toBe(true);
  });
});

afterAll(() => {
  project.cleanup();
});
