#!/usr/bin/env bun
/**
 * Assertion Inventory Generator
 *
 * Support-only parity instrument for the polish-hooks-tests refactor
 * (scan-* convention; not chained into any package script).
 *
 * Reads every top-level test source in .claude/hooks/tests/ and emits
 * normalized JSON of file -> assertion call sites -> raw argument text.
 * The argument text carries the expected values byte-for-byte, so a diff
 * of two inventories proves the proven-behavior set is unchanged.
 *
 * Usage:
 *   bun .claude/hooks/tests/scan-assertion-inventory.ts            # JSON to stdout
 *   bun .claude/hooks/tests/scan-assertion-inventory.ts --out FILE # JSON to file
 */

import * as fs from 'fs';
import * as path from 'path';

interface AssertionCall {
  callee: string;
  args: string;
}

interface FileInventory {
  assertionCalls: AssertionCall[];
  testCallCount: number;
}

const TESTS_DIR = path.join(process.cwd(), '.claude', 'hooks', 'tests');
const SELF_NAME = 'scan-assertion-inventory.ts';
const CALLEE_PATTERN = /^(assert[A-Za-z0-9_]*|matchExpected)$/;

function isIdentifierChar(ch: string): boolean {
  return /[A-Za-z0-9_$]/.test(ch);
}

/**
 * Scan source text and return every call site whose callee matches
 * CALLEE_PATTERN, capturing the balanced-paren argument text verbatim.
 * Tracks string, template, and comment state so quoted parens do not
 * corrupt the capture. Declarations (function assertX / const assertX =)
 * are excluded; only invocations are inventoried.
 */
function extractCalls(source: string): { calls: AssertionCall[]; testCallCount: number } {
  const calls: AssertionCall[] = [];
  let testCallCount = 0;
  let i = 0;
  const n = source.length;

  while (i < n) {
    const ch = source[i];

    if (ch === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i);
      i = end === -1 ? n : end + 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      i = skipString(source, i);
      continue;
    }
    if (ch === '/' && startsRegexLiteral(source, i)) {
      i = skipRegex(source, i);
      continue;
    }

    if (isIdentifierChar(ch) && (i === 0 || !isIdentifierChar(source[i - 1]))) {
      let j = i;
      while (j < n && isIdentifierChar(source[j])) j++;
      const ident = source.slice(i, j);
      let k = j;
      while (k < n && (source[k] === ' ' || source[k] === '\t')) k++;
      if (source[k] === '(' && !isDeclaration(source, i)) {
        if (CALLEE_PATTERN.test(ident)) {
          const closing = matchParens(source, k);
          calls.push({ callee: ident, args: source.slice(k + 1, closing) });
          i = closing + 1;
          continue;
        }
        if (ident === 'test') {
          testCallCount++;
        }
      }
      i = j;
      continue;
    }

    i++;
  }

  return { calls, testCallCount };
}

function skipString(source: string, start: number): number {
  const quote = source[start];
  let i = start + 1;
  while (i < source.length) {
    if (source[i] === '\\') {
      i += 2;
      continue;
    }
    if (source[i] === quote) {
      return i + 1;
    }
    i++;
  }
  return source.length;
}

/**
 * Heuristic for distinguishing a regex literal from division: a regex can
 * only start where an expression is expected, i.e. after an operator,
 * opening bracket, comma, keyword boundary, or at the start of the source.
 */
function startsRegexLiteral(source: string, slashIndex: number): boolean {
  let i = slashIndex - 1;
  while (i >= 0 && /\s/.test(source[i])) i--;
  if (i < 0) return true;
  const prev = source[i];
  if ('(,=:[!&|?{};+-*%<>~^'.includes(prev)) return true;
  let j = i;
  while (j >= 0 && isIdentifierChar(source[j])) j--;
  const word = source.slice(j + 1, i + 1);
  return ['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'case', 'do', 'else', 'yield', 'await'].includes(word);
}

function skipRegex(source: string, start: number): number {
  let i = start + 1;
  let inClass = false;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '[') inClass = true;
    else if (ch === ']') inClass = false;
    else if (ch === '/' && !inClass) return i + 1;
    else if (ch === '\n') return i;
    i++;
  }
  return source.length;
}

function isDeclaration(source: string, identStart: number): boolean {
  const before = source.slice(Math.max(0, identStart - 40), identStart);
  return /function\s+$/.test(before) || /(const|let|var)\s+$/.test(before);
}

function matchParens(source: string, openIndex: number): number {
  let depth = 0;
  let i = openIndex;
  while (i < source.length) {
    const ch = source[i];
    if (ch === '/' && source[i + 1] === '/') {
      const end = source.indexOf('\n', i);
      i = end === -1 ? source.length : end + 1;
      continue;
    }
    if (ch === '/' && source[i + 1] === '*') {
      const end = source.indexOf('*/', i + 2);
      i = end === -1 ? source.length : end + 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      i = skipString(source, i);
      continue;
    }
    if (ch === '/' && startsRegexLiteral(source, i)) {
      i = skipRegex(source, i);
      continue;
    }
    if (ch === '(') depth++;
    if (ch === ')') {
      depth--;
      if (depth === 0) return i;
    }
    i++;
  }
  throw new Error(`Unbalanced parentheses starting at offset ${openIndex}`);
}

function main(): void {
  const outFlagIndex = process.argv.indexOf('--out');
  const outPath = outFlagIndex !== -1 ? process.argv[outFlagIndex + 1] : null;
  if (outFlagIndex !== -1 && !outPath) {
    console.error('Usage: scan-assertion-inventory.ts [--out FILE]');
    process.exit(2);
  }

  const files = fs
    .readdirSync(TESTS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.ts') && entry.name !== SELF_NAME)
    .map((entry) => entry.name)
    .sort();

  const inventory: Record<string, FileInventory> = {};
  for (const name of files) {
    const source = fs.readFileSync(path.join(TESTS_DIR, name), 'utf8').replace(/\r\n/g, '\n');
    try {
      const { calls, testCallCount } = extractCalls(source);
      inventory[name] = { assertionCalls: calls, testCallCount };
    } catch (e) {
      throw new Error(`${name}: ${(e as Error).message}`);
    }
  }

  const json = JSON.stringify(inventory, null, 2) + '\n';
  if (outPath) {
    fs.writeFileSync(outPath, json, 'utf8');
    const totalCalls = Object.values(inventory).reduce((sum, f) => sum + f.assertionCalls.length, 0);
    console.log(`Assertion inventory: ${files.length} files, ${totalCalls} assertion calls -> ${outPath}`);
  } else {
    process.stdout.write(json);
  }
}

main();
