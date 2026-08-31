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

class DependencyCruiserBaselineIdentityError extends Error {
}

class DependencyCruiserSoftenedEdgeCensusError extends Error {
}

class DependencyCruiserReportErrorsError extends Error {
}

class DependencyCruiserBaselineReadError extends Error {
}

class DependencyCruiserSoftenedEdgeCensusReadError extends Error {
}
var DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH = ".dependency-cruiser-softened-edge-census.json";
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
function readDependencyCruiserSummaryCount(summary, field, reportPath) {
  const value = summary[field];
  if (typeof value !== "number" || !Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: summary.${field} must be a non-negative integer; observed ${renderObservedValue(value)} (${typeof value})`);
  }
  return value;
}
function readDependencyCruiserModuleNames(value, field, reportPath) {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: ${field} must be an array of module names`);
  }
  return value.map((member, index) => {
    if (!isJsonObject(member) || typeof member.name !== "string") {
      throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: ${field}[${index}].name must be a string`);
    }
    return { name: member.name };
  });
}
function readDependencyCruiserReportRule(value, reportPath) {
  if (!isJsonObject(value) || typeof value.name !== "string" || typeof value.severity !== "string") {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: violation rule must contain string name and severity`);
  }
  return { name: value.name, severity: value.severity };
}
function readDependencyCruiserReportViolation(value, reportPath) {
  if (!isJsonObject(value) || typeof value.from !== "string" || typeof value.to !== "string" || !isJsonObject(value.rule)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: summary.violations entries must contain from, to, and rule`);
  }
  const type = value.type;
  if (type !== undefined && typeof type !== "string") {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: summary.violations type must be a string`);
  }
  const violation = {
    from: value.from,
    to: value.to,
    rule: readDependencyCruiserReportRule(value.rule, reportPath)
  };
  if (type !== undefined)
    violation.type = type;
  if (value.cycle !== undefined)
    violation.cycle = readDependencyCruiserModuleNames(value.cycle, "cycle", reportPath);
  if (value.via !== undefined)
    violation.via = readDependencyCruiserModuleNames(value.via, "via", reportPath);
  return violation;
}
function readDependencyCruiserReportViolations(value, reportPath) {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: summary.violations must be an array`);
  }
  return value.map((violation) => readDependencyCruiserReportViolation(violation, reportPath));
}
function readDependencyCruiserReportDependency(value, reportPath) {
  if (!isJsonObject(value)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: module dependencies must be objects`);
  }
  if (value.rules === undefined)
    return { rules: [] };
  if (!Array.isArray(value.rules)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: dependency rules must be an array`);
  }
  return { rules: value.rules.map((rule) => readDependencyCruiserReportRule(rule, reportPath)) };
}
function readDependencyCruiserReportModule(value, reportPath) {
  if (!isJsonObject(value) || !Array.isArray(value.dependencies)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: modules entries must contain dependencies`);
  }
  return {
    dependencies: value.dependencies.map((dependency) => readDependencyCruiserReportDependency(dependency, reportPath))
  };
}
function readDependencyCruiserReportModules(value, reportPath) {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: modules must be an array`);
  }
  return value.map((module) => readDependencyCruiserReportModule(module, reportPath));
}
function parsedDependencyCruiserArchitectureReport(content, reportPath) {
  const totalCruised = decodeDependencyCruiserModuleCount(content, reportPath);
  const report = JSON.parse(content);
  if (!isJsonObject(report) || !isJsonObject(report.summary)) {
    throw new DependencyCruiserReportSchemaError(`Invalid dependency-cruiser report at ${reportPath}: summary must be an object`);
  }
  return { totalCruised, summary: report.summary, modules: report.modules };
}
function dependencyCruiserIgnoredIdentity(violation) {
  const members = (violation.cycle ?? violation.via ?? []).map((member) => member.name).sort();
  return {
    type: violation.type ?? "dependency",
    ruleName: violation.rule.name,
    from: violation.from,
    to: violation.to,
    members
  };
}
function dependencyCruiserErrorRuleBreakdown(violations) {
  const breakdown = {};
  for (const violation of violations) {
    if (violation.rule.severity === "error") {
      breakdown[violation.rule.name] = (breakdown[violation.rule.name] ?? 0) + 1;
    }
  }
  return breakdown;
}
function dependencyCruiserSoftenedEdgeCount(modules) {
  let count = 0;
  for (const module of modules) {
    for (const dependency of module.dependencies) {
      count += dependency.rules.filter((rule) => rule.severity === "ignore").length;
    }
  }
  return count;
}
function decodeDependencyCruiserArchitectureOutcome(content, reportPath) {
  const parsed = parsedDependencyCruiserArchitectureReport(content, reportPath);
  const violations = readDependencyCruiserReportViolations(parsed.summary.violations, reportPath);
  const modules = readDependencyCruiserReportModules(parsed.modules, reportPath);
  const outcome = {
    totalCruised: parsed.totalCruised,
    errorCount: readDependencyCruiserSummaryCount(parsed.summary, "error", reportPath),
    ignoreCount: readDependencyCruiserSummaryCount(parsed.summary, "ignore", reportPath),
    ignoredIdentities: violations.filter((violation) => violation.rule.severity === "ignore").map(dependencyCruiserIgnoredIdentity),
    softenedEdgeCount: dependencyCruiserSoftenedEdgeCount(modules),
    errorRuleBreakdown: dependencyCruiserErrorRuleBreakdown(violations)
  };
  return outcome;
}
function dependencyCruiserBaselineIdentity(entry) {
  return {
    type: entry.type ?? "dependency",
    ruleName: entry.rule.name,
    from: entry.from,
    to: entry.to ?? "",
    members: (entry.cycle ?? entry.via ?? []).map((member) => member.name).sort()
  };
}
function dependencyCruiserUnsafePathFragment(value) {
  if (value.includes("../"))
    return "../";
  if (/^[A-Za-z]:[\\/]/.test(value))
    return "drive-letter absolute prefix";
  if (/^[\\/]/.test(value))
    return "leading-slash absolute prefix";
  const transientFragments = ["issues/run/", "issues/worktrees/", ".build-check/"];
  return transientFragments.find((fragment) => value.includes(fragment)) ?? null;
}
function assertDependencyCruiserSafeIdentityPath(value, side, reportPath) {
  const fragment = dependencyCruiserUnsafePathFragment(value);
  if (fragment !== null) {
    throw new DependencyCruiserBaselineIdentityError(`Unsafe dependency-cruiser identity at ${reportPath}: ${side} contains ${fragment}: ${value}`);
  }
}
function assertDependencyCruiserSafeIdentity(identity, reportPath) {
  assertDependencyCruiserSafeIdentityPath(identity.from, "from", reportPath);
  assertDependencyCruiserSafeIdentityPath(identity.to, "to", reportPath);
}
function dependencyCruiserIdentitiesEqual(left, right) {
  return left.type === right.type && left.ruleName === right.ruleName && left.from === right.from && left.to === right.to && left.members.length === right.members.length && left.members.every((member, index) => member === right.members[index]);
}
function assertDependencyCruiserBaselineIdentities(outcome, baselineEntries, reportPath) {
  const baselineIdentities = baselineEntries.map((entry) => {
    const type = entry.type ?? "dependency";
    if (type === "module" || type === "reachability") {
      throw new DependencyCruiserBaselineIdentityError(`Unsupported dependency-cruiser baseline identity type at ${reportPath}: ${type}`);
    }
    const identity = dependencyCruiserBaselineIdentity(entry);
    assertDependencyCruiserSafeIdentity(identity, reportPath);
    return identity;
  });
  for (const identity of outcome.ignoredIdentities) {
    assertDependencyCruiserSafeIdentity(identity, reportPath);
    if (!baselineIdentities.some((entry) => dependencyCruiserIdentitiesEqual(identity, entry))) {
      throw new DependencyCruiserBaselineIdentityError(`Ignored dependency-cruiser identity is not baseline-backed at ${reportPath}: ${JSON.stringify(identity)}`);
    }
  }
}
function assertDependencyCruiserSoftenedEdgeCensus(outcome, expected, reportPath) {
  if (outcome.softenedEdgeCount !== expected) {
    throw new DependencyCruiserSoftenedEdgeCensusError(`Dependency-cruiser softened-edge census mismatch at ${reportPath}: observed ${outcome.softenedEdgeCount}, expected ${expected}`);
  }
}
function assertDependencyCruiserNoErrors(outcome, reportPath) {
  const breakdown = outcome.errorRuleBreakdown;
  const breakdownCount = Object.values(breakdown).reduce((total, count) => total + count, 0);
  if (outcome.errorCount !== 0 || breakdownCount !== 0) {
    const errorCount = Math.max(outcome.errorCount, breakdownCount);
    const entries = Object.entries(breakdown).sort(([left], [right]) => left.localeCompare(right));
    const rendered = entries.length === 0 ? "none" : entries.map(([rule, count]) => `${rule}=${count}`).join(", ");
    throw new DependencyCruiserReportErrorsError(`Dependency-cruiser report at ${reportPath} has ${errorCount} error-severity violations; per-rule breakdown: ${rendered}`);
  }
}
function readDependencyCruiserBaselineMembers(value, field, baselinePath) {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserBaselineReadError(`Invalid dependency-cruiser baseline at ${baselinePath}: ${field} must be an array of module names`);
  }
  return value.map((member, index) => {
    if (!isJsonObject(member) || typeof member.name !== "string") {
      throw new DependencyCruiserBaselineReadError(`Invalid dependency-cruiser baseline at ${baselinePath}: ${field}[${index}].name must be a string`);
    }
    return { name: member.name };
  });
}
function readDependencyCruiserBaselineObject(value, baselinePath) {
  if (!isJsonObject(value)) {
    throw new DependencyCruiserBaselineReadError(`Invalid dependency-cruiser baseline at ${baselinePath}: entry must be an object`);
  }
  return value;
}
function readDependencyCruiserBaselineString(value, field, baselinePath) {
  if (typeof value !== "string") {
    throw new DependencyCruiserBaselineReadError(`Invalid dependency-cruiser baseline at ${baselinePath}: ${field} must be a string`);
  }
  return value;
}
function readDependencyCruiserBaselineRule(value, baselinePath) {
  const rule = readDependencyCruiserBaselineObject(value, baselinePath);
  return {
    name: readDependencyCruiserBaselineString(rule.name, "entry rule name", baselinePath),
    ...rule.severity === undefined ? {} : { severity: readDependencyCruiserBaselineString(rule.severity, "entry rule severity", baselinePath) }
  };
}
function readDependencyCruiserBaselineEntry(value, baselinePath) {
  const entry = readDependencyCruiserBaselineObject(value, baselinePath);
  return {
    from: readDependencyCruiserBaselineString(entry.from, "entry from", baselinePath),
    ...entry.type === undefined ? {} : { type: readDependencyCruiserBaselineString(entry.type, "entry type", baselinePath) },
    ...entry.to === undefined ? {} : { to: readDependencyCruiserBaselineString(entry.to, "entry to", baselinePath) },
    rule: readDependencyCruiserBaselineRule(entry.rule, baselinePath),
    ...entry.cycle === undefined ? {} : { cycle: readDependencyCruiserBaselineMembers(entry.cycle, "cycle", baselinePath) },
    ...entry.via === undefined ? {} : { via: readDependencyCruiserBaselineMembers(entry.via, "via", baselinePath) }
  };
}
function readDependencyCruiserBaselineEntries(baselinePath) {
  const resolvedPath = path.resolve(process.cwd(), baselinePath);
  let content;
  try {
    content = fs.readFileSync(resolvedPath, "utf8");
  } catch (error) {
    if (error instanceof Error) {
      throw new DependencyCruiserBaselineReadError(`Unable to read dependency-cruiser baseline at ${resolvedPath}: ${error.message}`);
    }
    throw error;
  }
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new DependencyCruiserBaselineReadError(`Malformed dependency-cruiser baseline at ${resolvedPath}: ${error.message}`);
    }
    throw error;
  }
  if (!Array.isArray(parsed)) {
    throw new DependencyCruiserBaselineReadError(`Invalid dependency-cruiser baseline at ${resolvedPath}: expected a JSON array`);
  }
  return parsed.map((entry) => readDependencyCruiserBaselineEntry(entry, resolvedPath));
}
function readDependencyCruiserSoftenedEdgeCensus(censusPath) {
  const resolvedPath = path.resolve(process.cwd(), censusPath);
  let content;
  try {
    content = fs.readFileSync(resolvedPath, "utf8");
  } catch (error) {
    if (error instanceof Error) {
      throw new DependencyCruiserSoftenedEdgeCensusReadError(`Unable to read dependency-cruiser softened-edge census at ${resolvedPath}: ${error.message}`);
    }
    throw error;
  }
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new DependencyCruiserSoftenedEdgeCensusReadError(`Malformed dependency-cruiser softened-edge census at ${resolvedPath}: ${error.message}`);
    }
    throw error;
  }
  if (typeof parsed !== "number" || !Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
    throw new DependencyCruiserSoftenedEdgeCensusReadError(`Invalid dependency-cruiser softened-edge census at ${resolvedPath}: expected a non-negative integer; observed ${renderObservedValue(parsed)} (${typeof parsed})`);
  }
  return parsed;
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
function testErrorSummaryMismatch(root) {
  const reportPath = writeFixture(root, "error-summary-mismatch.json", JSON.stringify({
    summary: {
      totalCruised: 1,
      error: 0,
      ignore: 0,
      violations: [{ from: "a.ts", to: "b.ts", rule: { name: "bad", severity: "error" } }]
    },
    modules: []
  }));
  const outcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(reportPath, "utf8"), reportPath);
  assertExpectedError(() => assertDependencyCruiserNoErrors(outcome, reportPath), DependencyCruiserReportErrorsError, [
    "1",
    "bad=1"
  ]);
}
function testBaselineIdentityValidation(root) {
  const exact = {
    type: "dependency",
    from: "issues/.scripts/pair-orchestrator/node-effects.ts",
    to: "issues/.scripts/issue-master/session-registry-process.ts",
    rule: { name: "pair-domain-does-not-depend-on-supervisors", severity: "ignore" }
  };
  const report = (violations, modules = []) => JSON.stringify({ summary: { totalCruised: 3, error: 0, ignore: violations.length, violations }, modules });
  const okPath = writeFixture(root, "identity-ok.json", report([exact]));
  const okOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(okPath, "utf8"), okPath);
  assertDependencyCruiserBaselineIdentities(okOutcome, [exact], okPath);
  const removed = writeFixture(root, "identity-removed.json", report([]));
  const removedOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(removed, "utf8"), removed);
  assertDependencyCruiserBaselineIdentities(removedOutcome, [exact], removed);
  const changedTo = { ...exact, to: "issues/.scripts/issue-master/liveness-policy.ts" };
  const changed = writeFixture(root, "identity-changed.json", report([changedTo]));
  const changedOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(changed, "utf8"), changed);
  assertExpectedError(() => assertDependencyCruiserBaselineIdentities(changedOutcome, [exact], changed), DependencyCruiserBaselineIdentityError, ["liveness-policy.ts"]);
  const moduleEntry = { type: "module", from: "issues/.scripts/reap/reap-effects.ts", rule: { name: "reap-internals-are-private" } };
  const moduleReport = writeFixture(root, "identity-module.json", report([]));
  const moduleOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(moduleReport, "utf8"), moduleReport);
  assertExpectedError(() => assertDependencyCruiserBaselineIdentities(moduleOutcome, [moduleEntry], moduleReport), DependencyCruiserBaselineIdentityError, ["module"]);
  const transient = { ...exact, from: "../../.scripts/pair-orchestrator/node-effects.ts" };
  const transientReport = writeFixture(root, "identity-transient.json", report([transient]));
  const transientOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(transientReport, "utf8"), transientReport);
  assertExpectedError(() => assertDependencyCruiserBaselineIdentities(transientOutcome, [transient], transientReport), DependencyCruiserBaselineIdentityError, ["../"]);
  const census = writeFixture(root, "identity-census.json", report([exact], [
    { source: "a.ts", dependencies: [{ valid: false, resolved: "b.ts", rules: [{ name: "r", severity: "ignore" }] }] },
    { source: "b.ts", dependencies: [{ valid: false, resolved: "a.ts", rules: [{ name: "r", severity: "ignore" }] }] }
  ]));
  const censusOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(census, "utf8"), census);
  assertDependencyCruiserSoftenedEdgeCensus(censusOutcome, 2, census);
  assertExpectedError(() => assertDependencyCruiserSoftenedEdgeCensus(censusOutcome, 1, census), DependencyCruiserSoftenedEdgeCensusError, ["2", "1"]);
  const absent = path.join(root, "baseline-absent.json");
  assertExpectedError(() => readDependencyCruiserBaselineEntries(absent), DependencyCruiserBaselineReadError, [absent]);
  const malformed = writeFixture(root, "baseline-malformed.json", "{");
  assertExpectedError(() => readDependencyCruiserBaselineEntries(malformed), DependencyCruiserBaselineReadError, [malformed]);
  const notArray = writeFixture(root, "baseline-object.json", '{"violations":[]}');
  assertExpectedError(() => readDependencyCruiserBaselineEntries(notArray), DependencyCruiserBaselineReadError, [notArray]);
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
    testErrorSummaryMismatch(root);
    testBaselineIdentityValidation(root);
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
  readDependencyCruiserSoftenedEdgeCensus,
  readDependencyCruiserBaselineEntries,
  readDependencyCruiserAnalyzedModules,
  decodeDependencyCruiserModuleCount,
  decodeDependencyCruiserArchitectureOutcome,
  assertDependencyCruiserSoftenedEdgeCensus,
  assertDependencyCruiserNoErrors,
  assertDependencyCruiserBaselineIdentities,
  assertDependencyCruiserAnalyzedModules,
  DependencyCruiserZeroModulesError,
  DependencyCruiserSoftenedEdgeCensusReadError,
  DependencyCruiserSoftenedEdgeCensusError,
  DependencyCruiserReportSyntaxError,
  DependencyCruiserReportSchemaError,
  DependencyCruiserReportReadError,
  DependencyCruiserReportErrorsError,
  DependencyCruiserBaselineReadError,
  DependencyCruiserBaselineIdentityError,
  DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH
};
