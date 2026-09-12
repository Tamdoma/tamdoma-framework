import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { resolveEffectiveOwnership } from '../infrastructure/shared-promotion';
import { afterAll, test, expect } from 'bun:test';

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
    inputs: { output_path: '.spec/workspaces/website/deliverables/design/systems/acme' },
    outputs: { deliverable_dir: '.spec/workspaces/website/deliverables/design/systems/acme' }
  };
  const resolved = resolveEffectiveOwnership(clientHandoff as never);
  expect(resolved.ownership, 'the client-brand dispatch must stay shared').toBe('shared');
  expect(resolved.source, 'shared ownership must come from the default route brand-tokens subroutine').toBe('subroutine');
});

afterAll(() => {
  project.cleanup();
});
