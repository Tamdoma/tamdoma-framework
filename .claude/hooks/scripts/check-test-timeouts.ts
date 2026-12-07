#!/usr/bin/env bun

// check-test-timeouts.ts — the K2 cheap scan. Fails when:
//   1. any package script carries --timeout=<n> with n > 10000 or a bun test
//      invocation without a --timeout flag at all;
//   2. any package script carries --pass-with-no-tests;
//   3. a tracked test file holds a per-case timeout above 10000 in any of
//      its shapes: a `timeout: <n>` property inside a test/it/describe call,
//      a trailing numeric argument to one, in either case on one line or
//      closed lines later, or a timeout object/constant defined outside a
//      child-process call (the named-options-object form).
// Child-process spawn options (spawnSync/spawn/exec*/fork timeouts) are
// process guards, not case timeouts: a synchronous child cannot be
// preempted by the runner, so its guard is exempt. Every other timeout
// binding over 10000 in a test file is a violation: under the lane ceiling
// no case can use it, so it can only exist to defeat K2.
// K2 has no exception list (door decision W2). Runs no tests.

import * as fs from 'fs';
import { spawnSync } from 'child_process';

const violations: string[] = [];

// ---- package scripts ----
const manifest = JSON.parse(fs.readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
for (const [name, body] of Object.entries(manifest.scripts)) {
  if (body.includes('--pass-with-no-tests')) {
    violations.push(`package.json script ${name}: carries --pass-with-no-tests`);
  }
  if (!/\bbun test\b/.test(body)) continue;
  const timeouts = [...body.matchAll(/--timeout=(\d+)/g)].map((match) => Number(match[1]));
  if (timeouts.length === 0) {
    violations.push(`package.json script ${name}: bun test invocation without --timeout`);
  }
  for (const timeout of timeouts) {
    if (timeout > 10000) {
      violations.push(`package.json script ${name}: --timeout=${timeout} over the 10000 ceiling`);
    }
  }
}

// ---- tracked test files ----
const listed = spawnSync('git', ['ls-files'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
if (listed.status !== 0) {
  console.error(`test-timeouts: git ls-files failed: ${listed.stderr}`);
  process.exit(1);
}
const testFiles = listed.stdout.split('\n').filter((line) => line !== '' && /\.test\.[^.]+$/.test(line) && !line.startsWith('issues/'));

const CHILD_PROCESS = new Set(['spawnSync', 'spawn', 'execFileSync', 'execFile', 'exec', 'execSync', 'fork']);
const TESTISH = new Set(['test', 'it', 'describe']);
const TIMER = new Set(['setTimeout', 'setInterval', 'setImmediate']);

// Blank strings and comments to spaces, keeping positions and newlines, so
// bracket pairing never trips on their contents. Template literals are
// opaque: their interpolations are not scanned.
function maskSource(src: string): string {
  const out = src.split('');
  let i = 0;
  const blank = (from: number, to: number): void => {
    for (let k = from; k < to; k += 1) if (out[k] !== '\n') out[k] = ' ';
  };
  while (i < src.length) {
    const ch = src[i];
    if (ch === '/' && src[i + 1] === '/') {
      let end = i;
      while (end < src.length && src[end] !== '\n') end += 1;
      blank(i, end);
      i = end;
    } else if (ch === '/' && src[i + 1] === '*') {
      const close = src.indexOf('*/', i + 2);
      const end = close < 0 ? src.length : close + 2;
      blank(i, end);
      i = end;
    } else if (ch === "'" || ch === '"' || ch === '`') {
      let end = i + 1;
      while (end < src.length && src[end] !== ch) {
        if (src[end] === '\\') end += 1;
        end += 1;
      }
      blank(i, Math.min(end + 1, src.length));
      i = end + 1;
    } else {
      i += 1;
    }
  }
  return out.join('');
}

interface Scan {
  // innermost open paren's identifier chain at each position, '' when none
  parenIdentAt(pos: number): string;
}

function scanParens(masked: string): Scan {
  // pass 1: pair every bracket
  const pair = new Map<number, number>();
  const opens: Array<{ pos: number; ch: string }> = [];
  const closing: Record<string, string> = { ')': '(', '}': '{', ']': '[' };
  for (let pos = 0; pos < masked.length; pos += 1) {
    const ch = masked[pos];
    if (ch === '(' || ch === '{' || ch === '[') opens.push({ pos, ch });
    else if (ch === ')' || ch === '}' || ch === ']') {
      for (let k = opens.length - 1; k >= 0; k -= 1) {
        if (opens[k].ch === closing[ch]) {
          pair.set(opens[k].pos, pos);
          pair.set(pos, opens[k].pos);
          opens.splice(k, 1);
          break;
        }
      }
    }
  }
  // pass 2: for each position, the innermost unclosed '(' and its ident
  const identCache = new Map<number, string>();
  const chainBefore = (open: number): string => {
    if (identCache.has(open)) return identCache.get(open) as string;
    let cursor = open - 1;
    while (cursor >= 0 && /\s/.test(masked[cursor])) cursor -= 1;
    if (cursor >= 0 && masked[cursor] === ')' && pair.has(cursor)) {
      // call chaining: test.each(table)( — use the chain before the pair's open
      const inner = chainBefore(pair.get(cursor) as number);
      identCache.set(open, inner);
      return inner;
    }
    let end = cursor + 1;
    while (cursor >= 0 && /[\w$.]/.test(masked[cursor])) cursor -= 1;
    const chain = masked.slice(cursor + 1, end);
    identCache.set(open, chain);
    return chain;
  };
  const stack: number[] = [];
  const atPosition: string[] = new Array(masked.length).fill('');
  for (let pos = 0; pos < masked.length; pos += 1) {
    const ch = masked[pos];
    atPosition[pos] = stack.length > 0 ? chainBefore(stack[stack.length - 1]) : '';
    if (ch === '(') stack.push(pos);
    else if (ch === ')') {
      const open = pair.get(pos);
      if (open !== undefined) {
        const at = stack.lastIndexOf(open);
        if (at >= 0) stack.splice(at, 1);
      }
    }
  }
  return { parenIdentAt: (pos: number): string => atPosition[pos] ?? '' };
}

const chainBase = (chain: string): string => chain.split('.')[0] ?? '';
const isChildProcess = (chain: string): boolean =>
  CHILD_PROCESS.has(chainBase(chain)) || /(?:^|\.)Bun\.spawn(?:Sync)?$/.test(chain) || chain.endsWith('.spawn') || chain.endsWith('.spawnSync');
const isTestish = (chain: string): boolean => TESTISH.has(chainBase(chain));

const lineOf = (src: string, pos: number): number => src.slice(0, pos).split('\n').length;

for (const file of testFiles) {
  let content: string;
  try {
    content = fs.readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const masked = maskSource(content);
  const scan = scanParens(masked);

  // object/constant form: timeout: <n> over the ceiling anywhere except
  // lexically inside a child-process call
  for (const match of masked.matchAll(/timeout:\s*(\d{4,})/g)) {
    const value = Number(match[1]);
    if (value <= 10000) continue;
    const pos = match.index as number;
    const chain = scan.parenIdentAt(pos);
    if (isChildProcess(chain)) continue;
    const kind = isTestish(chain) ? 'per-case timeout' : 'timeout binding outside a child-process call';
    violations.push(`${file}:${lineOf(content, pos)}: ${kind}: ${match[1]} over the 10000 ceiling`);
  }

  // trailing numeric form: `, <n>)` ending a line; a case timeout only when
  // the innermost open call is testish (timers and helper numeric args are
  // not case timeouts)
  const lines = masked.split('\n');
  let offset = 0;
  for (const line of lines) {
    // two trailing shapes: the number closes on the same line as its comma
    // (}, 60000);) or starts the closing line after a multiline callback
    // (},\n  60000);). Both are a bare numeric last argument.
    const trailing = /,\s*(\d{4,})\s*\)\s*;?\s*$/.exec(line) ?? /^\s*(\d{4,})\s*\)\s*;?\s*$/.exec(line);
    if (trailing !== null && Number(trailing[1]) > 10000) {
      // classify at the closing paren itself: there the innermost open call
      // is the one the number belongs to; at end of line it has closed.
      const closePos = offset + (trailing.index as number) + trailing[0].lastIndexOf(')');
      const chain = scan.parenIdentAt(closePos);
      if (isTestish(chain) && !TIMER.has(chainBase(chain))) {
        violations.push(`${file}:${lineOf(content, offset + (trailing.index as number))}: per-case trailing timeout ${trailing[1]} over the 10000 ceiling`);
      }
    }
    offset += line.length + 1;
  }
}

if (violations.length > 0) {
  for (const violation of violations) console.error(`test-timeouts: ${violation}`);
  console.error(`test-timeouts: ${violations.length} violation(s)`);
  process.exit(1);
}
console.log(`test-timeouts: ok (${testFiles.length} test files scanned)`);
process.exit(0);
