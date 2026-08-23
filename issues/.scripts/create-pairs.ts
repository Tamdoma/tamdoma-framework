#!/usr/bin/env bun

import * as path from 'node:path';
import { readConfig, resolveControlRoot } from './lifecycle.ts';
import { createNodeEffects, type HostEffects } from './nudge/pane-host';
import { createPairs } from './create-pairs/operation';
import type { PairRequest, TargetLocator } from './create-pairs/model';
import { parseResolvedTarget } from './create-pairs/parsers';
import {
  PAIR_CONCURRENCY,
  assertControlRoot,
  parseCreatePairsArgs,
  requiredEnvironment,
  requiredSlots
} from './create-pairs/policy';

const TIMEOUT_MS = 120_000;

async function resolveTargets(
  effects: HostEffects,
  controlRoot: string,
  lifecyclePath: string,
  slugs: readonly string[]
): Promise<readonly TargetLocator[]> {
  return Promise.all(
    slugs.map(async (slug) => {
      const result = await effects.execute({
        command: process.execPath,
        args: [lifecyclePath, 'resolve-bootstrap', slug],
        cwd: controlRoot,
        timeoutMs: TIMEOUT_MS
      });
      return parseResolvedTarget(result.stdout, slug);
    })
  );
}

async function requestFor(slugs: readonly string[], effects: HostEffects): Promise<PairRequest> {
  const execRoot = process.cwd();
  const config = readConfig(execRoot);
  const controlRoot = resolveControlRoot(execRoot, config);
  assertControlRoot(path.resolve(execRoot), path.resolve(controlRoot));
  const lifecyclePath = path.join(controlRoot, config.scripts_dir, 'lifecycle.ts');
  return {
    controlRoot,
    workspaceId: requiredEnvironment(process.env.HERDR_WORKSPACE_ID, 'HERDR_WORKSPACE_ID'),
    launcherPath: path.join(controlRoot, config.scripts_dir, 'launch-agent.ts'),
    lifecyclePath,
    bunPath: process.execPath,
    slots: requiredSlots(config.orchestrator),
    targets: await resolveTargets(effects, controlRoot, lifecyclePath, slugs)
  };
}

async function main(): Promise<number> {
  const mode = parseCreatePairsArgs(process.argv.slice(2));
  if (mode === 'self-test') return (await import('./create-pairs/self-test')).runSelfTest();
  const effects = createNodeEffects();
  const results = await createPairs(effects, await requestFor(mode, effects));
  console.log(JSON.stringify({ concurrency: PAIR_CONCURRENCY, results }));
  return results.every((result) => result.outcome === 'created') ? 0 : 1;
}

if (import.meta.main) process.exitCode = await main();
