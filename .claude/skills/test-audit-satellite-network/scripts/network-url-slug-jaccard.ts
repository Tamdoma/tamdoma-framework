#!/usr/bin/env bun
// Purpose: expose network URL slug Jaccard comparison through the shared network runner.
// Halt codes: STALE_PAYLOAD_DETECTED; failed slug pairs are reported as NETWORK_COMPARISON_FAILED output.
// Fixtures: run-fixtures network URL slug Jaccard case.
import { runCli } from './audit-core';
await runCli('network-url-slug-jaccard');
