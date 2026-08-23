import * as fs from 'node:fs';
import * as path from 'node:path';
import type { IssuesConfig } from '../lifecycle/lifecycle-model';
import { readConfig } from '../lifecycle/config-state-codec';
import { withGateMemo } from './gate-memo';
import { runWithHangRetry } from './quality-command';

// The maintainer chain reads beyond the analyzed scopes: the maintainer format chunk checks docs and
// README.md, the doc-budget lint reads every skill contract, and the dependency-cruiser self-test
// cruises with the repository-root config. Those surfaces join the digest so a certificate cannot
// survive an edit the chain would have seen.
const MAINTAINER_EXTRA_SCOPES = ['docs', 'README.md', 'skills', 'dependency-cruiser.config.cjs'];

// Mirrors the package.json sub-scripts so each stage keeps its own name in failure output; the
// scripts themselves stay the single definition of what each stage runs. package.json is inside the
// analyzed scripts scope, so editing a stage definition invalidates existing certificates.
export const MAINTAINER_CHAIN = [
  'quality',
  'quality:chunk:maintainer',
  'test',
  'test:self:maintainer',
  'build:maintainer'
];

// What each stage reads beyond the analyzed scopes, so its certificate is keyed by its own inputs
// rather than the whole chain's union: an edit under docs reruns the stages that read docs and
// nothing else. A stage whose read set is uncertain stays keyed broad.
const MAINTAINER_STEP_SCOPES: Record<string, readonly string[]> = {
  quality: ['dependency-cruiser.config.cjs'],
  'quality:chunk:maintainer': ['docs', 'README.md', 'skills'],
  test: [],
  'test:self:maintainer': ['docs', 'README.md', 'skills', 'dependency-cruiser.config.cjs'],
  'build:maintainer': ['skills']
};

// A stage that produces nothing for this long is hung, not slow: the whole chain finishes well
// inside this ceiling on a healthy machine, and the hang-retry policy kills and retries once
// before raising for an environmental block.
const MAINTAINER_STEP_TIMEOUT_MS = 1_800_000;

// Only the quality stage selects lane-scoped findings against main; every other stage is a pure
// function of its content scopes, so its certificate survives unrelated commits to main.
function runMaintainerStep(
  request: { repoRoot: string; scriptsDir: string; scopes: readonly string[] },
  script: string
): Promise<void> {
  return withGateMemo({
    repoRoot: request.repoRoot,
    check: `maintainer:${script}`,
    scopes: [...request.scopes, ...MAINTAINER_STEP_SCOPES[script]],
    anchored: script === 'quality',
    run: () => {
      runWithHangRetry({
        label: `maintainer:${script}`,
        operation: 'bun',
        args: ['run', script],
        cwd: request.scriptsDir,
        timeoutMs: MAINTAINER_STEP_TIMEOUT_MS
      });
      return Promise.resolve();
    }
  });
}

// The outer whole-chain certificate stays anchored: its quality stage is, and an adoption here must
// never survive an anchor move that stage would have seen.
export async function runMaintainerGate(request: {
  repoRoot: string;
  scriptsDir: string;
  scopes: readonly string[];
}): Promise<void> {
  await withGateMemo({
    repoRoot: request.repoRoot,
    check: 'maintainer',
    scopes: [...request.scopes, ...MAINTAINER_EXTRA_SCOPES],
    run: async () => {
      for (const script of MAINTAINER_CHAIN) await runMaintainerStep(request, script);
    }
  });
}

// The analyzed scopes as the gate keys them, normalized to posix form so a certificate recorded
// from any invocation shape resolves identically.
export function maintainerAnalyzedScopes(config: IssuesConfig): string[] {
  return [config.scripts_dir, ...(config.quality?.analyzed_scopes ?? [])].map((scope) =>
    path.posix.normalize(scope.replace(/\\/g, '/'))
  );
}

// The outer whole-chain certificate's exact scope set, shared with the lifecycle preflight verb so
// replay adoption keys its store lookup precisely as the recording run did.
export function maintainerGateOuterScopes(config: IssuesConfig): string[] {
  return [...maintainerAnalyzedScopes(config), ...MAINTAINER_EXTRA_SCOPES];
}

// Walk up to the nearest initialized repository root: two levels for a live issues/.scripts
// checkout, further for the payload copy nested under skills/init-issues/payload/.
export function resolveInitializedRepoRoot(startDir: string): string {
  let repoRoot = startDir;
  while (!fs.existsSync(path.join(repoRoot, 'issues', 'config.yaml'))) {
    const parent = path.dirname(repoRoot);
    if (parent === repoRoot) throw new Error(`No issues/config.yaml above ${startDir}`);
    repoRoot = parent;
  }
  return repoRoot;
}

export async function runMaintainerGateCli(): Promise<void> {
  const repoRoot = resolveInitializedRepoRoot(path.resolve(import.meta.dir, '..'));
  const config = readConfig(repoRoot);
  const scopes = maintainerAnalyzedScopes(config);
  await runMaintainerGate({
    repoRoot,
    scriptsDir: path.join(repoRoot, ...config.scripts_dir.split('/')),
    scopes
  });
}
