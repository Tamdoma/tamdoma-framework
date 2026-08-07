#!/usr/bin/env bun

import { readConfig } from './config-state-codec';
import { assertSeriesMatchesPhysical, discoverSeriesStates, resolveControlRoot } from './repository-discovery';

export function auditLiveSeries(execRoot: string): void {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const liveConfig = readConfig(controlRoot);
  for (const liveState of discoverSeriesStates(controlRoot, liveConfig)) {
    assertSeriesMatchesPhysical(controlRoot, liveConfig, liveState);
  }
}
