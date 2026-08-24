#!/usr/bin/env bun
// @bun

// issues/.scripts/assert-dependency-cruiser-analysis.ts
import assert from "assert/strict";

// issues/.scripts/child-process.ts
import {
  execFileSync as nodeExecFileSync,
  spawn as nodeSpawn,
  spawnSync as nodeSpawnSync
} from "child_process";
function isArgumentList(value) {
  return Array.isArray(value);
}
function withWindowsHide(options) {
  return process.platform === "win32" && options?.windowsHide === undefined ? { ...options, windowsHide: true } : options;
}
function runSpawnSync(command, argsOrOptions, options) {
  if (isArgumentList(argsOrOptions)) {
    return nodeSpawnSync(command, argsOrOptions, withWindowsHide(options));
  }
  return nodeSpawnSync(command, withWindowsHide(argsOrOptions ?? options));
}

// issues/.scripts/assert-dependency-cruiser-analysis.ts
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
class DependencyCruiserReportSyntaxError extends SyntaxError {
}

class DependencyCruiserReportSchemaError extends TypeError {
}

class DependencyCruiserZeroModulesError extends Error {
}

class DependencyCruiserReportReadError extends Error {
}
function isJsonObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function renderObservedValue(value) {
  if (typeof value === "number" && !Number.isFinite(value))
    return String(value);
  return JSON.stringify(value);
}
function decodeDependencyCruiserModuleCount(content, reportPath) {
  let report;
  try {
    report = JSON.parse(content);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new DependencyCruiserReportSyntaxError(`Malformed dependency-cruiser report at ${reportPath}: ${error.message}`);
    }
    throw error;
  }
  if (!isJsonObject(report) || !isJsonObject(report.summary)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: summary.totalCruised must be a non-negative integer`);
  }
  const totalCruised = report.summary.totalCruised;
  if (typeof totalCruised !== "number" || !Number.isFinite(totalCruised) || !Number.isInteger(totalCruised) || totalCruised < 0) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: summary.totalCruised must be a non-negative integer; observed ${renderObservedValue(totalCruised)} (${typeof totalCruised})`);
  }
  return totalCruised;
}
function assertDependencyCruiserAnalyzedModules(totalCruised, reportPath) {
  if (totalCruised === 0) {
    throw new DependencyCruiserZeroModulesError(`dependency-cruiser analyzed zero modules in ${reportPath}: observed totalCruised=0`);
  }
  return totalCruised;
}
function readDependencyCruiserAnalyzedModules(reportPath) {
  const resolvedPath = path.resolve(process.cwd(), reportPath);
  let content;
  try {
    content = fs.readFileSync(resolvedPath, "utf8");
  } catch (error) {
    if (error instanceof Error) {
      throw new DependencyCruiserReportReadError(`Unable to read dependency-cruiser report at ${resolvedPath}: ${error.message}`);
    }
    throw error;
  }
  return assertDependencyCruiserAnalyzedModules(decodeDependencyCruiserModuleCount(content, resolvedPath), resolvedPath);
}
function assertExpectedError(callback, expectedType, fragments) {
  assert.throws(callback, (error) => {
    assert(error instanceof expectedType, `expected ${expectedType.name}, received ${String(error)}`);
    for (const fragment of fragments) {
      assert.equal(error.message.includes(fragment), true, `expected error to include ${fragment}: ${error.message}`);
    }
    return true;
  });
}
function writeFixture(root, name, content) {
  const fixturePath = path.join(root, name);
  fs.writeFileSync(fixturePath, content);
  return fixturePath;
}
function testReportDecoding(root) {
  const positivePath = writeFixture(root, "positive.json", '{"summary":{"totalCruised":3}}');
  assert.equal(readDependencyCruiserAnalyzedModules(positivePath), 3, "expected positive module count");
  const malformedPath = writeFixture(root, "malformed.json", "{");
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(malformedPath), DependencyCruiserReportSyntaxError, [
    malformedPath
  ]);
  const missingPath = writeFixture(root, "missing.json", '{"summary":{}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(missingPath), DependencyCruiserReportSchemaError, [
    missingPath,
    "totalCruised"
  ]);
  const wrongTypePath = writeFixture(root, "wrong-type.json", '{"summary":{"totalCruised":"3"}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(wrongTypePath), DependencyCruiserReportSchemaError, [
    wrongTypePath,
    'observed "3" (string)'
  ]);
}
function testInvalidModuleCounts(root) {
  const nonFinitePath = writeFixture(root, "non-finite.json", '{"summary":{"totalCruised":1e400}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(nonFinitePath), DependencyCruiserReportSchemaError, [
    nonFinitePath,
    "observed Infinity (number)"
  ]);
  const negativePath = writeFixture(root, "negative.json", '{"summary":{"totalCruised":-1}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(negativePath), DependencyCruiserReportSchemaError, [
    negativePath,
    "observed -1 (number)"
  ]);
  const fractionalPath = writeFixture(root, "fractional.json", '{"summary":{"totalCruised":1.5}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(fractionalPath), DependencyCruiserReportSchemaError, [
    fractionalPath,
    "observed 1.5 (number)"
  ]);
  const zeroPath = writeFixture(root, "zero.json", '{"summary":{"totalCruised":0}}');
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(zeroPath), DependencyCruiserZeroModulesError, [
    zeroPath,
    "totalCruised=0"
  ]);
}
function testReportReadFailures(root) {
  const absentPath = path.join(root, "absent.json");
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(absentPath), DependencyCruiserReportReadError, [
    absentPath
  ]);
  const directoryPath = path.join(root, "directory");
  fs.mkdirSync(directoryPath);
  assertExpectedError(() => readDependencyCruiserAnalyzedModules(directoryPath), DependencyCruiserReportReadError, [
    directoryPath
  ]);
}
function runSubprocess(entryPath, args, cwd) {
  const invocation = [entryPath, ...args];
  const result = runSpawnSync(process.execPath, invocation, { cwd, encoding: "utf8" });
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
function subprocessEvidence(result) {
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
function repositoryRelativePath(repositoryRoot, targetPath) {
  return path.relative(repositoryRoot, targetPath).split(path.sep).join("/");
}
function testEmptyAnalysis() {
  const repositoryRoot = path.resolve(import.meta.dir, "..", "..");
  const reportRoot = path.join(import.meta.dir, ".dependency-cruiser-report");
  fs.mkdirSync(reportRoot, { recursive: true });
  const probeRoot = fs.mkdtempSync(path.join(reportRoot, "empty-probe-"));
  const reportPath = path.join(probeRoot, "dependency-cruiser-report.json");
  const cruiserEntry = path.join(import.meta.dir, "node_modules", "dependency-cruiser", "bin", "dependency-cruise.mjs");
  const assertionEntry = path.join(import.meta.dir, "assert-dependency-cruiser-analysis.ts");
  try {
    const producer = runSubprocess(cruiserEntry, [
      "--config",
      "dependency-cruiser.config.cjs",
      "--output-type",
      "json",
      "--output-to",
      repositoryRelativePath(repositoryRoot, reportPath),
      repositoryRelativePath(repositoryRoot, probeRoot)
    ], repositoryRoot);
    assert.equal(producer.status, 0, `empty-analysis producer failed: ${subprocessEvidence(producer)}`);
    const consumer = runSubprocess(assertionEntry, [repositoryRelativePath(repositoryRoot, reportPath)], repositoryRoot);
    assert.notEqual(consumer.status, null, `empty-analysis consumer was terminated: ${subprocessEvidence(consumer)}`);
    assert.notEqual(consumer.status, 0, `empty-analysis consumer passed unexpectedly: ${subprocessEvidence(consumer)}`);
    assert.match(consumer.stderr, /totalCruised=0/, `empty-analysis consumer lacked zero diagnostic: ${subprocessEvidence(consumer)}`);
  } finally {
    fs.rmSync(probeRoot, { recursive: true, force: true });
  }
}
function testSubprocessEvidence() {
  const evidence = subprocessEvidence({
    operation: "bun",
    args: ["assert-dependency-cruiser-analysis.ts", "report.json"],
    cwd: "repository-root",
    status: null,
    signal: "SIGKILL",
    stdout: "",
    stderr: "terminated"
  });
  assert.equal(evidence, '{"operation":"bun","args":["assert-dependency-cruiser-analysis.ts","report.json"],' + '"cwd":"repository-root","status":null,"signal":"SIGKILL","stdout":"","stderr":"terminated"}', `expected complete subprocess evidence shape: ${evidence}`);
}
function runSelfTest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "assert-dependency-cruiser-analysis-"));
  try {
    testReportDecoding(root);
    testInvalidModuleCounts(root);
    testReportReadFailures(root);
    testSubprocessEvidence();
    testEmptyAnalysis();
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  console.log("assert-dependency-cruiser-analysis: self-test ok");
}
function runCli() {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === "--self-test") {
    runSelfTest();
    return;
  }
  if (args.length !== 1) {
    throw new Error("Usage: assert-dependency-cruiser-analysis.ts <dependency-cruiser-report-path>");
  }
  readDependencyCruiserAnalyzedModules(args[0]);
}
if (import.meta.main) {
  runCli();
}
export {
  readDependencyCruiserAnalyzedModules,
  decodeDependencyCruiserModuleCount,
  assertDependencyCruiserAnalyzedModules,
  DependencyCruiserZeroModulesError,
  DependencyCruiserReportSyntaxError,
  DependencyCruiserReportSchemaError,
  DependencyCruiserReportReadError
};
