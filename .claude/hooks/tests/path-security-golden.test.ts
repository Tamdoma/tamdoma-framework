
const {
  validateOutputPathPolicy,
  validatePathSecurity
} = require('../infrastructure/path-security');

import { test, expect } from 'bun:test';

console.log('Path Security Golden Tests');
console.log('==========================');
console.log('');

test('non-string path message stays stable', () => {
  expect(validatePathSecurity(42, 'input_path'), 'Unexpected non-string error').toBe('Invalid path for input input_path: expected string, got number');
});

test('empty path message stays stable', () => {
  expect(validatePathSecurity('', 'input_path'), 'Unexpected empty path error').toBe('Invalid path for input input_path: path cannot be empty');
});

test('traversal path message stays stable', () => {
  expect(validatePathSecurity('../secret.md', 'input_path'), 'Unexpected traversal error').toBe('Invalid path for input input_path: path traversal (..) not allowed');
});

test('absolute Windows path message stays stable', () => {
  expect(validatePathSecurity('C:\\secret\\file.md', 'input_path'), 'Unexpected Windows absolute path error').toBe('Invalid path for input input_path: absolute Windows paths not allowed');
});

test('UNC path message stays stable', () => {
  expect(validatePathSecurity('\\\\server\\share\\file.md', 'input_path'), 'Unexpected UNC path error').toBe('Invalid path for input input_path: UNC paths not allowed');
});

test('sensitive path message stays stable', () => {
  expect(validatePathSecurity('.git/config', 'input_path'), 'Unexpected sensitive path error').toBe('Invalid path for input input_path: access to sensitive paths not allowed');
});

test('repo-relative prefix message stays stable', () => {
  expect(validatePathSecurity('/tmp/file.md', 'input_path'), 'Unexpected repo-relative prefix error').toBe('Invalid path for input input_path: must be repo-relative (start with /.spec/, .spec/, /.claude/, .claude/, /.temp/, .temp/, or relative path)');
});

test('output path policy message stays stable', () => {
  expect(validateOutputPathPolicy('.claude/skills/out.md', 'outputs.log_path'), 'Unexpected output path policy error').toBe('Invalid output path for outputs.log_path: all outputs must target /.spec/ or /.temp/ directories; only outputs.deliverable_dir may instead target the active named workspace artifact root derived from /.spec/orchestrator/state.md, got: .claude/skills/out.md');
});

