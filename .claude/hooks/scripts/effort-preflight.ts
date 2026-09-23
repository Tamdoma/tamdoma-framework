#!/usr/bin/env bun
/**
 * EFFORT PREFLIGHT - read-only effort guard report
 *
 * Usage: bun .claude/hooks/scripts/effort-preflight.ts --transcript <path> --session-id <id> --tool-use-id <id>
 *
 * Prints one JSON object with the guard inputs: env_override, caps,
 * available_models, unreadable_sources, running_version, installed_version
 * and floor. Always exits 0; a missing or unattributable transcript entry
 * reports running_version "unknown".
 */

import { spawnSync } from 'child_process';
import { HOST_VERSION_FLOOR } from '../infrastructure/effort-guard';
import { readEffortSettings } from '../infrastructure/effort-settings';
import type { EffortSettings } from '../infrastructure/effort-settings';
import { findRunningVersion } from '../infrastructure/transcript-host';
import { repoRoot } from '../infrastructure/paths';

function argValue(flag: string): string | null {
  const index = process.argv.indexOf(flag);
  if (index === -1) return null;
  const value = process.argv[index + 1];
  return typeof value === 'string' && value !== '' && !value.startsWith('--') ? value : null;
}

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
  const transcript = argValue('--transcript');
  const sessionId = argValue('--session-id');
  const toolUseId = argValue('--tool-use-id');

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

  const runningVersion = transcript !== null && sessionId !== null && toolUseId !== null
    ? findRunningVersion(transcript, sessionId, toolUseId)
    : 'unknown';

  console.log(JSON.stringify({
    env_override: settings.envOverride,
    caps: settings.caps,
    available_models: settings.availableModels.managed ?? settings.availableModels.user ?? [],
    unreadable_sources: settings.unreadableSources,
    running_version: runningVersion,
    installed_version: installedVersion(),
    floor: HOST_VERSION_FLOOR
  }, null, 2));
}

main();
process.exit(0);
