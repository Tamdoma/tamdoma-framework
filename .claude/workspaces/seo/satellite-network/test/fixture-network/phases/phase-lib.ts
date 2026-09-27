// Shared sub-run machinery for the fixture-network phase modules. Each phase
// drives the real step executors inside an isolated seeded run root so it can
// run standalone (`bun <module>`) or inside the parent runner after both runs.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  buildSteps,
  executeSteps,
  seedRun,
  trap,
  NETWORK_ID,
  REPO,
  type Ctx,
  type FixtureStep
} from '../../run-fixture-network';
import type { SiteType } from '../../../lib/satellite-vocabulary';
import { siteRegion } from '../../../lib/pool-paths';

export { NETWORK_ID, REPO };
export type { Ctx, FixtureStep };
export const FIXTURE_ROOT = join(REPO, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network');
export const PHASE_RUNS = join(REPO, '.temp', 'fixture-network-phases');

export interface FixtureSite {
  site_id: string;
  site_type: SiteType;
  target_city: string;
  region: string;
}

interface ConfigSite {
  site_id: string;
  site_type: SiteType;
  target_city: string;
  region?: string;
}

export const configSites = (): FixtureSite[] => {
  const config = JSON.parse(readFileSync(join(FIXTURE_ROOT, 'control', 'satellite-network-config.json'), 'utf8')) as {
    geography: { region: string };
    sites: ConfigSite[];
  };
  return config.sites.map((site) => ({
    site_id: site.site_id,
    site_type: site.site_type,
    target_city: site.target_city,
    region: siteRegion(site, config.geography.region)
  }));
};

export const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
export const writeJson = (path: string, value: unknown): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n');
};

export const siteRoot = (ctx: Ctx, siteId: string): string => join(ctx.artifactRoot, siteId);

export const freshCtx = (name: string): Ctx => {
  const runRoot = join(PHASE_RUNS, name);
  const ctx: Ctx = {
    runRoot,
    artifactRoot: join(runRoot, 'seo', 'satellite-network', NETWORK_ID),
    controlRoot: join(runRoot, '.spec', 'workspaces', 'seo', 'satellite-network', NETWORK_ID),
    report: []
  };
  seedRun(ctx);
  return ctx;
};

export const stepsThrough = (lastStep: string): FixtureStep[] => {
  const steps = buildSteps();
  const index = steps.findIndex((step) => step.name === lastStep);
  if (index < 0) throw new Error('UNKNOWN_STEP: ' + lastStep);
  return steps.slice(0, index + 1);
};

const ENV_KEYS = [
  'CLAUDE_PROJECT_DIR',
  'TAMDOMA_TEST_SPEC_ROOT',
  'AUDIT_SATELLITE_LIGHTHOUSE_VERSION',
  'AUDIT_SATELLITE_EXIFTOOL_VERSION'
] as const;

// Run ctx-scoped work under the run root env, cwd and network trap. Phases
// that drive audit or capture code outside the step table use this directly.
export const insideRun = async <T>(
  ctx: Ctx,
  fn: () => Promise<T>
): Promise<T> => {
  const restore = trap();
  const previousCwd = process.cwd();
  const savedEnv = new Map<string, string | undefined>(ENV_KEYS.map((key) => [key, process.env[key]]));
  process.env.CLAUDE_PROJECT_DIR = ctx.runRoot;
  process.env.TAMDOMA_TEST_SPEC_ROOT = join(ctx.runRoot, '.spec');
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = '12.4.0';
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = '13.10';
  try {
    process.chdir(ctx.runRoot);
    return await fn();
  } finally {
    process.chdir(previousCwd);
    for (const key of ENV_KEYS) {
      const saved = savedEnv.get(key);
      if (saved === undefined) delete process.env[key];
      else process.env[key] = saved;
    }
    restore();
  }
};

export const runSteps = async (
  ctx: Ctx,
  steps: FixtureStep[],
  afterStep?: (step: FixtureStep, ctx: Ctx) => Promise<void> | void
): Promise<Ctx> => {
  await insideRun(ctx, () => executeSteps(steps, ctx, afterStep));
  return ctx;
};

export const fail = (code: string, detail: string): never => {
  throw new Error(code + ': ' + detail);
};
