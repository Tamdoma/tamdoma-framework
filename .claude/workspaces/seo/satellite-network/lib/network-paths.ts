import { join } from 'node:path';
import { resolveInRepo, rootSpecDir } from '../../../../hooks/infrastructure/paths';

export function networkControlRootIn(specRoot: string, networkId: string): string {
  return join(specRoot, 'workspaces', 'seo', 'satellite-network', networkId);
}

export function networkControlRoot(networkId: string): string {
  return networkControlRootIn(rootSpecDir(), networkId);
}

export function networkArtifactRoot(networkId: string): string {
  return resolveInRepo('seo', 'satellite-network', networkId);
}

export function networkLedgerPath(networkId: string): string {
  return join(networkControlRoot(networkId), 'ledger.json');
}

export function networkConfigPath(networkId: string): string {
  return join(networkControlRoot(networkId), 'satellite-network-config.json');
}

export function networkProposalPath(networkId: string): string {
  return join(networkControlRoot(networkId), 'drip-proposal.json');
}

export function networkDeployReadinessPath(networkId: string): string {
  return join(networkArtifactRoot(networkId), '09-network', 'network-deploy-readiness.json');
}

export function siteArtifactRoot(networkId: string, siteId: string): string {
  return join(networkArtifactRoot(networkId), siteId);
}

// The one rendered-review envelope path: every writer removes and writes and
// every reader reads <networkRoot>/08-review/repairs.json through this.
export function reviewEnvelopePath(networkRoot: string): string {
  return join(networkRoot, '08-review', 'repairs.json');
}

