#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import {
  CONTINUITY_DEBT_PATH,
  CONTINUITY_DEBT_PROTOCOL,
  CONTINUITY_DELEGATIONS_PATH,
  CONTINUITY_DELEGATIONS_PROTOCOL,
  type ContinuityDebtItem,
  type ContinuityDelegation,
  parseContinuityDebt,
  parseContinuityDelegations,
  renderContinuityDebt,
  renderContinuityDelegations
} from './continuity-codec';
import { withFileLock, writeFileAtomic } from './merge-status-reconciliation';

const EMPTY_DEBT_DOCUMENT = `protocol: ${CONTINUITY_DEBT_PROTOCOL}\ndebt: []\n`;

const EMPTY_DELEGATIONS_DOCUMENT = `protocol: ${CONTINUITY_DELEGATIONS_PROTOCOL}\ndelegations: []\n`;

export interface ContinuityAppendResult {
  repoPath: string;
  rows: number;
}

export interface ContinuityNormalizeResult {
  changedPaths: readonly string[];
}

function normalizeContinuityStore<Document>(request: {
  controlRoot: string;
  repoPath: string;
  parse: (
    raw: string,
    filePath: string
  ) => { verdict: 'current'; document: Document } | { verdict: 'unsupported-future'; protocol: string };
  render: (document: Document) => string;
}): boolean {
  const filePath = path.join(request.controlRoot, request.repoPath);
  if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile())
    throw new Error(`Refusing to normalize ${request.repoPath}: the store is absent from the control root`);
  return withFileLock({ filePath, displayPath: request.repoPath, purpose: 'continuity' }, () => {
    const existing = fs.readFileSync(filePath, 'utf8');
    const read = request.parse(existing, request.repoPath);
    if (read.verdict !== 'current')
      throw new Error(
        `Refusing to normalize ${request.repoPath}: the store declares protocol ${read.protocol}, which this writer cannot render`
      );
    const rendered = request.render(read.document);
    const verified = request.parse(rendered, request.repoPath);
    if (verified.verdict !== 'current')
      throw new Error(`Refusing to normalize ${request.repoPath}: the rendered document did not read back as current`);
    if (rendered === existing) return false;
    writeFileAtomic(filePath, rendered);
    return true;
  });
}

export function normalizeContinuityStores(controlRoot: string): ContinuityNormalizeResult {
  const changedPaths: string[] = [];
  if (
    normalizeContinuityStore({
      controlRoot,
      repoPath: CONTINUITY_DEBT_PATH,
      parse: parseContinuityDebt,
      render: renderContinuityDebt
    })
  )
    changedPaths.push(CONTINUITY_DEBT_PATH);
  if (
    normalizeContinuityStore({
      controlRoot,
      repoPath: CONTINUITY_DELEGATIONS_PATH,
      parse: parseContinuityDelegations,
      render: renderContinuityDelegations
    })
  )
    changedPaths.push(CONTINUITY_DELEGATIONS_PATH);
  return { changedPaths };
}

// Written whole under the lock rather than appended blind, and re-parsed before it lands: the
// renderer emits every scalar through the YAML dumper, so a description carrying `: ` round-trips
// instead of reopening as a nested mapping the way a hand-appended row does.
function appendContinuityRow<Document, Row>(request: {
  controlRoot: string;
  repoPath: string;
  emptyDocument: string;
  parse: (
    raw: string,
    filePath: string
  ) => { verdict: 'current'; document: Document } | { verdict: 'unsupported-future'; protocol: string };
  render: (document: Document) => string;
  extend: (document: Document, row: Row) => Document;
  count: (document: Document) => number;
  row: Row;
}): ContinuityAppendResult {
  const filePath = path.join(request.controlRoot, request.repoPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return withFileLock({ filePath, displayPath: request.repoPath, purpose: 'continuity' }, () => {
    const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : request.emptyDocument;
    const read = request.parse(existing, request.repoPath);
    if (read.verdict !== 'current')
      throw new Error(
        `Refusing to write ${request.repoPath}: the store declares protocol ${read.protocol}, which this writer cannot render`
      );
    if (request.render(read.document) !== existing)
      throw new Error(
        `Refusing to write ${request.repoPath}: at-rest bytes differ from canonical render; normalize ${request.repoPath} with bun issues/.scripts/lifecycle.ts continuity-normalize rather than hand editing`
      );
    const next = request.extend(read.document, request.row);
    const rendered = request.render(next);
    const verified = request.parse(rendered, request.repoPath);
    if (verified.verdict !== 'current')
      throw new Error(`Refusing to write ${request.repoPath}: the rendered document did not read back as current`);
    writeFileAtomic(filePath, rendered);
    return { repoPath: request.repoPath, rows: request.count(next) };
  });
}

export function appendContinuityDebtRow(request: {
  controlRoot: string;
  row: ContinuityDebtItem;
}): ContinuityAppendResult {
  return appendContinuityRow({
    controlRoot: request.controlRoot,
    repoPath: CONTINUITY_DEBT_PATH,
    emptyDocument: EMPTY_DEBT_DOCUMENT,
    parse: parseContinuityDebt,
    render: renderContinuityDebt,
    extend: (document, row: ContinuityDebtItem) => {
      if (document.debt.some((item) => item.slug === row.slug))
        throw new Error(`Refusing to append a duplicate debt slug ${row.slug} to ${CONTINUITY_DEBT_PATH}`);
      return { ...document, debt: [...document.debt, row] };
    },
    count: (document) => document.debt.length,
    row: request.row
  });
}

export function appendContinuityDelegationRow(request: {
  controlRoot: string;
  row: ContinuityDelegation;
}): ContinuityAppendResult {
  return appendContinuityRow({
    controlRoot: request.controlRoot,
    repoPath: CONTINUITY_DELEGATIONS_PATH,
    emptyDocument: EMPTY_DELEGATIONS_DOCUMENT,
    parse: parseContinuityDelegations,
    render: renderContinuityDelegations,
    extend: (document, row: ContinuityDelegation) => ({
      ...document,
      delegations: [...document.delegations, row]
    }),
    count: (document) => document.delegations.length,
    row: request.row
  });
}
