#!/usr/bin/env bun
// Purpose: validate embedded JSON-LD scripts parse successfully and local_qa schema placement rules hold in rendered HTML.
// Halt codes: JSON_LD_PARSE_FAILED, ENTITY_PLACEMENT_VIOLATION, MIN_FIELD_VIOLATION, CLIENT_ORIGIN_VIOLATION.
// Fixtures: run-fixtures invalidSchema case.
import { runCli } from './audit-core';
await runCli('check-schema-validity');
