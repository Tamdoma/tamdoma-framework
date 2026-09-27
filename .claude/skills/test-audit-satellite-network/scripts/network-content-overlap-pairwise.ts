#!/usr/bin/env bun
// Purpose: expose network content overlap pairwise comparison through the shared network runner.
// Halt codes: STALE_PAYLOAD_DETECTED, PAYLOAD_SCHEMA_VERSION_MISMATCH; failed pairs are reported as NETWORK_COMPARISON_FAILED output.
// Fixtures: run-fixtures content overlap cases.
import { runCli } from './audit-core';
await runCli('network-content-overlap-pairwise');
