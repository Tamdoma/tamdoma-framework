#!/usr/bin/env bun
// Purpose: detect generator meta tags and static-site generator markers in rendered HTML.
// Halt codes: GENERATOR_METADATA_FOUND.
// Fixtures: run-fixtures generatorMetadata case.
import { runCli } from './audit-core';
await runCli('check-generator-metadata');
