import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

export type QualitySize = 'small' | 'medium';

export interface QualitySizeAuditRequest {
  readonly repoRoot: string;
  readonly files: readonly string[];
  readonly sizes: Readonly<Record<string, QualitySize>>;
}

export interface QualitySizeResolution {
  readonly entry: string;
  readonly requested: QualitySize;
  readonly effective: QualitySize;
  readonly evidence: readonly string[];
}

const TRANSPILE_SCANNER = new Bun.Transpiler({ loader: 'ts' });

// The three capabilities a small self-test may not reach, matched on source text rather than by
// executing anything: a small entry must be a pure in-process suite, and the closure — not the entry
// file — is what decides that, because the capability usually arrives through an import.
const SUBPROCESS_PATTERN = /child_process|\bspawn(?:Sync)?\b|\bexec(?:Sync|File|FileSync)?\b|Bun\.spawn(?:Sync)?/;
const GIT_PATTERN = /['"](?:git|\.git)['"]|\b(?:gitInit|gitClone|gitWorktree)\b/i;
const WRITE_PATTERN =
  /\b(?:writeFileSync|writeFile|appendFileSync|appendFile|mkdirSync|mkdir|rmSync|rm|renameSync|rename|copyFileSync|copyFile|unlinkSync|unlink)\b/;
const OUT_OF_SCOPE_PATTERN = /(?:repoRoot|scriptsDir|process\.cwd|import\.meta\.dir|__dirname)/;

// One run resolves the closure of every discovered entry, and those closures overlap heavily. The
// caches are keyed by absolute path and hold only derived facts about files the run already read.
const IMPORT_CACHE = new Map<string, string[]>();
const CAPABILITY_CACHE = new Map<string, string[]>();

function resolveSpecifier(fromFile: string, specifier: string): string | undefined {
  if (!specifier.startsWith('.')) return undefined;
  const base = path.resolve(path.dirname(fromFile), specifier);
  return [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), path.join(base, 'index.tsx')].find(
    (candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()
  );
}

function staticImports(file: string): string[] {
  const cached = IMPORT_CACHE.get(file);
  if (cached !== undefined) return cached;
  const source = fs.readFileSync(file, 'utf8').replace(/^#![^\n]*(?:\n|$)/, '');
  const resolved = TRANSPILE_SCANNER.scanImports(source)
    .map((importRecord): string | undefined => resolveSpecifier(file, importRecord.path))
    .filter((candidate): candidate is string => candidate !== undefined);
  IMPORT_CACHE.set(file, resolved);
  return resolved;
}

export function staticClosure(entry: string): string[] {
  const visited = new Set<string>();
  const pending = [entry];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    if (visited.has(current) || !fs.existsSync(current)) continue;
    visited.add(current);
    pending.push(...staticImports(current));
  }
  return [...visited].sort();
}

function relativePath(root: string, file: string): string {
  return path.relative(root, file).replace(/\\/g, '/');
}

function capabilities(sourcePath: string, root: string): string[] {
  const cached = CAPABILITY_CACHE.get(sourcePath);
  if (cached !== undefined) return cached;
  const source = relativePath(root, sourcePath);
  const found = fs
    .readFileSync(sourcePath, 'utf8')
    .split(/\r?\n/)
    .flatMap((line, index) => {
      const code = line.replace(/\/\/.*$/, '');
      const kinds: string[] = [];
      if (SUBPROCESS_PATTERN.test(code)) kinds.push('subprocess');
      if (GIT_PATTERN.test(code)) kinds.push('Git');
      if (WRITE_PATTERN.test(code) && OUT_OF_SCOPE_PATTERN.test(code)) kinds.push('out-of-scope-write');
      return kinds.map((kind) => `${kind} capability in ${source}:${index + 1}`);
    });
  CAPABILITY_CACHE.set(sourcePath, found);
  return found;
}

function resolveEntry(request: QualitySizeAuditRequest, entry: string): QualitySizeResolution {
  const entryPath = relativePath(request.repoRoot, entry);
  const requested = request.sizes[entryPath] ?? 'medium';
  const evidence =
    requested === 'small'
      ? [
          ...new Set(
            staticClosure(entry).flatMap((source) =>
              capabilities(source, request.repoRoot).map((capability) => `${entryPath}: ${capability}`)
            )
          )
        ].sort()
      : [];
  return { entry: entryPath, requested, effective: evidence.length > 0 ? 'medium' : requested, evidence };
}

// Effective size is measured, not declared: a requested-small closure that carries a capability is
// recorded as an explicit medium downgrade with the offending path, and only a closure that stays
// effective-small has to satisfy the clean-closure assertion.
export function resolveSelfTestSizes(request: QualitySizeAuditRequest): readonly QualitySizeResolution[] {
  return [...new Set(request.files)].sort().map((entry) => resolveEntry(request, entry));
}

export function assertEffectiveSmallClosure(resolution: QualitySizeResolution): void {
  if (resolution.effective === 'small' && resolution.evidence.length > 0) {
    throw new Error(`Quality small-size audit failed:\n${resolution.evidence.join('\n')}`);
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(`quality size audit self-test: ${message}`);
}

function expectViolation(source: string, kind: string, root: string): void {
  IMPORT_CACHE.clear();
  CAPABILITY_CACHE.clear();
  const [resolution] = resolveSelfTestSizes({
    repoRoot: root,
    files: [path.join(root, 'entry.ts')],
    sizes: { 'entry.ts': 'small' }
  });
  assert(resolution.requested === 'small' && resolution.effective === 'medium', `${source}: measured downgrade`);
  assert(
    resolution.evidence.some((violation) => violation.startsWith('entry.ts: ') && violation.includes(kind)),
    source
  );
  assertEffectiveSmallClosure(resolution);
}

export function runQualitySizeAuditSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-size-audit-'));
  try {
    fs.writeFileSync(path.join(root, 'entry.ts'), "import './capability.ts';\n");
    fs.writeFileSync(
      path.join(root, 'capability.ts'),
      "import { spawnSync } from 'node:child_process';\nvoid spawnSync;\n"
    );
    expectViolation('subprocess fixture', 'subprocess', root);

    fs.writeFileSync(path.join(root, 'capability.ts'), "const command = 'git';\nvoid command;\n");
    expectViolation('Git fixture', 'Git', root);

    fs.writeFileSync(path.join(root, 'capability.ts'), "writeFileSync(path.join(repoRoot, 'outside.txt'), 'x');\n");
    expectViolation('out-of-scope write fixture', 'out-of-scope-write', root);

    IMPORT_CACHE.clear();
    CAPABILITY_CACHE.clear();
    fs.writeFileSync(path.join(root, 'capability.ts'), 'const value = 1;\nvoid value;\n');
    const [clean] = resolveSelfTestSizes({
      repoRoot: root,
      files: [path.join(root, 'entry.ts')],
      sizes: { 'entry.ts': 'small' }
    });
    assert(clean.effective === 'small' && clean.evidence.length === 0, 'clean closure fixture');
    assertEffectiveSmallClosure(clean);

    const [medium] = resolveSelfTestSizes({ repoRoot: root, files: [path.join(root, 'entry.ts')], sizes: {} });
    assert(medium.requested === 'medium' && medium.effective === 'medium', 'undeclared entry defaults to medium');
  } finally {
    IMPORT_CACHE.clear();
    CAPABILITY_CACHE.clear();
    fs.rmSync(root, { recursive: true, force: true });
  }
}
