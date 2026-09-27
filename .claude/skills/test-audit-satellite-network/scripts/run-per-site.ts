#!/usr/bin/env bun

// Purpose: run every strict per-site satellite network quality check and emit readiness, payload, report, log, and ledger evidence.
// Halt codes: all preflight halt codes plus CLIENT_LINK_PAYLOAD_MISSING, DILUTOR_LIVENESS_FAILED, LLM_TIC_DETECTED, GENERATOR_METADATA_FOUND, IMAGE_SLOT_MISSING, IMAGE_EXIF_NOT_STRIPPED, LIGHTHOUSE_SAMPLE_DRIFT, LIGHTHOUSE_FLOOR_FAILED, LIGHTHOUSE_RUN_FAILED, CONTRAST_BELOW_AA, CONTRAST_BACKGROUND_UNRESOLVED, CONTRAST_DARK_SCHEME_INVALID, CONTRAST_SAMPLE_DRIFT, SCHEMA_VALIDITY_FAILED, SITEMAP_OR_ROBOTS_INVALID, POST_AUDIT_VALIDATION_FAILED.
// Fixtures: .claude/skills/test-audit-satellite-network/test/run-fixtures.ts per-site fixtures and recorded Lighthouse/ExifTool JSON.

import { runCli } from './audit-core';

await runCli('per-site');
