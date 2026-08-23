import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  QUALITY_BUILD_DISCOVERY_FIXTURE,
  QUALITY_BUILD_FILES,
  QUALITY_CONFIGURED_SELF_TEST_COVERAGE,
  QUALITY_CONFIGURED_SELF_TEST_SIZES,
  QUALITY_SELF_TEST_COVERAGE,
  QUALITY_SELF_TEST_DISCOVERY_FIXTURE,
  QUALITY_SELF_TEST_FILES,
  QUALITY_SELF_TEST_SIZES,
  type QualityContext,
  type QualitySelfTestCoverage,
  type QualitySelfTestSize
} from './quality-contract.ts';
import { assertEffectiveSmallClosure, resolveSelfTestSizes, type QualitySizeResolution } from './quality-size-audit.ts';

export type DiscoveryContext = Pick<QualityContext, 'repoRoot' | 'scriptsDir' | 'absoluteScopes'>;

export function walkFiles(root: string): string[] {
  if (!fs.existsSync(root)) return [];
  const files: string[] = [];
  const pending = [root];
  while (pending.length > 0) {
    const directory = pending.pop() as string;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'worktrees' || entry.name === 'run') continue;
      const target = path.join(directory, entry.name);
      if (entry.isDirectory()) pending.push(target);
      else if (entry.isFile()) files.push(target);
    }
  }
  return files.sort();
}

export function sourceFiles(context: Pick<QualityContext, 'absoluteScopes'>): string[] {
  return context.absoluteScopes.flatMap(walkFiles).filter((file) => /\.(?:ts|tsx)$/.test(file));
}

function configuredEntrypoints(context: Pick<QualityContext, 'absoluteScopes'>, selfTest: boolean): string[] {
  return context.absoluteScopes
    .slice(1)
    .flatMap(walkFiles)
    .filter((file) => /\.(?:ts|tsx)$/.test(file))
    .filter((file) => {
      const content = fs.readFileSync(file, 'utf8');
      return content.includes('import.meta.main') && (!selfTest || content.includes('--self-test'));
    });
}

export function repoPath(context: Pick<QualityContext, 'repoRoot'>, entry: string): string {
  return path.relative(context.repoRoot, entry).replace(/\\/g, '/');
}

function canonicalPath(context: DiscoveryContext, entry: string): string {
  return path.relative(context.scriptsDir, entry).replace(/\\/g, '/');
}

export function selfTestEntries(context: DiscoveryContext): string[] {
  return [
    ...new Set([
      ...QUALITY_SELF_TEST_FILES.map((file) => path.join(context.scriptsDir, file)).filter(fs.existsSync),
      ...configuredEntrypoints(context, true)
    ])
  ].sort();
}

export function buildEntries(context: DiscoveryContext): string[] {
  return [
    ...new Set([
      ...QUALITY_BUILD_FILES.map((file) => path.join(context.scriptsDir, file)).filter(fs.existsSync),
      ...configuredEntrypoints(context, false)
    ])
  ].sort();
}

// Coverage tier decides command membership and nothing else decides it: an entry declared in the
// generated canonical record keeps that tier whatever its measured resource size turns out to be,
// and an entry discovered outside the scripts directory either opts in explicitly or runs full.
function coverageFor(context: DiscoveryContext, entry: string): QualitySelfTestCoverage {
  return (
    QUALITY_SELF_TEST_COVERAGE[canonicalPath(context, entry)] ??
    QUALITY_CONFIGURED_SELF_TEST_COVERAGE[repoPath(context, entry)] ??
    'full'
  );
}

function requestedSizeFor(context: DiscoveryContext, entry: string): QualitySelfTestSize {
  return (
    QUALITY_SELF_TEST_SIZES[canonicalPath(context, entry)] ??
    QUALITY_CONFIGURED_SELF_TEST_SIZES[repoPath(context, entry)] ??
    'medium'
  );
}

export interface SelfTestPlan {
  readonly unit: readonly string[];
  readonly full: readonly string[];
  readonly sizes: ReadonlyMap<string, QualitySizeResolution>;
}

// One resolution per run: the transitive closure audit is measured once, cached against the run
// context, and read by both coverage tiers, so a gate never re-audits the same entry.
const SELF_TEST_PLANS = new WeakMap<object, SelfTestPlan>();

export function selfTestPlan(context: DiscoveryContext): SelfTestPlan {
  const cached = SELF_TEST_PLANS.get(context);
  if (cached !== undefined) return cached;
  const entries = selfTestEntries(context);
  const resolutions = resolveSelfTestSizes({
    repoRoot: context.repoRoot,
    files: entries,
    sizes: Object.fromEntries(entries.map((entry) => [repoPath(context, entry), requestedSizeFor(context, entry)]))
  });
  for (const resolution of resolutions) assertEffectiveSmallClosure(resolution);
  const plan: SelfTestPlan = {
    unit: entries.filter((entry) => coverageFor(context, entry) === 'unit'),
    full: entries.filter((entry) => coverageFor(context, entry) === 'full'),
    sizes: new Map(resolutions.map((resolution) => [resolution.entry, resolution]))
  };
  SELF_TEST_PLANS.set(context, plan);
  return plan;
}

export function sizeResolution(plan: SelfTestPlan, context: DiscoveryContext, entry: string): QualitySizeResolution {
  const resolution = plan.sizes.get(repoPath(context, entry));
  if (resolution === undefined) throw new Error(`quality: missing effective size for ${repoPath(context, entry)}`);
  return resolution;
}

// The generated fixtures record the exact path sets the repository they were generated from
// discovers, so a discovery change is a contract change rather than a silent one. They describe one
// repository: a stamped consumer discovers its own entries, and the fixture applies only where
// every path it names is present.
export function discoveryFixturePaths(): string[] {
  return [
    ...QUALITY_SELF_TEST_DISCOVERY_FIXTURE.unit,
    ...QUALITY_SELF_TEST_DISCOVERY_FIXTURE.full,
    ...QUALITY_BUILD_DISCOVERY_FIXTURE
  ];
}

export function assertDiscoveryFixture(context: DiscoveryContext): void {
  const applies = fs.existsSync(
    path.join(context.repoRoot, 'skills', 'init-issues', 'scripts', 'payload-sync', 'payload-contract.ts')
  );
  if (!applies) return;
  const plan = selfTestPlan(context);
  const actual = {
    unit: plan.unit.map((entry) => repoPath(context, entry)),
    full: plan.full.map((entry) => repoPath(context, entry)),
    build: buildEntries(context).map((entry) => repoPath(context, entry))
  };
  const expected = {
    unit: [...QUALITY_SELF_TEST_DISCOVERY_FIXTURE.unit],
    full: [...QUALITY_SELF_TEST_DISCOVERY_FIXTURE.full],
    build: [...QUALITY_BUILD_DISCOVERY_FIXTURE]
  };
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`quality: discovered path fixture mismatch: ${JSON.stringify({ actual, expected })}`);
  }
}

export function runDiscoveryFixtureSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'quality-discovery-fixture-'));
  const context: DiscoveryContext = {
    repoRoot: root,
    scriptsDir: path.join(root, 'issues', '.scripts'),
    absoluteScopes: [path.join(root, 'issues', '.scripts')]
  };
  try {
    assertDiscoveryFixture(context);
    const authority = path.join(root, 'skills', 'init-issues', 'scripts', 'payload-sync', 'payload-contract.ts');
    fs.mkdirSync(path.dirname(authority), { recursive: true });
    fs.writeFileSync(authority, 'fixture\n');
    try {
      assertDiscoveryFixture(context);
    } catch (error) {
      if (error instanceof Error && error.message.includes('discovered path fixture mismatch')) return;
      throw error;
    }
    throw new Error('quality self-test: source discovery fixture accepted a missing expected path');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
