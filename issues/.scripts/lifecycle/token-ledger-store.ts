#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { activeIssuesRoot, parseIssueState, parseSeriesState, readConfig } from './config-state-codec';
import { assertNotDrillTarget } from './drill-marker';
import { writeFileAtomic, withFileLock } from './merge-status-reconciliation';
import type { RunStatusLocator, RunStatusTarget } from './repository-discovery';
import { resolveControlRoot } from './repository-discovery';
import { loadYamlMap, normalizeRepoPath } from './run-status-protocol';
import { resolveRunStatusTarget, runStatusTargetKey } from './run-status-store';
import {
  TOKEN_LEDGER_EMPTY_DOCUMENT,
  assertTokenLedgerChildSequence,
  parseTokenLedgerDocument,
  renderTokenLedgerDocument
} from './token-ledger-codec';
import { parseTokenLedgerAggregateDocument, renderTokenLedgerAggregateDocument } from './token-ledger-aggregate-codec';
import type {
  TokenLedgerAggregateDocument,
  TokenLedgerAggregateEntry,
  TokenLedgerChildRollUp,
  TokenLedgerChildRow,
  TokenLedgerDocument,
  TokenLedgerEntry,
  TokenLedgerLatency,
  TokenLedgerQualityRow,
  TokenLedgerRow,
  TokenLedgerStepTotals,
  TokenLedgerTotals
} from './token-ledger-model';
import {
  TOKEN_LEDGER_AGGREGATE_PROTOCOL,
  TOKEN_LEDGER_FILE_NAME,
  isTokenLedgerPacketChildRow,
  rollUpTokenLedgerAggregate,
  tokenLedgerAggregateEntry,
  tokenLedgerChildRollUp,
  tokenLedgerDispatchRows,
  tokenLedgerLatency,
  tokenLedgerProtocolFor,
  tokenLedgerQualityRows,
  tokenLedgerStepTotals,
  totalTokenLedgerUsage
} from './token-ledger-model';

export interface TokenLedgerTargetReport {
  targetKey: string;
  repoPath: string;
  steps: readonly TokenLedgerStepTotals[];
  totals: TokenLedgerTotals;
  children: TokenLedgerChildRollUp;
  // The check phase's overlap estimates for this target, in the order they were recorded.
  quality: readonly TokenLedgerQualityRow[];
  // Where this target's wall clock went. Absent for a ledger carrying no measured interval.
  latency?: TokenLedgerLatency;
}

// `packet` names the W7 packet a packet child attempted; `slot` names the pane a judgment child was
// spawned by. Exactly one is present, mirroring the row shape the append validated.
export interface TokenLedgerChildAddResult {
  targetKey: string;
  ledgerRepoPath: string;
  step: string;
  packet?: string;
  slot?: string;
  outcome: string;
}

export interface TokenLedgerDispatchAddResult {
  targetKey: string;
  ledgerRepoPath: string;
  step: string;
}

export interface TokenLedgerAllReport {
  aggregateRepoPath: string;
  targets: readonly TokenLedgerAggregateEntry[];
  totals: TokenLedgerTotals;
}

export interface TokenLedgerRollUpResult {
  outcome: 'rolled-up' | 'absent';
  targetKey: string;
  ledgerRepoPath: string;
  aggregateRepoPath: string;
}

export function tokenLedgerPath(artifactRoot: string): string {
  return path.join(artifactRoot, TOKEN_LEDGER_FILE_NAME);
}

export function tokenLedgerPathForTarget(target: RunStatusTarget): string {
  return tokenLedgerPath(path.dirname(target.filePath));
}

export interface TargetLedgerArtifacts {
  targetKey: string;
  ledgerRepoPath: string;
  // The target's own artifact directory, which is where every per-issue record it owns already
  // lives — the ledger, the run status, and `pair.yaml`.
  artifactRoot: string;
  entries: readonly TokenLedgerEntry[];
}

// One resolution for the readers that need the target's ledger and the records beside it, so a
// caller outside this domain never has to reconstruct the artifact root from a locator itself.
export function readTargetLedgerArtifacts(request: {
  execRoot: string;
  locator: RunStatusLocator;
}): TargetLedgerArtifacts {
  const target = resolveRunStatusTarget(request);
  const filePath = tokenLedgerPathForTarget(target);
  return {
    targetKey: runStatusTargetKey(target),
    ledgerRepoPath: normalizeRepoPath(path.relative(target.controlRoot, filePath)),
    artifactRoot: path.dirname(target.filePath),
    entries: readTokenLedgerEntries(filePath)
  };
}

// Written whole under the lock, on the same terms as a child row: a hand-delivered pass is one the
// driver never dispatched — a seed import into a seed-only tab, or a pre-authorized hand dispatch
// around a deadlock — and it is the same measurement as any other pass. Without this the ledger
// prices only what the driver happened to be able to run, and every audit off it undercounts.
export function appendTokenLedgerDispatchRow(request: {
  execRoot: string;
  locator: RunStatusLocator;
  row: TokenLedgerRow;
}): TokenLedgerDispatchAddResult {
  const target = resolveRunStatusTarget(request);
  const filePath = tokenLedgerPathForTarget(target);
  const displayPath = normalizeRepoPath(path.relative(target.controlRoot, filePath));
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return withFileLock({ filePath, displayPath, purpose: 'token-ledger-dispatch' }, () => {
    const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : TOKEN_LEDGER_EMPTY_DOCUMENT;
    const document = parseTokenLedgerDocument(existing, displayPath);
    writeFileAtomic(filePath, renderTokenLedgerDocument(tokenLedgerDocumentOf([...document.rows, request.row])));
    return { targetKey: runStatusTargetKey(target), ledgerRepoPath: displayPath, step: request.row.step };
  });
}

export function tokenLedgerAggregatePath(controlRoot: string): string {
  return path.join(controlRoot, readConfig(controlRoot).issues_root, TOKEN_LEDGER_FILE_NAME);
}

export function readTokenLedgerEntries(filePath: string): readonly TokenLedgerEntry[] {
  if (!fs.existsSync(filePath)) return [];
  return parseTokenLedgerDocument(fs.readFileSync(filePath, 'utf8'), normalizeRepoPath(filePath)).rows;
}

// Dispatch rows alone: every totals, step, and aggregate consumer prices pane dispatches in context
// tokens, and a child row measures neither of those things.
export function readTokenLedgerRows(filePath: string): readonly TokenLedgerRow[] {
  return tokenLedgerDispatchRows(readTokenLedgerEntries(filePath));
}

// Written whole under the lock rather than appended blind: the first child row lifts the file's
// protocol to v2, and the header is not something an append can reach. Existing rows re-render
// through the same renderer that wrote them, so their bytes are unchanged.
export function appendTokenLedgerChildRow(request: {
  execRoot: string;
  locator: RunStatusLocator;
  row: TokenLedgerChildRow;
}): TokenLedgerChildAddResult {
  const target = resolveRunStatusTarget(request);
  const filePath = tokenLedgerPathForTarget(target);
  const displayPath = normalizeRepoPath(path.relative(target.controlRoot, filePath));
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return withFileLock({ filePath, displayPath, purpose: 'token-ledger-child' }, () => {
    const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : TOKEN_LEDGER_EMPTY_DOCUMENT;
    const document = parseTokenLedgerDocument(existing, displayPath);
    const rows = [...document.rows, request.row];
    assertTokenLedgerChildSequence(rows, `${displayPath}.rows`);
    writeFileAtomic(filePath, renderTokenLedgerDocument(tokenLedgerDocumentOf(rows)));
    return {
      targetKey: runStatusTargetKey(target),
      ledgerRepoPath: displayPath,
      step: request.row.step,
      ...(isTokenLedgerPacketChildRow(request.row) ? { packet: request.row.packet } : { slot: request.row.slot }),
      outcome: request.row.outcome
    };
  });
}

// Written on the same terms as a child row: whole, under the lock, lifting the file to v2, and
// keyed by the target's own ledger path. The estimate is a property of the check cycle, so it is
// appended once per settled cycle by the merge-verdict write and never by a pass.
export function appendTokenLedgerQualityRow(request: { target: RunStatusTarget; row: TokenLedgerQualityRow }): string {
  const filePath = tokenLedgerPathForTarget(request.target);
  const displayPath = normalizeRepoPath(path.relative(request.target.controlRoot, filePath));
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return withFileLock({ filePath, displayPath, purpose: 'token-ledger-quality' }, () => {
    const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : TOKEN_LEDGER_EMPTY_DOCUMENT;
    const document = parseTokenLedgerDocument(existing, displayPath);
    writeFileAtomic(filePath, renderTokenLedgerDocument(tokenLedgerDocumentOf([...document.rows, request.row])));
    return displayPath;
  });
}

// One place derives a document's protocol from its rows, so no writer can demote a file by naming a
// version it happens to know about.
function tokenLedgerDocumentOf(rows: readonly TokenLedgerEntry[]): TokenLedgerDocument {
  return { protocol: tokenLedgerProtocolFor(rows), rows };
}

function nonEmptyRows(rows: readonly TokenLedgerRow[]): readonly [TokenLedgerRow, ...TokenLedgerRow[]] | undefined {
  const [first, ...rest] = rows;
  return first === undefined ? undefined : [first, ...rest];
}

function emptyAggregate(): TokenLedgerAggregateDocument {
  return { protocol: TOKEN_LEDGER_AGGREGATE_PROTOCOL, targets: [] };
}

export function readTokenLedgerAggregate(controlRoot: string): TokenLedgerAggregateDocument {
  const filePath = tokenLedgerAggregatePath(controlRoot);
  return fs.existsSync(filePath)
    ? parseTokenLedgerAggregateDocument(fs.readFileSync(filePath, 'utf8'), normalizeRepoPath(filePath))
    : emptyAggregate();
}

export function reportTokenLedgerTarget(request: {
  execRoot: string;
  locator: RunStatusLocator;
}): TokenLedgerTargetReport {
  const target = resolveRunStatusTarget(request);
  assertNotDrillTarget(target.controlRoot, targetToArtifactTarget(target), 'token ledger');
  const filePath = tokenLedgerPathForTarget(target);
  const entries = readTokenLedgerEntries(filePath);
  const rows = tokenLedgerDispatchRows(entries);
  const latency = tokenLedgerLatency(entries);
  return {
    targetKey: runStatusTargetKey(target),
    repoPath: normalizeRepoPath(path.relative(target.controlRoot, filePath)),
    steps: tokenLedgerStepTotals(rows),
    totals: totalTokenLedgerUsage(rows),
    // The W7 arbitrage is only readable if the children's dollars sit beside the pane's tokens.
    children: tokenLedgerChildRollUp(entries),
    quality: tokenLedgerQualityRows(entries),
    ...(latency === undefined ? {} : { latency })
  };
}

// Open targets are enumerated from lifecycle state so every ledger is keyed by the same target key
// the roll-up writes, instead of a second key vocabulary derived from folder names.
function openTargetLocators(controlRoot: string): readonly RunStatusLocator[] {
  const issuesRoot = path.join(controlRoot, activeIssuesRoot(readConfig(controlRoot)));
  if (!fs.existsSync(issuesRoot)) return [];
  return fs
    .readdirSync(issuesRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry): readonly RunStatusLocator[] => {
      const stateFilePath = path.join(issuesRoot, entry.name, 'state.yaml');
      if (!fs.existsSync(stateFilePath)) return [];
      const raw = fs.readFileSync(stateFilePath, 'utf8');
      const repoPath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
      const record = loadYamlMap(raw, repoPath);
      if (typeof record.slug === 'string') {
        const state = parseIssueState(raw, repoPath);
        return state.drill === true ? [] : [{ target: 'issue', slug: entry.name }];
      }
      if (typeof record.series !== 'string') return [];
      return Object.entries(parseSeriesState(raw, repoPath).leaves)
        .filter(([, state]) => state.drill !== true)
        .map(([leaf]) => ({ target: 'series', series: entry.name, leaf }));
    });
}

function currentDrillTargetKeys(controlRoot: string): ReadonlySet<string> {
  const issuesRoot = path.join(controlRoot, activeIssuesRoot(readConfig(controlRoot)));
  if (!fs.existsSync(issuesRoot)) return new Set();
  return new Set(
    fs
      .readdirSync(issuesRoot, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .flatMap((entry): readonly string[] => {
        const stateFilePath = path.join(issuesRoot, entry.name, 'state.yaml');
        if (!fs.existsSync(stateFilePath)) return [];
        const raw = fs.readFileSync(stateFilePath, 'utf8');
        const repoPath = normalizeRepoPath(path.relative(controlRoot, stateFilePath));
        const record = loadYamlMap(raw, repoPath);
        if (typeof record.slug === 'string') {
          return parseIssueState(raw, repoPath).drill === true ? [`issue:${entry.name}`] : [];
        }
        if (typeof record.series !== 'string') return [];
        return Object.entries(parseSeriesState(raw, repoPath).leaves)
          .filter(([, state]) => state.drill === true)
          .map(([leaf]) => `series:${entry.name}:${leaf}`);
      })
  );
}

export function reportAllTokenLedgers(execRoot: string): TokenLedgerAllReport {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const drillTargetKeys = currentDrillTargetKeys(controlRoot);
  const aggregate = readTokenLedgerAggregate(controlRoot);
  const initial: TokenLedgerAggregateDocument = {
    ...aggregate,
    targets: aggregate.targets.filter((target) => !drillTargetKeys.has(target.targetKey))
  };
  const merged = openTargetLocators(controlRoot).reduce<TokenLedgerAggregateDocument>((document, locator) => {
    const target = resolveRunStatusTarget({ execRoot, locator });
    const rows = nonEmptyRows(readTokenLedgerRows(tokenLedgerPathForTarget(target)));
    return rows === undefined
      ? document
      : rollUpTokenLedgerAggregate(document, tokenLedgerAggregateEntry(runStatusTargetKey(target), rows));
  }, initial);
  const targetTotals = merged.targets.map((target) => target.totals);
  return {
    aggregateRepoPath: normalizeRepoPath(path.relative(controlRoot, tokenLedgerAggregatePath(controlRoot))),
    targets: merged.targets,
    // totalTokenLedgerUsage counts one dispatch per usage row, which here would count targets.
    totals: {
      ...totalTokenLedgerUsage(targetTotals),
      dispatches: targetTotals.reduce((sum, totals) => sum + totals.dispatches, 0)
    }
  };
}

export function rollUpTokenLedger(request: { execRoot: string; locator: RunStatusLocator }): TokenLedgerRollUpResult {
  const target = resolveRunStatusTarget(request);
  assertNotDrillTarget(target.controlRoot, targetToArtifactTarget(target), 'token ledger');
  const ledgerPath = tokenLedgerPathForTarget(target);
  const aggregatePath = tokenLedgerAggregatePath(target.controlRoot);
  const result = {
    targetKey: runStatusTargetKey(target),
    ledgerRepoPath: normalizeRepoPath(path.relative(target.controlRoot, ledgerPath)),
    aggregateRepoPath: normalizeRepoPath(path.relative(target.controlRoot, aggregatePath))
  };
  const rows = nonEmptyRows(readTokenLedgerRows(ledgerPath));
  if (rows === undefined) return { outcome: 'absent', ...result };
  fs.mkdirSync(path.dirname(aggregatePath), { recursive: true });
  return withFileLock(
    { filePath: aggregatePath, displayPath: result.aggregateRepoPath, purpose: 'token-ledger-aggregate' },
    () => {
      writeFileAtomic(
        aggregatePath,
        renderTokenLedgerAggregateDocument(
          rollUpTokenLedgerAggregate(
            readTokenLedgerAggregate(target.controlRoot),
            tokenLedgerAggregateEntry(result.targetKey, rows)
          )
        )
      );
      return { outcome: 'rolled-up' as const, ...result };
    }
  );
}

function targetToArtifactTarget(
  target: RunStatusTarget
): { target: 'issue'; slug: string } | { target: 'series'; series: string; leaf: string } {
  return target.resolved.target === 'issue'
    ? { target: 'issue', slug: target.resolved.slug }
    : { target: 'series', series: target.resolved.series, leaf: target.resolved.leaf };
}
