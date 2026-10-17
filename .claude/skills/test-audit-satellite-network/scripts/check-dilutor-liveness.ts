#!/usr/bin/env bun
// Purpose: probe every distinct pages[].dilutors[].url over direct HTTP and record per-URL evidence.
// Halt codes: DILUTOR_LIVENESS_FAILED, DILUTOR_LIVENESS_UNVERIFIED, DILUTORS_MISSING, DILUTORS_INVALID, DILUTORS_UNREADABLE.
// Fixtures: run-fixtures dilutor liveness cases.
import { runCli } from './audit-core';
await runCli('check-dilutor-liveness');
