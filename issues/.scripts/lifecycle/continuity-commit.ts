#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runExecFileSync } from '../child-process';
import {
  CONTINUITY_DEBT_PATH,
  CONTINUITY_DELEGATIONS_PATH,
  type ContinuityCommitClaim,
  type ContinuityCompanion,
  type ContinuityDebtDocument,
  type ContinuityDebtItem,
  type ContinuityDelegation,
  type ContinuityDelegationsDocument,
  type ContinuityRead,
  parseContinuityDebt,
  parseContinuityDelegations,
  renderContinuityDebt,
  renderContinuityDelegations
} from './continuity-codec';
import { withFileLock } from './merge-status-reconciliation';
import { commitCheckpoint } from './run-status-blocks';

interface ContinuityStoreOperation {
  repoPath: string;
  validate: (controlRoot: string) => void;
}

interface ContinuityStoreDefinition<Document, Row> {
  repoPath: string;
  rows: readonly Row[];
  parse: (raw: string, filePath: string) => ContinuityRead<Document>;
  render: (document: Document) => string;
  append: (document: Document, rows: readonly Row[]) => Document;
}

type ContinuityStoreValidation<Document, Row> = ContinuityStoreDefinition<Document, Row> & { controlRoot: string };

export interface ContinuityCommitResult {
  commit: string;
  paths: readonly string[];
}

function headEntryType(controlRoot: string, repoPath: string): 'blob' | 'tree' | undefined {
  const output = runExecFileSync('git', [
    '-C',
    controlRoot,
    'ls-tree',
    '-z',
    '--format=%(objecttype)',
    'HEAD',
    '--',
    `:(literal)${repoPath}`
  ]).toString('utf8');
  const type = output.split('\0')[0];
  if (type === '') return undefined;
  if (type === 'blob' || type === 'tree') return type;
  throw new Error(`Unexpected HEAD entry type for ${repoPath}: ${type}`);
}

function readHeadBlob(controlRoot: string, repoPath: string): string {
  if (headEntryType(controlRoot, repoPath) !== 'blob')
    throw new Error(`Expected HEAD to contain continuity store ${repoPath} as a file`);
  return runExecFileSync('git', ['-C', controlRoot, 'show', `HEAD:${repoPath}`]).toString('utf8');
}

function currentDocument<Document>(read: ContinuityRead<Document>, repoPath: string): Document {
  if (read.verdict === 'current') return read.document;
  throw new Error(`Refusing continuity claim for ${repoPath}: unsupported protocol ${read.protocol}`);
}

function worktreeFileEntry(filePath: string): fs.Stats | undefined {
  return fs.lstatSync(filePath, { throwIfNoEntry: false });
}

function firstDifferingLine(expected: string, actual: string): { line: number; expected: string; actual: string } {
  const expectedLines = expected.split('\n');
  const actualLines = actual.split('\n');
  const lineCount = Math.max(expectedLines.length, actualLines.length);
  for (let index = 0; index < lineCount; index += 1) {
    const expectedLine = expectedLines[index] ?? '<missing>';
    const actualLine = actualLines[index] ?? '<missing>';
    if (expectedLine !== actualLine) return { line: index + 1, expected: expectedLine, actual: actualLine };
  }
  return { line: 1, expected: '<byte difference>', actual: '<byte difference>' };
}

function validateClaimedStore<Document, Row>(request: ContinuityStoreValidation<Document, Row>): void {
  const worktreePath = path.join(request.controlRoot, request.repoPath);
  const worktreeEntry = worktreeFileEntry(worktreePath);
  if (worktreeEntry !== undefined && worktreeEntry.isSymbolicLink())
    throw new Error(`Refusing continuity claim: claimed store is a symlink in the worktree at ${request.repoPath}`);
  if (worktreeEntry === undefined || !worktreeEntry.isFile())
    throw new Error(`Refusing continuity claim: claimed store is absent from the worktree at ${request.repoPath}`);
  const head = currentDocument(
    request.parse(readHeadBlob(request.controlRoot, request.repoPath), request.repoPath),
    request.repoPath
  );
  const expected = request.append(head, request.rows);
  const rendered = request.render(expected);
  currentDocument(request.parse(rendered, request.repoPath), request.repoPath);
  const actual = fs.readFileSync(worktreePath);
  if (Buffer.from(rendered, 'utf8').equals(actual)) return;
  const difference = firstDifferingLine(rendered, actual.toString('utf8'));
  throw new Error(
    `Continuity claim mismatch for ${request.repoPath} at line ${difference.line}: expected ${JSON.stringify(
      difference.expected
    )} but found ${JSON.stringify(difference.actual)}`
  );
}

function storeOperation<Document, Row>(request: ContinuityStoreDefinition<Document, Row>): ContinuityStoreOperation {
  return {
    repoPath: request.repoPath,
    validate: (controlRoot: string) => validateClaimedStore({ ...request, controlRoot })
  };
}

function claimedStoreOperations(claim: ContinuityCommitClaim): readonly ContinuityStoreOperation[] {
  const operations: ContinuityStoreOperation[] = [];
  if (claim.debt !== undefined)
    operations.push(
      storeOperation({
        repoPath: CONTINUITY_DEBT_PATH,
        rows: claim.debt,
        parse: parseContinuityDebt,
        render: renderContinuityDebt,
        append: (document: ContinuityDebtDocument, rows: readonly ContinuityDebtItem[]) => ({
          ...document,
          debt: [...document.debt, ...rows]
        })
      })
    );
  if (claim.delegations !== undefined)
    operations.push(
      storeOperation({
        repoPath: CONTINUITY_DELEGATIONS_PATH,
        rows: claim.delegations,
        parse: parseContinuityDelegations,
        render: renderContinuityDelegations,
        append: (document: ContinuityDelegationsDocument, rows: readonly ContinuityDelegation[]) => ({
          ...document,
          delegations: [...document.delegations, ...rows]
        })
      })
    );
  return operations.sort((left, right) =>
    left.repoPath < right.repoPath ? -1 : left.repoPath > right.repoPath ? 1 : 0
  );
}

function withStoreLocks<T>(request: {
  controlRoot: string;
  stores: readonly ContinuityStoreOperation[];
  index: number;
  callback: () => T;
}): T {
  if (request.index === request.stores.length) return request.callback();
  const store = request.stores[request.index];
  return withFileLock(
    {
      filePath: path.join(request.controlRoot, store.repoPath),
      displayPath: store.repoPath,
      purpose: 'continuity'
    },
    () =>
      withStoreLocks({
        ...request,
        index: request.index + 1
      })
  );
}

function assertCompanionState(request: { controlRoot: string; companion: ContinuityCompanion }): void {
  const { controlRoot, companion } = request;
  const worktreePath = path.join(controlRoot, companion.path);
  const worktreeEntry = worktreeFileEntry(worktreePath);
  if (worktreeEntry !== undefined && worktreeEntry.isSymbolicLink())
    throw new Error(`Refusing continuity claim: companion is a symlink in the worktree at ${companion.path}`);
  const type = headEntryType(controlRoot, companion.path);
  if (companion.state === 'add') {
    if (type !== undefined)
      throw new Error(`Refusing continuity claim: contradictory companion state add for ${companion.path}`);
    if (worktreeEntry === undefined || !worktreeEntry.isFile())
      throw new Error(`Refusing continuity claim: added companion is absent from the worktree at ${companion.path}`);
    return;
  }
  if (type !== 'blob' || worktreeEntry !== undefined)
    throw new Error(`Refusing continuity claim: contradictory companion state delete for ${companion.path}`);
}

function assertCompanionPaths(
  controlRoot: string,
  stores: readonly ContinuityStoreOperation[],
  companions: readonly ContinuityCompanion[]
): void {
  const storePaths = new Set(stores.map((store) => store.repoPath));
  const seen = new Set<string>();
  const root = path.resolve(controlRoot);
  for (const companion of companions) {
    if (companion.path === CONTINUITY_DEBT_PATH || companion.path === CONTINUITY_DELEGATIONS_PATH)
      throw new Error(`Refusing continuity claim: protected store cannot be a companion at ${companion.path}`);
    const absolute = path.resolve(root, companion.path);
    const relative = path.relative(root, absolute);
    if (relative === '' || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))
      throw new Error(`Refusing continuity claim: companion path is outside the control root at ${companion.path}`);
    const canonicalPath = relative.split(path.sep).join('/');
    if (seen.has(canonicalPath))
      throw new Error(`Refusing continuity claim: duplicate companion path ${companion.path}`);
    seen.add(canonicalPath);
    if (storePaths.has(canonicalPath))
      throw new Error(`Refusing continuity claim: companion path overlaps claimed store ${companion.path}`);
  }
}

function assertClaimPaths(request: {
  controlRoot: string;
  claim: ContinuityCommitClaim;
  stores: readonly ContinuityStoreOperation[];
  companions: readonly ContinuityCompanion[];
}): void {
  const { controlRoot, claim, stores, companions } = request;
  if (stores.length === 0 && companions.length === 0)
    throw new Error('Refusing continuity claim: no debt or delegation rows or companions were claimed');
  if (claim.debt?.length === 0 || claim.delegations?.length === 0)
    throw new Error('Refusing continuity claim: claimed row arrays must be non-empty');
  assertCompanionPaths(controlRoot, stores, companions);
}

export function commitContinuityClaim(controlRoot: string, claim: ContinuityCommitClaim): ContinuityCommitResult {
  const stores = claimedStoreOperations(claim);
  const companions = claim.companions ?? [];
  assertClaimPaths({ controlRoot, claim, stores, companions });
  const paths = [...stores.map((store) => store.repoPath), ...companions.map((companion) => companion.path)];
  return withStoreLocks({
    controlRoot,
    stores,
    index: 0,
    callback: () => {
      for (const store of stores) store.validate(controlRoot);
      for (const companion of companions) assertCompanionState({ controlRoot, companion });
      commitCheckpoint(controlRoot, paths, claim.message);
      const commit = runExecFileSync('git', ['-C', controlRoot, 'rev-parse', 'HEAD']).toString('utf8').trim();
      return { commit, paths };
    }
  });
}
