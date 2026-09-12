#!/usr/bin/env bun
// Prints the full handoff validation result for one handoff.
// Usage: bun .claude/hooks/scripts/validate-handoff.ts <skill> <handoff-path>
import { readFileSync } from 'node:fs';
import { createHandoffValidationContext, validateHandoffSchema } from '../validation/validate-handoff-schema';

const [skill, handoffPath] = process.argv.slice(2);
if (!skill || !handoffPath) {
  console.error('Usage: bun .claude/hooks/scripts/validate-handoff.ts <skill> <handoff-path>');
  process.exit(2);
}
const handoff = JSON.parse(readFileSync(handoffPath, 'utf8'));
const result = validateHandoffSchema(handoff, skill, createHandoffValidationContext());
console.log(result.valid ? 'VALID' : result.errors.join('\n'));
process.exit(result.valid ? 0 : 1);
