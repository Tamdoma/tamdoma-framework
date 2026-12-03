// path-scope.test.ts: research-worker-commands done-criterion 2 at the child
// CLI boundary. The five scripts refuse path arguments whose canonical form
// leaves the project and spec roots, a network-config site_id that is not
// one path segment, and non-http(s) capture/probe URLs, each exiting
// non-zero and naming the path or URL.

import { describe, expect, test, afterAll } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const SCRIPTS = join(import.meta.dir, '..', 'scripts');
const FIXTURES = join(import.meta.dir, 'fixtures');

const root = mkdtempSync(join(tmpdir(), 'path-scope-'));
const projectRoot = join(root, 'project');
mkdirSync(projectRoot, { recursive: true });
afterAll(() => rmSync(root, { recursive: true, force: true }));

const childEnv: NodeJS.ProcessEnv = {
  ...process.env,
  CLAUDE_PROJECT_DIR: projectRoot,
  TAMDOMA_TEST_SPEC_ROOT: join(projectRoot, '.spec')
};

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function run(script: string, args: string[]): CliResult {
  const result = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], {
    cwd: projectRoot,
    env: childEnv,
    encoding: 'utf8',
    timeout: 30000
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function stage(rel: string, contents: string): string {
  const abs: string = join(projectRoot, rel);
  mkdirSync(join(abs, '..'), { recursive: true });
  writeFileSync(abs, contents);
  return abs;
}

describe('criterion 2: build-pools.ts refuses an observations path outside the project and spec roots', () => {
  test('--observations naming a sibling path exits non-zero naming the path', () => {
    const sibling = join(root, 'client-other');
    mkdirSync(sibling, { recursive: true });
    const observationsPath = join(sibling, 'pool-observations.json');
    writeFileSync(observationsPath, readFileSync(join(FIXTURES, 'observations-pools.json')));
    const configPath = stage('control/satellite-network-config.json', readFileSync(join(FIXTURES, 'config-pools.json')));
    const result = run('build-pools.ts', ['--check', '--network-config', configPath, '--output-dir', join(projectRoot, 'out'), '--observations', observationsPath]);
    const evidence = 'stdout: ' + result.stdout + ' stderr: ' + result.stderr;
    expect(result.status === null || result.status === 0, evidence).toBe(false);
    expect(result.stderr, evidence).toContain(observationsPath);
  });

  test('--observations staged inside the project root passes the parse stage', () => {
    const observationsPath = stage('staged/pool-observations.json', readFileSync(join(FIXTURES, 'observations-pools.json')));
    const configPath = stage('control/satellite-network-config.json', readFileSync(join(FIXTURES, 'config-pools.json')));
    const result = run('build-pools.ts', ['--check', '--network-config', configPath, '--output-dir', join(projectRoot, 'out'), '--observations', observationsPath]);
    const evidence = 'stdout: ' + result.stdout + ' stderr: ' + result.stderr;
    expect(result.stderr, evidence).not.toContain('INPUT_PATH_REFUSED');
  });
});

describe('criterion 2: build-pools.ts refuses a site_id that is not one path segment', () => {
  test('a network config with site_id ../../client-other exits non-zero naming the value', () => {
    const config = JSON.parse(readFileSync(join(FIXTURES, 'config-pools.json'), 'utf8')) as { sites: Array<{ site_id: string }> };
    config.sites[0].site_id = '../../client-other';
    const configPath = stage('control/evil-config.json', JSON.stringify(config));
    const result = run('build-pools.ts', ['--check', '--network-config', configPath, '--output-dir', join(projectRoot, 'out')]);
    const evidence = 'stdout: ' + result.stdout + ' stderr: ' + result.stderr;
    expect(result.status === null || result.status === 0, evidence).toBe(false);
    expect(result.stderr, evidence).toContain('../../client-other');
  });

  test('a plain single-segment site_id passes the segment check', () => {
    const configPath = stage('control/plain-config.json', readFileSync(join(FIXTURES, 'config-pools.json')));
    const result = run('build-pools.ts', ['--check', '--network-config', configPath, '--output-dir', join(projectRoot, 'out')]);
    const evidence = 'stdout: ' + result.stdout + ' stderr: ' + result.stderr;
    expect(result.stderr, evidence).not.toContain('not one path segment');
  });
});

describe('criterion 2: probe-source.ts and topic-facts.ts refuse non-http(s) urls', () => {
  test('probe-source.ts --url file:/etc/passwd exits non-zero naming the URL', () => {
    const result = run('probe-source.ts', ['--url', 'file:/etc/passwd']);
    const evidence = 'stdout: ' + result.stdout + ' stderr: ' + result.stderr;
    expect(result.status === null || result.status === 0, evidence).toBe(false);
    expect(result.stderr + result.stdout, evidence).toContain('file:/etc/passwd');
  });

  test('topic-facts.ts --capture --url file:/etc/passwd exits non-zero naming the URL', () => {
    const result = run('topic-facts.ts', ['--capture', '--url', 'file:/etc/passwd', '--output-dir', join(projectRoot, 'out')]);
    const evidence = 'stdout: ' + result.stdout + ' stderr: ' + result.stderr;
    expect(result.status === null || result.status === 0, evidence).toBe(false);
    expect(result.stderr + result.stdout, evidence).toContain('file:/etc/passwd');
  });

  test('probe-source.ts --url FILE:///etc/passwd is refused the same way (scheme is case-insensitive)', () => {
    const result = run('probe-source.ts', ['--url', 'FILE:///etc/passwd']);
    const evidence = 'stdout: ' + result.stdout + ' stderr: ' + result.stderr;
    expect(result.status === null || result.status === 0, evidence).toBe(false);
    expect(result.stderr + result.stdout, evidence).toContain('FILE:///etc/passwd');
  });
});
