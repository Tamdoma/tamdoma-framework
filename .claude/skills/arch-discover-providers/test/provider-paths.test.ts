// provider-paths.test.ts: provider-path-resolve done-criteria 1, 2, 4 and 5
// at the child-process boundary. Criterion 1: an unreadable --network-config
// exits 1 with a HALT naming the path, never MISSING. Criterion 2: a readable
// config with no observations answers exit 3 MISSING even when --output-dir
// does not exist. Criterion 4: a relative path argument with a leading '..'
// segment exits 1 with HALT: INPUT_PATH_REFUSED naming the argument in each
// of the four scripts, at parse, whatever exists at the resolved location.
// Criterion 5: no doc under the skill routes a command through the skill
// directory and every documented script command is repo-root invocable.

import { afterAll, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createTempProjectRoot } from '../../../hooks/tests/harness/temp-project-root';

const SCRIPTS = join(import.meta.dir, '..', 'scripts');
const FIXTURES = join(import.meta.dir, 'fixtures');
const SKILL_DIR = join(import.meta.dir, '..');

// research-worker-commands cutover: the scripts refuse path arguments
// outside the project and spec roots, so the temp dirs the child processes
// read live inside one temp project root the children inherit through
// CLAUDE_PROJECT_DIR plus TAMDOMA_TEST_SPEC_ROOT. The project root is bound
// once for the file: spawnSync children inherit process.env.
const project = createTempProjectRoot('provider-paths-');
afterAll(() => project.cleanup());
mkdirSync(join(project.root, 'fixtures'), { recursive: true });
cpSync(join(FIXTURES, 'config-two-review-cities.json'), join(project.root, 'fixtures', 'config-two-review-cities.json'));

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function run(script: string, args: string[], cwd?: string): CliResult {
  const result = spawnSync(process.execPath, [join(SCRIPTS, script), ...args], {
    encoding: 'utf8',
    timeout: 30000,
    ...(cwd === undefined ? {} : { cwd })
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function tempDir(prefix: string): string {
  return mkdtempSync(join(project.root, prefix));
}

describe('criterion 1: --check reads and validates --network-config before the observations verdict', () => {
  const configMissing = (dir: string): string => join(dir, 'nonexistent-network-config.json');

  function assertHaltNamesConfig(result: CliResult, configPath: string): void {
    expect(result.status, 'stdout: ' + result.stdout + ' stderr: ' + result.stderr).toBe(1);
    expect(result.stderr).toContain('HALT:');
    expect(result.stderr).toContain(configPath);
    expect(result.stdout).not.toContain('MISSING');
    expect(result.stderr).not.toContain('MISSING');
  }

  test('an unreadable --network-config exits 1 HALT naming the path and never prints MISSING, observations absent', () => {
    const dir = tempDir('ppr-c1a-');
    try {
      const outDir = join(dir, '00-network');
      mkdirSync(outDir, { recursive: true });
      const configPath = configMissing(dir);
      assertHaltNamesConfig(
        run('build-providers.ts', ['--check', '--network-config', configPath, '--output-dir', outDir]),
        configPath
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('an unreadable --network-config exits 1 HALT naming the path and never prints MISSING, observations present', () => {
    const dir = tempDir('ppr-c1b-');
    try {
      const outDir = join(dir, '00-network');
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'provider-observations.json'), readFileSync(join(FIXTURES, 'observations-two-cities.json')));
      const configPath = configMissing(dir);
      assertHaltNamesConfig(
        run('build-providers.ts', ['--check', '--network-config', configPath, '--output-dir', outDir]),
        configPath
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('criterion 2: a readable config with no observations answers exit 3 MISSING provider-observations.json', () => {
  test('the MISSING verdict holds when --output-dir does not exist', () => {
    const dir = tempDir('ppr-c2-');
    try {
      const result = run('build-providers.ts', [
        '--check',
        '--network-config', join(project.root, 'fixtures', 'config-two-review-cities.json'),
        '--output-dir', join(dir, 'no-such-output-dir')
      ]);
      expect(result.status, 'stdout: ' + result.stdout + ' stderr: ' + result.stderr).toBe(3);
      expect(result.stdout).toContain('MISSING provider-observations.json');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('criterion 4: a relative path argument with a leading .. segment is refused at parse, exit 1, in each script', () => {
  // Every case runs against a file or directory that EXISTS at the location
  // the input resolves to from the child cwd, so the refusal is pinned to
  // the input string, never to a missing input.
  interface RefusalCase {
    flag: string;
    argv: string[];
    isDir?: boolean;
  }

  function assertRefusal(script: string, cases: RefusalCase[]): void {
    const parent = tempDir('ppr-c4-parent-');
    const cwd = join(parent, 'child');
    mkdirSync(cwd, { recursive: true });
    try {
      for (const [index, testCase] of cases.entries()) {
        const escaped = join(parent, 'escaped-' + index);
        if (testCase.isDir === true) {
          mkdirSync(escaped, { recursive: true });
        } else {
          writeFileSync(escaped, '{}');
        }
        const argv = testCase.argv.map((value) => (value === '..' ? '../escaped-' + index : value));
        const result = run(script, argv, cwd);
        const label = script + ' ' + testCase.flag + ': stdout: ' + result.stdout + ' stderr: ' + result.stderr;
        expect(result.status, label).toBe(1);
        expect(result.stderr, label).toContain('HALT: INPUT_PATH_REFUSED');
        expect(result.stderr, label).toContain(testCase.flag);
        expect(result.stderr, label).not.toContain('usage:');
      }
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  }

  test('build-providers.ts refuses .. for --network-config, --observations, --output-dir and --operator-ranking', () => {
    const base = ['--check', '--network-config', 'c.json', '--output-dir', 'o'];
    assertRefusal('build-providers.ts', [
      { flag: '--network-config', argv: ['--check', '--network-config', '..', '--output-dir', 'o'] },
      { flag: '--observations', argv: [...base, '--observations', '..'] },
      { flag: '--output-dir', argv: ['--check', '--network-config', 'c.json', '--output-dir', '..'], isDir: true },
      { flag: '--operator-ranking', argv: [...base, '--operator-ranking', '..'] }
    ]);
  });

  test('build-pools.ts refuses .. for --network-config, --output-dir, --observations, --ownership and --about-titles', () => {
    const checkBase = ['--check', '--network-config', 'c.json', '--output-dir', 'o'];
    assertRefusal('build-pools.ts', [
      { flag: '--network-config', argv: ['--check', '--network-config', '..', '--output-dir', 'o'] },
      { flag: '--output-dir', argv: ['--check', '--network-config', 'c.json', '--output-dir', '..'], isDir: true },
      { flag: '--observations', argv: [...checkBase, '--observations', '..'] },
      { flag: '--ownership', argv: ['--network-config', 'c.json', '--output-dir', 'o', '--observations', 'p.json', '--ownership', '..'] },
      { flag: '--about-titles', argv: ['--about-titles', '..', '--network-config', 'c.json', '--output-dir', 'o'] }
    ]);
  });

  test('dilutor-fit.ts refuses .. for --network-config, --output-dir, --out and --judgments', () => {
    assertRefusal('dilutor-fit.ts', [
      { flag: '--network-config', argv: ['--check', '--network-config', '..', '--output-dir', 'o'] },
      { flag: '--output-dir', argv: ['--check', '--network-config', 'c.json', '--output-dir', '..'], isDir: true },
      { flag: '--out', argv: ['--preview', '--network-config', 'c.json', '--output-dir', 'o', '--out', '..'] },
      { flag: '--judgments', argv: ['--freeze', '--network-config', 'c.json', '--output-dir', 'o', '--judgments', '..'] }
    ]);
  });

  test('topic-facts.ts refuses .. for --network-config, --output-dir, --out and --judgments', () => {
    assertRefusal('topic-facts.ts', [
      { flag: '--network-config', argv: ['--check', '--network-config', '..', '--output-dir', 'o'] },
      { flag: '--output-dir', argv: ['--check', '--network-config', 'c.json', '--output-dir', '..'], isDir: true },
      { flag: '--out', argv: ['--preview', '--network-config', 'c.json', '--output-dir', 'o', '--out', '..'] },
      { flag: '--judgments', argv: ['--freeze', '--network-config', 'c.json', '--output-dir', 'o', '--judgments', '..'] }
    ]);
  });

  test('build-providers.ts refuses ./../x the same way: no-op leading ./ segments do not hide the escape', () => {
    const parent = tempDir('ppr-c4-dotslash-');
    const cwd = join(parent, 'child');
    mkdirSync(cwd, { recursive: true });
    writeFileSync(join(parent, 'escaped.json'), '{}');
    try {
      const result = run('build-providers.ts', ['--check', '--network-config', './../escaped.json', '--output-dir', 'o'], cwd);
      expect(result.status, 'stderr: ' + result.stderr).toBe(1);
      expect(result.stderr).toContain('HALT: INPUT_PATH_REFUSED');
      expect(result.stderr).toContain('--network-config');
    } finally {
      rmSync(parent, { recursive: true, force: true });
    }
  });

  test('a non-path flag is never path-resolved: --pages ../x stays the enum parse error, exit 2', () => {
    const dir = tempDir('ppr-c4-pages-');
    try {
      const result = run('dilutor-fit.ts', ['--check', '--network-config', 'c.json', '--output-dir', 'o', '--pages', '../x'], dir);
      expect(result.status, 'stderr: ' + result.stderr).toBe(2);
      expect(result.stderr).not.toContain('INPUT_PATH_REFUSED');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('criterion 5: docs run every script command from the repo root', () => {
  function markdownFiles(dir: string): string[] {
    return readdirSync(dir, { recursive: true })
      .map(String)
      .filter((entry) => entry.endsWith('.md'))
      .map((entry) => join(dir, entry))
      .filter((entry) => statSync(entry).isFile());
  }

  test('no file under the skill tells the reader to run a script from the skill directory', () => {
    const offenders = markdownFiles(SKILL_DIR).filter((file) => /skill directory/i.test(readFileSync(file, 'utf8')));
    expect(offenders).toEqual([]);
  });

  test('every documented invocation of a skill script names the repo-root script path', () => {
    const offenders: string[] = [];
    for (const file of markdownFiles(SKILL_DIR)) {
      const content = readFileSync(file, 'utf8');
      for (const match of content.matchAll(/bun\s+\n?\s*(\S*(?:build-providers|build-pools|dilutor-fit|topic-facts|probe-source)\.ts)/g)) {
        if (!match[1].startsWith('.claude/skills/arch-discover-providers/scripts/')) {
          offenders.push(file + ': ' + match[0].replace(/\n/g, ' '));
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
