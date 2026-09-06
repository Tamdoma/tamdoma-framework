#!/usr/bin/env bun

import type { IssuesRoleSeat, IssuesRoles } from './lifecycle-model';
import { MODEL_EFFORTS } from './lifecycle-model';
import type { YamlNode } from './run-status-protocol';
import { asClosedString, asMap, asPositiveInteger, asString, assertExactKeys } from './run-status-protocol';

const ROLE_KEYS = ['consultant', 'implementer', 'judge', 'verifier', 'docs_lens', 'synthesizer', 'arbiter'] as const;

function asArray(value: YamlNode, field: string): YamlNode[] {
  if (!Array.isArray(value)) throw new Error(`Expected ${field} to be an array`);
  return value;
}

function parsePane(value: YamlNode, field: string): IssuesRoleSeat['pane'] {
  const pane = asMap(value, field);
  assertExactKeys(pane, ['agent_kind', 'create'], field);
  const create = asMap(pane.create, `${field}.create`);
  assertExactKeys(create, ['tab'], `${field}.create`);
  return {
    agent_kind: asClosedString(pane.agent_kind, `${field}.agent_kind`, ['claude', 'pi', 'codex'] as const),
    create: {
      tab: asClosedString(create.tab, `${field}.create.tab`, ['repo'] as const)
    }
  };
}

function parseRoleSeat(value: YamlNode, field: string): IssuesRoleSeat {
  const seat = asMap(value, field);
  assertExactKeys(seat, ['runtime', 'model', 'effort', 'pane', 'compaction'], field);
  return {
    runtime: asClosedString(seat.runtime, `${field}.runtime`, ['claude', 'pi', 'codex'] as const),
    model: asString(seat.model, `${field}.model`),
    effort: asClosedString(seat.effort, `${field}.effort`, MODEL_EFFORTS),
    pane: parsePane(seat.pane, `${field}.pane`),
    ...(seat.compaction === undefined
      ? {}
      : {
          compaction:
            seat.compaction === 'default'
              ? ('default' as const)
              : asPositiveInteger(seat.compaction, `${field}.compaction`)
        })
  };
}

export function parseRoles(value: YamlNode, field: string): IssuesRoles {
  const roles = asMap(value, field);
  assertExactKeys(roles, ROLE_KEYS, field);
  const parseRole = (role: (typeof ROLE_KEYS)[number]): IssuesRoleSeat[] => {
    const seats = asArray(roles[role], `${field}.${role}`);
    if (seats.length === 0) throw new Error(`Expected ${field}.${role} to contain at least one seat`);
    return seats.map((seat, index) => parseRoleSeat(seat, `${field}.${role}.${index}`));
  };
  const synthesizer = parseRole('synthesizer');
  if (synthesizer.length !== 1) throw new Error(`Expected ${field}.synthesizer to contain exactly one seat`);
  return {
    ...(roles.arbiter === undefined ? {} : { arbiter: parseRole('arbiter') }),
    synthesizer,
    consultant: parseRole('consultant'),
    implementer: parseRole('implementer'),
    judge: parseRole('judge'),
    verifier: parseRole('verifier'),
    docs_lens: parseRole('docs_lens')
  };
}
