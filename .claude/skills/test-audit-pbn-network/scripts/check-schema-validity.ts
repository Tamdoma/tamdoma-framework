#!/usr/bin/env bun
// Purpose: validate embedded JSON-LD scripts parse successfully in rendered HTML.
// Halt codes: SCHEMA_VALIDITY_FAILED.
// Fixtures: run-fixtures invalidSchema case.
import { runCli } from './audit-core';
runCli('check-schema-validity');
