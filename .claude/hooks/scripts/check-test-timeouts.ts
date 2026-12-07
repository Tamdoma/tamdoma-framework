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
import * as ts from 'typescript';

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

function callChain(expression: ts.Expression): string {
  if (ts.isIdentifier(expression)) return expression.text;
  if (ts.isPropertyAccessExpression(expression)) return `${callChain(expression.expression)}.${expression.name.text}`;
  if (ts.isCallExpression(expression)) return callChain(expression.expression);
  return '';
}

function numericValue(expression: ts.Expression, seen: ReadonlySet<ts.VariableDeclaration> = new Set()): number | null {
  if (ts.isNumericLiteral(expression)) return Number(expression.text);
  if (ts.isIdentifier(expression)) {
    for (let scope = expression.parent; scope !== undefined; scope = scope.parent) {
      if (ts.isFunctionLike(scope) && scope.parameters.some((parameter) => parameter.name.getText() === expression.text)) return null;
      if (!ts.isSourceFile(scope) && !ts.isBlock(scope)) continue;
      for (const statement of scope.statements) {
        if (!ts.isVariableStatement(statement)) continue;
        const declaration = statement.declarationList.declarations.find((item) => ts.isIdentifier(item.name) && item.name.text === expression.text);
        if (declaration === undefined) continue;
        if (!(statement.declarationList.flags & ts.NodeFlags.Const) || declaration.initializer === undefined || seen.has(declaration)) return null;
        return numericValue(declaration.initializer, new Set([...seen, declaration]));
      }
    }
    return null;
  }
  if (ts.isParenthesizedExpression(expression)) return numericValue(expression.expression, seen);
  if (ts.isPrefixUnaryExpression(expression)) {
    const value = numericValue(expression.operand, seen);
    if (value === null) return null;
    if (expression.operator === ts.SyntaxKind.PlusToken) return value;
    if (expression.operator === ts.SyntaxKind.MinusToken) return -value;
    return null;
  }
  if (!ts.isBinaryExpression(expression)) return null;
  const left = numericValue(expression.left, seen);
  const right = numericValue(expression.right, seen);
  if (left === null || right === null) return null;
  switch (expression.operatorToken.kind) {
    case ts.SyntaxKind.PlusToken: return left + right;
    case ts.SyntaxKind.MinusToken: return left - right;
    case ts.SyntaxKind.AsteriskToken: return left * right;
    case ts.SyntaxKind.SlashToken: return left / right;
    case ts.SyntaxKind.PercentToken: return left % right;
    case ts.SyntaxKind.AsteriskAsteriskToken: return left ** right;
    default: return null;
  }
}

function enclosingCall(node: ts.Node): ts.CallExpression | null {
  for (let parent = node.parent; parent !== undefined; parent = parent.parent) {
    if (ts.isCallExpression(parent)) return parent;
  }
  return null;
}

function isChildProcess(call: ts.CallExpression): boolean {
  const chain = callChain(call.expression);
  const members = chain.split('.');
  return CHILD_PROCESS.has(members[0]) || ['spawn', 'spawnSync'].includes(members[members.length - 1]);
}

for (const file of testFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
  const report = (node: ts.Node, expression: ts.Expression, kind: string): void => {
    const value = numericValue(expression);
    if (value === null || value <= 10000) return;
    const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    violations.push(`${file}:${line}: ${kind}: ${expression.getText(source)} = ${value} over the 10000 ceiling`);
  };
  const visit = (node: ts.Node): void => {
    if (ts.isPropertyAssignment(node) && node.name.getText(source).replace(/^['"]|['"]$/g, '') === 'timeout') {
      const call = enclosingCall(node);
      if (call === null || !isChildProcess(call)) report(node, node.initializer, 'timeout binding outside a child-process call');
    }
    if (ts.isCallExpression(node) && TESTISH.has(callChain(node.expression).split('.')[0]) && node.arguments.length >= 3) {
      report(node, node.arguments[node.arguments.length - 1], 'per-case trailing timeout');
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

if (violations.length > 0) {
  for (const violation of violations) console.error(`test-timeouts: ${violation}`);
  console.error(`test-timeouts: ${violations.length} violation(s)`);
  process.exit(1);
}
console.log(`test-timeouts: ok (${testFiles.length} test files scanned)`);
process.exit(0);
