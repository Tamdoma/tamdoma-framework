
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { pathToFileURL } from 'url';

import { formatResult } from '../infrastructure/enforcement/engine';
import { resolveSkillPath } from '../infrastructure/enforcement/normalize';
import parallelExecutionRule from '../infrastructure/enforcement/rules/parallel-execution';
import { readSkillFrontmatter, validateParallelExecution } from '../validation/validate-parallel-execution';
import type { EnforcementResult, NormalizedInvocation, RuleResult } from '../types';

import { afterAll, test, expect } from 'bun:test';

interface StrictProbeReport {
  ok: boolean;
  relativePath?: string;
  normalizedInput?: string;
  normalizedRoot?: string;
}

interface FixtureProbeReport {
  skillPath: string | null;
  packDirectoryPath: string | null;
  packManifestPath: string | null;
  packDocPath: string | null;
  resolvedPath: string | null;
  resolvedIsFile: boolean;
  directoryResolvedPath: string | null;
  invocationTool: string;
  invocationSkillPath: string | null;
}

interface WarnProbeReport {
  skillCount: number;
  packCount: number;
}

interface DiagnosticExpectation {
  path: string;
  code: string;
}

const worktreeRoot = path.resolve(__dirname, '..', '..', '..');
const pathsModuleUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'paths.ts')).href;
const skillRegistryModuleUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'skill-registry.ts')).href;
const packRegistryModuleUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'pack-registry.ts')).href;
const normalizeModuleUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'enforcement', 'normalize.ts')).href;

function runProbe(source: string, projectDir: string): ReturnType<typeof spawnSync> {
  return spawnSync(process.execPath, ['-e', source], {
    cwd: worktreeRoot,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: projectDir,
      TAMDOMA_TEST_SPEC_ROOT: path.join(projectDir, '.spec')
    },
    encoding: 'utf8'
  });
}

function reportLine(stdout: string, marker: string): string {
  const line = stdout.split(/\r?\n/).find(candidate => candidate.startsWith(marker));
  if (!line) {
    throw new Error(`Missing ${marker} report in stdout: ${stdout}`);
  }
  return line.slice(marker.length);
}

function strictProbe(repoRoot: string, inputPath: string): StrictProbeReport {
  const result = runProbe(`
const paths = await import(${JSON.stringify(pathsModuleUrl)});
console.log('STRICT_REPORT:' + JSON.stringify(paths.strictRepoRelativePath(${JSON.stringify(inputPath)})));
`, repoRoot);
  expect(result.status, `strict probe status: ${result.stderr}`).toBe(0);
  return JSON.parse(reportLine(result.stdout.toString(), 'STRICT_REPORT:')) as StrictProbeReport;
}

function writeSkillFixtures(fixtureRoot: string): void {
  const skillDir = path.join(fixtureRoot, '.claude', 'skills', 'test-registry-path-normalization');
  const directorySkillPath = path.join(fixtureRoot, '.claude', 'skills', 'test-directory-skill', 'SKILL.md');

  fs.mkdirSync(skillDir, { recursive: true });
  fs.writeFileSync(path.join(skillDir, 'SKILL.md'), `---
name: test-registry-path-normalization
description: Fixture skill for registry path normalization coverage.
argument-kind: handoff
parallelizable: false
---

# Fixture Skill
`, 'utf8');

  fs.mkdirSync(directorySkillPath, { recursive: true });
}

function writePackFixture(fixtureRoot: string): void {
  const packDir = path.join(fixtureRoot, '.claude', 'browser-packs', 'test-registry-pack');

  fs.mkdirSync(packDir, { recursive: true });
  fs.writeFileSync(path.join(packDir, 'pack.yaml'), `id: test-registry-pack
version: "1.0.0"
status: candidate
description: Fixture browser pack for registry path normalization coverage.
inputs: []
ops:
  - op: snapshot
outputs:
  - name: result
    format: json
    description: Fixture snapshot output.
`, 'utf8');
  fs.writeFileSync(path.join(packDir, 'pack.md'), '# Fixture Pack\n', 'utf8');
}

function writeHandoffFixture(fixtureRoot: string): void {
  const handoffPath = path.join(fixtureRoot, '.spec', 'orchestrator', 'handoffs', 'registry-path-normalization.json');

  fs.mkdirSync(path.dirname(handoffPath), { recursive: true });
  fs.writeFileSync(handoffPath, `${JSON.stringify({
    $schema: 'handoff-v1',
    id: 'fixture-registry-path-normalization',
    skill: 'test-registry-path-normalization',
    mode: 'direct',
    objective: 'Verify normalized registry paths',
    inputs: {},
    verified_inputs: [],
    outputs: {
      log_path: '/.spec/testing/logs/test-registry-path-normalization/2026-11-12-run.md',
      deliverable_path: '/.spec/testing/deliverables/registry-path-normalization.md'
    },
    user_confirmation: { proceed: true }
  }, null, 2)}\n`, 'utf8');
}

function createFixtureRoot(): string {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'registry-path-normalization-'));
  writeSkillFixtures(fixtureRoot);
  writePackFixture(fixtureRoot);
  writeHandoffFixture(fixtureRoot);

  return fixtureRoot;
}

function fixtureProbe(projectDir: string): { report: FixtureProbeReport; stderr: string } {
  const result = runProbe(`
import * as fs from 'fs';
const skillRegistry = await import(${JSON.stringify(skillRegistryModuleUrl)});
const packRegistry = await import(${JSON.stringify(packRegistryModuleUrl)});
const normalize = await import(${JSON.stringify(normalizeModuleUrl)});

const skill = skillRegistry.buildSkillRegistry().skills.find(entry => entry.name === 'test-registry-path-normalization') || null;
const pack = packRegistry.buildPackRegistry().packs.find(entry => entry.id === 'test-registry-pack') || null;
const resolvedPath = normalize.resolveSkillPath('test-registry-path-normalization');
const invocation = normalize.normalizeInvocation('Skill', {
  skill: 'test-registry-path-normalization',
  args: '/.spec/orchestrator/handoffs/registry-path-normalization.json'
});
console.log('FIXTURE_REPORT:' + JSON.stringify({
  skillPath: skill?.path || null,
  packDirectoryPath: pack?.directoryPath || null,
  packManifestPath: pack?.manifestPath || null,
  packDocPath: pack?.docPath || null,
  resolvedPath,
  resolvedIsFile: resolvedPath !== null && fs.statSync(resolvedPath).isFile(),
  directoryResolvedPath: normalize.resolveSkillPath('test-directory-skill'),
  invocationTool: invocation.tool,
  invocationSkillPath: invocation.skillPath
}));
`, projectDir);
  expect(result.status, `fixture probe status: stdout=${result.stdout} stderr=${result.stderr}`).toBe(0);
  return {
    report: JSON.parse(reportLine(result.stdout.toString(), 'FIXTURE_REPORT:')) as FixtureProbeReport,
    stderr: result.stderr.toString()
  };
}

function assertFixtureReport(report: FixtureProbeReport, projectDir: string): void {
  const expectedSkillPath = '.claude/skills/test-registry-path-normalization/SKILL.md';
  const expectedResolvedPath = path.join(projectDir, expectedSkillPath);

  expect(report.skillPath, 'skill registry path').toBe(expectedSkillPath);
  expect(report.packDirectoryPath, 'pack directory path').toBe('.claude/browser-packs/test-registry-pack');
  expect(report.packManifestPath, 'pack manifest path').toBe('.claude/browser-packs/test-registry-pack/pack.yaml');
  expect(report.packDocPath, 'pack doc path').toBe('.claude/browser-packs/test-registry-pack/pack.md');
  expect(report.resolvedPath, 'resolved skill path').toBe(expectedResolvedPath);
  expect(report.resolvedIsFile, 'resolved skill path should be a file').toBeTruthy();
  expect(report.directoryResolvedPath, 'directory-shaped SKILL.md should not resolve').toBeNull();
  expect(report.invocationTool, 'Skill should canonicalize to Skill').toBe('Skill');
  expect(report.invocationSkillPath, 'Skill normalization skill path').toBe(expectedResolvedPath);
}

function mixedSeparators(inputPath: string): string {
  let separatorIndex = 0;
  return inputPath.replace(/[\\/]/g, () => separatorIndex++ % 2 === 0 ? '/' : '\\');
}

function warnProbe(fixtureRoot: string): { report: WarnProbeReport; stderr: string } {
  const result = runProbe(`
import { mock } from 'bun:test';
process.env.TAMDOMA_HOOK_MAX_CHARS = '1000';
const realPaths = await import(${JSON.stringify(pathsModuleUrl)});
mock.module(${JSON.stringify(pathsModuleUrl)}, () => ({
  ...realPaths,
  strictRepoRelativePath(inputPath: string) {
    return {
      ok: false,
      normalizedInput: realPaths.normalizePath(inputPath),
      normalizedRoot: realPaths.normalizePath(realPaths.repoRoot())
    };
  }
}));

const skillRegistry = await import(${JSON.stringify(skillRegistryModuleUrl)});
const packRegistry = await import(${JSON.stringify(packRegistryModuleUrl)});
console.log('WARN_REPORT:' + JSON.stringify({
  skillCount: skillRegistry.buildSkillRegistry().skills.length,
  packCount: packRegistry.buildPackRegistry().packs.length
}));
`, fixtureRoot);
  expect(result.status, `warn probe status: stdout=${result.stdout} stderr=${result.stderr}`).toBe(0);
  return {
    report: JSON.parse(reportLine(result.stdout.toString(), 'WARN_REPORT:')) as WarnProbeReport,
    stderr: result.stderr.toString()
  };
}

function diagnosticInvocation(skillPath: string): NormalizedInvocation {
  return {
    tool: 'Skill',
    skillName: 'test-verify',
    skillNameFromText: null,
    subagentType: 'skill',
    taskPrompt: '',
    handoffPath: null,
    handoff: null,
    skillPath,
    filePath: null,
    content: null,
    model: null,
    command: null,
    raw: {}
  };
}

function enforcementResult(ruleResult: RuleResult): EnforcementResult {
  return {
    allowed: ruleResult.blocks.length === 0,
    blocks: ruleResult.blocks,
    warnings: ruleResult.warnings,
    notices: ruleResult.notices,
    updatedInput: ruleResult.updatedInput,
    blockedBy: ruleResult.blocks.length > 0 ? parallelExecutionRule.id : null
  };
}

console.log('\nRegistry Path Normalization Tests');
console.log('='.repeat(50));

test('strict repo-relative conversion accepts contained Windows, POSIX, UNC, and drive-case paths', () => {
  const cases = [
    { root: 'C:\\repo', input: 'C:/repo/.claude/skills/test/SKILL.md', relativePath: '.claude/skills/test/SKILL.md' },
    { root: '/repo', input: '/repo/.claude/skills/test/SKILL.md', relativePath: '.claude/skills/test/SKILL.md' },
    { root: '\\\\server\\share\\repo', input: '//server/share/repo/.claude/skills/test/SKILL.md', relativePath: '.claude/skills/test/SKILL.md' },
    { root: 'c:/repo', input: 'C:/Repo/.claude/skills/test/SKILL.md', relativePath: '.claude/skills/test/SKILL.md' }
  ];

  for (const probeCase of cases) {
    expect(strictProbe(probeCase.root, probeCase.input), `contained path ${probeCase.input}`).toEqual({ ok: true, relativePath: probeCase.relativePath });
  }
});

test('strict repo-relative conversion rejects root, sibling, drive, POSIX, and UNC escapes', () => {
  const cases = [
    { root: 'C:/repo', input: 'C:/repo' },
    { root: 'C:/repo', input: 'C:/repository/.claude/skills/test/SKILL.md' },
    { root: 'C:/repo', input: 'D:/repo/.claude/skills/test/SKILL.md' },
    { root: '/repo', input: '/outside/.claude/skills/test/SKILL.md' },
    { root: '//server/share/repo', input: '//server/share/other/.claude/skills/test/SKILL.md' }
  ];

  for (const probeCase of cases) {
    const report = strictProbe(probeCase.root, probeCase.input);
    expect(report.ok, `outside path ${probeCase.input}`).toBe(false);
    expect(report.normalizedInput, 'normalized input').toBe(probeCase.input.replace(/\\/g, '/'));
    expect(report.normalizedRoot, 'normalized root').toBe(probeCase.root.replace(/\\/g, '/'));
  }
});

const fixtureRoot = createFixtureRoot();

test('native fixture stores exact registry paths and resolves only SKILL.md files', () => {
    const probe = fixtureProbe(fixtureRoot);
    assertFixtureReport(probe.report, fixtureRoot);
    expect(probe.stderr.includes('registry-path-outside-root'), 'valid paths should not warn').toBe(false);
  });

  if (process.platform === 'win32') {
    const forward = fixtureRoot.replace(/\\/g, '/');
    const variants = [
      forward,
      fixtureRoot.replace(/\//g, '\\'),
      mixedSeparators(fixtureRoot),
      `${fixtureRoot[0] === fixtureRoot[0].toLowerCase() ? fixtureRoot[0].toUpperCase() : fixtureRoot[0].toLowerCase()}${fixtureRoot.slice(1)}`
    ];

    for (const projectDir of variants) {
      test(`Windows separator matrix: ${projectDir}`, () => {
        const probe = fixtureProbe(projectDir);
        assertFixtureReport(probe.report, projectDir);
        expect(probe.stderr.includes('registry-path-outside-root'), 'valid matrix path should not warn').toBe(false);
      });
    }
  } else {
    console.log('  - Windows separator matrix skipped (non-Windows host)');
  }

  test('registries warn once each and skip entries whose strict conversion fails', () => {
    fs.rmSync(path.join(fixtureRoot, '.claude', 'skills', 'test-directory-skill'), { recursive: true, force: true });
    const probe = warnProbe(fixtureRoot);
    const warningLines = probe.stderr.split(/\r?\n/).filter(line => line.includes('[registry-path-outside-root]'));
    expect(probe.report.skillCount, 'failed skill conversion should skip entry').toBe(0);
    expect(probe.report.packCount, 'failed pack conversion should skip entry').toBe(0);
    expect(warningLines.length, 'one warning per registry entry').toBe(2);
    for (const line of warningLines) {
      expect(line, 'warning path metadata').toContain('path=');
      expect(line, 'warning root metadata').toContain('repo_root=');
      expect(line, 'warning computed metadata').toContain('computed=');
    }
  });
afterAll(() => {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});

test('resolver returns a regular registered SKILL.md file and null for an unknown skill', () => {
  const resolvedPath = resolveSkillPath('test-verify');
  expect(resolvedPath !== null, 'registered skill should resolve').toBeTruthy();
  if (resolvedPath === null) throw new Error('registered skill should resolve');
  expect(fs.statSync(resolvedPath).isFile(), 'registered skill should resolve to a file').toBeTruthy();
  expect(resolveSkillPath('test-registry-path-normalization-missing'), 'unknown skill should not resolve').toBeNull();
});

const diagnosticRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'registry-path-diagnostics-'));
const directoryPath = path.join(diagnosticRoot, 'directory-SKILL.md');
const missingPath = path.join(diagnosticRoot, 'missing-SKILL.md');
const noFrontmatterPath = path.join(diagnosticRoot, 'no-frontmatter-SKILL.md');
const parseErrorPath = path.join(diagnosticRoot, 'parse-error-SKILL.md');
fs.mkdirSync(directoryPath);
fs.writeFileSync(noFrontmatterPath, '# No frontmatter\n', 'utf8');
fs.writeFileSync(parseErrorPath, '---\nname: [\n---\n', 'utf8');

test('frontmatter reader adapter preserves null and parse-error compatibility', () => {
    expect(readSkillFrontmatter(directoryPath), 'directory adapter result').toBeNull();
    expect(readSkillFrontmatter(missingPath), 'missing adapter result').toBeNull();
    expect(readSkillFrontmatter(noFrontmatterPath), 'no-frontmatter adapter result').toBeNull();
    const parseError = readSkillFrontmatter(parseErrorPath);
    expect(parseError !== null, 'parse error adapter should preserve the error object').toBeTruthy();
    if (parseError === null) throw new Error('parse error adapter should preserve the error object');
    expect(typeof parseError._error, 'parse error adapter detail').toBe('string');
  });

  const expectations: DiagnosticExpectation[] = [
    { path: missingPath, code: 'skill-not-found' },
    { path: directoryPath, code: 'skill-path-unreadable' },
    { path: noFrontmatterPath, code: 'skill-frontmatter-missing' },
    { path: parseErrorPath, code: 'frontmatter-parse-error' }
  ];

  for (const expectation of expectations) {
    test(`${expectation.code} stays fail-closed and propagates through the rule envelope`, () => {
      const validation = validateParallelExecution({
        taskContent: '',
        fullSkillPath: expectation.path,
        skillName: 'test-verify'
      });
      expect(validation.allowed, `${expectation.code} allowed`).toBe(false);
      expect(validation.code, `${expectation.code} validator code`).toBe(expectation.code);
      expect(validation.message?.includes('[tamdoma]'), `${expectation.code} validator message envelope`).toBe(false);

      const ruleResult = parallelExecutionRule.run(diagnosticInvocation(expectation.path), { phase: 'pre', sessionId: null });
      if (ruleResult === null || ruleResult instanceof Promise) throw new Error('parallel-execution rule should return synchronously');
      expect(ruleResult.blocks.length, `${expectation.code} rule block count`).toBe(1);
      expect(ruleResult.blocks[0].code, `${expectation.code} rule code`).toBe(expectation.code);

      const formatted = formatResult(enforcementResult(ruleResult));
      expect((formatted.match(/\[tamdoma\]\[BLOCK\]/g) || []).length, `${expectation.code} envelope count`).toBe(1);
      expect(formatted.startsWith(`[tamdoma][BLOCK][${expectation.code}] `), `${expectation.code} formatted prefix`).toBeTruthy();
    });
  }
afterAll(() => {
  fs.rmSync(diagnosticRoot, { recursive: true, force: true });
});

