#!/usr/bin/env bun

import { parseIssuesConfig } from '../config-state-codec';
import { assert } from '../repository-discovery';
import { assertThrowsContaining, fixtureConfigYaml } from './fixture-repository';

export function runConfigRoundTripSelfTests(): void {
  const config = parseIssuesConfig(fixtureConfigYaml, 'fixture-config.yaml');
  assert(config.repos?.fixture.default_branch === 'main', 'expected repo config to parse');
  assert(config.roles?.implementer[0]?.model === 'model-implementer', 'expected role seats to parse');
  assert(config.grammar?.claude.launch.config_home_env === 'CLAUDE_CONFIG_DIR', 'expected launch config to parse');
  assert(config.reconciler?.tick_interval_seconds === 45, 'expected reconciler config to parse');
  assert(config.broadcast?.discord.webhook_env[0] === 'DISCORD_WEBHOOK_URL', 'expected broadcast config to parse');
}

export function runConfigValidationSelfTests(): void {
  assertThrowsContaining(
    () => parseIssuesConfig(fixtureConfigYaml.replace('      effort: max\n', ''), 'missing-seat-effort.yaml'),
    ['missing-seat-effort.yaml.roles.implementer.0.effort']
  );
  assertThrowsContaining(
    () => parseIssuesConfig(fixtureConfigYaml.replace('    tab: fixture\n', ''), 'missing-repo-tab.yaml'),
    ['missing-repo-tab.yaml.repos.fixture.tab']
  );
  assertThrowsContaining(
    () => parseIssuesConfig(fixtureConfigYaml.replace('  queue_start_hours: 24\n', ''), 'missing-queue-line.yaml'),
    ['missing-queue-line.yaml.reconciler.queue_start_hours']
  );
}
