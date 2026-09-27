#!/usr/bin/env bun

// Purpose: validate emitted audit artifacts against schemas and confirm ledger deliverables after audit execution.
// Halt codes: POST_AUDIT_VALIDATION_FAILED.
// Fixtures: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts post-audit corruption case.

import { runCli } from './audit-core';

await runCli('post-audit');
