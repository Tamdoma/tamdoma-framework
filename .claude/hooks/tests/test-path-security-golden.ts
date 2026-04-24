#!/usr/bin/env bun

const {
  validateOutputPathPolicy,
  validatePathSecurity
} = require('../infrastructure/path-security');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, msg: string): void {
  if (actual !== expected) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log('Path Security Golden Tests');
console.log('==========================');
console.log('');

test('non-string path message stays stable', () => {
  assertEqual(
    validatePathSecurity(42, 'input_path'),
    'Invalid path for input input_path: expected string, got number',
    'Unexpected non-string error'
  );
});

test('empty path message stays stable', () => {
  assertEqual(
    validatePathSecurity('', 'input_path'),
    'Invalid path for input input_path: path cannot be empty',
    'Unexpected empty path error'
  );
});

test('traversal path message stays stable', () => {
  assertEqual(
    validatePathSecurity('../secret.md', 'input_path'),
    'Invalid path for input input_path: path traversal (..) not allowed',
    'Unexpected traversal error'
  );
});

test('absolute Windows path message stays stable', () => {
  assertEqual(
    validatePathSecurity('C:\\secret\\file.md', 'input_path'),
    'Invalid path for input input_path: absolute Windows paths not allowed',
    'Unexpected Windows absolute path error'
  );
});

test('UNC path message stays stable', () => {
  assertEqual(
    validatePathSecurity('\\\\server\\share\\file.md', 'input_path'),
    'Invalid path for input input_path: UNC paths not allowed',
    'Unexpected UNC path error'
  );
});

test('sensitive path message stays stable', () => {
  assertEqual(
    validatePathSecurity('.git/config', 'input_path'),
    'Invalid path for input input_path: access to sensitive paths not allowed',
    'Unexpected sensitive path error'
  );
});

test('repo-relative prefix message stays stable', () => {
  assertEqual(
    validatePathSecurity('/tmp/file.md', 'input_path'),
    'Invalid path for input input_path: must be repo-relative (start with /.spec/, .spec/, /.claude/, .claude/, /.temp/, .temp/, or relative path)',
    'Unexpected repo-relative prefix error'
  );
});

test('output path policy message stays stable', () => {
  assertEqual(
    validateOutputPathPolicy('.claude/skills/out.md', 'outputs.deliverable_path'),
    'Invalid output path for outputs.deliverable_path: outputs must target /.spec/ or /.temp/ directories, got: .claude/skills/out.md',
    'Unexpected output path policy error'
  );
});

console.log('');
console.log(`Results: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
