import { test, expect } from 'bun:test';
import {
  validateOutputPathPolicy,
  validatePathSecurity
} from '../infrastructure/path-security';

// These assert rejection plus the violated policy, not exact wording:
// no consumer parses the message text (verified by grep of all callers).

function expectRejection(result: string | null, key: string, reason: string): void {
  expect(typeof result, 'expected a rejection message, got null').toBe('string');
  expect(result, 'rejection must name the input key').toContain(key);
  expect(result!.toLowerCase(), 'rejection must name the violated policy').toContain(reason);
}

test('non-string path is rejected naming the key and the string requirement', () => {
  expectRejection(validatePathSecurity(42, 'input_path'), 'input_path', 'expected string');
});

test('empty path is rejected naming the key and the emptiness', () => {
  expectRejection(validatePathSecurity('', 'input_path'), 'input_path', 'empty');
});

test('traversal path is rejected naming the key and traversal', () => {
  expectRejection(validatePathSecurity('../secret.md', 'input_path'), 'input_path', 'traversal');
});

test('absolute Windows path is rejected naming the key and the absolute-path ban', () => {
  expectRejection(validatePathSecurity('C:\\secret\\file.md', 'input_path'), 'input_path', 'absolute windows');
});

test('UNC path is rejected naming the key and the UNC ban', () => {
  expectRejection(validatePathSecurity('\\\\server\\share\\file.md', 'input_path'), 'input_path', 'unc');
});

test('sensitive path is rejected naming the key and the sensitive-path ban', () => {
  expectRejection(validatePathSecurity('.git/config', 'input_path'), 'input_path', 'sensitive');
});

test('foreign absolute path is rejected naming the key and repo-relative policy', () => {
  expectRejection(validatePathSecurity('/tmp/file.md', 'input_path'), 'input_path', 'repo-relative');
});

test('output path outside .spec/.temp is rejected naming the key and the output policy', () => {
  const result = validateOutputPathPolicy('.claude/skills/out.md', 'outputs.log_path');
  expect(typeof result, 'expected a rejection message, got null').toBe('string');
  expect(result, 'rejection must name the output key').toContain('outputs.log_path');
  expect(result!.toLowerCase(), 'rejection must name the allowed output roots').toContain('/.spec/');
  expect(result!.toLowerCase(), 'rejection must name the allowed output roots').toContain('/.temp/');
});
