
import { join } from 'node:path';
import {
  forceResetLockPath,
  networkArtifactRoot,
  networkConfigPath,
  networkControlRoot,
  networkDeployReadinessPath,
  networkLedgerPath,
  siteArtifactRoot
} from '../../workspaces/seo/satellite-network/lib/network-paths';
import { createTempProjectRoot } from './harness/temp-project-root';
import { afterAll, test, expect } from 'bun:test';

const project = createTempProjectRoot('satellite-network-paths-');
const networkId = 'path-fixture-2026-q2';
const siteId = 'site-1';
const controlRoot = join(project.root, '.spec', 'workspaces', 'seo', 'satellite-network', networkId);
const artifactRoot = join(project.root, 'seo', 'satellite-network', networkId);
const resolvedPaths = [
  networkControlRoot(networkId),
  networkArtifactRoot(networkId),
  networkLedgerPath(networkId),
  networkConfigPath(networkId),
  networkDeployReadinessPath(networkId),
  siteArtifactRoot(networkId, siteId),
  forceResetLockPath(networkId)
];

test('satellite network paths follow the declared two-root layout', () => {
  expect(networkControlRoot(networkId) === controlRoot, 'control root should use the root spec workspace path').toBe(true);
  expect(networkArtifactRoot(networkId) === artifactRoot, 'artifact root should use the project-root SEO path').toBe(true);
  expect(networkArtifactRoot(networkId).startsWith(project.root), 'artifact root should remain inside the temporary project').toBe(true);
  expect(networkLedgerPath(networkId) === join(controlRoot, 'ledger.json'), 'ledger should use the control root').toBe(true);
  expect(networkConfigPath(networkId) === join(controlRoot, 'satellite-network-config.json'), 'config should use the control root').toBe(true);
  expect(networkDeployReadinessPath(networkId) === join(artifactRoot, '09-network', 'network-deploy-readiness.json'), 'network readiness should use the artifact root').toBe(true);
  expect(siteArtifactRoot(networkId, siteId) === join(artifactRoot, siteId), 'site artifacts should use the artifact root').toBe(true);
  expect(forceResetLockPath(networkId) === join(controlRoot, '.force-reset.lock'), 'force-reset lock should use the control root').toBe(true);
  expect(join(controlRoot, 'deliverables').split(/[\\/]/).includes('deliverables'), 'segment check should detect deliverables on this platform').toBe(true);
  expect(resolvedPaths.every((path) => !path.split(/[\\/]/).includes('deliverables')), 'resolved paths should not contain a deliverables segment').toBe(true);
});

afterAll(() => {
  project.cleanup();
});
