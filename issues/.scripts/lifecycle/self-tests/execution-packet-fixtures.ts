#!/usr/bin/env bun

// The execution-packet plan builders both packet self-test files author fixtures with. They live
// apart from either suite so neither has to import the other to write a plan.

import { EXECUTION_PACKETS_HEADING } from '../execution-packet-codec';

export const PLAN_HEAD = ['## Inherited Intent Snapshot', '', 'Requested change: patch the hook entrypoints.', ''];

export interface PacketFixture {
  id: string;
  title: string;
  grade: string;
  basis: string;
  groundFirst: readonly string[];
  checklist: readonly string[];
  acceptance?: string;
  // The optional third metadata line, verbatim, so a fixture can state a legal value, an illegal one,
  // or a fourth line the contract has no place for.
  metadataTail?: readonly string[];
}

export function packet(fixture: PacketFixture): readonly string[] {
  return [
    `### Packet ${fixture.id} — ${fixture.title}`,
    '',
    `grade: ${fixture.grade}`,
    `Basis: ${fixture.basis}`,
    ...(fixture.metadataTail ?? []),
    '',
    '#### Context',
    '',
    'The three console-less entrypoints spawn without a parent console; this packet patches them.',
    '',
    '#### Ground first',
    '',
    ...fixture.groundFirst,
    '',
    '#### Checklist',
    '',
    ...fixture.checklist,
    '',
    '#### Constraints',
    '',
    '- Do not touch `skills/init-issues/payload/`, `issues/worktrees/`, or `node_modules/`.',
    '',
    '#### Acceptance',
    '',
    ...(fixture.acceptance === undefined ? [] : [fixture.acceptance, '']),
    '#### Done',
    '',
    'Tick every box, report the diff summary and acceptance output, then STOP.',
    ''
  ];
}

export function plan(packets: readonly (readonly string[])[]): string {
  return [
    ...PLAN_HEAD,
    EXECUTION_PACKETS_HEADING,
    '',
    ...packets.flatMap((lines) => [...lines]),
    '## Acceptance Criteria',
    '',
    'Every packet reports its acceptance output.',
    ''
  ].join('\n');
}

export const GROUND_FIRST = ['- `nudge/pane-host.ts` — the spawn site the flag lands on.'];
export const CHECKLIST = ['- [ ] Add the flag at `nudge/pane-host.ts:spawnPane`, matching local convention.'];
export const PRE_GRANULARITY_CHECKLIST = ['- [ ] Reshape the validation core so both callers share one set of checks.'];
export const ACCEPTANCE = '- `cd issues/.scripts && bun run lint` exits 0.';

export function packetFixture(id: string): PacketFixture {
  return {
    id,
    title: 'Patch the spawn sites',
    grade: 'contract',
    basis: 'D1',
    groundFirst: GROUND_FIRST,
    checklist: CHECKLIST,
    acceptance: ACCEPTANCE
  };
}
