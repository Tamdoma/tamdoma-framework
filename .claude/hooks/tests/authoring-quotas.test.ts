/**
 * authoring-quotas.test.ts — literal-contract pin for the authoring-quotas
 * leaf: the skill.schema.yaml 200-character description bound is a named
 * contract the brief keeps, and must survive quota removal.
 *
 * Criterion 1's quota-absence judgment is proven by reviewer reading of the
 * owned authoring files (brief proof), not by this file: matching quota
 * phrases in prose is a proxy for a model's judgment, removed under
 * review-B F2. Only literal contracts (schema bounds) take a function test.
 */

import * as fs from 'fs';
import * as path from 'path';
import { expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const read = (rel: string): string => fs.readFileSync(path.join(sourceRoot, rel), 'utf8');

test('skill.schema.yaml keeps the 200-character description bound', () => {
  const schema = read('.claude/schemas/skill.schema.yaml');
  expect(schema, 'skill.schema.yaml min_length bound removed').toContain('min_length: 200');
});
