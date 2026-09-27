#!/usr/bin/env bun

// Purpose: validate runtime tools, calibrated config, provider fixture, and required inputs before audit work.
// Halt codes: THRESHOLDS_NOT_CALIBRATED, BROWSER_CORE_CONNECTION_LOST, LIGHTHOUSE_VERSION_MISMATCH, EXIFTOOL_VERSION_MISMATCH, TOKENIZER_VERSION_MISMATCH, AUDIT_SKILL_VERSION_DRIFT, LIGHTHOUSE_SAMPLE_TOO_SMALL, MISSING_INPUTS.
// Fixtures: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts with recorded tool-version cases.

import { runCli } from './audit-core';

await runCli('preflight');
