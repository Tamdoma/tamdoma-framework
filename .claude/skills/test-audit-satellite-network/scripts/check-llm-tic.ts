#!/usr/bin/env bun
// Purpose: detect banned LLM tic terms and out-of-band sentence-length variance.
// Halt codes: LLM_TIC_DETECTED.
// Fixtures: run-fixtures llmTic and sentence variance cases.
import { runCli } from './audit-core';
await runCli('check-llm-tic');
