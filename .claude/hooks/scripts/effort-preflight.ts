#!/usr/bin/env bun
/**
 * EFFORT PREFLIGHT - read-only effort guard report
 *
 * Usage: bun .claude/hooks/scripts/effort-preflight.ts
 *
 * Prints one JSON object with the installed-side guard inputs: env_override,
 * caps, available_models, unreadable_sources, installed_version and floor.
 * Always exits 0.
 */

import { spawnSync } from 'child_process';
import { LIVE_SKILL_HOST_VERSION_FLOOR } from '../infrastructure/effort-guard';
import { readEffortSettings } from '../infrastructure/effort-settings';
import type { EffortSettings } from '../infrastructure/effort-settings';
import { repoRoot } from '../infrastructure/paths';

function installedVersion(): string {
  try {
    const result = spawnSync('claude', ['--version'], { encoding: 'utf8', timeout: 5000 });
    const match = (result.stdout ?? '').match(/\d+\.\d+\.\d+/);
    return match ? match[0] : 'unknown';
  } catch {
    return 'unknown';
  }
}

function main(): void {
  let settings: EffortSettings = {
    envOverride: null,
    caps: [],
    availableModels: { managed: null, user: null },
    unreadableSources: []
  };
  try {
    settings = readEffortSettings(repoRoot());
  } catch (error) {
    settings.unreadableSources.push('settings-read-error');
    console.error('[effort-preflight] settings read failed: ' + (error as Error).message);
  }

  console.log(JSON.stringify({
    env_override: settings.envOverride,
    caps: settings.caps,
    available_models: settings.availableModels.managed ?? settings.availableModels.user ?? [],
    unreadable_sources: settings.unreadableSources,
    installed_version: installedVersion(),
    floor: LIVE_SKILL_HOST_VERSION_FLOOR
  }, null, 2));
}

main();
process.exit(0);
