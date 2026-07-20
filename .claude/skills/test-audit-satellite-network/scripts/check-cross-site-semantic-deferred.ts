#!/usr/bin/env bun
// Purpose: mark per-site semantic checks as deferred to network comparison mode.
// Halt codes: none; network mode reports NETWORK_COMPARISON_FAILED in output readiness.
// Fixtures: run-fixtures network semantic similarity case.
import { runCli } from './audit-core';
runCli('check-cross-site-semantic-deferred');
