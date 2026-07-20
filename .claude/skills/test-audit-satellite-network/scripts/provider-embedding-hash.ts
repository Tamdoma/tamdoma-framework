#!/usr/bin/env bun

// Purpose: call or simulate the configured embedding provider and print the fixture embedding hash.
// Halt codes: MISSING_INPUTS for provider credentials; provider HTTP failures surface as thrown response bodies.
// Fixtures: .claude/skills/test-audit-satellite-network/data/embedding-fixture.json and provider bootstrap tests.

import { sha256, type EmbeddingProvider } from './audit-core';

declare const Bun: { argv: string[] };
declare const process: { env: Record<string, string | undefined> };

const [provider, modelId, fixtureString] = Bun.argv.slice(2) as [EmbeddingProvider, string, string];

if (provider === 'openai') {
  const apiKey = process.env.OPENAI_API_KEY;
  if (apiKey === undefined) throw new Error('MISSING_INPUTS: OPENAI_API_KEY');
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modelId, input: fixtureString })
  });
  const body = await response.text();
  if (!response.ok) throw new Error(body);
  console.log(sha256(body));
} else if (provider === 'cf-workers-ai') {
  const token = process.env.CF_WORKERS_AI_TOKEN;
  const url = process.env.CF_WORKERS_AI_URL;
  if (token === undefined || url === undefined) throw new Error('MISSING_INPUTS: CF_WORKERS_AI_TOKEN,CF_WORKERS_AI_URL');
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: modelId, text: fixtureString })
  });
  const body = await response.text();
  if (!response.ok) throw new Error(body);
  console.log(sha256(body));
} else {
  console.log(sha256(`${provider}|${modelId}|${fixtureString}`));
}
