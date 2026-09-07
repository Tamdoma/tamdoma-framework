// The gate never hands a checked-in config to an analyzer: tsconfig and knip are rewritten per run so
// their file sets are exactly the configured scopes. That rewrite and the fixture that proves its
// output shape belong together, and neither needs anything from the gate entrypoint.
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { QualityContext } from './quality-contract.ts';
import { jsonObject, objectValue } from './json-values.ts';
import { effectiveTsconfigContent, parseTsconfigProjectFiles } from './diff-scope.ts';
import { fixtureContext } from './quality-count-fixtures.ts';
import { sourceFiles, walkFiles } from './quality-discovery.ts';
import { readEffectiveThresholds, readGateThresholds, writeEffectiveThresholds } from './gate-thresholds.ts';

export function writeEffectiveConfigs(context: QualityContext): void {
  fs.mkdirSync(context.runDir, { recursive: true });
  writeEffectiveThresholds(context.effectiveTsconfig, readGateThresholds(context.repoRoot));
  fs.writeFileSync(
    context.effectiveTsconfig,
    effectiveTsconfigContent({
      raw: fs.readFileSync(path.join(context.scriptsDir, 'quality', 'tsconfig.json'), 'utf8'),
      repoRoot: context.repoRoot,
      scriptsDir: context.scriptsDir,
      selection: { kind: 'full', files: sourceFiles(context) }
    })
  );
  const knip = jsonObject(fs.readFileSync(path.join(context.scriptsDir, 'quality', 'knip.json'), 'utf8'), 'knip');
  const patterns = context.absoluteScopes.map((scope) => {
    const relative = path.relative(context.scriptsDir, scope).replace(/\\/g, '/');
    return `${relative === '' ? '.' : relative}/**/*.ts`;
  });
  fs.writeFileSync(
    context.effectiveKnip,
    `${JSON.stringify(
      {
        ...knip,
        entry: patterns,
        project: patterns,
        ignoreDependencies: [
          ...(Array.isArray(knip.ignoreDependencies) ? knip.ignoreDependencies : []),
          'dependency-cruiser',
          'eslint',
          'jscpd'
        ]
      },
      null,
      2
    )}\n`
  );
}

interface ConfigMembershipFixture {
  readonly scope: string;
  readonly files: readonly string[];
  readonly excluded: readonly string[];
}

function createConfigMembershipFixture(root: string, scriptsDir: string): ConfigMembershipFixture {
  const scope = path.join(root, '.claude', 'hooks');
  const files = [
    '.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/scripts/red-team.ts',
    '.claude/hooks/tests/fixtures/browser-policy/scanner-positive/.claude/workspaces/site/scripts/red-team.ts',
    '.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/browser-core/internal.ts',
    '.claude/hooks/tests/fixtures/browser-policy/scanner-negative/.claude/skills/dev-build-astro/kit/pattern-playwright.config.template.ts',
    '.claude/hooks/ordinary.ts',
    '.claude/hooks/.hidden/nested.ts',
    '.claude/hooks/component.tsx'
  ];
  for (const relativeFile of files) {
    const file = path.join(root, relativeFile);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'export const fixture = 1;\n');
  }
  const excluded = [
    path.join(scriptsDir, 'node_modules', 'excluded.ts'),
    path.join(scriptsDir, '.build-check', 'excluded.ts'),
    path.join(root, 'issues', 'worktrees', 'excluded.ts'),
    path.join(root, 'skills', 'init-issues', 'payload', 'excluded.ts')
  ];
  for (const file of excluded) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, 'export const excluded = 1;\n');
  }
  return { scope, files, excluded };
}

function assertConfigMembership(content: string, root: string, fixture: ConfigMembershipFixture): void {
  const parsedFiles = parseTsconfigProjectFiles(content, root);
  for (const relativeFile of fixture.files) {
    const absoluteFile = path.resolve(root, relativeFile);
    if (parsedFiles.filter((file) => file === absoluteFile).length !== 1) {
      throw new Error(`quality self-test: effective tsconfig membership for ${relativeFile}`);
    }
  }
  for (const file of fixture.excluded) {
    if (parsedFiles.includes(path.resolve(file))) {
      throw new Error(`quality self-test: effective tsconfig included excluded file ${file}`);
    }
  }
}

export function runEffectiveConfigSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-self-test-'));
  try {
    const scriptsDir = path.join(root, 'issues', '.scripts');
    const runDir = path.join(root, 'issues', 'run', 'quality');
    fs.mkdirSync(path.join(scriptsDir, 'quality'), { recursive: true });
    fs.writeFileSync(
      path.join(scriptsDir, 'quality', 'tsconfig.json'),
      '{"compilerOptions":{"paths":{"js-yaml":["./issues/.scripts/node_modules/js-yaml"],"fixture":["./src/fixture"]}},"include":[]}\n'
    );
    fs.writeFileSync(path.join(scriptsDir, 'quality', 'knip.json'), '{"entry":[],"project":[]}\n');
    fs.writeFileSync(
      path.join(root, 'issues', 'config.yaml'),
      'gate:\n  thresholds:\n    cyclomatic: 7\n    cognitive: 15\n    max_depth: 4\n    function_lines: 80\n    params: 4\n'
    );
    const fixture = createConfigMembershipFixture(root, scriptsDir);
    const context = fixtureContext(root, [scriptsDir, fixture.scope]);
    writeEffectiveConfigs(context);
    const files = walkFiles(runDir).map((file) => path.basename(file));
    if (files.join('|') !== 'gate-thresholds.json|knip.json|tsconfig.json')
      throw new Error(`quality self-test: effective config outputs ${files.join('|')}`);
    if (readEffectiveThresholds(context.effectiveTsconfig).cyclomatic !== 7)
      throw new Error('quality self-test: effective thresholds carry the config value');
    const effectiveTsconfig = jsonObject(fs.readFileSync(context.effectiveTsconfig, 'utf8'), 'effective tsconfig');
    const effectiveKnip = jsonObject(fs.readFileSync(context.effectiveKnip, 'utf8'), 'effective knip');
    assertConfigMembership(JSON.stringify(effectiveTsconfig), root, fixture);
    if (
      JSON.stringify(objectValue(effectiveTsconfig.compilerOptions, 'effective compilerOptions').paths) !==
        JSON.stringify({
          'js-yaml': [path.resolve(root, './issues/.scripts/node_modules/js-yaml')],
          fixture: [path.resolve(root, './src/fixture')]
        }) ||
      JSON.stringify(effectiveKnip.entry) !== JSON.stringify(['./**/*.ts', '../../.claude/hooks/**/*.ts']) ||
      JSON.stringify(effectiveKnip.project) !== JSON.stringify(['./**/*.ts', '../../.claude/hooks/**/*.ts'])
    ) {
      throw new Error('quality self-test: effective config file-set matrix');
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
