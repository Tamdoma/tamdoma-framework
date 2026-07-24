#!/usr/bin/env bun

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
import { assert } from './harness/asserts';
import { createTempProjectRoot } from './harness/temp-project-root';
import { finish, test } from './harness/test-harness';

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
  assert(networkControlRoot(networkId) === controlRoot, 'control root should use the root spec workspace path');
  assert(networkArtifactRoot(networkId) === artifactRoot, 'artifact root should use the project-root SEO path');
  assert(networkArtifactRoot(networkId).startsWith(project.root), 'artifact root should remain inside the temporary project');
  assert(networkLedgerPath(networkId) === join(controlRoot, 'ledger.json'), 'ledger should use the control root');
  assert(networkConfigPath(networkId) === join(controlRoot, 'satellite-network-config.json'), 'config should use the control root');
  assert(networkDeployReadinessPath(networkId) === join(artifactRoot, '09-network', 'network-deploy-readiness.json'), 'network readiness should use the artifact root');
  assert(siteArtifactRoot(networkId, siteId) === join(artifactRoot, siteId), 'site artifacts should use the artifact root');
  assert(forceResetLockPath(networkId) === join(controlRoot, '.force-reset.lock'), 'force-reset lock should use the control root');
  assert(join(controlRoot, 'deliverables').split(/[\\/]/).includes('deliverables'), 'segment check should detect deliverables on this platform');
  assert(resolvedPaths.every((path) => !path.split(/[\\/]/).includes('deliverables')), 'resolved paths should not contain a deliverables segment');
});

project.cleanup();
finish();
