#!/usr/bin/env bun

import * as path from 'path';
import { formatYaml } from './config-state-codec';
import type { YamlMap, YamlNode } from './run-status-protocol';
import { asClosedString, asMap, asString, assertExactKeys, loadYamlMap } from './run-status-protocol';

// The two continuity stores are tracked repository files that outlive any one issue-master session:
// operator authority and long-lived debt are recorded once here instead of being recopied into every
// rotation handoff. They carry independent protocol families because they version independently.
export const CONTINUITY_DELEGATIONS_PROTOCOL = 'continuity-delegations/v1';

export const CONTINUITY_DEBT_PROTOCOL = 'continuity-debt/v1';

export const CONTINUITY_DELEGATIONS_PATH = 'issues/continuity/delegations.yaml';

export const CONTINUITY_DEBT_PATH = 'issues/continuity/debt.yaml';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const DELEGATION_KEYS: readonly string[] = ['quote', 'recorded', 'scope'];

const DEBT_KEYS: readonly string[] = ['slug', 'description', 'owner', 'recorded'];

const CONTINUITY_CLAIM_KEYS: readonly string[] = ['message', 'debt', 'delegations', 'companions'];

const CONTINUITY_COMPANION_KEYS: readonly string[] = ['path', 'state'];

const CONTINUITY_COMPANION_STATES = ['add', 'delete'] as const;

export interface ContinuityDelegation {
  quote: string;
  recorded: string;
  scope: string;
}

export interface ContinuityDebtItem {
  slug: string;
  description: string;
  owner?: string;
  recorded: string;
}

export type ContinuityCompanionState = (typeof CONTINUITY_COMPANION_STATES)[number];

export interface ContinuityCompanion {
  path: string;
  state: ContinuityCompanionState;
}

export interface ContinuityCommitClaim {
  message: string;
  debt?: readonly ContinuityDebtItem[];
  delegations?: readonly ContinuityDelegation[];
  companions?: readonly ContinuityCompanion[];
}

export interface ContinuityDelegationsDocument {
  protocol: typeof CONTINUITY_DELEGATIONS_PROTOCOL;
  delegations: readonly ContinuityDelegation[];
}

export interface ContinuityDebtDocument {
  protocol: typeof CONTINUITY_DEBT_PROTOCOL;
  debt: readonly ContinuityDebtItem[];
}

// A store written by a newer protocol is readable-as-future, never malformed: a stale reader must be
// able to say "this file is ahead of me" rather than "this file is broken".
export type ContinuityRead<Document> =
  { verdict: 'current'; document: Document } | { verdict: 'unsupported-future'; protocol: string };

function asNonEmptyString(value: YamlNode, field: string): string {
  const text = asString(value, field);
  if (text.trim().length > 0) return text;
  throw new Error(`Expected ${field} to be non-empty`);
}

function asDate(value: YamlNode, field: string): string {
  const text = asString(value, field);
  if (DATE_PATTERN.test(text)) return text;
  throw new Error(`Expected ${field} to be a YYYY-MM-DD date`);
}

function asSequence(value: YamlNode, field: string): readonly YamlNode[] {
  if (Array.isArray(value)) return value;
  throw new Error(`Expected ${field} to be a sequence`);
}

function asNonEmptySequence(value: YamlNode, field: string): readonly YamlNode[] {
  const sequence = asSequence(value, field);
  if (sequence.length > 0) return sequence;
  throw new Error(`Expected ${field} to contain at least one row`);
}

function protocolVersion(record: YamlMap, family: string, filePath: string): number {
  const declared = asString(record.protocol, `${filePath}.protocol`);
  const match = new RegExp(`^${family}/v(\\d+)$`).exec(declared);
  if (match === null) throw new Error(`Expected ${filePath}.protocol to name the ${family} family, got ${declared}`);
  return Number(match[1]);
}

function parseDelegation(value: YamlNode, field: string): ContinuityDelegation {
  const record = asMap(value, field);
  assertExactKeys(record, DELEGATION_KEYS, field);
  return {
    quote: asNonEmptyString(record.quote, `${field}.quote`),
    recorded: asDate(record.recorded, `${field}.recorded`),
    scope: asNonEmptyString(record.scope, `${field}.scope`)
  };
}

function parseDebtItem(value: YamlNode, field: string): ContinuityDebtItem {
  const record = asMap(value, field);
  assertExactKeys(record, DEBT_KEYS, field);
  const slug = asString(record.slug, `${field}.slug`);
  if (!SLUG_PATTERN.test(slug)) throw new Error(`Expected ${field}.slug to be a kebab-case slug, got ${slug}`);
  const owner = record.owner === undefined ? undefined : asNonEmptyString(record.owner, `${field}.owner`);
  return {
    slug,
    description: asNonEmptyString(record.description, `${field}.description`),
    ...(owner === undefined ? {} : { owner }),
    recorded: asDate(record.recorded, `${field}.recorded`)
  };
}

function companionRepoPath(value: YamlNode, field: string, controlRoot: string): string {
  const raw = asNonEmptyString(value, field);
  if (path.isAbsolute(raw) || path.posix.isAbsolute(raw) || path.win32.isAbsolute(raw))
    throw new Error(`Expected ${field} to be inside the control root`);
  const normalized = raw.replace(/\\/g, '/');
  const root = path.resolve(controlRoot);
  const absolute = path.resolve(root, normalized);
  const relative = path.relative(root, absolute);
  if (relative === '' || relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))
    throw new Error(`Expected ${field} to be inside the control root`);
  return relative.split(path.sep).join('/');
}

function parseContinuityCompanion(value: YamlNode, field: string, controlRoot: string): ContinuityCompanion {
  const record = asMap(value, field);
  assertExactKeys(record, CONTINUITY_COMPANION_KEYS, field);
  return {
    path: companionRepoPath(record.path, `${field}.path`, controlRoot),
    state: asClosedString(record.state, `${field}.state`, CONTINUITY_COMPANION_STATES)
  };
}

function parseClaimRows<Row>(
  record: YamlMap,
  key: 'debt' | 'delegations',
  parser: (value: YamlNode, field: string) => Row,
  label: string
): readonly Row[] | undefined {
  const value = record[key];
  return value === undefined
    ? undefined
    : asNonEmptySequence(value, `${label}.${key}`).map((entry, index) => parser(entry, `${label}.${key}[${index}]`));
}

function assertUniqueCompanionPaths(companions: readonly ContinuityCompanion[], label: string): void {
  const duplicate = companions.find(
    (companion, index) => companions.findIndex((other) => other.path === companion.path) !== index
  );
  if (duplicate !== undefined)
    throw new Error(`Expected ${label}.companions paths to be unique, got ${duplicate.path}`);
}

export function parseContinuityDelegations(
  raw: string,
  filePath: string
): ContinuityRead<ContinuityDelegationsDocument> {
  const record = loadYamlMap(raw, filePath);
  const version = protocolVersion(record, 'continuity-delegations', filePath);
  if (version > 1) return { verdict: 'unsupported-future', protocol: asString(record.protocol, filePath) };
  if (version !== 1) throw new Error(`Expected ${filePath}.protocol to be ${CONTINUITY_DELEGATIONS_PROTOCOL}`);
  assertExactKeys(record, ['protocol', 'delegations'], filePath);
  return {
    verdict: 'current',
    document: {
      protocol: CONTINUITY_DELEGATIONS_PROTOCOL,
      delegations: asSequence(record.delegations, `${filePath}.delegations`).map((entry, index) =>
        parseDelegation(entry, `${filePath}.delegations[${index}]`)
      )
    }
  };
}

export function parseContinuityDebt(raw: string, filePath: string): ContinuityRead<ContinuityDebtDocument> {
  const record = loadYamlMap(raw, filePath);
  const version = protocolVersion(record, 'continuity-debt', filePath);
  if (version > 1) return { verdict: 'unsupported-future', protocol: asString(record.protocol, filePath) };
  if (version !== 1) throw new Error(`Expected ${filePath}.protocol to be ${CONTINUITY_DEBT_PROTOCOL}`);
  assertExactKeys(record, ['protocol', 'debt'], filePath);
  const debt = asSequence(record.debt, `${filePath}.debt`).map((entry, index) =>
    parseDebtItem(entry, `${filePath}.debt[${index}]`)
  );
  const duplicate = debt.find((item, index) => debt.findIndex((other) => other.slug === item.slug) !== index);
  if (duplicate !== undefined) throw new Error(`Expected ${filePath}.debt slugs to be unique, got ${duplicate.slug}`);
  return { verdict: 'current', document: { protocol: CONTINUITY_DEBT_PROTOCOL, debt } };
}

// The verb takes the row as one JSON object, validated by exactly the rules the file's own rows are
// validated by: the verb is the only writer, so there is one shape and one place it is checked.
export function parseContinuityDebtRowParams(params: string, label: string): ContinuityDebtItem {
  return parseDebtItem(loadYamlMap(params, label), label);
}

export function parseContinuityDelegationRowParams(params: string, label: string): ContinuityDelegation {
  return parseDelegation(loadYamlMap(params, label), label);
}

export function parseContinuityCommitClaim(params: string, controlRoot: string): ContinuityCommitClaim {
  const label = 'continuity-commit.params';
  const record = loadYamlMap(params, label);
  assertExactKeys(record, CONTINUITY_CLAIM_KEYS, label);
  const debt = parseClaimRows(record, 'debt', parseDebtItem, label);
  const delegations = parseClaimRows(record, 'delegations', parseDelegation, label);
  const companions =
    record.companions === undefined
      ? undefined
      : asSequence(record.companions, `${label}.companions`).map((entry, index) =>
          parseContinuityCompanion(entry, `${label}.companions[${index}]`, controlRoot)
        );
  if (debt === undefined && delegations === undefined && (companions === undefined || companions.length === 0))
    throw new Error(`Expected ${label} to claim at least one debt or delegation row or companion`);
  if (companions !== undefined) assertUniqueCompanionPaths(companions, label);
  return {
    message: asNonEmptyString(record.message, `${label}.message`),
    ...(debt === undefined ? {} : { debt }),
    ...(delegations === undefined ? {} : { delegations }),
    ...(companions === undefined ? {} : { companions })
  };
}

export function renderContinuityDelegations(document: ContinuityDelegationsDocument): string {
  return formatYaml({
    protocol: document.protocol,
    delegations: document.delegations.map((delegation) => ({
      quote: delegation.quote,
      recorded: delegation.recorded,
      scope: delegation.scope
    }))
  });
}

export function renderContinuityDebt(document: ContinuityDebtDocument): string {
  return formatYaml({
    protocol: document.protocol,
    debt: document.debt.map((item) => ({
      slug: item.slug,
      description: item.description,
      ...(item.owner === undefined ? {} : { owner: item.owner }),
      recorded: item.recorded
    }))
  });
}
