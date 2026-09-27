#!/usr/bin/env bun
// Purpose: validate semantic contrast carriers on every page and WCAG AA against sampled managed-CDP evidence.
// Halt codes: CONTRAST_BELOW_AA, CONTRAST_BACKGROUND_UNRESOLVED, CONTRAST_DARK_SCHEME_INVALID, CONTRAST_SAMPLE_DRIFT.
// Fixtures: run-fixtures static-carrier, recorded contrast, and pure evaluator cases.
import { runCli } from './audit-core';
await runCli('check-rendered-contrast');
