/**
 * Handoff Schema at_most_one one_of Mode Tests
 *
 * Tests the at_most_one mode on one_of groups (plan D6, brief C17 hook half):
 * - 0 or 1 present keys pass
 * - 2 present keys fail with the at_most_one message
 * - Manifest structure validation accepts mode: 'at_most_one'
 *
 * Uses exported validateOneOfGroups and validateManifestStructure directly
 * with synthetic fixtures (no registry mocking needed).
 */

import { describe, expect, test } from 'bun:test';
import type { HandoffObject, InputManifest } from '../types/contracts';
import {
  validateManifestStructure,
  validateOneOfGroups
} from '../validation/validate-handoff-schema';

function assertContains(haystack: string[], needle: string, msg: string): void {
  const found = haystack.some((s: string) => s.includes(needle));
  if (!found) {
    throw new Error(`${msg}: expected to contain "${needle}", got: ${JSON.stringify(haystack)}`);
  }
}

const MANIFEST_AT_MOST_ONE: InputManifest = {
  required: [
    { key: 'wireframe_path', type: 'path', description: 'Wireframe to convert' }
  ],
  optional: [
    { key: 'reference_site_path', type: 'path', description: 'Local reference site path' },
    { key: 'reference_url', type: 'string', description: 'Remote reference URL' }
  ],
  one_of: [
    {
      mode: 'at_most_one',
      keys: ['reference_site_path', 'reference_url'],
      description: 'Provide at most one reference source'
    }
  ]
};

describe('handoff-schema-at-most-one', () => {
  test('both keys present -> rejected by at_most_one', () => {
    const handoff: HandoffObject = {
      id: 'h-1',
      inputs: {
        wireframe_path: 'w.md',
        reference_site_path: 'ref/',
        reference_url: 'https://example.com'
      }
    };
    const errors = validateOneOfGroups(handoff, MANIFEST_AT_MOST_ONE);
    expect(errors.length, 'Should have 1 error').toBe(1);
    assertContains(
      errors,
      'Invalid one_of group (at_most_one): expected at most one of [reference_site_path, reference_url], got 2',
      'Should emit the at_most_one message'
    );
    assertContains(errors, ' - Provide at most one reference source', 'Should append the description suffix');
  });

  test('one key present -> accepted', () => {
    const handoff: HandoffObject = {
      id: 'h-2',
      inputs: { wireframe_path: 'w.md', reference_url: 'https://example.com' }
    };
    const errors = validateOneOfGroups(handoff, MANIFEST_AT_MOST_ONE);
    expect(errors.length, 'Should have no errors').toBe(0);
  });

  test('no keys present -> accepted', () => {
    const handoff: HandoffObject = {
      id: 'h-3',
      inputs: { wireframe_path: 'w.md' }
    };
    const errors = validateOneOfGroups(handoff, MANIFEST_AT_MOST_ONE);
    expect(errors.length, 'Should have no errors').toBe(0);
  });

  test('manifest structure accepts mode at_most_one', () => {
    const errors = validateManifestStructure(MANIFEST_AT_MOST_ONE, 'test-skill');
    expect(errors.length, 'Should have no structure errors').toBe(0);
  });
});
