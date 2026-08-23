#!/usr/bin/env bun

// The within-lane parallelism contract: which packets may share a dispatch window, and why every
// other one does not. Serial is the default, so most of this file is the fallback paths — an
// overlap, an unenumerated checklist, a declared ordering dependency, a plan the codec refuses, and
// the cap — each of which must serialize with a reason an operator can act on.

import * as fs from 'fs';
import * as path from 'path';
import type { ExecutionPacket, ExecutionPacketId, ExecutionPackets } from '../execution-packet-codec';
import { executionPacketEditPaths, parseExecutionPackets, renderExecutionPackets } from '../execution-packet-codec';
import { EXECUTION_PACKET_CONTRACT_CURRENT } from '../lifecycle-model';
import {
  PACKET_PARALLEL_CONCURRENCY_CAP,
  planPacketParallelism,
  type PacketSerialReason
} from '../packet-parallel-policy';
import { assert } from '../repository-discovery';
import { runCliCore } from '../cli/cli-core';
import { clonedFixtureRepo } from '../self-test-support';
import { assertThrowsContaining } from './fixture-repository';
import { packet, packetFixture, plan } from './execution-packet-fixtures';

const CODEC_PATHS = [
  '- [ ] Add the flag at `issues/.scripts/lifecycle/execution-packet-codec.ts`, matching convention.'
];
const STORE_PATHS = [
  '- [ ] Register the row in `issues/.scripts/lifecycle/execution-packet-store.ts` beside its peer.'
];
const MANIFEST_DIRECTORY = ['- [ ] Add the manifest entry under `skills/init-issues/payload-manifest/`.'];
const MANIFEST_FILE = ['- [ ] Update `skills/init-issues/payload-manifest/lifecycle.json` so the new module ships.'];

function parsedPlan(
  checklists: readonly (readonly string[])[],
  tails: readonly (readonly string[])[] = []
): ExecutionPackets {
  return parseExecutionPackets(
    plan(
      checklists.map((checklist, index) =>
        packet({
          ...packetFixture(`P${index + 1}`),
          checklist,
          ...(tails[index] === undefined ? {} : { metadataTail: tails[index] })
        })
      )
    ),
    'implementation/plan.md',
    EXECUTION_PACKET_CONTRACT_CURRENT
  );
}

function groupsOf(packets: ExecutionPackets): string {
  return planPacketParallelism(packets)
    .groups.map((group) => group.join('+'))
    .join(' ');
}

function serialReason(
  packets: ExecutionPackets,
  id: ExecutionPacketId
): { reason: PacketSerialReason; detail: string } {
  const entry = planPacketParallelism(packets).serial.find((candidate) => candidate.id === id);
  if (entry === undefined) throw new Error(`Expected ${id} to be serialized, got ${groupsOf(packets)}`);
  return { reason: entry.reason, detail: entry.detail };
}

// The disjointness input: the checklist's own backticked path spans and nothing else. A span that is
// not path-shaped names no authority and is not a path.
function runPathSetSelfTests(): void {
  const parsed = parsedPlan([
    [
      '- [ ] Add the `after` field in `issues/.scripts/lifecycle/execution-packet-codec.ts` and render it.',
      '- [ ] Add the same field twice: `issues/.scripts/lifecycle/execution-packet-codec.ts`.',
      '- [ ] Change `issues/.scripts/lifecycle/execution-packet-codec.ts:executionPacketEditPaths`.',
      '- [ ] Register it under `docs/`.'
    ]
  ]);
  assert(parsed.present, 'expected the path-set fixture to parse');
  const paths = executionPacketEditPaths(parsed.packets[0]);
  assert(
    paths.join('|') === 'docs|issues/.scripts/lifecycle/execution-packet-codec.ts',
    `expected a deduplicated, slash-normalized, non-path-free set, got ${paths.join('|')}`
  );
}

function runDisjointGroupSelfTests(): void {
  const disjoint = parsedPlan([CODEC_PATHS, STORE_PATHS]);
  assert(
    groupsOf(disjoint) === 'P1+P2',
    `expected one concurrent group over disjoint paths, got ${groupsOf(disjoint)}`
  );
  assert(planPacketParallelism(disjoint).serial.length === 0, 'expected no serialized packet in a disjoint pair');
  const shared = parsedPlan([CODEC_PATHS, CODEC_PATHS]);
  assert(groupsOf(shared) === 'P1 P2', `expected a shared file to serialize, got ${groupsOf(shared)}`);
  const overlap = serialReason(shared, 'P2');
  assert(
    overlap.reason === 'overlapping-paths' &&
      overlap.detail.includes('issues/.scripts/lifecycle/execution-packet-codec.ts') &&
      overlap.detail.includes('P1'),
    `expected the overlap reason to name the contested path and the packet, got ${JSON.stringify(overlap)}`
  );
  const sharedFileLocators = parsedPlan([
    ['- [ ] Edit `issues/.scripts/lifecycle/execution-packet-codec.ts:parseAfter`.'],
    ['- [ ] Edit `issues/.scripts/lifecycle/execution-packet-codec.ts:executionPacketEditPaths`.']
  ]);
  assert(
    groupsOf(sharedFileLocators) === 'P1 P2' && serialReason(sharedFileLocators, 'P2').reason === 'overlapping-paths',
    `expected two locators in one file to serialize, got ${groupsOf(sharedFileLocators)}`
  );
  // A named directory permits its descendants, so a packet holding the directory contests every file
  // inside it — the shared-manifest case the seed names.
  const manifest = parsedPlan([MANIFEST_DIRECTORY, MANIFEST_FILE]);
  assert(groupsOf(manifest) === 'P1 P2', `expected a shared manifest to serialize, got ${groupsOf(manifest)}`);
  assert(
    serialReason(manifest, 'P2').reason === 'overlapping-paths',
    'expected a directory covering a file to read as an overlap'
  );
}

function runCapAndDependencySelfTests(): void {
  const three = parsedPlan([CODEC_PATHS, STORE_PATHS, MANIFEST_FILE]);
  assert(
    groupsOf(three) === 'P1+P2 P3' && PACKET_PARALLEL_CONCURRENCY_CAP === 2,
    `expected the cap to close the group at two, got ${groupsOf(three)}`
  );
  assert(serialReason(three, 'P3').reason === 'concurrency-cap', 'expected the third disjoint packet to name the cap');
  const declared = parsedPlan([CODEC_PATHS, STORE_PATHS], [[], ['after: P1']]);
  assert(groupsOf(declared) === 'P1 P2', `expected a declared dependency to serialize, got ${groupsOf(declared)}`);
  const dependency = serialReason(declared, 'P2');
  assert(
    dependency.reason === 'declared-dependency' && dependency.detail.includes('P1'),
    `expected the dependency reason to name P1, got ${JSON.stringify(dependency)}`
  );
}

// Missing enumeration serializes and never refuses: a plan the serial lane can still execute must
// not be made unexecutable by the verb that only decides whether to run two children instead of one.
function runUnenumeratedSelfTests(): void {
  const parsed = parsedPlan([CODEC_PATHS, STORE_PATHS]);
  assert(parsed.present, 'expected the unenumerated fixture base to parse');
  const stripped: ExecutionPacket = {
    ...parsed.packets[1],
    sections: parsed.packets[1].sections.map((section) =>
      section.name === 'Checklist' ? { ...section, body: '- [ ] Reshape the shared validation core.' } : section
    )
  };
  const packets: ExecutionPackets = { present: true, packets: [parsed.packets[0], stripped] };
  assert(groupsOf(packets) === 'P1 P2', `expected an unenumerated packet to serialize, got ${groupsOf(packets)}`);
  assert(serialReason(packets, 'P2').reason === 'unenumerated', 'expected the unenumerated reason');
}

// The ordering declaration is backward-readable in both directions: absent means none and renders as
// nothing, present round-trips byte-identically, and a forward reference is a refusal that names it.
function runAfterCodecSelfTests(): void {
  const declared = parsedPlan([CODEC_PATHS, STORE_PATHS], [[], ['acceptance: machine-covered', 'after: P1']]);
  assert(
    declared.present && declared.packets[1].after.join(',') === 'P1' && declared.packets[0].after.length === 0,
    'expected the declaration parsed on P2 and absent on P1'
  );
  const rendered = renderExecutionPackets(declared);
  assert(rendered.includes('after: P1'), 'expected the render to carry the declaration');
  assert(
    renderExecutionPackets(
      parseExecutionPackets(rendered, 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT)
    ) === rendered,
    'expected the declared render to be a fixed point'
  );
  const undeclared = parsedPlan([CODEC_PATHS]);
  assert(!renderExecutionPackets(undeclared).includes('after:'), 'expected an undeclared packet to render no line');
  assertThrowsContaining(
    () => parsedPlan([CODEC_PATHS, STORE_PATHS], [[], ['after: P3']]),
    ['P2', 'earlier packets', 'P3']
  );
  assertThrowsContaining(() => parsedPlan([CODEC_PATHS], [['after: one']]), ['P1', 'after line', 'after: P<n>']);
}

function cliPlan(root: string, markdown: string): Record<string, unknown> {
  const planPath = path.join(root, 'issues', 'open', 'sample', 'implementation', 'plan.md');
  fs.mkdirSync(path.dirname(planPath), { recursive: true });
  fs.writeFileSync(planPath, markdown, 'utf8');
  const logs: string[] = [];
  const exitCode = runCliCore(['packet-parallel-plan', 'issue', 'sample'], root, (message) => logs.push(message));
  assert(exitCode === 0 && logs.length === 1, `expected one plan line at exit 0, got ${exitCode}/${logs.length}`);
  return JSON.parse(logs[0]) as Record<string, unknown>;
}

// The verb, including the pre-rules plan the codec refuses: it reports the refusal as the serial
// fallback rather than exiting nonzero, because the lane can still run that plan one child at a time.
function runParallelPlanCliSelfTests(): void {
  const { root } = clonedFixtureRepo();
  try {
    const legacyPathBearing = cliPlan(root, plan([packet({ ...packetFixture('P1'), checklist: CODEC_PATHS })]));
    assert(
      legacyPathBearing.serialFallback === undefined && JSON.stringify(legacyPathBearing.groups) === '[["P1"]]',
      `expected a path-bearing legacy packet to keep its real plan, got ${JSON.stringify(legacyPathBearing)}`
    );
    const preRules = cliPlan(
      root,
      plan([packet({ ...packetFixture('P1'), checklist: ['- [ ] Reshape the shared validation core.'] })])
    );
    assert(
      preRules.serialFallback === undefined && JSON.stringify(preRules.serial).includes('unenumerated'),
      `expected a pre-rules plan to serialize as unenumerated, got ${JSON.stringify(preRules)}`
    );
    const statePath = path.join(root, 'issues', 'open', 'sample', 'state.yaml');
    fs.appendFileSync(statePath, `packet_contract: ${EXECUTION_PACKET_CONTRACT_CURRENT}\n`, 'utf8');
    const refused = cliPlan(
      root,
      plan([packet({ ...packetFixture('P1'), checklist: ['- [ ] Reshape the shared validation core.'] })])
    );
    assert(
      typeof refused.serialFallback === 'string' &&
        refused.serialFallback.includes('concrete path in backticks') &&
        JSON.stringify(refused.groups) === '[]',
      `expected a stamped plan to surface the codec refusal as serial fallback, got ${JSON.stringify(refused)}`
    );
    const eligible = cliPlan(
      root,
      plan([
        packet({ ...packetFixture('P1'), checklist: CODEC_PATHS }),
        packet({ ...packetFixture('P2'), checklist: STORE_PATHS })
      ])
    );
    assert(
      JSON.stringify(eligible.groups) === JSON.stringify([['P1', 'P2']]) && eligible.serialFallback === undefined,
      `expected the verb to report one concurrent group, got ${JSON.stringify(eligible)}`
    );
    assert(
      eligible.targetKey === 'issue:sample' && typeof eligible.planRepoPath === 'string',
      `expected the verb to name its target and plan, got ${JSON.stringify(eligible)}`
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export function runPacketParallelSelfTests(): void {
  runPathSetSelfTests();
  runDisjointGroupSelfTests();
  runCapAndDependencySelfTests();
  runUnenumeratedSelfTests();
  runAfterCodecSelfTests();
  runParallelPlanCliSelfTests();
}
