#!/usr/bin/env bun
// Purpose: expose network DOM structural pairwise comparison through the shared network runner.
// Halt codes: STALE_PAYLOAD_DETECTED; failed DOM pairs are reported as NETWORK_COMPARISON_FAILED output.
// Fixtures: run-fixtures network DOM similarity case.
import { runCli } from './audit-core';
await runCli('network-dom-structural-pairwise');
