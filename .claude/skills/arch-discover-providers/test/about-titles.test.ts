// network-about-titles criteria 2 and 3 at the build-pools.ts boundary:
// --check reports a fresh site with no title as an exit 4 verdict ahead of
// the eligibility and facts verdicts, computed from need (a live network
// with no fresh site never sees it); the --about-titles freeze writes
// pools/about-titles.json without the draw gate, carries frozen titles
// byte-identical, and refuses empty, formula or non-distinct titles, judged
// against the file plus the persona titles of sites that do not draw fresh.
import { afterAll, expect, test } from 'bun:test';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { main } from '../scripts/build-pools';
import { runPlan } from '../../arch-plan-satellite-network/scripts/network-plan';
import {
  NETWORK_TITLES,
  NOW,
  SITE_IDS,
  createStage,
  goLive,
  readJson,
  seedEligible,
  stage,
  writeTitles
} from './about-titles-stage';

const net = createStage('about-titles-pools-');
afterAll(() => net.cleanup());

const researchPath = (): string => join(net.net00, 'about-titles-research.json');

async function pools(args: string[]): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = '';
  let stderr = '';
  const code = await main(
    [...args, '--network-config', net.configPath, '--output-dir', net.net00],
    (chunk) => { stdout += chunk; },
    (chunk) => { stderr += chunk; }
  );
  return { code, stdout, stderr };
}

const freeze = (): Promise<{ code: number; stdout: string; stderr: string }> => pools(['--about-titles', researchPath()]);

function frozenTitles(): Record<string, string> {
  return readJson<{ titles: Record<string, string> }>(net.titlesPath).titles;
}

function personaTitle(siteId: string): string {
  return readJson<{ editorial_identity: { about_title: string } }>(join(net.artifactRoot, siteId, '01-persona', 'persona.json')).editorial_identity.about_title;
}

// A planned (recorded, not-live) network whose personas carry the network
// titles, with the title file and topic ownership removed afterwards.
async function plannedWithoutTitles(): Promise<void> {
  stage(net);
  writeTitles(net.titlesPath, NETWORK_TITLES);
  await seedEligible(net);
  await runPlan({ config: net.configPath, controlRoot: net.controlRoot, artifactRoot: net.artifactRoot, now: NOW });
  rmSync(net.titlesPath);
  rmSync(join(net.net00, 'pools', 'topic-ownership.json'));
}

test('criterion 2: --check names every untitled fresh site, exit 4, ahead of the eligibility and facts verdicts', async () => {
  stage(net);
  const result = await pools(['--check', '--pages', 'plan']);
  expect(result.code, result.stderr).toBe(4);
  for (const siteId of SITE_IDS) {
    expect(result.stdout, 'verdict for ' + siteId).toContain('MISSING about-titles.json ' + siteId + '\n');
  }
  // The snapshot's eligibility file is stale for these pages, so an
  // eligibility verdict (STALE pages) would print if it ran first.
  const other = result.stdout.split('\n').filter((line) => line.length > 0 && !line.startsWith('MISSING about-titles.json '));
  expect(other, 'no eligibility, facts or ownership verdict beside the title verdict').toEqual([]);
}, 120_000);

test('criterion 2: --check reports a formula or duplicate title as INVALID, exit 4', async () => {
  stage(net);
  writeTitles(net.titlesPath, { ...NETWORK_TITLES, 'site-2': 'Our Story' });
  const formula = await pools(['--check', '--pages', 'plan']);
  expect(formula.code, formula.stderr).toBe(4);
  expect(formula.stdout).toContain('INVALID about-titles.json');
  expect(formula.stdout).toContain('site-2');

  writeTitles(net.titlesPath, { ...NETWORK_TITLES, 'site-2': '  ' + NETWORK_TITLES['site-1'].toUpperCase() + '!' });
  const duplicate = await pools(['--check', '--pages', 'plan']);
  expect(duplicate.code, duplicate.stderr).toBe(4);
  expect(duplicate.stdout).toContain('INVALID about-titles.json');
}, 120_000);

test('criterion 2: a live network with no fresh site checks the same with or without the title file', async () => {
  await plannedWithoutTitles();
  writeTitles(net.titlesPath, NETWORK_TITLES);
  await goLive(net, ['site-1'], ['site-1']);
  for (const pages of [[], ['--pages', 'plan']]) {
    const withFile = await pools(['--check', ...pages]);
    rmSync(net.titlesPath);
    const without = await pools(['--check', ...pages]);
    writeTitles(net.titlesPath, NETWORK_TITLES);
    expect(without.stdout, 'no title verdict ' + pages.join(' ')).not.toContain('about-titles');
    expect({ code: without.code, stdout: without.stdout, stderr: without.stderr }, 'check ' + pages.join(' ')).toEqual({ code: withFile.code, stdout: withFile.stdout, stderr: withFile.stderr });
  }
}, 180_000);

test('freeze reports the invalid frozen file when the research replacement is valid', async () => {
  stage(net);
  writeTitles(net.titlesPath, { ...NETWORK_TITLES, 'site-2': 'About Us' });
  writeTitles(researchPath(), NETWORK_TITLES);
  const before = readFileSync(net.titlesPath, 'utf8');
  expect((await pools(['--check', '--pages', 'plan'])).code).toBe(4);

  const result = await freeze();
  expect(result.code).toBe(1);
  expect(result.stderr).toContain(net.titlesPath + ':');
  expect(readFileSync(net.titlesPath, 'utf8')).toBe(before);
});

test('criterion 3: the freeze writes the file on a planned network before topic ownership, and a re-plan freeze passes', async () => {
  await plannedWithoutTitles();
  writeTitles(researchPath(), NETWORK_TITLES);
  const first = await freeze();
  expect(first.code, first.stderr).toBe(0);
  expect(frozenTitles()).toEqual(NETWORK_TITLES);
  expect(existsSync(join(net.net00, 'pools', 'topic-ownership.json')), 'the freeze runs no ownership step').toBe(false);

  // Every site redraws on a not-live re-plan: the on-disk personas carry the
  // file's own titles and never count against them.
  const bytes = readFileSync(net.titlesPath, 'utf8');
  const again = await freeze();
  expect(again.code, again.stderr).toBe(0);
  expect(readFileSync(net.titlesPath, 'utf8')).toBe(bytes);
}, 180_000);

test('criterion 3: frozen titles carry over byte-identical', async () => {
  stage(net);
  writeTitles(net.titlesPath, { 'site-1': NETWORK_TITLES['site-1'] });
  writeTitles(researchPath(), { ...NETWORK_TITLES, 'site-1': 'A Different Title For The First Site' });
  const result = await freeze();
  expect(result.code, result.stderr).toBe(0);
  expect(frozenTitles()).toEqual(NETWORK_TITLES);
}, 120_000);

test('criterion 3: the freeze refuses an empty, formula or repeated title and writes nothing', async () => {
  const refusals: Array<[string, Record<string, string>]> = [
    ['empty', { ...NETWORK_TITLES, 'site-2': '' }],
    ['blank', { ...NETWORK_TITLES, 'site-2': '   ' }],
    ['formula', { ...NETWORK_TITLES, 'site-2': 'About Us' }],
    ['repeated', { ...NETWORK_TITLES, 'site-2': NETWORK_TITLES['site-1'].toLowerCase() + '.' }]
  ];
  for (const [label, titles] of refusals) {
    stage(net);
    writeTitles(researchPath(), titles);
    const result = await freeze();
    expect(result.code, label + ': ' + result.stdout).toBe(1);
    expect(result.stderr, label).toStartWith('HALT: ');
    expect(result.stderr, label).toContain('site-2');
    expect(existsSync(net.titlesPath), label + ' writes nothing').toBe(false);
  }
}, 180_000);

test('criterion 3: on a recorded live network the freeze refuses a peer or kept persona title and accepts a new one', async () => {
  await plannedWithoutTitles();
  // site-1 kept (deployed snapshot), site-2 fresh, site-3 and site-4 peers.
  await goLive(net, ['site-1', 'site-2'], ['site-1']);
  for (const [label, holder] of [['peer', 'site-3'], ['kept', 'site-1']] as const) {
    writeTitles(researchPath(), { 'site-2': '  ' + personaTitle(holder).toLowerCase() + '!' });
    const result = await freeze();
    expect(result.code, label + ': ' + result.stdout).toBe(1);
    expect(result.stderr, label).toContain(holder);
    expect(existsSync(net.titlesPath), label + ' writes nothing').toBe(false);
  }
  writeTitles(researchPath(), { 'site-2': 'Notes On What Changed This Season' });
  const accepted = await freeze();
  expect(accepted.code, accepted.stderr).toBe(0);
  expect(frozenTitles()).toEqual({ 'site-2': 'Notes On What Changed This Season' });
}, 180_000);

// provider-site-citations criterion 3 exemption: the title freeze runs no
// citation work, so it never asks for providers.json.
test('criterion 3 exemption: the title freeze passes with providers.json absent', async () => {
  await plannedWithoutTitles();
  rmSync(join(net.net00, 'providers.json'));
  writeTitles(researchPath(), NETWORK_TITLES);
  const result = await freeze();
  expect(result.code, result.stderr).toBe(0);
  expect(frozenTitles()).toEqual(NETWORK_TITLES);
}, 180_000);
