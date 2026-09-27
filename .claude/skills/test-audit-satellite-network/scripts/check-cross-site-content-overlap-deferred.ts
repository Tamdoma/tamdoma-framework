#!/usr/bin/env bun
// Purpose: mark per-site content overlap checks as deferred to network comparison mode.
// Halt codes: none; network mode reports NETWORK_COMPARISON_FAILED in output readiness.
// Fixtures: run-fixtures content overlap cases.
import { runCli } from './audit-core';
await runCli('check-cross-site-content-overlap-deferred');
