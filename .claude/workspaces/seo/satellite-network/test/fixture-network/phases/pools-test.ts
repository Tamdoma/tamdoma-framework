// Frozen-pool assertions (plan C3, C4, C5, C8; brief-4 revision of criterion 5).
//  C5: frozen pools pass the live smell gate; one real pool-smell.ts CLI run
//      per distinct site geo (city|region|country dedup) over artifact pools
//      plus 00-network/providers.json, failing on nonzero exit or any
//      POOL_SMELL_FAILED line.
//  C4: every drawn persona business_name token that a template draws from the topic
//      slot comes from the frozen network name-topics, never from the skill
//      hvac/archetype topic vocabulary. partner_business templates have no
//      {topic} slot, so the frozen-word presence check skips partner sites;
//      every name is still checked against the forbidden topic-word set.
//  C3: a one-byte change to a frozen pool file changes that file sha256.
//  C8: hvac plus phoenix-az skill data still resolve through skillPoolPaths;
//      the runner's network pools resolve under <artifactRoot>/00-network/pools.
//
// Usage: bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/pools-test.ts

import { copyFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { networkPoolPaths, skillPoolPaths, type PoolPaths } from '../../../lib/pool-paths';
import {
  configSites,
  fail,
  freshCtx,
  readJson,
  runSteps,
  siteRoot,
  stepsThrough,
  FIXTURE_ROOT,
  REPO,
  type Ctx,
  type FixtureSite
} from './phase-lib';

type HashModule = typeof import('../../../../../hooks/infrastructure/hash-canonical');

const tokensOf = (value: string): Set<string> =>
  new Set(value.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length > 0));

const topicWords = (topics: string[]): Set<string> =>
  new Set(topics.flatMap((topic) => [...tokensOf(topic)]));

// Forbidden = every word in the skill name-pool topics arrays minus the frozen
// network topics. Live read: the pool files plus the frozen file, nothing baked.
const forbiddenWords = (namePoolDir: string, frozenTopics: Set<string>): Set<string> => {
  const forbidden = new Set<string>();
  for (const file of readdirSync(namePoolDir).filter((name) => name.endsWith('.json'))) {
    const pool = readJson<{ topics: string[] }>(join(namePoolDir, file));
    for (const word of topicWords(pool.topics)) {
      if (!frozenTopics.has(word)) forbidden.add(word);
    }
  }
  return forbidden;
};

const assertNameTopics = (ctx: Ctx, sites: FixtureSite[]): number => {
  const runnerPaths = networkPoolPaths(ctx.artifactRoot, { city: 'Tucson', region: 'AZ', country: 'US' });
  const nameTopicsPath = runnerPaths.name_topics.kind === 'network' ? runnerPaths.name_topics.name_topics_path : '';
  if (nameTopicsPath.length === 0 || !existsSync(nameTopicsPath)) {
    fail('POOLS_C8', 'runner name_topics does not resolve to a network file');
  }
  const frozen = topicWords(readJson<{ topics: string[] }>(nameTopicsPath).topics);
  const forbidden = forbiddenWords(runnerPaths.name_pool_dir, frozen);
  // working-title-name D11: a site named after its working_title drew no
  // name, so only drawn names carry pool vocabulary to check.
  const titles = new Map(readJson<{ sites: Array<{ site_id: string; working_title: string }> }>(join(FIXTURE_ROOT, 'control', 'satellite-network-config.json')).sites.map((site) => [site.site_id, site.working_title]));
  let namesWithTopic = 0;
  for (const site of sites) {
    const persona = readJson<{ business_name: string }>(join(siteRoot(ctx, site.site_id), '01-persona', 'persona.json'));
    if (persona.business_name === titles.get(site.site_id)) continue;
    const tokens = tokensOf(persona.business_name);
    const hits = [...tokens].filter((word) => forbidden.has(word));
    if (hits.length > 0) {
      fail('POOLS_C4', site.site_id + ' business_name ' + JSON.stringify(persona.business_name) + ' carries skill topic words: ' + hits.join(', '));
    }
    // partner_business name templates have no {topic} slot; the frozen-topic
    // presence check applies only to sites whose templates draw one.
    if (site.site_type !== 'partner_business') {
      if (![...tokens].some((word) => frozen.has(word))) {
        fail('POOLS_C4', site.site_id + ' business_name ' + JSON.stringify(persona.business_name) + ' has no frozen name-topics word');
      }
      namesWithTopic += 1;
    }
  }
  return namesWithTopic;
};

const assertHashSensitivity = (ctx: Ctx, hash: HashModule): void => {
  const source = join(ctx.artifactRoot, '00-network', 'pools', 'name-topics.json');
  const dir = mkdtempSync(join(tmpdir(), 'pools-test-'));
  try {
    const copy = join(dir, 'name-topics.json');
    copyFileSync(source, copy);
    const before = hash.sha256(readFileSync(copy));
    const bytes = readFileSync(copy);
    const index = bytes.indexOf(0x22);
    if (index < 0) fail('POOLS_C3', 'name-topics.json has no byte to flip');
    bytes[index] = bytes[index] === 0x30 ? 0x31 : 0x30;
    writeFileSync(copy, bytes);
    const after = hash.sha256(readFileSync(copy));
    if (before === after) fail('POOLS_C3', 'one-byte change left sha256 unchanged: ' + before);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};

const assertPaths = (ctx: Ctx): number => {
  const geo = { city: 'Phoenix', region: 'AZ', country: 'US' };
  const skill = skillPoolPaths('hvac', geo);
  if (skill.name_topics.kind !== 'archetype_pool') {
    fail('POOLS_C8', 'skillPoolPaths name_topics kind is not archetype_pool');
  }
  const skillFiles = [
    skill.name_pool_dir,
    skill.slug_pool_dir,
    skill.qa_questions_path,
    skill.qa_topics_path,
    skill.neighborhoods_path,
    skill.qa_geo_scopes_path
  ];
  for (const path of skillFiles) {
    if (!existsSync(path)) fail('POOLS_C8', 'skill pool path missing: ' + path);
  }
  for (const site of configSites()) {
    const paths: PoolPaths = networkPoolPaths(ctx.artifactRoot, { city: site.target_city, region: site.region, country: 'US' });
    const poolsRoot = join(ctx.artifactRoot, '00-network', 'pools');
    const networkFiles = [
      paths.slug_pool_dir,
      paths.name_topics.kind === 'network' ? paths.name_topics.name_topics_path : '',
      paths.qa_questions_path,
      paths.qa_topics_path,
      paths.neighborhoods_path,
      paths.qa_geo_scopes_path
    ];
    for (const path of networkFiles) {
      if (!path.startsWith(poolsRoot)) fail('POOLS_C8', site.site_id + ' runner pool path outside 00-network/pools: ' + path);
    }
    for (const path of [paths.qa_questions_path, paths.qa_topics_path, paths.neighborhoods_path, paths.qa_geo_scopes_path]) {
      if (!existsSync(path)) fail('POOLS_C8', 'runner pool file missing: ' + path);
    }
  }
  return skillFiles.length;
};

const POOL_SMELL_SCRIPT = join(REPO, '.claude', 'skills', '_shared', 'scripts', 'pool-smell.ts');

const assertPoolSmell = (ctx: Ctx, sites: FixtureSite[]): number => {
  const config = readJson<{ geography: { country: string } }>(join(FIXTURE_ROOT, 'control', 'satellite-network-config.json'));
  const providersPath = join(ctx.artifactRoot, '00-network', 'providers.json');
  const stage = mkdtempSync(join(tmpdir(), 'pools-smell-'));
  try {
    const seen = new Set<string>();
    const failures: string[] = [];
    for (const site of sites) {
      const geo = { city: site.target_city, region: site.region, country: config.geography.country };
      const key = geo.city + '|' + geo.region + '|' + geo.country;
      if (seen.has(key)) continue;
      seen.add(key);
      const pathsFile = join(stage, 'pool-paths-' + String(seen.size) + '.json');
      writeFileSync(pathsFile, JSON.stringify(networkPoolPaths(ctx.artifactRoot, geo)));
      const res = Bun.spawnSync({
        cmd: [process.execPath, POOL_SMELL_SCRIPT, pathsFile, providersPath],
        stdout: 'pipe',
        stderr: 'pipe'
      });
      const out = res.stdout.toString() + res.stderr.toString();
      failures.push(...out.split('\n').filter((line) => line.startsWith('POOL_SMELL_FAILED')));
      if (res.exitCode !== 0 && res.exitCode !== 1) {
        fail('POOLS_C5', 'pool-smell.ts exit ' + String(res.exitCode) + ': ' + out.trim());
      }
    }
    if (failures.length > 0) fail('POOLS_C5', failures.join(' | '));
    return seen.size;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
};

export async function runPhase(): Promise<void> {
  const ctx = freshCtx('pools-test');
  const hash = (await import(join(REPO, '.claude', 'hooks', 'infrastructure', 'hash-canonical.ts'))) as HashModule;
  await runSteps(ctx, stepsThrough('per-site-ia'));
  const named = assertNameTopics(ctx, configSites());
  assertHashSensitivity(ctx, hash);
  const skillPaths = assertPaths(ctx);
  const smellGeos = assertPoolSmell(ctx, configSites());
  console.log('POOLS_TEST PASS names_with_frozen_topic=' + named + ' skill_paths=' + skillPaths + ' smell_geos=' + smellGeos);
}

if (import.meta.main) {
  try {
    await runPhase();
  } catch (error) {
    console.error('POOLS_TEST FAIL ' + (error as Error).message);
    process.exit(1);
  }
}
