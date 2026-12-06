
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hashCanonicalContent, hashCanonicalPath } from '../infrastructure/hash-canonical';
import { test, expect } from 'bun:test';

interface TestCase {
  name: string;
  run: () => Promise<void> | void;
}

function assertEqual(actual: string, expected: string, message: string): void {
  if (actual !== expected) throw new Error(`${message}: expected ${expected}, got ${actual}`);
}

function assertNotEqual(actual: string, expected: string, message: string): void {
  if (actual === expected) throw new Error(`${message}: both were ${actual}`);
}

const tests: TestCase[] = [
  {
    name: 'JSON key ordering and CRLF normalize to same hash',
    run: () => {
      const left = hashCanonicalContent('{"b":2,\r\n"a":1}', '.json');
      const right = hashCanonicalContent('{"a":1,"b":2}', '.json');
      assertEqual(left, right, 'JSON canonical hash');
    }
  },
  {
    name: 'JSON meaningful value changes alter hash',
    run: () => {
      const left = hashCanonicalContent('{"a":1}', '.json');
      const right = hashCanonicalContent('{"a":2}', '.json');
      assertNotEqual(left, right, 'JSON semantic change');
    }
  },
  {
    name: 'Markdown trailing whitespace and CRLF normalize to same hash',
    run: () => {
      const left = hashCanonicalContent('Title  \r\nBody\t\r\n', '.md');
      const right = hashCanonicalContent('Title\nBody\n', '.md');
      assertEqual(left, right, 'Markdown canonical hash');
    }
  },
  {
    name: 'BOM strips before semantic hashing',
    run: () => {
      const left = hashCanonicalContent('\uFEFF{"a":1}\n', '.json');
      const right = hashCanonicalContent('{"a":1}\n', '.json');
      assertEqual(left, right, 'BOM strip');
    }
  },
  {
    name: 'Binary fallback hashes raw bytes',
    run: () => {
      const left = hashCanonicalContent(Buffer.from([0, 1, 2]), '.bin');
      const same = hashCanonicalContent(Buffer.from([0, 1, 2]), '.bin');
      const different = hashCanonicalContent(Buffer.from([0, 1, 3]), '.bin');
      assertEqual(left, same, 'Binary same bytes');
      assertNotEqual(left, different, 'Binary different bytes');
    }
  },
  {
    name: 'Path hashing dispatches by extension',
    run: async () => {
      const root = mkdtempSync(join(tmpdir(), 'hash-canonical-'));
      const path = join(root, 'value.json');
      writeFileSync(path, '{"b":2,"a":1}', 'utf8');
      const fromPath = await hashCanonicalPath(path);
      const fromContent = hashCanonicalContent('{"a":1,"b":2}', '.json');
      rmSync(root, { recursive: true, force: true });
      assertEqual(fromPath, fromContent, 'Path hash');
    }
  },
  {
    name: 'Directory hashing is stable by relative path and file hash',
    run: async () => {
      const leftRoot = mkdtempSync(join(tmpdir(), 'hash-dir-left-'));
      const rightRoot = mkdtempSync(join(tmpdir(), 'hash-dir-right-'));
      writeFileSync(join(leftRoot, 'a.json'), '{"b":2,"a":1}', 'utf8');
      writeFileSync(join(leftRoot, 'b.md'), 'Text  \r\n', 'utf8');
      writeFileSync(join(rightRoot, 'b.md'), 'Text\n', 'utf8');
      writeFileSync(join(rightRoot, 'a.json'), '{"a":1,"b":2}', 'utf8');
      const left = await hashCanonicalPath(leftRoot);
      const right = await hashCanonicalPath(rightRoot);
      rmSync(leftRoot, { recursive: true, force: true });
      rmSync(rightRoot, { recursive: true, force: true });
      assertEqual(left, right, 'Directory hash');
    }
  }
];

console.log('\nCanonical Hash Tests\n');

for (const testCase of tests) {
  test(testCase.name, testCase.run);
}

