#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import type { IssuePhase } from '../lifecycle';
import { ISSUE_PHASES } from '../lifecycle';

// An operator grant used to last for however long its mechanism happened to stay level-triggered,
// so a release meant for one ruled amendment authorized every later one. The scope is stated at
// grant time instead: `once` is spent by the first action it permits and re-arms, `phase` expires
// when the phase it was granted against completes, `standing` holds until revoked.
export const AUTHORIZATION_SCOPES = ['once', 'phase', 'standing'] as const;

export type AuthorizationScope = (typeof AUTHORIZATION_SCOPES)[number];

// The narrowest scope is the default: a wider one is a choice the granter makes explicitly.
export const DEFAULT_AUTHORIZATION_SCOPE: AuthorizationScope = 'once';

// Grants recorded before scopes existed were level-triggered — in force until something re-armed
// them by hand. Reading them as `standing` states what they already meant; the `once` default
// governs new grants only, so no recorded grant changes meaning retroactively.
export const PRE_SCOPE_AUTHORIZATION_SCOPE: AuthorizationScope = 'standing';

export const AUTHORIZATION_PRIMITIVES = ['block-cap-release', 'footprint-override'] as const;

export type AuthorizationPrimitive = (typeof AUTHORIZATION_PRIMITIVES)[number];

export const AUTHORIZATION_EVENTS = ['granted', 'consumed', 'expired', 'revoked'] as const;

export type AuthorizationEventKind = (typeof AUTHORIZATION_EVENTS)[number];

export const AUTHORIZATION_LEDGER_PROTOCOL = 'authorization-grant/v1';

export interface AuthorizationEvent {
  protocol: typeof AUTHORIZATION_LEDGER_PROTOCOL;
  event: AuthorizationEventKind;
  primitive: AuthorizationPrimitive;
  targetKey: string;
  scope: AuthorizationScope;
  phase?: IssuePhase;
  recordedAt: string;
  // What spent or ended the grant, for the audit that asks which action used which grant.
  note?: string;
}

export class AuthorizationScopeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthorizationScopeError';
  }
}

function assertOneOfScope<Value extends string>(value: string, allowed: readonly Value[], field: string): Value {
  const match = allowed.find((candidate) => candidate === value);
  if (match === undefined)
    throw new AuthorizationScopeError(`Expected ${field} to be one of ${allowed.join(', ')}, got ${value}`);
  return match;
}

export function asAuthorizationScope(value: string, field: string): AuthorizationScope {
  return assertOneOfScope(value, AUTHORIZATION_SCOPES, field);
}

// A grant that recorded no scope predates the vocabulary; a grant that records one states it.
export function authorizationScopeOrLegacy(value: string | undefined, field: string): AuthorizationScope {
  return value === undefined ? PRE_SCOPE_AUTHORIZATION_SCOPE : asAuthorizationScope(value, field);
}

export function authorizationLedgerPath(controlRoot: string): string {
  return path.join(controlRoot, 'issues', 'run', 'authorization', 'grants.jsonl');
}

export function renderAuthorizationEvent(event: AuthorizationEvent): string {
  return `${JSON.stringify(event)}\n`;
}

export function appendRenderedAuthorizationEventSync(controlRoot: string, rendered: string): void {
  const ledgerPath = authorizationLedgerPath(controlRoot);
  fs.mkdirSync(path.dirname(ledgerPath), { recursive: true });
  fs.appendFileSync(ledgerPath, rendered, 'utf8');
}

export function appendAuthorizationEventSync(controlRoot: string, event: AuthorizationEvent): void {
  appendRenderedAuthorizationEventSync(controlRoot, renderAuthorizationEvent(event));
}

export type AuthorizationEventRead =
  { verdict: 'current'; event: AuthorizationEvent } | { verdict: 'unsupported-future'; protocol: string };

// A row written by a newer protocol reads as ahead-of-this-reader, never as broken: the ledger is
// append-only and a stale reader must be able to say which it met.
export function parseAuthorizationEvent(raw: string, source: string): AuthorizationEventRead {
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
    throw new AuthorizationScopeError(`Expected ${source} to be an object`);
  const record = parsed as Record<string, unknown>;
  const protocol = record.protocol;
  if (typeof protocol !== 'string') throw new AuthorizationScopeError(`Expected ${source}.protocol to be a string`);
  const version = /^authorization-grant\/v(\d+)$/.exec(protocol);
  if (version === null)
    throw new AuthorizationScopeError(`Expected ${source}.protocol to name the authorization-grant family`);
  if (Number(version[1]) > 1) return { verdict: 'unsupported-future', protocol };
  const phase = record.phase;
  return {
    verdict: 'current',
    event: {
      protocol: AUTHORIZATION_LEDGER_PROTOCOL,
      event: assertOneOfScope(asText(record.event, `${source}.event`), AUTHORIZATION_EVENTS, `${source}.event`),
      primitive: assertOneOfScope(
        asText(record.primitive, `${source}.primitive`),
        AUTHORIZATION_PRIMITIVES,
        `${source}.primitive`
      ),
      targetKey: asText(record.targetKey, `${source}.targetKey`),
      scope: asAuthorizationScope(asText(record.scope, `${source}.scope`), `${source}.scope`),
      ...(phase === undefined
        ? {}
        : { phase: assertOneOfScope(asText(phase, `${source}.phase`), ISSUE_PHASES, `${source}.phase`) }),
      recordedAt: asText(record.recordedAt, `${source}.recordedAt`),
      ...(record.note === undefined ? {} : { note: asText(record.note, `${source}.note`) })
    }
  };
}

function asText(value: unknown, field: string): string {
  if (typeof value === 'string') return value;
  throw new AuthorizationScopeError(`Expected ${field} to be a string`);
}

export interface AuthorizationGrantState {
  scope: AuthorizationScope;
  // The phase a `phase`-scoped grant was taken against. Absent for the other two scopes, which do
  // not read a phase at all.
  phase?: IssuePhase;
}

export type AuthorizationGrantVerdict = { kind: 'apply'; retain: boolean } | { kind: 'expired' } | { kind: 'inactive' };

// What a recorded grant permits right now. `once` applies and is spent; `phase` keeps applying
// while its phase holds and expires when the target moves on; `standing` keeps applying.
export function evaluateAuthorizationGrant(
  grant: AuthorizationGrantState,
  currentPhase: IssuePhase
): AuthorizationGrantVerdict {
  if (grant.scope === 'once') return { kind: 'apply', retain: false };
  if (grant.scope === 'standing') return { kind: 'apply', retain: true };
  return grant.phase === currentPhase ? { kind: 'apply', retain: true } : { kind: 'expired' };
}
