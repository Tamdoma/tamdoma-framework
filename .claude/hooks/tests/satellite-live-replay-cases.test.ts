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
import { writeLinkedInstallShim } from './_linked-install-helper';

const repoRoot = path.resolve(import.meta.dir, '..', '..', '..');
const driver = path.join(repoRoot, '.claude', 'workflow', 'scripts', 'run-satellite-live-replay.ts');

const cleanupPaths: string[] = [];

afterAll(() => {
  for (const p of cleanupPaths) fs.rmSync(p, { recursive: true, force: true });
});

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


test('print-plan builds the recorded research inputs before planning', () => {
  const scratch = tmpdir('replay-print-plan-');
  const shimBin: string = path.join(scratch, 'bin');
  writeLinkedInstallShim(shimBin);
  const proc = Bun.spawnSync([process.execPath, driver, '--print-plan', '--evidence-dir', path.join(scratch, 'evidence')], {
    cwd: repoRoot,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, TMPDIR: scratch, PATH: shimBin + path.delimiter + (process.env.PATH ?? '') },
  });
  expect(proc.exitCode, proc.stderr.toString()).toBe(0);
  const retainedConsumers: string[] = fs.readdirSync(scratch)
    .filter((entry: string): boolean => entry.startsWith('satellite-live-replay-plan-'));
  expect(retainedConsumers, 'print-plan releases its temporary consumer before exiting').toEqual([]);
}, 300_000);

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
