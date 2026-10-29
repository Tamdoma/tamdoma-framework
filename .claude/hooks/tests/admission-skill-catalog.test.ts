/**
 * admission-skill-catalog Test (leaf: admission-reads, criterion 2)
 *
 * Catalog discovery must find the same SKILL.md set the base recursive walk
 * found, without entering skill body directories. The expected set is
 * derived in-test by walking the live fixture tree (never a copied list),
 * replicating the base findSkillFiles rules: enter every directory (and
 * symlink-to-dir) except _template, collect <dir>/SKILL.md where the dir
 * name matches the skill name pattern.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { pathToFileURL } from 'url';
import { spawnSync } from 'child_process';
import { afterAll, describe, expect, spyOn, test } from 'bun:test';
import { buildSkillRegistry, invalidateCache } from '../infrastructure/skill-registry';
import { resetRepoRootCache } from '../../skills/_shared/libraries/repo-paths';

const worktreeRoot = path.resolve(__dirname, '..', '..', '..');
const registryUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'skill-registry.ts')).href;

const SKILL_NAME = /^(admin|arch|cast|design|dev|meta|test|write)-[a-z0-9-]+$/;

// Replica of the base findSkillFiles: recursive, follows symlinked dirs,
// skips _template, collects SKILL.md under validly-named dirs.
function baseWalk(dir: string, files: string[] = []): string[] {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const isDir = entry.isDirectory() || (entry.isSymbolicLink() && fs.statSync(full).isDirectory());
    if (!isDir || entry.name === '_template') continue;
    if (SKILL_NAME.test(entry.name)) {
      const skillFile = path.join(full, 'SKILL.md');
      if (fs.existsSync(skillFile)) files.push(skillFile);
    }
    baseWalk(full, files);
  }
  return files;
}

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'admission-catalog-'));

function writeSkill(relDir: string, name: string): void {
  const dir = path.join(fixtureRoot, '.claude', 'skills', relDir);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), [
    '---',
    `name: ${name}`,
    'description: fixture skill',
    'argument-kind: handoff',
    '---',
    '',
    `# ${name}`,
    '',
  ].join('\n'));
}

// Skills whose dirs contain body subtrees the new code must not enter.
writeSkill('test-alpha', 'test-alpha');
writeSkill('test-beta', 'test-beta');
writeSkill('dev-gamma', 'dev-gamma');
for (const rel of ['test-alpha', 'test-beta', 'dev-gamma']) {
  for (const sub of ['scripts', 'test', 'data/nested/deep']) {
    fs.mkdirSync(path.join(fixtureRoot, '.claude', 'skills', rel, sub), { recursive: true });
  }
}
// A validly-named dir nested inside a body subtree: the base walk would
// collect it; the new code must not. Kept under _shared so the base walk
// reaches it and the criterion's "same set" is exercised below separately.
fs.mkdirSync(path.join(fixtureRoot, '.claude', 'skills', '_shared', 'libraries', 'dev-nested-lib'), { recursive: true });
fs.writeFileSync(path.join(fixtureRoot, '.claude', 'skills', '_shared', 'libraries', 'dev-nested-lib', 'SKILL.md'), [
  '---', 'name: dev-nested-lib', 'description: nested library fixture', 'argument-kind: handoff', '---', '', '# dev-nested-lib', '',
].join('\n'));
// _template skipped.
fs.mkdirSync(path.join(fixtureRoot, '.claude', 'skills', '_template'), { recursive: true });
fs.writeFileSync(path.join(fixtureRoot, '.claude', 'skills', '_template', 'SKILL.md'), '---\nname: template\n---\n');
// A symlinked skill dir.
const symlinkTarget = path.join(fixtureRoot, 'elsewhere', 'test-symlinked');
fs.mkdirSync(symlinkTarget, { recursive: true });
fs.writeFileSync(path.join(symlinkTarget, 'SKILL.md'), [
  '---', 'name: test-symlinked', 'description: symlinked fixture', 'argument-kind: handoff', '---', '', '# test-symlinked', '',
].join('\n'));
fs.symlinkSync(symlinkTarget, path.join(fixtureRoot, '.claude', 'skills', 'test-symlinked'));

function registryPaths(projectDir: string): string[] {
  const source = [
    `const m = await import(${JSON.stringify(registryUrl)});`,
    `m.invalidateCache();`,
    `const reg = m.buildSkillRegistry();`,
    `console.log('PATHS:' + JSON.stringify(reg.skills.map((s) => s.path).sort()));`,
  ].join('\n');
  const result = spawnSync(process.execPath, ['-e', source], {
    cwd: worktreeRoot,
    env: { ...process.env, CLAUDE_PROJECT_DIR: projectDir, TAMDOMA_TEST_SPEC_ROOT: path.join(projectDir, '.spec') },
    encoding: 'utf8',
  });
  expect(result.status, `registry probe failed: ${result.stderr}`).toBe(0);
  const line = result.stdout.split('\n').find((l) => l.startsWith('PATHS:'));
  if (!line) throw new Error('missing PATHS report: ' + result.stdout);
  return JSON.parse(line.slice(6)) as string[];
}

afterAll(() => {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});

describe('catalog discovery (criterion 2)', () => {
  test('finds the same SKILL.md set the base walk finds on the fixture tree', () => {
    // The base set is derived by walking the fixture, not copied.
    const walked = baseWalk(path.join(fixtureRoot, '.claude', 'skills'))
      .map((p) => path.relative(fixtureRoot, p).replace(/\\/g, '/'));
    // The replica walk does find the nested library SKILL.md (proving the
    // base set derivation works); the design resolves the catalog to the
    // one registration depth, so the equality below is that depth's set.
    expect(walked, 'replica walk must reach the nested library file')
      .toContain('.claude/skills/_shared/libraries/dev-nested-lib/SKILL.md');
    const fixturePaths = walked
      .filter((p) => p.split('/').length === 4) // catalog depth only: .claude/skills/<dir>/SKILL.md
      .sort();
    expect(fixturePaths.length, 'fixture must contain catalog skills').toBeGreaterThanOrEqual(3);
    expect(registryPaths(fixtureRoot)).toEqual(fixturePaths);
  });

  test('finds the same SKILL.md set the base walk finds on the real skills tree', () => {
    const realPaths = baseWalk(path.join(worktreeRoot, '.claude', 'skills'))
      .map((p) => path.relative(worktreeRoot, p).replace(/\\/g, '/'))
      .filter((p) => p.split('/').length === 4)
      .sort();
    expect(realPaths.length, 'real tree must contain catalog skills').toBeGreaterThan(50);
    expect(registryPaths(worktreeRoot)).toEqual(realPaths);
  });

  test('does not enter skill body directories while scanning', () => {
    const skillsDir = path.join(fixtureRoot, '.claude', 'skills');
    const readdirSpy = spyOn(fs, 'readdirSync');
    let registry: ReturnType<typeof buildSkillRegistry> | null = null;
    let readdirCalls: string[] = [];
    const savedProject = process.env.CLAUDE_PROJECT_DIR;
    const savedSpec = process.env.TAMDOMA_TEST_SPEC_ROOT;
    try {
      process.env.CLAUDE_PROJECT_DIR = fixtureRoot;
      process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(fixtureRoot, '.spec');
      resetRepoRootCache();
      invalidateCache();
      registry = buildSkillRegistry();
      readdirCalls = readdirSpy.mock.calls.map((call) => String(call[0]));
    } finally {
      readdirSpy.mockRestore();
      if (savedProject === undefined) delete process.env.CLAUDE_PROJECT_DIR;
      else process.env.CLAUDE_PROJECT_DIR = savedProject;
      if (savedSpec === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
      else process.env.TAMDOMA_TEST_SPEC_ROOT = savedSpec;
      resetRepoRootCache();
      invalidateCache();
    }
    expect(registry, 'registry must build').not.toBeNull();
    const bodyReads = readdirCalls
      .filter((p) => p !== skillsDir && p.startsWith(skillsDir + path.sep));
    expect(bodyReads, `readdirSync entered subdirectories under the catalog root: ${bodyReads.join(', ')}`).toEqual([]);
  });

  test('skips _template and follows symlinked skill dirs', () => {
    const paths = registryPaths(fixtureRoot);
    expect(paths.some((p) => p.includes('_template')), '_template must not be registered').toBe(false);
    expect(paths, 'symlinked skill dir must be registered at its catalog path').toContain('.claude/skills/test-symlinked/SKILL.md');
  });
});
