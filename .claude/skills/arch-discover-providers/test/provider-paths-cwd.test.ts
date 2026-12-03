// provider-paths-cwd.test.ts: provider-path-resolve done-criterion 3 at the
// child-process boundary. Each of the four scripts, run with repo-relative
// arguments once from the fixture repo root and once from the skill
// directory inside that root, gives the same result and reads the same
// files; absolute paths outside the repo pass through unchanged. The fixture
// is the pilot-trials snapshot staged under a fresh temp project root
// reached through CLAUDE_PROJECT_DIR plus TAMDOMA_TEST_SPEC_ROOT, so
// '.spec/...' arguments resolve to a spec base outside the repo root, which
// is exactly the input-resolution split criterion 4 must not collapse.

import { afterAll, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';

const NETWORK_ID = 'fixture-network-2026-q1';
const SCRIPTS = join(import.meta.dir, '..', 'scripts');
const FIXTURES = join(import.meta.dir, 'fixtures');
const SNAPSHOT_FILES = resolve(import.meta.dir, '../../../workflow/scripts/fixtures/pilot-trials/snapshot/files');

const root = mkdtempSync(join(tmpdir(), 'ppr-c3-root-'));
const controlRoot = join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
const artifactRoot = join(root, 'seo/satellite-network', NETWORK_ID);
const skillCwd = join(root, '.claude/skills/arch-discover-providers');
cpSync(join(SNAPSHOT_FILES, '.spec/workspaces/seo/satellite-network', NETWORK_ID), controlRoot, { recursive: true });
cpSync(join(SNAPSHOT_FILES, 'seo/satellite-network', NETWORK_ID), artifactRoot, { recursive: true });
mkdirSync(skillCwd, { recursive: true });
afterAll(() => rmSync(root, { recursive: true, force: true }));

const childEnv: NodeJS.ProcessEnv = {
  ...process.env,
  CLAUDE_PROJECT_DIR: root,
  TAMDOMA_TEST_SPEC_ROOT: join(root, '.spec')
};

const configRel = '.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/satellite-network-config.json';
const outRel = 'seo/satellite-network/' + NETWORK_ID + '/00-network';

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runFrom(script: string, args: string[], cwd: string): CliResult {
  const result = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], {
    cwd,
    env: childEnv,
    encoding: 'utf8',
    timeout: 60000
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

// Repo-relative arguments, once from the root and once from the skill
// directory; both runs are expected to agree exactly and to reach the deep
// verdict the staged snapshot produces, which proves the repo-relative
// inputs were read in both runs.
function expectSameResult(script: string, args: string[], expected: { status: number; stdout: string }): void {
  const fromRoot = runFrom(script, args, root);
  const fromSkill = runFrom(script, args, skillCwd);
  const evidence = 'root: ' + JSON.stringify(fromRoot) + ' skill: ' + JSON.stringify(fromSkill);
  expect(fromRoot, evidence).toEqual(fromSkill);
  expect({ status: fromRoot.status, stdout: fromRoot.stdout }, evidence).toEqual(expected);
}

describe('criterion 3: repo-relative arguments give the same result from the repo root and the skill directory', () => {
  test('build-providers.ts --check reads the same config, observations and frozen dossier from both working directories', () => {
    expectSameResult(
      'build-providers.ts',
      ['--check', '--network-config', configRel, '--output-dir', outRel],
      // The snapshot's frozen providers.json predates the current build
      // output, so the deep verdict on these inputs is STALE.
      { status: 4, stdout: 'STALE providers.json\n' }
    );
  });

  test('build-pools.ts --check reads the same config, pools and citations from both working directories', () => {
    expectSameResult(
      'build-pools.ts',
      ['--check', '--network-config', configRel, '--output-dir', outRel, '--pages', 'plan'],
      { status: 0, stdout: 'OK 16 files pass\n' }
    );
  });

  test('dilutor-fit.ts --check reads the same config, ledger, citations and artifact from both working directories', () => {
    expectSameResult(
      'dilutor-fit.ts',
      ['--check', '--network-config', configRel, '--output-dir', outRel, '--pages', 'plan'],
      { status: 0, stdout: 'OK 75 pages\n' }
    );
  });

  test('topic-facts.ts --check reads the same config, ledger, citations, captures and artifact from both working directories', () => {
    expectSameResult(
      'topic-facts.ts',
      ['--check', '--network-config', configRel, '--output-dir', outRel, '--pages', 'plan'],
      { status: 0, stdout: 'OK 42 pages\n' }
    );
  });

  test('absolute paths outside the repo pass through unchanged', () => {
    // The inputs live outside the fixture repo root; an implementation that
    // rooted them inside the repo would report a missing input instead of
    // the deep verdict.
    const outside = mkdtempSync(join(tmpdir(), 'ppr-c3-outside-'));
    try {
      writeFileSync(join(outside, 'network-config.json'), readFileSync(join(FIXTURES, 'config-two-review-cities.json')));
      writeFileSync(join(outside, 'provider-observations.json'), readFileSync(join(FIXTURES, 'observations-two-cities.json')));
      const args = [
        '--check',
        '--network-config', join(outside, 'network-config.json'),
        '--observations', join(outside, 'provider-observations.json'),
        '--output-dir', join(outside, 'out')
      ];
      const fromRoot = runFrom('build-providers.ts', args, root);
      const fromSkill = runFrom('build-providers.ts', args, skillCwd);
      const evidence = 'root: ' + JSON.stringify(fromRoot) + ' skill: ' + JSON.stringify(fromSkill);
      expect(fromRoot, evidence).toEqual(fromSkill);
      expect(fromRoot.status, evidence).toBe(4);
      expect(fromRoot.stdout, evidence).toBe('MISSING providers.json\n');
    } finally {
      rmSync(outside, { recursive: true, force: true });
    }
  });

  test('an absolute path passes through unchanged even when its first segment exists under the project root', () => {
    // The artifact-field convention inside the shared resolver re-roots an
    // absolute input whose first segment names an existing directory under
    // the repo root; criterion 3's pass-through promise must hold even then,
    // so this case stages exactly that collision.
    const outside = mkdtempSync(join(tmpdir(), 'ppr-c3-collide-'));
    const projectRoot = mkdtempSync(join(tmpdir(), 'ppr-c3-collide-root-'));
    try {
      const configPath = join(outside, 'network-config.json');
      writeFileSync(configPath, readFileSync(join(FIXTURES, 'config-two-review-cities.json')));
      writeFileSync(join(outside, 'provider-observations.json'), readFileSync(join(FIXTURES, 'observations-two-cities.json')));
      const firstSegment = relative('/', configPath).split('/')[0];
      mkdirSync(join(projectRoot, firstSegment), { recursive: true });
      const result = spawnSync(process.execPath, [join(SCRIPTS, 'build-providers.ts'), '--check', '--network-config', configPath, '--observations', join(outside, 'provider-observations.json'), '--output-dir', join(outside, 'out')], {
        cwd: projectRoot,
        env: { ...process.env, CLAUDE_PROJECT_DIR: projectRoot, TAMDOMA_TEST_SPEC_ROOT: join(projectRoot, '.spec') },
        encoding: 'utf8',
        timeout: 60000
      });
      const evidence = JSON.stringify({ status: result.status, stdout: result.stdout, stderr: result.stderr });
      expect(result.status, evidence).toBe(4);
      expect(result.stdout, evidence).toBe('MISSING providers.json\n');
    } finally {
      rmSync(outside, { recursive: true, force: true });
      rmSync(projectRoot, { recursive: true, force: true });
    }
  });

  test('absolute marker-prefixed paths pass through unchanged', () => {
    // The artifact-field convention inside the shared resolver treats a
    // slashed '/.spec/...', '/.claude/...' or '/.temp/...' input as a
    // repo-or-spec-root marker; criterion 3's pass-through promise has no
    // marker exception, so each marker case below stages observations under
    // the redirected repo path and proves the run still reads the external
    // absolute directory instead.
    const projectRoot = mkdtempSync(join(tmpdir(), 'ppr-c3-marker-root-'));
    try {
      for (const marker of ['.spec', '.claude', '.temp']) {
        const unique = 'ppr-c3-marker-' + process.pid;
        const externalOutput = '/' + marker + '/' + unique;
        const redirectedOutput = join(projectRoot, marker, unique);
        mkdirSync(redirectedOutput, { recursive: true });
        writeFileSync(join(redirectedOutput, 'provider-observations.json'), readFileSync(join(FIXTURES, 'observations-two-cities.json')));
        const result = spawnSync(process.execPath, [join(SCRIPTS, 'build-providers.ts'), '--check', '--network-config', join(FIXTURES, 'config-two-review-cities.json'), '--output-dir', externalOutput], {
          cwd: projectRoot,
          env: { ...process.env, CLAUDE_PROJECT_DIR: projectRoot, TAMDOMA_TEST_SPEC_ROOT: join(projectRoot, '.spec') },
          encoding: 'utf8',
          timeout: 60000
        });
        const evidence = JSON.stringify({ marker, status: result.status, stdout: result.stdout, stderr: result.stderr });
        expect(existsSync(join(externalOutput, 'provider-observations.json')), 'test precondition: external ' + externalOutput + ' must not exist').toBe(false);
        expect(result.status, evidence).toBe(3);
        expect(result.stdout, evidence).toBe('MISSING provider-observations.json\n');
      }
    } finally {
      rmSync(projectRoot, { recursive: true, force: true });
    }
  });
});
