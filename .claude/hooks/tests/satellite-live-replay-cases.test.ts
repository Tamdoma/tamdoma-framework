/**
 * satellite-live-replay-cases test (replay-cases leaf)
 *
 * Proves the live-replay case options without a run:
 * - parseReplayArgs resolves --fixture-root, leaves it absent by default so
 *   the plumbing fixture default in seedFixtureNetwork stays, and refuses
 *   --fixture-root with --print-plan
 * - a --fixture-root without its control config or 00-network fails before
 *   any consumer is built, naming the missing path
 * - both replays' research handoffs name the research skill's declared
 *   'finalize' route, with objectives built from readSkillRoute entries, so a
 *   changed route changes the objective text (never a copied list)
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, expect, test } from 'bun:test';
import { consumerPaths } from '../../workflow/scripts/run-satellite-live-replay';
import type { ConsumerPaths } from '../../workflow/scripts/run-satellite-live-replay';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const driver = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'run-satellite-live-replay.ts');
const RESEARCH_ROUTE = 'finalize';

const cleanupPaths: string[] = [];

// Deleting a print-plan scratch (git archive + bun install inside TMPDIR)
// exceeds bun's default 5s hook timeout under parallel verify load, surfacing
// as an unnamed hook failure; budget it like the spaced-checkout cleanup.
afterAll(() => {
  for (const p of cleanupPaths) fs.rmSync(p, { recursive: true, force: true });
}, { timeout: 120000 });

function tmpdir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  cleanupPaths.push(dir);
  return dir;
}

const SKILL_MD = [
  '---',
  'name: arch-discover-providers',
  'model: claude-opus-5-5',
  'effort: medium',
  'routes:',
  '  default:',
  '    - discovery/search-providers',
  '    - discovery/search-pools-citations',
  '    - finalize/build-providers-file',
  '    - finalize/build-pools-file',
  '  finalize:',
  '    - finalize/build-providers-file',
  '    - finalize/build-pools-file',
  '---',
  '# body',
].join('\n');

const PREP_SKILL_MD = [
  '---',
  'name: write-satellite-content',
  'model: claude-sonnet-5-5',
  'effort: high',
  '---',
  '# body',
].join('\n');

// A scratch consumer root holding the research skill file under test plus a
// minimal prep skill for the pin read in sessionHandoffDoc's no-route case.
function scratchConsumerWithSkill(skillMd: string): string {
  const root = tmpdir('replay-cases-consumer-');
  const skillDir = path.join(root, '.claude', 'skills', 'arch-discover-providers');
  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), skillMd);
  const prepDir = path.join(root, '.claude', 'skills', 'write-satellite-content');
  fs.mkdirSync(prepDir, { recursive: true });
  fs.writeFileSync(path.join(prepDir, 'SKILL.md'), PREP_SKILL_MD);
  return root;
}

function seededPaths(consumerRoot: string): ConsumerPaths {
  const paths = consumerPaths(consumerRoot, 'net-9');
  fs.mkdirSync(paths.controlRoot, { recursive: true });
  fs.writeFileSync(path.join(paths.controlRoot, 'operator-ranking.json'), '{"criterion":"fixture"}\n');
  return paths;
}

async function routeEntries(consumerRoot: string): Promise<string[]> {
  const { readSkillRoute } = await import('../../workflow/scripts/lib/satellite-replay-consumer');
  return readSkillRoute(consumerRoot, 'arch-discover-providers', RESEARCH_ROUTE);
}

test('no fixture-root option parses to absent so the plumbing default seeds', async () => {
  const { parseReplayArgs } = await import('../../workflow/scripts/run-satellite-live-replay');
  const parsed = parseReplayArgs([]);
  expect(parsed.fixtureRoot).toBeUndefined();
  expect(parsed.printPlan).toBe(false);
  expect(parseReplayArgs(['--fixture-root', '/tmp/fx']).fixtureRoot).toBe('/tmp/fx');
});

test('fixture-root with --print-plan fails naming the conflict', async () => {
  const { parseReplayArgs } = await import('../../workflow/scripts/run-satellite-live-replay');
  expect(() => parseReplayArgs(['--print-plan', '--fixture-root', '/tmp/fx'])).toThrow('print-plan builds from the recorded fixture and takes no --fixture-root');
});

test('fixture root without control config or 00-network fails before a consumer, naming the path', () => {
  const missing = path.join(tmpdir('replay-cases-fixture-'), 'no-such-root');
  const proc = Bun.spawnSync([process.execPath, driver, '--fixture-root', missing], {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env },
  });
  expect(proc.exitCode).not.toBe(0);
  const err = proc.stderr.toString();
  expect(err).toContain('satellite-network-config.json');
  expect(err).toContain('00-network');
  expect(err).toContain(missing);
});

test('print-plan builds the recorded research inputs before planning', () => {
  const scratch = tmpdir('replay-print-plan-');
  const proc = Bun.spawnSync([process.execPath, driver, '--print-plan', '--evidence-dir', path.join(scratch, 'evidence')], {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, TMPDIR: scratch },
  });
  expect(proc.exitCode, proc.stderr.toString()).toBe(0);
  const retainedConsumers: string[] = fs.readdirSync(scratch)
    .filter((entry: string): boolean => entry.startsWith('satellite-live-replay-plan-'));
  expect(retainedConsumers, 'print-plan releases its temporary consumer before exiting').toEqual([]);
  // selftest-in-core: --print-plan runs git-archive + bun install in a scratch
  // consumer; 60 s held only while selftest ran alone before core. Under
  // core's parallel set the install shares CPU and I/O with every member.
}, 300_000);

test('the research skill declares a finalize route the replay can read', async () => {
  const route = await routeEntries(repoRoot);
  expect(route).toEqual(['finalize/build-providers-file', 'finalize/build-pools-file', 'finalize/dilutor-fit', 'finalize/topic-facts']);
});

test('live research handoff names the declared route; objective comes from its entries', async () => {
  const { buildResearchHandoff } = await import('../../workflow/scripts/run-satellite-live-replay');
  const scratch = scratchConsumerWithSkill(SKILL_MD);
  const doc = buildResearchHandoff(scratch, seededPaths(scratch), 'net-9');
  expect(doc.route).toBe('finalize');
  expect(doc.skill).toBe('arch-discover-providers');
  for (const entry of await routeEntries(scratch)) {
    expect(doc.objective).toContain(entry);
  }
  expect(doc.objective).not.toContain('discovery/search-providers');

  const changed = scratchConsumerWithSkill(SKILL_MD.replace(
    '    - finalize/build-pools-file\n---',
    '    - finalize/build-pools-file\n    - finalize/judge-fit\n---',
  ));
  const doc2 = buildResearchHandoff(changed, seededPaths(changed), 'net-9');
  expect(doc2.objective).toContain('finalize/judge-fit');
});

// Proven live defect: the recorded session obeyed the objective's blanket
// WebSearch ban and halted TOPIC_FACTS_UNCOVERED, because the ban must not
// reach the topic-facts step's targeted search. The clause stays a discovery
// ban only when the declared route carries finalize/topic-facts.
test('the objective scopes the WebSearch ban to discovery when the route declares topic-facts', async () => {
  const { researchFinalizeObjective } = await import('../../workflow/scripts/run-satellite-update-replay');
  const withFacts = scratchConsumerWithSkill(SKILL_MD.replace(
    '    - finalize/build-pools-file\n---',
    '    - finalize/build-pools-file\n    - finalize/topic-facts\n---',
  ));
  const objective = researchFinalizeObjective(withFacts, 'net-9');
  expect(objective).toContain('Do not run WebSearch outside finalize/topic-facts');
  expect(objective).not.toContain('Do not run WebSearch: ');

  const withoutFacts = scratchConsumerWithSkill(SKILL_MD);
  expect(researchFinalizeObjective(withoutFacts, 'net-9')).toContain('Do not run WebSearch:');
});

test('update replay first-build handoff names the route; objective reads the declared entries', async () => {
  const { sessionHandoffDoc, researchFinalizeObjective } = await import('../../workflow/scripts/run-satellite-update-replay');
  const scratch = scratchConsumerWithSkill(SKILL_MD);
  const objective = researchFinalizeObjective(scratch, 'net-9');
  for (const entry of await routeEntries(scratch)) {
    expect(objective).toContain(entry);
  }
  const doc = sessionHandoffDoc(scratch, 'replay-network-research-1', {
    phaseName: 'network-research',
    skill: 'arch-discover-providers',
    objective,
    inputs: {},
    verifiedInputs: [],
    outputs: {},
    route: 'finalize',
  });
  expect(doc.route).toBe('finalize');
  const noRoute = sessionHandoffDoc(scratch, 'replay-content-prep-1', {
    phaseName: 'content-prep',
    skill: 'write-satellite-content',
    objective: 'x',
    inputs: {},
    verifiedInputs: [],
    outputs: {},
  });
  expect('route' in noRoute).toBe(false);
});
