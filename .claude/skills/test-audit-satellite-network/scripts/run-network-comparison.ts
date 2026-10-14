#!/usr/bin/env bun

// Purpose: compare per-site audit payloads across the network and emit network deploy readiness.
// Halt codes: MISSING_INPUTS, STALE_PAYLOAD_DETECTED, POST_AUDIT_VALIDATION_FAILED, FAVICON_PAYLOAD_MISSING, FAVICON_RECORD_MISSING, FAVICON_MARK_SHARED, FAVICON_HASH_SHARED; blocked outputs carry INSUFFICIENT_SITES or NETWORK_COMPARISON_FAILED.
// Fixtures: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts network pass, stale payload, similarity, slug, DOM, design, and one-site cases.

import { runCli } from './audit-core';

await runCli('network-comparison');
