#!/usr/bin/env bun
// Purpose: verify required client link payloads are present in rendered HTML.
// Halt codes: CLIENT_LINK_PAYLOAD_MISSING.
// Fixtures: run-fixtures missingClientLink case.
import { runCli } from './audit-core';
await runCli('check-link-payload');
