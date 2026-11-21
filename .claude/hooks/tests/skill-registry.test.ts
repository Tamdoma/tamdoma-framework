import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { pathToFileURL } from 'url';
import { afterAll, test, expect } from 'bun:test';
import { extractFrontmatter, isFrontmatterError } from '../infrastructure/frontmatter-utils';
interface SkillRegistryProbeReport {
  dupPath: string | null;
  dupName: string | null;
  firstDupPath: string | null;
  dupCount: number;
  aliasMapDup: string | null;
  nameMapPath: string | null;
  aliasName: string | null;
  aliasPath: string | null;
  aliasResolvedFrom: string | null;
  directTargetHasMarker: boolean;
  cachedEntryHasMarker: boolean;
  latePath: string | null;
  lateName: string | null;
  dupAfterPath: string | null;
  firstDupAfterPath: string | null;
  cachedNameMapLatePath: string | null;
  cachedNameMapDupAfterPath: string | null;
  protoToString: unknown;
  protoConstructor: unknown;
  protoHasOwn: unknown;
  handoffKind: string | null;
  positionalKind: string | null;
  missingKind: string | null;
  invalidKind: string | null;
  validDocs: Array<{ library: string; query: string; version_source: string; source_url?: string; subject?: string }> | null;
  malformedDocs: Array<{ library: string; query: string; version_source: string; source_url?: string }> | null;
  badReadsObject: unknown;
  badReadsMode: unknown;
}
const worktreeRoot = path.resolve(__dirname, '..', '..', '..');
const skillRegistryModuleUrl = pathToFileURL(path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'skill-registry.ts')).href;
function runProbe(source: string, projectDir: string) {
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
  const newline = String.fromCharCode(10);
  const found = stdout.split(newline).find(function (candidate) { return candidate.startsWith(marker); });
  if (!found) {
    throw new Error('Missing ' + marker + ' report in stdout: ' + stdout);
  }
  return found.slice(marker.length);
}
function writeSkill(fixtureRoot: string, dirName: string, frontmatterLines: string[], argumentKind: string | null = 'handoff'): void {
  const dir = path.join(fixtureRoot, '.claude', 'skills', dirName);
  fs.mkdirSync(dir, { recursive: true });
  const newline = String.fromCharCode(10);
  const fmLines = argumentKind === null ? frontmatterLines : frontmatterLines.concat(['argument-kind: ' + argumentKind]);
  const contentLines = ['---'].concat(fmLines, ['---', '', '# Fixture', '']);
  fs.writeFileSync(path.join(dir, 'SKILL.md'), contentLines.join(newline), 'utf8');
}
function createFixtureRoot(): string {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-registry-'));
  writeSkill(fixtureRoot, 'test-alias-target', ['name: test-alias-target', 'description: Fixture alias target.', 'aliases:', '  - test-alias-entry', '  - test-dup-skill']);
  writeSkill(fixtureRoot, 'test-dup-alpha', ['name: test-dup-skill', 'description: Fixture duplicate alpha.']);
  writeSkill(fixtureRoot, 'test-dup-beta', ['name: test-dup-skill', 'description: Fixture duplicate beta.']);
  writeSkill(fixtureRoot, 'test-kind-positional', ['name: test-kind-positional', 'description: Fixture positional kind.'], 'positional');
  writeSkill(fixtureRoot, 'test-kind-missing', ['name: test-kind-missing', 'description: Fixture missing kind.'], null);
  writeSkill(fixtureRoot, 'test-kind-invalid', ['name: test-kind-invalid', 'description: Fixture invalid kind.'], 'bogus');
  writeSkill(fixtureRoot, 'test-docs-valid', ['name: test-docs-valid', 'description: Fixture valid docs.', 'docs:', '  - library: astro', '    query: upgrade', '    version_source: installed:astro', '  - library: wrangler', '    query: deploy', '    version_source: file:data/wrangler-version.txt', '    source_url: https://developers.cloudflare.com/workers/', '    subject: Cloudflare Wrangler CLI']);
  writeSkill(fixtureRoot, 'test-docs-malformed', ['name: test-docs-malformed', 'description: Fixture malformed docs.', 'docs:', '  - library: astro', '    version_source: installed:astro', '  - library: wrangler', '    query: deploy', '    version_source: bogus']);
  writeSkill(fixtureRoot, 'test-reads-bad-object', ['name: test-reads-bad-object', 'description: Fixture bad reads object.', 'batch:', '  parent: x', '  reads: 5']);
  writeSkill(fixtureRoot, 'test-reads-bad-mode', ['name: test-reads-bad-mode', 'description: Fixture bad reads mode.', 'batch:', '  parent: x', '  reads:', '    create: spec_path']);
  return fixtureRoot;
}
function skillRegistryProbe(projectDir: string): SkillRegistryProbeReport {
  const newline = String.fromCharCode(10);
  const probeLines = [
    "import * as fs from 'fs';",
    "import * as path from 'path';",
    "const skillRegistry = await import(" + JSON.stringify(skillRegistryModuleUrl) + ");",
    "const dup = skillRegistry.getSkillByName('test-dup-skill');",
    "const freshBefore = skillRegistry.buildSkillRegistry();",
    "const firstDup = freshBefore.skills.find(function (entry) { return entry.name === 'test-dup-skill'; }) || null;",
    "const dupCount = freshBefore.skills.filter(function (entry) { return entry.name === 'test-dup-skill'; }).length;",
    "const aliasMapDup = freshBefore.aliasMap['test-dup-skill'] || null;",
    "const nameMapPath = freshBefore.nameMap['test-dup-skill'].path;",
    "const aliasCopy = skillRegistry.getSkillByName('test-alias-entry');",
    "const directTarget = skillRegistry.getSkillByName('test-alias-target');",
    "const cachedEntry = skillRegistry.getSkillRegistry().skills.find(function (entry) { return entry.name === 'test-alias-target'; }) || null;",
    "skillRegistry.invalidateCache();",
    "const lateDir = path.join(process.env.CLAUDE_PROJECT_DIR, '.claude', 'skills', 'test-late-skill');",
    "fs.mkdirSync(lateDir, { recursive: true });",
    "fs.writeFileSync(path.join(lateDir, 'SKILL.md'), ['---', 'name: test-late-skill', 'description: Fixture late skill.', 'argument-kind: handoff', '---', '', '# Fixture', ''].join(String.fromCharCode(10)), 'utf8');",
    "skillRegistry.invalidateCache();",
    "const late = skillRegistry.getSkillByName('test-late-skill');",
    "const dupAfter = skillRegistry.getSkillByName('test-dup-skill');",
    "const freshAfter = skillRegistry.buildSkillRegistry();",
    "const firstDupAfter = freshAfter.skills.find(function (entry) { return entry.name === 'test-dup-skill'; }) || null;",
    "const cachedRegistry = skillRegistry.getSkillRegistry();",
    "const cachedNameMapLatePath = cachedRegistry.nameMap['test-late-skill'].path;",
    "const cachedNameMapDupAfterPath = cachedRegistry.nameMap['test-dup-skill'].path;",
    "const protoToString = skillRegistry.getSkillByName('toString');",
    "const protoConstructor = skillRegistry.getSkillByName('constructor');",
    "const protoHasOwn = skillRegistry.getSkillByName('hasOwnProperty');",
    "const handoffSkill = skillRegistry.getSkillByName('test-alias-target');",
    "const positionalSkill = skillRegistry.getSkillByName('test-kind-positional');",
    "const missingSkill = skillRegistry.getSkillByName('test-kind-missing');",
    "const invalidSkill = skillRegistry.getSkillByName('test-kind-invalid');",
    "const validSkill = skillRegistry.getSkillByName('test-docs-valid');",
    "const malformedSkill = skillRegistry.getSkillByName('test-docs-malformed');",
    "const badReadsObjectSkill = skillRegistry.getSkillByName('test-reads-bad-object');",
    "const badReadsModeSkill = skillRegistry.getSkillByName('test-reads-bad-mode');",
    "console.log('SKILL_REGISTRY_REPORT:' + JSON.stringify({ dupPath: dup ? dup.path : null, dupName: dup ? dup.name : null, firstDupPath: firstDup ? firstDup.path : null, dupCount: dupCount, aliasMapDup: aliasMapDup, nameMapPath: nameMapPath, aliasName: aliasCopy ? aliasCopy.name : null, aliasPath: aliasCopy ? aliasCopy.path : null, aliasResolvedFrom: aliasCopy ? (aliasCopy.resolvedFromAlias || null) : null, directTargetHasMarker: directTarget ? ('resolvedFromAlias' in directTarget) : false, cachedEntryHasMarker: cachedEntry ? ('resolvedFromAlias' in cachedEntry) : false, latePath: late ? late.path : null, lateName: late ? late.name : null, dupAfterPath: dupAfter ? dupAfter.path : null, firstDupAfterPath: firstDupAfter ? firstDupAfter.path : null, cachedNameMapLatePath: cachedNameMapLatePath, cachedNameMapDupAfterPath: cachedNameMapDupAfterPath, protoToString: protoToString, protoConstructor: protoConstructor, protoHasOwn: protoHasOwn, handoffKind: handoffSkill ? handoffSkill.argumentKind : null, positionalKind: positionalSkill ? positionalSkill.argumentKind : null, missingKind: missingSkill ? missingSkill.argumentKind : null, invalidKind: invalidSkill ? invalidSkill.argumentKind : null, validDocs: validSkill ? validSkill.docs : null, malformedDocs: malformedSkill ? malformedSkill.docs : null, badReadsObject: badReadsObjectSkill, badReadsMode: badReadsModeSkill }));"
  ];
  const probeSource = probeLines.join(newline);
  const result = runProbe(probeSource, projectDir);
  expect(result.status, 'skill registry probe status: stdout=' + result.stdout + ' stderr=' + result.stderr).toBe(0);
  return JSON.parse(reportLine(result.stdout, 'SKILL_REGISTRY_REPORT:')) as SkillRegistryProbeReport;
}
console.log('Skill Registry Tests');
console.log('==================================================');
const fixtureRoot = createFixtureRoot();
afterAll(function () {
  fs.rmSync(fixtureRoot, { recursive: true, force: true });
});
test('duplicate names return first registered, aliases return copies, and invalidation rebuilds nameMap', function () {
  const report = skillRegistryProbe(fixtureRoot);
  const alphaSuffix = path.join('test-dup-alpha', 'SKILL.md');
  const betaSuffix = path.join('test-dup-beta', 'SKILL.md');
  const aliasTargetSuffix = path.join('test-alias-target', 'SKILL.md');
  const lateSuffix = path.join('test-late-skill', 'SKILL.md');
  expect(report.dupCount, 'duplicate setup count').toBe(2);
  expect(report.aliasMapDup, 'alias over duplicate exists').toBe('test-alias-target');
  expect(report.dupName, 'duplicate direct name').toBe('test-dup-skill');
  expect(report.dupPath, 'getSkillByName matches find first').toBe(report.firstDupPath);
  expect(report.nameMapPath, 'nameMap matches find first').toBe(report.firstDupPath);
  const firstIsAlpha = report.firstDupPath ? report.firstDupPath.endsWith(alphaSuffix) : false;
  const firstIsBeta = report.firstDupPath ? report.firstDupPath.endsWith(betaSuffix) : false;
  expect(firstIsAlpha || firstIsBeta, 'first dup is alpha or beta, got ' + report.firstDupPath).toBe(true);
  expect(report.dupPath === report.aliasPath, 'direct wins over alias').toBe(false);
  expect(report.aliasName, 'alias copy name').toBe('test-alias-target');
  expect(report.aliasPath ? report.aliasPath.endsWith(aliasTargetSuffix) : false, 'alias copy path, got ' + report.aliasPath).toBe(true);
  expect(report.aliasResolvedFrom, 'alias copy marker').toBe('test-alias-entry');
  expect(report.directTargetHasMarker, 'direct target should have no marker').toBe(false);
  expect(report.cachedEntryHasMarker, 'registry entry should have no marker').toBe(false);
  expect(report.lateName, 'late skill name after invalidation').toBe('test-late-skill');
  expect(report.latePath ? report.latePath.endsWith(lateSuffix) : false, 'late skill resolves, got ' + report.latePath).toBe(true);
  expect(report.dupAfterPath, 'duplicate after matches find after').toBe(report.firstDupAfterPath);
  expect(report.cachedNameMapDupAfterPath, 'cached nameMap matches find after').toBe(report.firstDupAfterPath);
  expect(report.cachedNameMapLatePath ? report.cachedNameMapLatePath.endsWith(lateSuffix) : false, 'cached nameMap rebuilds late skill, got ' + report.cachedNameMapLatePath).toBe(true);
  expect(report.protoToString, 'Object.prototype member toString must not resolve').toBeNull();
  expect(report.protoConstructor, 'Object.prototype member constructor must not resolve').toBeNull();
  expect(report.protoHasOwn, 'Object.prototype member hasOwnProperty must not resolve').toBeNull();
});
test('argument-kind parses valid values and nulls missing or invalid values', function () {
  const report = skillRegistryProbe(fixtureRoot);
  expect(report.handoffKind, 'handoff kind').toBe('handoff');
  expect(report.positionalKind, 'positional kind').toBe('positional');
  expect(report.missingKind, 'missing kind null').toBeNull();
  expect(report.invalidKind, 'invalid kind null').toBeNull();
});
test('docs parses valid entries and nulls malformed entries', function () {
  const report = skillRegistryProbe(fixtureRoot);
  expect(report.validDocs?.length, 'valid docs length').toBe(2);
  expect(report.validDocs?.[0], 'valid docs first entry').toEqual({ library: 'astro', query: 'upgrade', version_source: 'installed:astro' });
  expect(report.validDocs?.[1], 'valid docs second entry').toEqual({ library: 'wrangler', query: 'deploy', version_source: 'file:data/wrangler-version.txt', source_url: 'https://developers.cloudflare.com/workers/', subject: 'Cloudflare Wrangler CLI' });
  expect(report.malformedDocs, 'malformed docs null').toBeNull();
});
test('batch.reads rejects non-object reads and non-list mode values', function () {
  const report = skillRegistryProbe(fixtureRoot);
  expect(report.badReadsObject, 'non-object reads rejected').toBeNull();
  expect(report.badReadsMode, 'non-list mode value rejected').toBeNull();
});
test('batch.reads real batch skills declare non-empty mode lists', function () {
  const skillNames = ['write-batch', 'arch-template-build-batch', 'design-compose-batch'];
  for (const skillName of skillNames) {
    const filePath = path.join(worktreeRoot, '.claude', 'skills', skillName, 'SKILL.md');
    const fm = extractFrontmatter(fs.readFileSync(filePath, 'utf8'));
    expect(fm, skillName + ' has frontmatter').not.toBeNull();
    if (!fm || isFrontmatterError(fm)) throw new Error(skillName + ' frontmatter parse error');
    const batch = fm.batch as { reads?: unknown } | undefined;
    expect(batch && typeof batch === 'object', skillName + ' has batch block').toBe(true);
    const reads = (batch as { reads?: unknown }).reads as Record<string, unknown>;
    expect(reads && typeof reads === 'object' && !Array.isArray(reads), skillName + ' has batch.reads object').toBe(true);
    for (const mode of ['create', 'review', 'repair']) {
      const list = reads[mode];
      expect(Array.isArray(list), skillName + ' ' + mode + ' is list').toBe(true);
      const strings = list as unknown[];
      expect(strings.length > 0, skillName + ' ' + mode + ' non-empty').toBe(true);
      expect(strings.every(function (entry) { return typeof entry === 'string'; }), skillName + ' ' + mode + ' all strings').toBe(true);
    }
  }
});

const warnFixtureRoot = (function (): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-registry-warn-'));
  fs.cpSync(path.join(worktreeRoot, '.claude', 'skills'), path.join(root, '.claude', 'skills'), { recursive: true });
  writeSkill(root, 'test-kind-missing', ['name: test-kind-missing', 'description: Fixture missing kind.'], null);
  writeSkill(root, 'test-kind-invalid', ['name: test-kind-invalid', 'description: Fixture invalid kind.'], 'bogus');
  return root;
})();
afterAll(function () {
  fs.rmSync(warnFixtureRoot, { recursive: true, force: true });
});

test('selftest over folders missing argument-kind fails argument_kind_coverage naming both folders', function () {
  const registryPath = path.join(worktreeRoot, '.claude', 'hooks', 'infrastructure', 'skill-registry.ts');
  const result = spawnSync('bun', [registryPath, 'selftest'], {
    cwd: worktreeRoot,
    encoding: 'utf8',
    timeout: 30000,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: warnFixtureRoot,
      TAMDOMA_TEST_SPEC_ROOT: path.join(warnFixtureRoot, '.spec')
    }
  });
  expect(result.status, 'selftest must report a failure: ' + result.stderr).toBe(1);
  const coverageLine = result.stdout.split('\n').find(line => line.includes('argument_kind_coverage'));
  expect(coverageLine, 'coverage line must show its failure marker').toContain('✗');
  expect(coverageLine, 'coverage line must name the missing-key folder').toContain('test-kind-missing');
  expect(coverageLine, 'coverage line must name the invalid-value folder').toContain('test-kind-invalid');
  expect(result.stderr).not.toContain('registry-argument-kind-invalid');
});
