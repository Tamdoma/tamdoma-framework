/**
 * binding-checks leaf (checker-false-reports): the scheme rule that decides
 * "is this string a URI scheme" exists exactly once. candidate-binding.js
 * exports it; check-extracted-entries.js imports that export and carries no
 * scheme regex of its own. The two copies let a fix to one copy miss the
 * other (#288/#448); this file pins the single definition at the source
 * level plus the boundary the rule itself draws.
 */

import * as fs from 'fs';
import * as path from 'path';
import { test, expect, describe } from 'bun:test';
import candidateBinding from '../../skills/design-create-compositions/scripts/lib/candidate-binding.js';

const ROOT = path.resolve(import.meta.dir, '..', '..');
const EXTRACTED = path.join(
  ROOT, 'skills', 'dev-build-astro', 'scripts', 'check-extracted-entries.js');

describe('single scheme rule', () => {
  test('candidate-binding exports one case-insensitive scheme test', () => {
    const { EXTERNAL_SCHEME } = candidateBinding as { EXTERNAL_SCHEME?: RegExp };
    expect(EXTERNAL_SCHEME).toBeInstanceOf(RegExp);
    // A scheme token is scheme: followed immediately by a non-space char;
    // a colon inside prose ("Dvojnica: muhara") is not a scheme.
    expect(EXTERNAL_SCHEME?.test('ftp:files')).toBe(true);
    expect(EXTERNAL_SCHEME?.test('Dvojnica: muhara')).toBe(false);
    expect(EXTERNAL_SCHEME?.test('mailto:office@test')).toBe(true);
  });

  test('check-extracted-entries uses the export and holds no scheme regex', () => {
    const source = fs.readFileSync(EXTRACTED, 'utf8');
    // A scheme rule is the char class ending in a bare ':' test; the
    // '://' inside the placeholder host matcher is host extraction, not a
    // scheme test (isPlaceholderTarget in candidate-binding.js mirrors it).
    expect(/\[a-z\]\[a-z0-9+.-]*:(?!\\\/)/.test(source)).toBe(false);
    expect(source).not.toContain('EXTERNAL_SCHEME_RE');
    expect(source).toContain('EXTERNAL_SCHEME');
  });
});
