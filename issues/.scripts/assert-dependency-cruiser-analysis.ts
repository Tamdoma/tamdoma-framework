#!/usr/bin/env bun

/* eslint-disable max-lines -- the report boundary keeps its authored self-test matrix beside the codec. */

import assert from 'node:assert/strict';
import { runSpawnSync } from './child-process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';

type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
type ErrorClass = abstract new (...args: never[]) => Error;
type JsonObject = { [key: string]: JsonValue };
type DependencyCruiserModuleName = { name: string };
type DependencyCruiserRule = { name: string; severity?: string };
type DependencyCruiserViolation = {
  type?: string;
  from: string;
  to: string;
  rule: DependencyCruiserRule;
  cycle?: DependencyCruiserModuleName[];
  via?: DependencyCruiserModuleName[];
};
type DependencyCruiserDependency = { rules: DependencyCruiserRule[] };
type DependencyCruiserModule = { dependencies: DependencyCruiserDependency[] };
type ErrorRuleBreakdown = { [ruleName: string]: number };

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

export class DependencyCruiserBaselineIdentityError extends Error {}

export class DependencyCruiserSoftenedEdgeCensusError extends Error {}

export class DependencyCruiserReportErrorsError extends Error {}

export class DependencyCruiserBaselineReadError extends Error {}

export class DependencyCruiserSoftenedEdgeCensusReadError extends Error {}

export interface DependencyCruiserIgnoredIdentity {
  type: string;
  ruleName: string;
  from: string;
  to: string;
  members: string[];
}

export interface DependencyCruiserArchitectureOutcome {
  totalCruised: number;
  errorCount: number;
  ignoreCount: number;
  ignoredIdentities: DependencyCruiserIgnoredIdentity[];
  softenedEdgeCount: number;
  readonly errorRuleBreakdown: ErrorRuleBreakdown;
}

export interface DependencyCruiserBaselineEntry {
  type?: string;
  from: string;
  to?: string;
  rule: DependencyCruiserRule;
  cycle?: DependencyCruiserModuleName[];
  via?: DependencyCruiserModuleName[];
}

export const DEPENDENCY_CRUISER_SOFTENED_EDGE_CENSUS_PATH = '.dependency-cruiser-softened-edge-census.json';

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

function readDependencyCruiserSummaryCount(summary: JsonObject, field: 'error' | 'ignore', reportPath: string): number {
  const value = summary[field];
  if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value) || value < 0) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: summary.${field} must be a non-negative integer; observed ${renderObservedValue(value)} (${typeof value})`
    );
  }
  return value;
}

function readDependencyCruiserModuleNames(
  value: JsonValue,
  field: string,
  reportPath: string
): DependencyCruiserModuleName[] {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: ${field} must be an array of module names`
    );
  }
  return value.map((member, index) => {
    if (!isJsonObject(member) || typeof member.name !== 'string') {
      throw new DependencyCruiserReportSchemaError(
        `Invalid dependency-cruiser report at ${reportPath}: ${field}[${index}].name must be a string`
      );
    }
    return { name: member.name };
  });
}

function readDependencyCruiserReportRule(value: JsonValue, reportPath: string): DependencyCruiserRule {
  if (!isJsonObject(value) || typeof value.name !== 'string' || typeof value.severity !== 'string') {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: violation rule must contain string name and severity`
    );
  }
  return { name: value.name, severity: value.severity };
}

function readDependencyCruiserReportViolation(value: JsonValue, reportPath: string): DependencyCruiserViolation {
  if (
    !isJsonObject(value) ||
    typeof value.from !== 'string' ||
    typeof value.to !== 'string' ||
    !isJsonObject(value.rule)
  ) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: summary.violations entries must contain from, to, and rule`
    );
  }
  const type = value.type;
  if (type !== undefined && typeof type !== 'string') {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: summary.violations type must be a string`
    );
  }
  const violation: DependencyCruiserViolation = {
    from: value.from,
    to: value.to,
    rule: readDependencyCruiserReportRule(value.rule, reportPath)
  };
  if (type !== undefined) violation.type = type;
  if (value.cycle !== undefined) violation.cycle = readDependencyCruiserModuleNames(value.cycle, 'cycle', reportPath);
  if (value.via !== undefined) violation.via = readDependencyCruiserModuleNames(value.via, 'via', reportPath);
  return violation;
}

function readDependencyCruiserReportViolations(value: JsonValue, reportPath: string): DependencyCruiserViolation[] {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: summary.violations must be an array`
    );
  }
  return value.map((violation) => readDependencyCruiserReportViolation(violation, reportPath));
}

function readDependencyCruiserReportDependency(value: JsonValue, reportPath: string): DependencyCruiserDependency {
  if (!isJsonObject(value)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: module dependencies must be objects`
    );
  }
  if (value.rules === undefined) return { rules: [] };
  if (!Array.isArray(value.rules)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: dependency rules must be an array`
    );
  }
  return { rules: value.rules.map((rule) => readDependencyCruiserReportRule(rule, reportPath)) };
}

function readDependencyCruiserReportModule(value: JsonValue, reportPath: string): DependencyCruiserModule {
  if (!isJsonObject(value) || !Array.isArray(value.dependencies)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: modules entries must contain dependencies`
    );
  }
  return {
    dependencies: value.dependencies.map((dependency) => readDependencyCruiserReportDependency(dependency, reportPath))
  };
}

function readDependencyCruiserReportModules(value: JsonValue, reportPath: string): DependencyCruiserModule[] {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: modules must be an array`
    );
  }
  return value.map((module) => readDependencyCruiserReportModule(module, reportPath));
}

function parsedDependencyCruiserArchitectureReport(
  content: string,
  reportPath: string
): { totalCruised: number; summary: JsonObject; modules: JsonValue } {
  const totalCruised = decodeDependencyCruiserModuleCount(content, reportPath);
  const report = JSON.parse(content) as JsonValue;
  if (!isJsonObject(report) || !isJsonObject(report.summary)) {
    throw new DependencyCruiserReportSchemaError(
      `Invalid dependency-cruiser report at ${reportPath}: summary must be an object`
    );
  }
  return { totalCruised, summary: report.summary, modules: report.modules };
}

function dependencyCruiserIgnoredIdentity(violation: DependencyCruiserViolation): DependencyCruiserIgnoredIdentity {
  const members = (violation.cycle ?? violation.via ?? []).map((member) => member.name).sort();
  return {
    type: violation.type ?? 'dependency',
    ruleName: violation.rule.name,
    from: violation.from,
    to: violation.to,
    members
  };
}

function dependencyCruiserErrorRuleBreakdown(violations: DependencyCruiserViolation[]): ErrorRuleBreakdown {
  const breakdown: ErrorRuleBreakdown = {};
  for (const violation of violations) {
    if (violation.rule.severity === 'error') {
      breakdown[violation.rule.name] = (breakdown[violation.rule.name] ?? 0) + 1;
    }
  }
  return breakdown;
}

function dependencyCruiserSoftenedEdgeCount(modules: DependencyCruiserModule[]): number {
  let count = 0;
  for (const module of modules) {
    for (const dependency of module.dependencies) {
      count += dependency.rules.filter((rule) => rule.severity === 'ignore').length;
    }
  }
  return count;
}

export function decodeDependencyCruiserArchitectureOutcome(
  content: string,
  reportPath: string
): DependencyCruiserArchitectureOutcome {
  const parsed = parsedDependencyCruiserArchitectureReport(content, reportPath);
  const violations = readDependencyCruiserReportViolations(parsed.summary.violations, reportPath);
  const modules = readDependencyCruiserReportModules(parsed.modules, reportPath);
  const outcome: DependencyCruiserArchitectureOutcome = {
    totalCruised: parsed.totalCruised,
    errorCount: readDependencyCruiserSummaryCount(parsed.summary, 'error', reportPath),
    ignoreCount: readDependencyCruiserSummaryCount(parsed.summary, 'ignore', reportPath),
    ignoredIdentities: violations
      .filter((violation) => violation.rule.severity === 'ignore')
      .map(dependencyCruiserIgnoredIdentity),
    softenedEdgeCount: dependencyCruiserSoftenedEdgeCount(modules),
    errorRuleBreakdown: dependencyCruiserErrorRuleBreakdown(violations)
  };
  return outcome;
}

function dependencyCruiserBaselineIdentity(entry: DependencyCruiserBaselineEntry): DependencyCruiserIgnoredIdentity {
  return {
    type: entry.type ?? 'dependency',
    ruleName: entry.rule.name,
    from: entry.from,
    to: entry.to ?? '',
    members: (entry.cycle ?? entry.via ?? []).map((member) => member.name).sort()
  };
}

function dependencyCruiserUnsafePathFragment(value: string): string | null {
  if (value.includes('../')) return '../';
  if (/^[A-Za-z]:[\\/]/.test(value)) return 'drive-letter absolute prefix';
  if (/^[\\/]/.test(value)) return 'leading-slash absolute prefix';
  const transientFragments: string[] = ['issues/run/', 'issues/worktrees/', '.build-check/'];
  return transientFragments.find((fragment) => value.includes(fragment)) ?? null;
}

function assertDependencyCruiserSafeIdentityPath(value: string, side: string, reportPath: string): void {
  const fragment = dependencyCruiserUnsafePathFragment(value);
  if (fragment !== null) {
    throw new DependencyCruiserBaselineIdentityError(
      `Unsafe dependency-cruiser identity at ${reportPath}: ${side} contains ${fragment}: ${value}`
    );
  }
}

function assertDependencyCruiserSafeIdentity(identity: DependencyCruiserIgnoredIdentity, reportPath: string): void {
  assertDependencyCruiserSafeIdentityPath(identity.from, 'from', reportPath);
  assertDependencyCruiserSafeIdentityPath(identity.to, 'to', reportPath);
}

function dependencyCruiserIdentitiesEqual(
  left: DependencyCruiserIgnoredIdentity,
  right: DependencyCruiserIgnoredIdentity
): boolean {
  return (
    left.type === right.type &&
    left.ruleName === right.ruleName &&
    left.from === right.from &&
    left.to === right.to &&
    left.members.length === right.members.length &&
    left.members.every((member, index) => member === right.members[index])
  );
}

export function assertDependencyCruiserBaselineIdentities(
  outcome: DependencyCruiserArchitectureOutcome,
  baselineEntries: DependencyCruiserBaselineEntry[],
  reportPath: string
): void {
  const baselineIdentities = baselineEntries.map((entry) => {
    const type = entry.type ?? 'dependency';
    if (type === 'module' || type === 'reachability') {
      throw new DependencyCruiserBaselineIdentityError(
        `Unsupported dependency-cruiser baseline identity type at ${reportPath}: ${type}`
      );
    }
    const identity = dependencyCruiserBaselineIdentity(entry);
    assertDependencyCruiserSafeIdentity(identity, reportPath);
    return identity;
  });
  for (const identity of outcome.ignoredIdentities) {
    assertDependencyCruiserSafeIdentity(identity, reportPath);
    if (!baselineIdentities.some((entry) => dependencyCruiserIdentitiesEqual(identity, entry))) {
      throw new DependencyCruiserBaselineIdentityError(
        `Ignored dependency-cruiser identity is not baseline-backed at ${reportPath}: ${JSON.stringify(identity)}`
      );
    }
  }
}

export function assertDependencyCruiserSoftenedEdgeCensus(
  outcome: DependencyCruiserArchitectureOutcome,
  expected: number,
  reportPath: string
): void {
  if (outcome.softenedEdgeCount !== expected) {
    throw new DependencyCruiserSoftenedEdgeCensusError(
      `Dependency-cruiser softened-edge census mismatch at ${reportPath}: observed ${outcome.softenedEdgeCount}, expected ${expected}`
    );
  }
}

export function assertDependencyCruiserNoErrors(
  outcome: DependencyCruiserArchitectureOutcome,
  reportPath: string
): void {
  const breakdown = outcome.errorRuleBreakdown;
  const breakdownCount = Object.values(breakdown).reduce((total, count) => total + count, 0);
  if (outcome.errorCount !== 0 || breakdownCount !== 0) {
    const errorCount = Math.max(outcome.errorCount, breakdownCount);
    const entries = Object.entries(breakdown).sort(([left], [right]) => left.localeCompare(right));
    const rendered = entries.length === 0 ? 'none' : entries.map(([rule, count]) => `${rule}=${count}`).join(', ');
    throw new DependencyCruiserReportErrorsError(
      `Dependency-cruiser report at ${reportPath} has ${errorCount} error-severity violations; per-rule breakdown: ${rendered}`
    );
  }
}

function readDependencyCruiserBaselineMembers(
  value: JsonValue,
  field: string,
  baselinePath: string
): DependencyCruiserModuleName[] {
  if (!Array.isArray(value)) {
    throw new DependencyCruiserBaselineReadError(
      `Invalid dependency-cruiser baseline at ${baselinePath}: ${field} must be an array of module names`
    );
  }
  return value.map((member, index) => {
    if (!isJsonObject(member) || typeof member.name !== 'string') {
      throw new DependencyCruiserBaselineReadError(
        `Invalid dependency-cruiser baseline at ${baselinePath}: ${field}[${index}].name must be a string`
      );
    }
    return { name: member.name };
  });
}

function readDependencyCruiserBaselineObject(value: JsonValue, baselinePath: string): JsonObject {
  if (!isJsonObject(value)) {
    throw new DependencyCruiserBaselineReadError(
      `Invalid dependency-cruiser baseline at ${baselinePath}: entry must be an object`
    );
  }
  return value;
}

function readDependencyCruiserBaselineString(value: JsonValue, field: string, baselinePath: string): string {
  if (typeof value !== 'string') {
    throw new DependencyCruiserBaselineReadError(
      `Invalid dependency-cruiser baseline at ${baselinePath}: ${field} must be a string`
    );
  }
  return value;
}

function readDependencyCruiserBaselineRule(value: JsonValue, baselinePath: string): DependencyCruiserRule {
  const rule = readDependencyCruiserBaselineObject(value, baselinePath);
  return {
    name: readDependencyCruiserBaselineString(rule.name, 'entry rule name', baselinePath),
    ...(rule.severity === undefined
      ? {}
      : { severity: readDependencyCruiserBaselineString(rule.severity, 'entry rule severity', baselinePath) })
  };
}

function readDependencyCruiserBaselineEntry(value: JsonValue, baselinePath: string): DependencyCruiserBaselineEntry {
  const entry = readDependencyCruiserBaselineObject(value, baselinePath);
  return {
    from: readDependencyCruiserBaselineString(entry.from, 'entry from', baselinePath),
    ...(entry.type === undefined
      ? {}
      : { type: readDependencyCruiserBaselineString(entry.type, 'entry type', baselinePath) }),
    ...(entry.to === undefined ? {} : { to: readDependencyCruiserBaselineString(entry.to, 'entry to', baselinePath) }),
    rule: readDependencyCruiserBaselineRule(entry.rule, baselinePath),
    ...(entry.cycle === undefined
      ? {}
      : { cycle: readDependencyCruiserBaselineMembers(entry.cycle, 'cycle', baselinePath) }),
    ...(entry.via === undefined ? {} : { via: readDependencyCruiserBaselineMembers(entry.via, 'via', baselinePath) })
  };
}

export function readDependencyCruiserBaselineEntries(baselinePath: string): DependencyCruiserBaselineEntry[] {
  const resolvedPath = path.resolve(process.cwd(), baselinePath);
  let content: string;
  try {
    content = fs.readFileSync(resolvedPath, 'utf8');
  } catch (error) {
    if (error instanceof Error) {
      throw new DependencyCruiserBaselineReadError(
        `Unable to read dependency-cruiser baseline at ${resolvedPath}: ${error.message}`
      );
    }
    throw error;
  }
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(content) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new DependencyCruiserBaselineReadError(
        `Malformed dependency-cruiser baseline at ${resolvedPath}: ${error.message}`
      );
    }
    throw error;
  }
  if (!Array.isArray(parsed)) {
    throw new DependencyCruiserBaselineReadError(
      `Invalid dependency-cruiser baseline at ${resolvedPath}: expected a JSON array`
    );
  }
  return parsed.map((entry) => readDependencyCruiserBaselineEntry(entry, resolvedPath));
}

export function readDependencyCruiserSoftenedEdgeCensus(censusPath: string): number {
  const resolvedPath = path.resolve(process.cwd(), censusPath);
  let content: string;
  try {
    content = fs.readFileSync(resolvedPath, 'utf8');
  } catch (error) {
    if (error instanceof Error) {
      throw new DependencyCruiserSoftenedEdgeCensusReadError(
        `Unable to read dependency-cruiser softened-edge census at ${resolvedPath}: ${error.message}`
      );
    }
    throw error;
  }
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(content) as JsonValue;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new DependencyCruiserSoftenedEdgeCensusReadError(
        `Malformed dependency-cruiser softened-edge census at ${resolvedPath}: ${error.message}`
      );
    }
    throw error;
  }
  if (typeof parsed !== 'number' || !Number.isFinite(parsed) || !Number.isInteger(parsed) || parsed < 0) {
    throw new DependencyCruiserSoftenedEdgeCensusReadError(
      `Invalid dependency-cruiser softened-edge census at ${resolvedPath}: expected a non-negative integer; observed ${renderObservedValue(parsed)} (${typeof parsed})`
    );
  }
  return parsed;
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

function testErrorSummaryMismatch(root: string): void {
  const reportPath = writeFixture(
    root,
    'error-summary-mismatch.json',
    JSON.stringify({
      summary: {
        totalCruised: 1,
        error: 0,
        ignore: 0,
        violations: [{ from: 'a.ts', to: 'b.ts', rule: { name: 'bad', severity: 'error' } }]
      },
      modules: []
    })
  );
  const outcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(reportPath, 'utf8'), reportPath);
  assertExpectedError(() => assertDependencyCruiserNoErrors(outcome, reportPath), DependencyCruiserReportErrorsError, [
    '1',
    'bad=1'
  ]);
}

// prettier-ignore
function testBaselineIdentityValidation(root: string): void {
  const exact = {
    type: 'dependency',
    from: 'issues/.scripts/merge-finalize/merge-finalize-effects.ts',
    to: 'issues/.scripts/lifecycle/lifecycle-model.ts',
    rule: { name: 'child-process-capability-imports-are-adapted', severity: 'ignore' }
  };
  const report = (violations: unknown[], modules: unknown[] = []): string =>
    JSON.stringify({ summary: { totalCruised: 3, error: 0, ignore: violations.length, violations }, modules });

  const okPath = writeFixture(root, 'identity-ok.json', report([exact]));
  const okOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(okPath, 'utf8'), okPath);
  assertDependencyCruiserBaselineIdentities(okOutcome, [exact], okPath);

  const removed = writeFixture(root, 'identity-removed.json', report([]));
  const removedOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(removed, 'utf8'), removed);
  assertDependencyCruiserBaselineIdentities(removedOutcome, [exact], removed);

  const changedTo = { ...exact, to: 'issues/.scripts/lifecycle/lifecycle-repository.ts' };
  const changed = writeFixture(root, 'identity-changed.json', report([changedTo]));
  const changedOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(changed, 'utf8'), changed);
  assertExpectedError(
    () => assertDependencyCruiserBaselineIdentities(changedOutcome, [exact], changed),
    DependencyCruiserBaselineIdentityError,
    ['lifecycle-repository.ts']
  );

  const moduleEntry = { type: 'module', from: 'issues/.scripts/verification/verification-effects.ts', rule: { name: 'child-process-capability-imports-are-adapted' } };
  const moduleReport = writeFixture(root, 'identity-module.json', report([]));
  const moduleOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(moduleReport, 'utf8'), moduleReport);
  assertExpectedError(
    () => assertDependencyCruiserBaselineIdentities(moduleOutcome, [moduleEntry], moduleReport),
    DependencyCruiserBaselineIdentityError,
    ['module']
  );

  const transient = { ...exact, from: '../../.scripts/merge-finalize/merge-finalize-effects.ts' };
  const transientReport = writeFixture(root, 'identity-transient.json', report([transient]));
  const transientOutcome = decodeDependencyCruiserArchitectureOutcome(
    fs.readFileSync(transientReport, 'utf8'),
    transientReport
  );
  assertExpectedError(
    () => assertDependencyCruiserBaselineIdentities(transientOutcome, [transient], transientReport),
    DependencyCruiserBaselineIdentityError,
    ['../']
  );

  const census = writeFixture(
    root,
    'identity-census.json',
    report([exact], [
      { source: 'a.ts', dependencies: [{ valid: false, resolved: 'b.ts', rules: [{ name: 'r', severity: 'ignore' }] }] },
      { source: 'b.ts', dependencies: [{ valid: false, resolved: 'a.ts', rules: [{ name: 'r', severity: 'ignore' }] }] }
    ])
  );
  const censusOutcome = decodeDependencyCruiserArchitectureOutcome(fs.readFileSync(census, 'utf8'), census);
  assertDependencyCruiserSoftenedEdgeCensus(censusOutcome, 2, census);
  assertExpectedError(
    () => assertDependencyCruiserSoftenedEdgeCensus(censusOutcome, 1, census),
    DependencyCruiserSoftenedEdgeCensusError,
    ['2', '1']
  );

  const absent = path.join(root, 'baseline-absent.json');
  assertExpectedError(
    () => readDependencyCruiserBaselineEntries(absent),
    DependencyCruiserBaselineReadError,
    [absent]
  );
  const malformed = writeFixture(root, 'baseline-malformed.json', '{');
  assertExpectedError(
    () => readDependencyCruiserBaselineEntries(malformed),
    DependencyCruiserBaselineReadError,
    [malformed]
  );
  const notArray = writeFixture(root, 'baseline-object.json', '{"violations":[]}');
  assertExpectedError(
    () => readDependencyCruiserBaselineEntries(notArray),
    DependencyCruiserBaselineReadError,
    [notArray]
  );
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
    testErrorSummaryMismatch(root);
    testBaselineIdentityValidation(root);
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
