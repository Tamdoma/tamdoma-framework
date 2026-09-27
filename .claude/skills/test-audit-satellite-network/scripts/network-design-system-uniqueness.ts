#!/usr/bin/env bun
// Purpose: expose network design-system uniqueness comparison through the shared network runner.
// Halt codes: STALE_PAYLOAD_DETECTED; reused design systems are reported as NETWORK_COMPARISON_FAILED output.
// Fixtures: run-fixtures network design-system uniqueness case.
import { runCli } from './audit-core';
await runCli('network-design-system-uniqueness');
