#!/usr/bin/env bun

import assert from 'node:assert/strict';
import { runSpawnSync } from './child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
type ErrorClass = abstract new (...args: never[]) => Error;

interface SubprocessResult {
  operation: string;
  args: string[];
  cwd: string;
  status: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

export class DependencyCruiserReportSyntaxError extends SyntaxError {}

export class DependencyCruiserReportSchemaError extends TypeError {}

export class DependencyCruiserZeroModulesError extends Error {}

export class DependencyCruiserReportReadError extends Error {}

function isJsonObject(value: JsonValue): value is { [key: string]: JsonValue } {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function renderObservedValue(value: JsonValue): string {
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  return JSON.stringify(value);
}

export function decodeDependencyCruiserModuleCount(content: string, reportPath: string): number {
  let report: JsonValue;
  try {
    report = JSON.parse(content) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new DependencyCruiserReportSyntaxError(
        `Malformed dependency-cruiser report at ${reportPath}: ${error.message}`
      );
    }
    throw error;
  }

  if (!isJsonObject(report) || !isJsonObject(report.summary)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: summary.totalCruised must be a non-negative integer`
    );
  }

  const totalCruised = report.summary.totalCruised;
  if (
    typeof totalCruised !== 'number' ||
    !Number.isFinite(totalCruised) ||
    !Number.isInteger(totalCruised) ||
    totalCruised < 0
  ) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: summary.totalCruised must be a non-negative integer; observed ${renderObservedValue(totalCruised)} (${typeof totalCruised})`
    );
  }
  return totalCruised;
}

export function assertDependencyCruiserAnalyzedModules(totalCruised: number, reportPath: string): number {
  if (totalCruised === 0) {
    throw new DependencyCruiserZeroModulesError(
      `dependency-cruiser analyzed zero modules in ${reportPath}: observed totalCruised=0`
    );
  }
  return totalCruised;
}

export function readDependencyCruiserAnalyzedModules(reportPath: string): number {
  const resolvedPath = path.resolve(process.cwd(), reportPath);
  let content: string;
  try {
    content = fs.readFileSync(resolvedPath, 'utf8');
  } catch (error) {
    if (error instanceof Error) {
      throw new DependencyCruiserReportReadError(
        `Unable to read dependency-cruiser report at ${resolvedPath}: ${error.message}`
      );
    }
    throw error;
  }
  return assertDependencyCruiserAnalyzedModules(
    decodeDependencyCruiserModuleCount(content, resolvedPath),
    resolvedPath
  );
}

function assertExpectedError(callback: () => void, expectedType: ErrorClass, fragments: string[]): void {
  assert.throws(callback, (error: unknown): boolean => {
    assert(error instanceof expectedType, `expected ${expectedType.name}, received ${String(error)}`);
    for (const fragment of fragments) {
      assert.equal(error.message.includes(fragment), true, `expected error to include ${fragment}: ${error.message}`);
    }
    return true;
  });
}

function writeFixture(root: string, name: string, content: string): string {
  const fixturePath = path.join(root, name);
  fs.writeFileSync(fixturePath, content);
  return fixturePath;
}

function testReportDecoding(root: string): void {
  const positivePath = writeFixture(root, 'positive.json', '{"summary":{"totalCruised":3}}');
  assert.equal(readDependencyCruiserAnalyzedModules(positivePath), 3, 'expected positive module count');

  const malformedPath = writeFixture(root, 'malformed.json', '{');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(malformedPath), DependencyCruiserReportSyntaxError, [
    malformedPath
  ]);

  const missingPath = writeFixture(root, 'missing.json', '{"summary":{}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(missingPath), DependencyCruiserReportSchemaError, [
    missingPath,
    'totalCruised'
  ]);

  const wrongTypePath = writeFixture(root, 'wrong-type.json', '{"summary":{"totalCruised":"3"}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(wrongTypePath), DependencyCruiserReportSchemaError, [
    wrongTypePath,
    'observed "3" (string)'
  ]);
}

function testInvalidModuleCounts(root: string): void {
  const nonFinitePath = writeFixture(root, 'non-finite.json', '{"summary":{"totalCruised":1e400}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(nonFinitePath), DependencyCruiserReportSchemaError, [
    nonFinitePath,
    'observed Infinity (number)'
  ]);

  const negativePath = writeFixture(root, 'negative.json', '{"summary":{"totalCruised":-1}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(negativePath), DependencyCruiserReportSchemaError, [
    negativePath,
    'observed -1 (number)'
  ]);

  const fractionalPath = writeFixture(root, 'fractional.json', '{"summary":{"totalCruised":1.5}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(fractionalPath), DependencyCruiserReportSchemaError, [
    fractionalPath,
    'observed 1.5 (number)'
  ]);

  const zeroPath = writeFixture(root, 'zero.json', '{"summary":{"totalCruised":0}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(zeroPath), DependencyCruiserZeroModulesError, [
    zeroPath,
    'totalCruised=0'
  ]);
}

function testReportReadFailures(root: string): void {
  const absentPath = path.join(root, 'absent.json');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(absentPath), DependencyCruiserReportReadError, [
    absentPath
  ]);

  const directoryPath = path.join(root, 'directory');
  fs.mkdirSync(directoryPath);
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(directoryPath), DependencyCruiserReportReadError, [
    directoryPath
  ]);
}

function runSubprocess(entryPath: string, args: string[], cwd: string): SubprocessResult {
  const invocation = [entryPath, ...args];
  const result = runSpawnSync(process.execPath, invocation, { cwd, encoding: 'utf8' });
  return {
    operation: process.execPath,
    args: invocation,
    cwd,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr
  };
}

function subprocessEvidence(result: SubprocessResult): string {
  return JSON.stringify({
    operation: result.operation,
    args: result.args,
    cwd: result.cwd,
    status: result.status,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr
  });
}

function repositoryRelativePath(repositoryRoot: string, targetPath: string): string {
  return path.relative(repositoryRoot, targetPath).split(path.sep).join('/');
}

function testEmptyAnalysis(): void {
  const repositoryRoot = path.resolve(import.meta.dir, '..', '..');
  const reportRoot = path.join(import.meta.dir, '.dependency-cruiser-report');
  fs.mkdirSync(reportRoot, { recursive: true });
  const probeRoot = fs.mkdtempSync(path.join(reportRoot, 'empty-probe-'));
  const reportPath = path.join(probeRoot, 'dependency-cruiser-report.json');
  const cruiserEntry = path.join(import.meta.dir, 'node_modules', 'dependency-cruiser', 'bin', 'dependency-cruise.mjs');
  const assertionEntry = path.join(import.meta.dir, 'assert-dependency-cruiser-analysis.ts');

  try {
    const producer = runSubprocess(
      cruiserEntry,
      [
        '--config',
        'dependency-cruiser.config.cjs',
        '--output-type',
        'json',
        '--output-to',
        repositoryRelativePath(repositoryRoot, reportPath),
        repositoryRelativePath(repositoryRoot, probeRoot)
      ],
      repositoryRoot
    );
    assert.equal(producer.status, 0, `empty-analysis producer failed: ${subprocessEvidence(producer)}`);

    const consumer = runSubprocess(
      assertionEntry,
      [repositoryRelativePath(repositoryRoot, reportPath)],
      repositoryRoot
    );
    assert.notEqual(consumer.status, null, `empty-analysis consumer was terminated: ${subprocessEvidence(consumer)}`);
    assert.notEqual(consumer.status, 0, `empty-analysis consumer passed unexpectedly: ${subprocessEvidence(consumer)}`);
    assert.match(
      consumer.stderr,
      /totalCruised=0/,
      `empty-analysis consumer lacked zero diagnostic: ${subprocessEvidence(consumer)}`
    );
  } finally {
    fs.rmSync(probeRoot, { recursive: true, force: true });
  }
}

function testSubprocessEvidence(): void {
  const evidence = subprocessEvidence({
    operation: 'bun',
    args: ['assert-dependency-cruiser-analysis.ts', 'report.json'],
    cwd: 'repository-root',
    status: null,
    signal: 'SIGKILL',
    stdout: '',
    stderr: 'terminated'
  });
  assert.equal(
    evidence,
    '{"operation":"bun","args":["assert-dependency-cruiser-analysis.ts","report.json"],' +
      '"cwd":"repository-root","status":null,"signal":"SIGKILL","stdout":"","stderr":"terminated"}',
    `expected complete subprocess evidence shape: ${evidence}`
  );
}

function runSelfTest(): void {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'assert-dependency-cruiser-analysis-'));
  try {
    testReportDecoding(root);
    testInvalidModuleCounts(root);
    testReportReadFailures(root);
    testSubprocessEvidence();
    testEmptyAnalysis();
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log('assert-dependency-cruiser-analysis: self-test ok');
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--self-test') {
    runSelfTest();
    return;
  }
  if (args.length !== 1) {
    throw new Error('Usage: assert-dependency-cruiser-analysis.ts <dependency-cruiser-report-path>');
  }
  readDependencyCruiserAnalyzedModules(args[0]);
}

if (require.main === module) {
  runCli();
}
