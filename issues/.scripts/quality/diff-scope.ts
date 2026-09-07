import * as path from 'node:path';
import * as ts from 'typescript';
import { absoluteCompilerPaths, jsonObject, jsoncObject, objectValue } from './json-values.ts';

// The diff gate's pure selection layer: which changed files the mid-cycle gate can attribute, which
// modules depend on them, and which self-test entrypoints own them. Everything here is pure over
// injected predicates so the runner stays the only module that touches git, the cruiser, or spawn.

export interface DiffPartition {
  // Existing TypeScript sources inside the analyzed scopes: the attributable set the closure runs on.
  readonly sources: readonly string[];
  // Documentation surfaces the maintainer chunk owns: docs/, README.md, issues/config.yaml, skill prose.
  readonly docs: readonly string[];
  // In-scope changes the closure cannot attribute — deleted or renamed sources, configs, manifests.
  // Their presence refuses the diff gate toward the full one rather than silently under-checking.
  readonly unattributable: readonly string[];
  // Everything else: lifecycle artifacts and surfaces the full gate does not analyze either.
  readonly ignored: readonly string[];
}

function normalizeRepoPath(rawPath: string): string {
  return rawPath.replace(/\\/g, '/').replace(/^\.\//, '');
}

function isDocsSurface(repoPath: string): boolean {
  return (
    repoPath === 'README.md' ||
    repoPath === 'issues/config.yaml' ||
    repoPath.startsWith('docs/') ||
    (repoPath.startsWith('skills/') && repoPath.endsWith('.md'))
  );
}

export function partitionChangedFiles(request: {
  changed: readonly string[];
  scopes: readonly string[];
  isSourceFile: (repoPath: string) => boolean;
}): DiffPartition {
  const inScope = (repoPath: string): boolean =>
    request.scopes.some((scope) => repoPath === scope || repoPath.startsWith(`${scope}/`));
  const sources: string[] = [];
  const docs: string[] = [];
  const unattributable: string[] = [];
  const ignored: string[] = [];
  for (const rawPath of [...new Set(request.changed.map(normalizeRepoPath))].sort()) {
    if (inScope(rawPath)) {
      if (/\.tsx?$/.test(rawPath) && request.isSourceFile(rawPath)) sources.push(rawPath);
      else unattributable.push(rawPath);
    } else if (isDocsSurface(rawPath)) docs.push(rawPath);
    else ignored.push(rawPath);
  }
  return { sources, docs, unattributable, ignored };
}

export interface CruiseModule {
  readonly source: string;
  readonly dependencies: readonly string[];
}

// The graph slice the diff gate reads from a dependency-cruiser JSON report: each module's resolved
// dependency list, in the report's own cwd-relative path form.
export function parseCruiseModules(raw: string, source: string): readonly CruiseModule[] {
  const report = jsonObject(raw, source);
  const modules = report.modules;
  if (!Array.isArray(modules)) throw new TypeError(`Expected modules array in ${source}`);
  return modules.map((entry, index) => {
    const module = objectValue(entry, `${source}.modules[${index}]`);
    if (typeof module.source !== 'string') throw new TypeError(`Expected module source in ${source}[${index}]`);
    const dependencies = Array.isArray(module.dependencies) ? module.dependencies : [];
    return {
      source: normalizeRepoPath(module.source),
      dependencies: dependencies.map((dependency, depIndex) => {
        const resolved = objectValue(dependency, `${source}.modules[${index}][${depIndex}]`).resolved;
        if (typeof resolved !== 'string') throw new TypeError(`Expected resolved dependency in ${source}[${index}]`);
        return normalizeRepoPath(resolved);
      })
    };
  });
}

// One reverse hop: every module that imports a changed source directly. The changed set itself is
// excluded — it is already in the target set the caller assembles.
export function directDependents(modules: readonly CruiseModule[], changed: ReadonlySet<string>): readonly string[] {
  return modules
    .filter(
      (module) => !changed.has(module.source) && module.dependencies.some((dependency) => changed.has(dependency))
    )
    .map((module) => module.source)
    .sort();
}

// An entrypoint owns a changed file when its transitive static import closure contains it, which is
// the same attribution the lane-scoped self-test tiers already run on. Absolute-path domain.
export function selectByClosure(request: {
  entries: readonly string[];
  changed: ReadonlySet<string>;
  closure: (entry: string) => readonly string[];
}): readonly string[] {
  return request.entries
    .filter((entry) => request.closure(entry).some((file) => request.changed.has(path.resolve(file))))
    .sort();
}

export type TsconfigSelection =
  { kind: 'full'; files: readonly string[] } | { kind: 'files'; files: readonly string[] };

function isExcludedFromFullProject(file: string, repoRoot: string, scriptsDir: string): boolean {
  const absoluteFile = path.resolve(file);
  return [
    path.join(scriptsDir, 'node_modules'),
    path.join(scriptsDir, '.build-check'),
    path.join(repoRoot, 'issues', 'worktrees'),
    path.join(repoRoot, 'skills', 'init-issues', 'payload')
  ].some((excludedRoot) => {
    const absoluteRoot = path.resolve(excludedRoot);
    return absoluteFile === absoluteRoot || absoluteFile.startsWith(`${absoluteRoot}${path.sep}`);
  });
}

// The gate's effective tsconfig: the checked-in quality tsconfig rebased onto the repository root,
// with either the discovered whole-project file set the full gate checks or the explicit file list
// the diff gate narrows to. One definition, so the two gates cannot drift on compiler options.
export function effectiveTsconfigContent(request: {
  raw: string;
  repoRoot: string;
  scriptsDir: string;
  selection: TsconfigSelection;
}): string {
  const tsconfig = jsoncObject(request.raw, 'tsconfig');
  const compilerOptions = tsconfig.compilerOptions;
  if (typeof compilerOptions !== 'object' || compilerOptions === null || Array.isArray(compilerOptions)) {
    throw new TypeError('Expected generated tsconfig compilerOptions');
  }
  const files =
    request.selection.kind === 'full'
      ? request.selection.files.filter((file) => !isExcludedFromFullProject(file, request.repoRoot, request.scriptsDir))
      : [...request.selection.files];
  const selection = { include: [], files };
  return `${JSON.stringify(
    {
      ...tsconfig,
      compilerOptions: {
        ...compilerOptions,
        typeRoots: [path.join(request.scriptsDir, 'node_modules', '@types')],
        baseUrl: request.repoRoot,
        paths: absoluteCompilerPaths(compilerOptions.paths, request.repoRoot)
      },
      ...selection,
      exclude: [
        `${path.join(request.scriptsDir, 'node_modules').replace(/\\/g, '/')}/**`,
        `${path.join(request.scriptsDir, '.build-check').replace(/\\/g, '/')}/**`,
        `${path.join(request.repoRoot, 'issues', 'worktrees').replace(/\\/g, '/')}/**`,
        `${path.join(request.repoRoot, 'skills', 'init-issues', 'payload').replace(/\\/g, '/')}/**`
      ]
    },
    null,
    2
  )}\n`;
}

export function parseTsconfigProjectFiles(content: string, repoRoot: string): readonly string[] {
  const parsed = ts.parseJsonConfigFileContent(JSON.parse(content), ts.sys, repoRoot);
  if (parsed.errors.length > 0) {
    throw new Error(
      `quality tsconfig self-test: ${parsed.errors
        .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\\n'))
        .join('; ')}`
    );
  }
  return parsed.fileNames.map((file) => path.resolve(file)).sort();
}

function assertScope(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality diff scope self-test: ${message}`);
}

function runPartitionSelfTest(): void {
  const partition = partitionChangedFiles({
    changed: [
      'issues/.scripts/quality/gate-memo.ts',
      'issues\\.scripts\\lifecycle.ts',
      'issues/.scripts/package.json',
      'issues/.scripts/deleted-module.ts',
      'docs/operations.md',
      'README.md',
      'issues/config.yaml',
      'skills/implement-issue/SKILL.md',
      'issues/open/some-issue.md',
      'herdr/plugin.ts'
    ],
    scopes: ['issues/.scripts', 'herdr'],
    isSourceFile: (repoPath) => repoPath !== 'issues/.scripts/deleted-module.ts'
  });
  assertScope(
    partition.sources.join('|') === 'herdr/plugin.ts|issues/.scripts/lifecycle.ts|issues/.scripts/quality/gate-memo.ts',
    `sources: ${partition.sources.join('|')}`
  );
  assertScope(
    partition.unattributable.join('|') === 'issues/.scripts/deleted-module.ts|issues/.scripts/package.json',
    `unattributable: ${partition.unattributable.join('|')}`
  );
  assertScope(
    partition.docs.join('|') === 'README.md|docs/operations.md|issues/config.yaml|skills/implement-issue/SKILL.md',
    `docs: ${partition.docs.join('|')}`
  );
  assertScope(partition.ignored.join('|') === 'issues/open/some-issue.md', `ignored: ${partition.ignored.join('|')}`);
}

function runDependentsSelfTest(): void {
  const report = JSON.stringify({
    modules: [
      { source: 'scripts/changed.ts', dependencies: [{ resolved: 'scripts/helper.ts' }] },
      { source: 'scripts/consumer.ts', dependencies: [{ resolved: 'scripts/changed.ts' }] },
      { source: 'scripts/unrelated.ts', dependencies: [{ resolved: 'scripts/helper.ts' }] },
      { source: 'scripts/leaf.ts', dependencies: [] }
    ]
  });
  const modules = parseCruiseModules(report, 'fixture-report');
  const dependents = directDependents(modules, new Set(['scripts/changed.ts']));
  assertScope(dependents.join('|') === 'scripts/consumer.ts', `dependents: ${dependents.join('|')}`);
  try {
    parseCruiseModules('{"modules":"nope"}', 'fixture-broken');
    throw new Error('quality diff scope self-test: malformed report accepted');
  } catch (error) {
    assertScope(error instanceof TypeError, 'malformed report raises a parse error');
  }
}

function runClosureSelectionSelfTest(): void {
  const changedFile = path.resolve('/fixture/changed.ts');
  const closures: Record<string, string[]> = {
    '/fixture/entry-hit.ts': ['/fixture/entry-hit.ts', changedFile],
    '/fixture/entry-miss.ts': ['/fixture/entry-miss.ts', '/fixture/other.ts']
  };
  const selected = selectByClosure({
    entries: Object.keys(closures),
    changed: new Set([changedFile]),
    closure: (entry) => closures[entry]
  });
  assertScope(selected.join('|') === '/fixture/entry-hit.ts', `closure selection: ${selected.join('|')}`);
}

function runTsconfigSelfTest(): void {
  const raw = '{"compilerOptions":{"paths":{"js-yaml":["./issues/.scripts/node_modules/js-yaml"]}},"include":[]}\n';
  const repoRoot = path.resolve('/fixture-root');
  const scriptsDir = path.join(repoRoot, 'issues', '.scripts');
  const files = [path.join(repoRoot, 'issues', '.scripts', 'a.ts')];
  const scoped = jsonObject(
    effectiveTsconfigContent({ raw, repoRoot, scriptsDir, selection: { kind: 'files', files } }),
    'scoped tsconfig'
  );
  const fullFiles = [
    path.join(scriptsDir, 'ordinary.ts'),
    path.join(scriptsDir, '.hidden', 'nested.ts'),
    path.join(scriptsDir, 'component.tsx'),
    path.join(scriptsDir, 'node_modules', 'excluded.ts'),
    path.join(scriptsDir, '.build-check', 'excluded.ts'),
    path.join(repoRoot, 'issues', 'worktrees', 'excluded.ts'),
    path.join(repoRoot, 'skills', 'init-issues', 'payload', 'excluded.ts')
  ];
  const full = jsonObject(
    effectiveTsconfigContent({ raw, repoRoot, scriptsDir, selection: { kind: 'full', files: fullFiles } }),
    'full tsconfig'
  );
  assertScope(JSON.stringify(scoped.files) === JSON.stringify(files), 'scoped tsconfig carries the file list');
  assertScope(JSON.stringify(scoped.include) === '[]', 'scoped tsconfig includes nothing beyond its files');
  const fullFilesParsed = parseTsconfigProjectFiles(JSON.stringify(full), repoRoot);
  assertScope(fullFilesParsed.length === 3, `full tsconfig project files: ${fullFilesParsed.join('|')}`);
  for (const file of fullFiles.slice(0, 3)) {
    assertScope(
      fullFilesParsed.filter((candidate) => candidate === path.resolve(file)).length === 1,
      `full tsconfig includes ${file}`
    );
  }
  for (const file of fullFiles.slice(3)) {
    assertScope(!fullFilesParsed.includes(path.resolve(file)), `full tsconfig excludes ${file}`);
  }
  const compilerOptions = objectValue(scoped.compilerOptions, 'scoped compilerOptions');
  assertScope(
    JSON.stringify(compilerOptions.paths) ===
      JSON.stringify({ 'js-yaml': [path.resolve(repoRoot, './issues/.scripts/node_modules/js-yaml')] }),
    'scoped tsconfig rebases compiler paths'
  );
}

export function runDiffScopeSelfTest(): void {
  runPartitionSelfTest();
  runDependentsSelfTest();
  runClosureSelectionSelfTest();
  runTsconfigSelfTest();
  console.log('quality diff scope: self-test ok');
}
