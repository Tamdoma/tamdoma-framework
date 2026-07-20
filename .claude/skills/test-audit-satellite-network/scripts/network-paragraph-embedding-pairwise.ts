#!/usr/bin/env bun
// Purpose: expose network paragraph embedding pairwise comparison through the shared network runner.
// Halt codes: STALE_PAYLOAD_DETECTED; failed semantic pairs are reported as NETWORK_COMPARISON_FAILED output.
// Fixtures: run-fixtures network semantic similarity case.
import { runCli } from './audit-core';
runCli('network-paragraph-embedding-pairwise');
