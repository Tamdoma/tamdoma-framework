#!/usr/bin/env bun

import { readConfig } from './config-state-codec';
import {
  discoverSeriesStates,
  refuseSeriesInconsistency,
  resolveControlRoot,
  validateSeriesMatchesPhysical
} from './repository-discovery';

export function auditLiveSeries(execRoot: string): void {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const liveConfig = readConfig(controlRoot);
  for (const liveState of discoverSeriesStates(controlRoot, liveConfig)) {
    const result = validateSeriesMatchesPhysical(controlRoot, liveConfig, liveState);
    if (result.outcome === 'inconsistent') refuseSeriesInconsistency(result);
  }
}
