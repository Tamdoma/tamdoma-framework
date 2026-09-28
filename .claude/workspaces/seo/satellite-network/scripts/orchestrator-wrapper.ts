import { join } from 'node:path';
import { repoRoot } from '../../../../hooks/infrastructure/paths';
import { readSatelliteConfig, type SatelliteNetworkConfig } from './satellite-ledger';
import { networkArtifactRoot, siteArtifactRoot } from '../lib/network-paths';
import { skillPoolPaths, type PoolPaths } from '../lib/pool-paths';

export interface ImageBootstrapHandoffInputs {
  persona_path: string;
  page_schema_path: string;
  design_tokens_path: string;
  geography: string;
  output_path: string;
}

export interface ContentWeaveHandoffInputs {
  banned_token_path: string;
  universal_voice_bans_path: string;
  providers_path: string;
}

export interface IaHandoffInputs {
  site_type: string;
  niche: string;
  geography: { city: string; region: string; country: string };
  seed: string;
  persona_path: string;
  providers_path: string;
  pool_paths: PoolPaths;
}

export function buildImageBootstrapHandoffInputs(
  config: SatelliteNetworkConfig,
  siteId: string,
  siteRoot: string,
): ImageBootstrapHandoffInputs {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  return {
    persona_path: join(siteRoot, '01-persona', 'persona.json'),
    page_schema_path: join(siteRoot, '02-schema', 'schema.json'),
    design_tokens_path: join(siteRoot, '05-design-system', 'tokens.yaml'),
    geography: site.target_city,
    output_path: siteRoot
  };
}

export async function resolveImageBootstrapHandoffInputs(
  networkId: string,
  siteId: string,
  siteRoot: string,
): Promise<ImageBootstrapHandoffInputs> {
  return buildImageBootstrapHandoffInputs(await readSatelliteConfig(networkId), siteId, siteRoot);
}

export function buildContentWeaveHandoffInputs(networkId: string, siteId: string, siteRoot: string): ContentWeaveHandoffInputs {
  return {
    banned_token_path: join(repoRoot(), '.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json'),
    universal_voice_bans_path: join(repoRoot(), '.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json'),
    providers_path: join(networkArtifactRoot(networkId), "00-network/providers.json")
  };
}

export async function resolveContentWeaveHandoffInputs(
  networkId: string,
  siteId: string,
  siteRoot: string,
): Promise<ContentWeaveHandoffInputs> {
  return buildContentWeaveHandoffInputs(networkId, siteId, siteRoot);
}

export function buildIaHandoffInputs(
  config: SatelliteNetworkConfig,
  siteId: string,
  siteRoot: string,
  networkId: string,
): IaHandoffInputs {
  const site = config.sites.find((entry) => entry.site_id === siteId);
  if (!site) throw new Error(`HALT: SATELLITE_SITE_NOT_FOUND: [${siteId}]`);
  return {
    site_type: site.site_type,
    niche: config.client.industry.toLowerCase(),
    geography: {
      city: site.target_city,
      region: config.geography.region,
      country: config.geography.country
    },
    seed: config.picker_seed ?? config.network_id,
    persona_path: join(siteRoot, '01-persona', 'persona.json'),
    providers_path: join(networkArtifactRoot(networkId), '00-network', 'providers.json'),
    pool_paths: skillPoolPaths(config.client.industry.toLowerCase(), {
      city: site.target_city,
      region: config.geography.region,
      country: config.geography.country
    })
  };
}

export async function resolveIaHandoffInputs(
  networkId: string,
  siteId: string,
  siteRoot: string,
): Promise<IaHandoffInputs> {
  return buildIaHandoffInputs(await readSatelliteConfig(networkId), siteId, siteRoot, networkId);
}

const handoffInputResolvers: Record<string, (networkId: string, siteId: string, siteRoot: string) => Promise<unknown>> = {
  'image-bootstrap-handoff-inputs': resolveImageBootstrapHandoffInputs,
  'content-weave-handoff-inputs': resolveContentWeaveHandoffInputs,
  'ia-handoff-inputs': resolveIaHandoffInputs
};

async function main(): Promise<void> {
  const [command, networkId, siteId] = process.argv.slice(2);
  const resolver = handoffInputResolvers[command];
  if (!resolver || !networkId || !siteId) {
    throw new Error('Usage: orchestrator-wrapper.ts <image-bootstrap-handoff-inputs|content-weave-handoff-inputs|ia-handoff-inputs> <network-id> <site-id>');
  }
  process.stdout.write(`${JSON.stringify(await resolver(networkId, siteId, siteArtifactRoot(networkId, siteId)))}\n`);
}

if (require.main === module) {
  void main();
}
