#!/usr/bin/env bun

// Purpose: refresh one embedding provider fixture entry for deterministic provider drift checks.
// Halt codes: MISSING_INPUTS from provider credential checks and EMBEDDING_PROVIDER_UNREACHABLE from provider invocation.
// Fixtures: .claude/skills/test-audit-satellite-network/data/embedding-fixture.json plus run-fixtures provider mismatch and drift cases.

import { bootstrapEmbeddingFixture, type EmbeddingProvider } from './audit-core';

declare const Bun: { argv: string[] };

const providerIndex = Bun.argv.indexOf('--provider');
if (providerIndex < 0 || !Bun.argv[providerIndex + 1]) {
  throw new Error('Missing --provider <id>');
}

bootstrapEmbeddingFixture(Bun.argv[providerIndex + 1] as EmbeddingProvider);
console.log('DONE');
