#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { activeIssuesRoot, parseSeriesState, readConfig } from './config-state-codec';
import { writeFileAtomic, withFileLock } from './merge-status-reconciliation';
import type { RunStatusLocator, RunStatusTarget } from './repository-discovery';
import { resolveControlRoot } from './repository-discovery';
import { loadYamlMap, normalizeRepoPath } from './run-status-protocol';
import { resolveRunStatusTarget, runStatusTargetKey } from './run-status-store';
import {
  parseTokenLedgerAggregateDocument,
  parseTokenLedgerDocument,
  renderTokenLedgerAggregateDocument
} from './token-ledger-codec';
import type {
  TokenLedgerAggregateDocument,
  TokenLedgerAggregateEntry,
  TokenLedgerRow,
  TokenLedgerStepTotals,
  TokenLedgerTotals
} from './token-ledger-model';
import {
  TOKEN_LEDGER_AGGREGATE_PROTOCOL,
  TOKEN_LEDGER_FILE_NAME,
  rollUpTokenLedgerAggregate,
  tokenLedgerAggregateEntry,
  tokenLedgerStepTotals,
  totalTokenLedgerUsage
} from './token-ledger-model';

export interface TokenLedgerTargetReport {
  targetKey: string;
  repoPath: string;
  steps: readonly TokenLedgerStepTotals[];
  totals: TokenLedgerTotals;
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

export function tokenLedgerAggregatePath(controlRoot: string): string {
  return path.join(controlRoot, readConfig(controlRoot).issues_root, TOKEN_LEDGER_FILE_NAME);
}

export function readTokenLedgerRows(filePath: string): readonly TokenLedgerRow[] {
  if (!fs.existsSync(filePath)) return [];
  return parseTokenLedgerDocument(fs.readFileSync(filePath, 'utf8'), normalizeRepoPath(filePath)).rows;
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
  const filePath = tokenLedgerPathForTarget(target);
  const rows = readTokenLedgerRows(filePath);
  return {
    targetKey: runStatusTargetKey(target),
    repoPath: normalizeRepoPath(path.relative(target.controlRoot, filePath)),
    steps: tokenLedgerStepTotals(rows),
    totals: totalTokenLedgerUsage(rows)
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
      if (typeof record.slug === 'string') return [{ target: 'issue', slug: entry.name }];
      if (typeof record.series !== 'string') return [];
      return Object.keys(parseSeriesState(raw, repoPath).leaves).map((leaf) => ({
        target: 'series',
        series: entry.name,
        leaf
      }));
    });
}

export function reportAllTokenLedgers(execRoot: string): TokenLedgerAllReport {
  const controlRoot = resolveControlRoot(execRoot, readConfig(execRoot));
  const merged = openTargetLocators(controlRoot).reduce((document, locator) => {
    const target = resolveRunStatusTarget({ execRoot, locator });
    const rows = nonEmptyRows(readTokenLedgerRows(tokenLedgerPathForTarget(target)));
    return rows === undefined
      ? document
      : rollUpTokenLedgerAggregate(document, tokenLedgerAggregateEntry(runStatusTargetKey(target), rows));
  }, readTokenLedgerAggregate(controlRoot));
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
