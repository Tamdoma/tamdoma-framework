#!/usr/bin/env bun
// Purpose: run or validate page-kind-first Lighthouse samples against configured score floors.
// Halt codes: LIGHTHOUSE_SAMPLE_DRIFT, LIGHTHOUSE_FLOOR_FAILED, LIGHTHOUSE_VERSION_MISMATCH, LIGHTHOUSE_RUN_FAILED.
// Fixtures: run-fixtures recorded Lighthouse drift, floor, and page-kind sample cases.
import { runCli } from './audit-core';
await runCli('check-lighthouse');
