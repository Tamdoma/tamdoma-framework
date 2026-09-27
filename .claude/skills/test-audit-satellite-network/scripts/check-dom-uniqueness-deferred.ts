#!/usr/bin/env bun
// Purpose: mark per-site DOM uniqueness checks as deferred to network comparison mode.
// Halt codes: none; network mode reports NETWORK_COMPARISON_FAILED in output readiness.
// Fixtures: run-fixtures network DOM similarity case.
import { runCli } from './audit-core';
await runCli('check-dom-uniqueness-deferred');
