#!/usr/bin/env bun

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';
import { networkConfigPath, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { gatherNetworkState } from '../../skills/cast-satellite-status-report/scripts/gather-network-state';

const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(message);
};

const writeJson = (path: string, value: object): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

const project = createTempProjectRoot('satellite-network-paths-');
const networkId = 'paths-fixture-network-2026-q2';

try {
  writeJson(networkConfigPath(networkId), satelliteConfigFixture({
    network_id: networkId,
    audit_evidence_ttl_days: 30,
    sites: [{
      site_id: 'site-1',
      site_type: 'info_or_blog',
      working_title: 'Phoenix Fixture Guide',
      persona_angle: 'Fixture publisher',
      target_city: 'Phoenix, AZ',
      target_keywords: ['phoenix fixture'],
      domain: { mode: 'new', preferred_name: 'phoenix-fixture.example' }
    }]
  }));

  const wrapperResult = spawnSync(process.execPath, [
    '.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts',
    'image-bootstrap-handoff-inputs',
    networkId,
    'site-1'
  ], { encoding: 'utf8', env: { ...process.env } });
  assert(wrapperResult.status === 0, `wrapper CLI failed: ${wrapperResult.stderr}`);
  const wrapperInputs = JSON.parse(wrapperResult.stdout) as { output_path: string };
  assert(wrapperInputs.output_path === siteArtifactRoot(networkId, 'site-1'), 'wrapper output_path must be the derived site artifact root');

  const gatherNetworkRoot = join(project.root, 'network');
  const bogusGatherRoot = join(project.root, 'bogus-gather-site-root');
  writeJson(join(gatherNetworkRoot, 'network-config.json'), {
    client: { industry: 'hvac' },
    geography: { city: 'Phoenix', region: 'AZ' },
    package: { size: 10, tier: 'standard' },
    cross_link_mode: 'strict'
  });
  writeJson(join(gatherNetworkRoot, 'ledger.json'), {
    network_id: networkId,
    current_state: 'building',
    sites: [{
      site_id: 'site-1',
      site_type: 'partner_business',
      current_state: 'building',
      artifact_root: bogusGatherRoot,
      domain: null
    }],
    phase_log: []
  });
  writeJson(join(siteArtifactRoot(networkId, 'site-1'), '01-persona', 'persona.json'), {
    _schema_version: '1.0.0',
    persona_id: 'site-1-persona',
    business_name: 'Derived Root Co',
    tone: 'practical',
    biography: 'A fixture persona read only from the derived root.',
    voice: 'practical'
  });

  const state = gatherNetworkState({
    $schema: 'handoff-v1',
    inputs: {
      network_id: networkId,
      network_root: gatherNetworkRoot,
      frozen_time_iso: '2026-05-20T00:00:00.000Z'
    },
    outputs: {}
  });
  assert(state.sites[0].business_name === 'Derived Root Co', 'gather must read persona from the derived site root');
  assert(state.sites[0].artifact_root === siteArtifactRoot(networkId, 'site-1'), 'gather must emit the derived site root');
  assert(state.partial_render.sites.length === 0, 'gather must not partial-render when the derived root holds the persona');
  assert(!existsSync(bogusGatherRoot), 'bogus ledger artifact_root must stay untouched');

  const dripNetworkRoot = join(project.root, 'drip-network');
  const bogusDripRoot = join(project.root, 'bogus-drip-site-root');
  writeJson(join(dripNetworkRoot, 'network-config.json'), {
    network_id: networkId,
    drip_cadence: {
      quarter_length_days: 90,
      new_article_count_per_quarter: [4, 8],
      refresh_cap_per_page_days: 30,
      internal_link_count_per_quarter: [10, 30],
      internal_link_recency_window_days: 180,
      outbound_authority_count_per_quarter: [4, 10],
      dilutor_refresh_quarter_days: 90,
      page_inventory_freshness_threshold_days: 30,
      approved_authority_pool_path: join(dripNetworkRoot, 'approved-authority-pool.json'),
      approved_dilutor_pool_path: join(dripNetworkRoot, 'approved-dilutor-pool.json'),
      banned_outbound_domains_path: join(dripNetworkRoot, 'banned-outbound-domains.json'),
      site_domain_list_path: join(dripNetworkRoot, 'site-domains.json'),
      page_inventory_path_pattern: join(project.root, 'seo', 'satellite-network', networkId, '<site_id>', '09-maintenance', 'page-inventory.json')
    }
  });
  writeJson(join(dripNetworkRoot, 'ledger.json'), {
    _schema_version: '0.3.0',
    network_id: networkId,
    current_state: 'live',
    updated_at: '2026-05-10T00:00:00Z',
    sites: [{
      site_id: 'site-1',
      site_type: 'partner_business',
      current_state: 'halted',
      artifact_root: bogusDripRoot,
      domain: null,
      drip_state: 'active',
      drip_last_run_ts: '2026-05-01T00:00:00Z',
      last_updated_at: '2026-05-10T00:00:00Z'
    }],
    phase_log: []
  });
  writeJson(join(dripNetworkRoot, 'approved-authority-pool.json'), {
    network_id: networkId,
    last_curated_at: '2026-05-10T00:00:00Z',
    banned_domains: [],
    site_domains: [],
    entries: []
  });
  writeJson(join(dripNetworkRoot, 'approved-dilutor-pool.json'), {
    network_id: networkId,
    last_curated_at: '2026-05-10T00:00:00Z',
    candidates: []
  });
  writeJson(join(dripNetworkRoot, 'banned-outbound-domains.json'), {
    domains: ['banned.example']
  });
  writeJson(join(dripNetworkRoot, 'site-domains.json'), {
    domains: [{ site_id: 'site-1', domain: 'site-1.example' }]
  });
  writeJson(join(siteArtifactRoot(networkId, 'site-1'), '09-maintenance', 'page-inventory.json'), {
    _schema_version: '1.0.0',
    network_id: networkId,
    site_id: 'site-1',
    last_synced_at: '2026-05-10T00:00:00Z',
    pages: []
  });

  const dripResult = spawnSync(process.execPath, [
    '.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts',
    '--network-root',
    dripNetworkRoot
  ], { encoding: 'utf8', env: { ...process.env, DRIP_CADENCE_FIXTURE_NOW: '2026-05-20T00:00:00.000Z' } });
  assert(dripResult.status === 0, `drip engine failed: ${dripResult.stdout}${dripResult.stderr}`);
  assert(existsSync(join(siteArtifactRoot(networkId, 'site-1'), '09-maintenance', 'drip-suggestions.json')), 'drip engine must write drip-suggestions.json under the derived site root');
  assert(!existsSync(bogusDripRoot), 'bogus drip ledger artifact_root must stay untouched');

  console.log('satellite network paths: ok');
} finally {
  project.cleanup();
}
