#!/usr/bin/env bun

import { existsSync, readFileSync } from 'node:fs';

const schemaPath = '.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json';
const requiredFields = [
  'cross_site_semantic_similarity_threshold',
  'embedding_provider',
  'embedding_model_id'
] as const;

if (!existsSync(schemaPath)) {
  console.error(`Leaf 9 dependency is not ready: missing ${schemaPath}`);
  process.exit(1);
}

const schemaText = readFileSync(schemaPath, 'utf8');
const missing = requiredFields.filter((field) => !schemaText.includes(field));

if (missing.length > 0) {
  console.error(`Leaf 9 dependency is not ready: missing ${missing.join(', ')} in ${schemaPath}`);
  process.exit(1);
}

console.log(`Leaf 9 dependency is ready: ${requiredFields.join(', ')}`);
