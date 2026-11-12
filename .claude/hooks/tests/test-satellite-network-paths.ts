#!/usr/bin/env bun

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { createTempProjectRoot } from './harness/temp-project-root';
import { satelliteConfigFixture } from './harness/satellite-config-fixture';
import { networkArtifactRoot, networkConfigPath, networkControlRoot, networkLedgerPath, networkProposalPath, siteArtifactRoot } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { gatherNetworkState } from '../../skills/cast-satellite-status-report/scripts/gather-network-state';
import { sha256, stableJsonForHash } from '../infrastructure/hash-canonical';

const assert = (condition: boolean, message: string): void => {
  if (!condition) throw new Error(message);
};

const writeJson = (path: string, value: object): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
};

// --root <dir>: scenario scratch lives under <dir> instead of a random subdir
// of the temp project root. The chain test pre-seeds broken inputs there.
function rootArg(argv: string[]): string | null {
  const index = argv.indexOf('--root');
  return index !== -1 ? (argv[index + 1] ?? null) : null;
}

const project = createTempProjectRoot('satellite-network-paths-');
const networkId = 'paths-fixture-network-2026-q2';
const scenarioRoot = rootArg(process.argv.slice(2)) ?? project.root;

const scenarioWrapperOutputPath = (): void => {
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
};

const scenarioGatherDerivedRoot = (): void => {
  const gatherNetworkRoot = join(scenarioRoot, 'network');
  const bogusGatherRoot = join(scenarioRoot, 'bogus-gather-site-root');
  writeJson(join(gatherNetworkRoot, 'network-config.json'), {
    client: { industry: 'hvac' },
    geography: { city: 'Phoenix', region: 'AZ' },
    package: { size: 10, tier: 'standard' },
    cross_link_mode: 'strict',
    sites: []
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
};

// D8 canonical layout: config, ledger and the recorded proposal live in the
// control root under the temp project's .spec; site artifacts and the ledger's
// artifact_root field are ignored by the engine, which derives site roots.
const scenarioDripDerivedRoot = (): void => {
  const bogusDripRoot = join(scenarioRoot, 'bogus-drip-site-root');
  const config = {
    network_id: networkId,
    drip_cadence: {
      quarter_length_days: 90,
      new_article_count_per_quarter: [4, 8],
      refresh_cap_per_page_days: 30,
      internal_link_count_per_quarter: [10, 30],
      internal_link_recency_window_days: 180,
      outbound_authority_count_per_quarter: [4, 10],
      dilutor_refresh_quarter_days: 90,
      banned_outbound_domains: ['banned.example']
    }
  };
  writeJson(networkConfigPath(networkId), config);
  writeJson(networkLedgerPath(networkId), {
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
  writeJson(join(networkArtifactRoot(networkId), '00-network', 'citations.json'), {
    _schema_version: '1.0.0',
    citations: [{ url: 'https://energy.gov/example', title: 'Home energy guidance', source_url: 'https://energy.gov/example' }]
  });
  writeJson(join(siteArtifactRoot(networkId, 'site-1'), '01-persona', 'persona.json'), {
    _schema_version: '1.0.0',
    persona_id: 'site-1-persona',
    business_name: 'Fixture site-1',
    voice: 'fixture'
  });
  writeJson(join(siteArtifactRoot(networkId, 'site-1'), '03-ia', 'sitemap.json'), {
    site_id: 'site-1',
    site_type: 'partner_business',
    pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', display_title: 'Site One Home' },
      { url_path: '/about/', slug: 'about', page_kind: 'about', display_title: 'About Site One' }
    ]
  });
  writeJson(networkProposalPath(networkId), {
    _schema_version: '1.0.0',
    network_id: networkId,
    generated_at: '2026-05-20T00:00:00Z',
    producer: { skill: 'write-satellite-publish-cadence', skill_version: '0.1.0', model_used: 'test' },
    input_binding: {
      config_hash: sha256(stableJsonForHash(config as never)),
      ledger_updated_at: '2026-05-10T00:00:00Z'
    },
    sites: [{
      site_id: 'site-1',
      output_mode: 'typed_empty',
      persona_id: 'site-1-persona',
      persona_schema_version: '1.0.0',
      halt_evidence: 'halted/active',
      new_articles: [],
      refresh_without_rewrite: [],
      internal_links: [],
      outbound_authority_links: [],
      dilutor_refreshes: []
    }]
  });

  const dripResult = spawnSync(process.execPath, [
    '.claude/skills/write-satellite-publish-cadence/scripts/run-drip-cadence.ts',
    '--network-id',
    networkId
  ], { encoding: 'utf8', env: { ...process.env, DRIP_CADENCE_FIXTURE_NOW: '2026-05-20T00:00:00.000Z' } });
  assert(dripResult.status === 0, `drip engine failed: ${dripResult.stdout}${dripResult.stderr}`);
  assert(existsSync(join(networkControlRoot(networkId), 'drip-cadence.log.jsonl')), 'drip engine must append its audit log under the derived control root');
  assert(!existsSync(join(siteArtifactRoot(networkId, 'site-1'), '09-maintenance')), 'drip engine must not write per-site maintenance artifacts');
  assert(!existsSync(bogusDripRoot), 'bogus drip ledger artifact_root must stay untouched');
};

const scenarios: ReadonlyArray<readonly [string, () => void]> = [
  ['wrapper-output-path', scenarioWrapperOutputPath],
  ['gather-derived-root', scenarioGatherDerivedRoot],
  ['drip-derived-root', scenarioDripDerivedRoot]
];

try {
  const failures: Array<{ name: string; error: string }> = [];
  for (const [name, run] of scenarios) {
    try {
      run();
    } catch (error) {
      failures.push({ name, error: String(error) });
    }
  }

  if (failures.length === 0) {
    console.log('satellite network paths: ok');
  } else {
    for (const { name, error } of failures) {
      console.error(`FAIL ${name}: ${error}`);
    }
    console.error(`satellite network paths: ${failures.length} of ${scenarios.length} scenarios failed`);
    process.exitCode = 1;
  }
} finally {
  project.cleanup();
}
