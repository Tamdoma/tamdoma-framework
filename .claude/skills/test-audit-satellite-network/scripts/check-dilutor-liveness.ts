#!/usr/bin/env bun
// Purpose: verify configured dilutor URLs are live according to the dilutor manifest evidence.
// Halt codes: DILUTOR_LIVENESS_FAILED.
// Fixtures: run-fixtures deadDilutor case.
import { runCli } from './audit-core';
await runCli('check-dilutor-liveness');
