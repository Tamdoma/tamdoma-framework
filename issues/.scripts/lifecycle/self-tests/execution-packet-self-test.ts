#!/usr/bin/env bun

import {
  EXECUTION_PACKETS_HEADING,
  EXECUTION_PACKET_ACCEPTANCE_COVERAGE,
  EXECUTION_PACKET_MAX_CHECKLIST_LINES,
  executionPacketWarnings,
  parseExecutionPackets,
  renderExecutionPackets
} from '../execution-packet-codec';
import { EXECUTION_PACKET_CONTRACT_CURRENT, EXECUTION_PACKET_CONTRACT_GENERATIONS } from '../lifecycle-model';
import * as fs from 'fs';
import * as path from 'path';
import { measurePhasePlan } from '../artifact-budget';
import { assert } from '../repository-discovery';
import { runCliCore } from '../cli/cli-core';
import { clonedFixtureRepo } from '../self-test-support';
import { assertThrowsContaining } from './fixture-repository';
import {
  ACCEPTANCE,
  CHECKLIST,
  GROUND_FIRST,
  PLAN_HEAD,
  PRE_GRANULARITY_CHECKLIST,
  packet,
  packetFixture,
  plan
} from './execution-packet-fixtures';
import { runPacketParallelSelfTests } from './packet-parallel-self-test';

const CONTRACT_PACKET = packet({
  id: 'P1',
  title: 'Patch the spawn sites',
  grade: 'contract',
  basis: 'D1',
  groundFirst: GROUND_FIRST,
  checklist: CHECKLIST,
  acceptance: ACCEPTANCE
});

const CODE_PACKET = packet({
  id: 'P2',
  title: 'Extend the run-status protocol',
  grade: 'code — run-status protocol edits are boundary-critical',
  basis: 'D2, D3',
  groundFirst: GROUND_FIRST,
  checklist: [...CHECKLIST, '- [ ] Extend `nudge/protocol.ts` with the new word.'],
  acceptance: ACCEPTANCE
});

const THIRD_PACKET = packet({
  id: 'P3',
  title: 'Register the manifest row',
  grade: 'contract',
  basis: 'D4',
  groundFirst: GROUND_FIRST,
  checklist: CHECKLIST,
  acceptance: ACCEPTANCE
});

export function runExecutionPacketSelfTests(): void {
  runLegacyPlanSelfTests();
  runValidPacketSelfTests();
  runMetadataValidationSelfTests();
  runStructureValidationSelfTests();
  runAcceptanceCoverageSelfTests();
  runAcceptanceCoverageRefusalSelfTests();
  runContractGenerationSelfTests();
  runGranularityAcceptanceSelfTests();
  runGranularityRefusalSelfTests();
  runSizeWarningSelfTests();
  runPacketReportSelfTests();
  runPacketParallelSelfTests();
}

function runContractGenerationSelfTests(): void {
  const label = 'implementation/plan.md';
  const preGranularity = plan([packet({ ...packetFixture('P1'), checklist: PRE_GRANULARITY_CHECKLIST })]);
  const legacy = parseExecutionPackets(preGranularity, label, EXECUTION_PACKET_CONTRACT_GENERATIONS[0]);
  assert(
    legacy.present && legacy.packets[0].granularityRelaxed,
    'expected the pre-granularity contract to skip only the granularity lint'
  );
  assertThrowsContaining(
    () => parseExecutionPackets(preGranularity, label, EXECUTION_PACKET_CONTRACT_CURRENT),
    ['P1', 'Reshape the validation core', 'concrete path in backticks']
  );

  const malformed = plan([packet({ ...packetFixture('P1'), acceptance: undefined })]);
  EXECUTION_PACKET_CONTRACT_GENERATIONS.forEach((generation) =>
    assertThrowsContaining(() => parseExecutionPackets(malformed, label, generation), ['P1', 'Acceptance'])
  );

  const valid = plan([CONTRACT_PACKET]);
  const validLegacy = parseExecutionPackets(valid, label, EXECUTION_PACKET_CONTRACT_GENERATIONS[0]);
  const validCurrent = parseExecutionPackets(valid, label, EXECUTION_PACKET_CONTRACT_CURRENT);
  assert(
    [validLegacy, validCurrent].every((packetSet) => packetSet.present) &&
      !validLegacy.packets[0].granularityRelaxed &&
      !validCurrent.packets[0].granularityRelaxed &&
      renderExecutionPackets(validLegacy) === renderExecutionPackets(validCurrent),
    'expected a path-bearing packet unrelaxed under both generations and generation absent from rendered plan text'
  );
}

// The lane's entry read, end to end: a plan on disk, the `packets` verb, and the byte count the
// child ledger records against each packet.
function runPacketReportSelfTests(): void {
  const { root } = clonedFixtureRepo();
  try {
    const statePath = path.join(root, 'issues', 'open', 'sample', 'state.yaml');
    const unstampedState = fs.readFileSync(statePath, 'utf8');
    runCurrentPacketReportSelfTest(root, unstampedState);
    runRelaxedPacketReportSelfTest(root, unstampedState);
    runPlanlessPacketReportSelfTest(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function runCurrentPacketReportSelfTest(root: string, unstampedState: string): void {
  const logs: string[] = [];
  const planPath = path.join(root, 'issues', 'open', 'sample', 'implementation', 'plan.md');
  const statePath = path.join(root, 'issues', 'open', 'sample', 'state.yaml');
  fs.writeFileSync(statePath, `${unstampedState}packet_contract: ${EXECUTION_PACKET_CONTRACT_CURRENT}\n`, 'utf8');
  fs.mkdirSync(path.dirname(planPath), { recursive: true });
  const machineCovered = packet({
    ...packetFixture('P3'),
    title: 'Register the manifest row',
    metadataTail: ['acceptance: machine-covered']
  });
  fs.writeFileSync(planPath, plan([CONTRACT_PACKET, CODE_PACKET, machineCovered]), 'utf8');
  assert(
    runCliCore(['packets', 'issue', 'sample'], root, (message) => logs.push(message)) === 0,
    'expected the packets verb to report'
  );
  assertCurrentPacketReport(logs[0]);
}

function assertCurrentPacketReport(raw: string): void {
  const report = JSON.parse(raw) as {
    present: boolean;
    planRepoPath: string;
    contractGeneration: string;
    packets: readonly {
      id: string;
      grade: string;
      acceptanceCoverage: string;
      task: string;
      taskBytes: number;
      granularityRelaxed: boolean;
    }[];
    warnings: readonly string[];
  };
  assert(
    report.present &&
      report.packets.length === 3 &&
      report.planRepoPath === 'issues/open/sample/implementation/plan.md' &&
      report.contractGeneration === EXECUTION_PACKET_CONTRACT_CURRENT,
    `expected three packets from the plan on disk, got ${raw}`
  );
  assert(report.packets[1].grade === 'code', 'expected the reported grade to come from the codec');
  assert(
    report.packets[0].acceptanceCoverage === 'llm-reviewed' &&
      report.packets[2].acceptanceCoverage === 'machine-covered',
    'expected each packet to report its acceptance coverage'
  );
  assert(
    !report.packets[2].task.includes('acceptance: machine-covered'),
    'expected the marker to stay a supervisor routing fact rather than child task text'
  );
  assertCurrentPacketTask(report.packets[0], report.warnings);
  assertFenceExemptionLines(report.packets);
}

// The accepted prior-packet fence exemption: packet Pk's task text names the union of every earlier
// packet's edit-authorized paths as repairable when a required gate demands it, so a gate red on
// prior-packet paths is repaired in place rather than churning through a plan amendment.
function assertFenceExemptionLines(packets: readonly { id: string; task: string }[]): void {
  assert(
    !packets[0].task.includes('Fence-exempt prior-packet paths (gate-mandated repair only):'),
    'expected the first packet to carry no fence-exemption line'
  );
  assert(
    packets[1].task.includes('Fence-exempt prior-packet paths (gate-mandated repair only): `nudge/pane-host.ts`'),
    'expected the second packet to list the first packet edit paths as fence-exempt'
  );
  assert(
    packets[2].task.includes(
      'Fence-exempt prior-packet paths (gate-mandated repair only): `nudge/pane-host.ts`, `nudge/protocol.ts`'
    ),
    'expected the third packet to list the sorted union of prior-packet edit paths as fence-exempt'
  );
  assert(
    packets.every((entry) => entry.task.includes('reverting or removing accepted work remains forbidden')),
    'expected every task header to bound the exemption to gate-mandated repair'
  );
}

function assertCurrentPacketTask(
  packetReport: { task: string; taskBytes: number; granularityRelaxed: boolean },
  warnings: readonly string[]
): void {
  const task = packetReport.task;
  assert(
    task.includes(
      'Edit, create, or delete only canonical paths that the packet Checklist explicitly instructs you to modify.'
    ) &&
      task.includes(
        'Ground first and Acceptance paths are read/execute context, not edit authority; Constraints only narrow or forbid.'
      ) &&
      task.includes(
        '`issues/config.yaml` and `docs/` are legal only when the Checklist explicitly requires modifying them;'
      ),
    'expected the emitted task header to make Checklist-only edit authority explicit'
  );
  assert(
    packetReport.taskBytes === Buffer.byteLength(task, 'utf8'),
    'expected taskBytes to equal the emitted task UTF-8 byte length'
  );
  assert(
    packetReport.taskBytes > 0 && warnings.length === 0 && !packetReport.granularityRelaxed,
    'expected sized current-contract packets and no warnings'
  );
}

function runRelaxedPacketReportSelfTest(root: string, unstampedState: string): void {
  const planPath = path.join(root, 'issues', 'open', 'sample', 'implementation', 'plan.md');
  const statePath = path.join(root, 'issues', 'open', 'sample', 'state.yaml');
  fs.writeFileSync(statePath, unstampedState, 'utf8');
  fs.writeFileSync(planPath, plan([packet({ ...packetFixture('P1'), checklist: PRE_GRANULARITY_CHECKLIST })]), 'utf8');
  const relaxedLogs: string[] = [];
  assert(
    runCliCore(['packets', 'issue', 'sample'], root, (message) => relaxedLogs.push(message)) === 0,
    'expected an unstamped pre-granularity packet to report'
  );
  const relaxedReport = JSON.parse(relaxedLogs[0]) as {
    contractGeneration: string;
    packets: readonly { granularityRelaxed: boolean }[];
  };
  assert(
    relaxedReport.contractGeneration === EXECUTION_PACKET_CONTRACT_GENERATIONS[0] &&
      relaxedReport.packets.length === 1 &&
      relaxedReport.packets[0].granularityRelaxed,
    `expected the unstamped packet to report a relaxed v1 parse, got ${relaxedLogs[0]}`
  );
  fs.writeFileSync(statePath, `${unstampedState}packet_contract: ${EXECUTION_PACKET_CONTRACT_CURRENT}\n`, 'utf8');
  assertThrowsContaining(() => runCliCore(['packets', 'issue', 'sample'], root), ['P1', 'concrete path in backticks']);
  const malformed = plan([packet({ ...packetFixture('P1'), acceptance: undefined })]);
  fs.writeFileSync(planPath, malformed, 'utf8');
  assertThrowsContaining(() => runCliCore(['packets', 'issue', 'sample'], root), ['P1', 'Acceptance']);
  fs.writeFileSync(statePath, unstampedState, 'utf8');
  assertThrowsContaining(() => runCliCore(['packets', 'issue', 'sample'], root), ['P1', 'Acceptance']);
}

function runPlanlessPacketReportSelfTest(root: string): void {
  const logs: string[] = [];
  const planPath = path.join(root, 'issues', 'open', 'sample', 'implementation', 'plan.md');
  fs.rmSync(planPath);
  assert(
    runCliCore(['packets', 'issue', 'sample'], root, (message) => logs.push(message)) === 0,
    'expected a plan-less target to report'
  );
  assert(logs[0].includes('"present":false') && logs[0].includes('"planRepoPath":null'), `unexpected ${logs[0]}`);
}

// A legacy `## Execution Checklist` plan, and an `agreement.md` that has neither section, are typed
// absent results rather than throws: the packet format landed after plans already existed.
function runLegacyPlanSelfTests(): void {
  const legacy = [...PLAN_HEAD, '## Execution Checklist', '', '1. Patch the entrypoints.', ''].join('\n');
  const parsed = parseExecutionPackets(legacy, 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT);
  assert(!parsed.present && parsed.packets.length === 0, 'expected a legacy checklist plan to parse as absent');
  assert(renderExecutionPackets(parsed) === '', 'expected an absent packet set to render nothing');
  assert(
    !parseExecutionPackets(
      '# Agreement\n\nNothing here.\n',
      'implementation/agreement.md',
      EXECUTION_PACKET_CONTRACT_CURRENT
    ).present,
    'expected a legacy agreement to parse as absent'
  );
}

function runValidPacketSelfTests(): void {
  const markdown = plan([CONTRACT_PACKET, CODE_PACKET, THIRD_PACKET]);
  const parsed = parseExecutionPackets(markdown, 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT);
  assert(parsed.present && parsed.packets.length === 3, 'expected all three packets parsed');
  assert(parsed.packets[0].grade === 'contract', 'expected the default grade parsed');
  assert(
    parsed.packets[1].grade === 'code' &&
      parsed.packets[1].gradeReason === 'run-status protocol edits are boundary-critical',
    'expected the code grade to carry its one-line reason'
  );
  assert(parsed.packets[1].basis.join(', ') === 'D2, D3', 'expected multi-decision basis ids');
  assert(
    parsed.packets[0].sections.map((section) => section.name).join('|') ===
      'Context|Ground first|Checklist|Constraints|Acceptance|Done',
    'expected the standard section order'
  );
  assert(executionPacketWarnings(parsed).length === 0, 'expected no size warning on right-sized packets');
  // Byte-stable round trip: the render is the canonical form, so a plan rewrite touching one packet
  // leaves every other one unchanged on disk.
  const rendered = renderExecutionPackets(parsed);
  assert(
    renderExecutionPackets(
      parseExecutionPackets(rendered, 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT)
    ) === rendered,
    'expected the render to be a fixed point'
  );
  // The packets are the execution contract, so the plan's narrative cap does not govern them.
  const measured = measurePhasePlan('implementation/plan.md', markdown);
  assert(measured.exemptLines > 0, 'expected the packet section exempt from the phase-plan narrative cap');
}

function runMetadataValidationSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), acceptance: undefined })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['implementation/plan.md', 'P1', 'Acceptance']
  );
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), grade: 'code' })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'one-line reason']
  );
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), grade: 'contract — because I said so' })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'no reason']
  );
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), grade: 'sketch' })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'contract, code']
  );
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), basis: 'the decisions' })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'Basis: D<n>']
  );
}

function runStructureValidationSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([CONTRACT_PACKET, THIRD_PACKET]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['expected P2', 'got P3']
  );
  assertThrowsContaining(
    () => parseExecutionPackets(plan([]), 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT),
    [EXECUTION_PACKETS_HEADING, 'at least one']
  );
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        [...PLAN_HEAD, EXECUTION_PACKETS_HEADING, '', '### Notes', '', 'Loose prose.', ''].join('\n'),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['### Packet P<n>', '### Notes']
  );
  const misplacedMetadata = CONTRACT_PACKET.flatMap((line) => {
    if (line === 'grade: contract' || line === 'Basis: D1') return [];
    return line === '#### Context' ? [line, '', 'grade: contract', 'Basis: D1'] : [line];
  });
  assertThrowsContaining(
    () => parseExecutionPackets(plan([misplacedMetadata]), 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT),
    ['P1', 'grade line', 'Basis line', 'directly below']
  );
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), groundFirst: [] })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'Ground first']
  );
}

// The machine-covered marker: who decides done-and-correct for a packet, declared once by the pass
// that authored the acceptance tests. Absence is the pre-marker packet shape and keeps the LLM path.
function runAcceptanceCoverageSelfTests(): void {
  const declared = parseExecutionPackets(
    plan([packet({ ...packetFixture('P1'), metadataTail: ['acceptance: machine-covered'] })]),
    'implementation/plan.md',
    EXECUTION_PACKET_CONTRACT_CURRENT
  );
  assert(
    declared.present && declared.packets[0].acceptanceCoverage === 'machine-covered',
    'expected the declared acceptance coverage parsed'
  );
  const rendered = renderExecutionPackets(declared);
  assert(rendered.includes('acceptance: machine-covered'), 'expected the render to carry the declared marker');
  assert(
    renderExecutionPackets(
      parseExecutionPackets(rendered, 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT)
    ) === rendered,
    'expected the marked render to be a fixed point'
  );
  // Backward-readable: a packet authored before the marker existed parses, defaults to the LLM path,
  // and renders byte-identically to its pre-marker form.
  const preMarker = parseExecutionPackets(
    plan([CONTRACT_PACKET]),
    'implementation/plan.md',
    EXECUTION_PACKET_CONTRACT_CURRENT
  );
  assert(
    preMarker.present && preMarker.packets[0].acceptanceCoverage === 'llm-reviewed',
    'expected an absent acceptance line to read as llm-reviewed'
  );
  assert(
    !renderExecutionPackets(preMarker).includes('acceptance:'),
    'expected a pre-marker packet to render without the marker line'
  );
  assert(
    EXECUTION_PACKET_ACCEPTANCE_COVERAGE.join(' | ') === 'machine-covered | llm-reviewed',
    'expected the two coverage values the QA split reads'
  );
}

function runAcceptanceCoverageRefusalSelfTests(): void {
  // Refusals name the line to rewrite rather than reading as a malformed plan.
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), metadataTail: ['acceptance: partially'] })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'third metadata line', 'machine-covered | llm-reviewed', 'acceptance: partially']
  );
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([packet({ ...packetFixture('P1'), metadataTail: ['acceptance: machine-covered', 'owner: slot b'] })]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'grade line', 'Basis line', 'optionally followed by one acceptance line']
  );
}

// `authoring-reference.md` `## Execution Packet Granularity`: the two rules a machine can read.
// Both refuse by naming the item, because both defects are only repairable by the packet's author.
function runGranularityAcceptanceSelfTests(): void {
  const enumerated = parseExecutionPackets(
    plan([
      packet({
        ...packetFixture('P1'),
        checklist: [
          '- [ ] Add the flag at `nudge/pane-host.ts:spawnPane`, matching local convention.',
          '- [ ] Register the new row in `docs/reference-index.md`.',
          '- [x] Re-run `issues/.scripts/quality.ts` and record the exit code.'
        ]
      })
    ]),
    'implementation/plan.md',
    EXECUTION_PACKET_CONTRACT_CURRENT
  );
  assert(enumerated.present && enumerated.packets.length === 1, 'expected an enumerated checklist to parse');
  const inventoryPath = parseExecutionPackets(
    plan([
      packet({
        ...packetFixture('P1'),
        checklist: ['- [ ] Update `nudge/importer-inventory.ts` to export the shared registry.']
      })
    ]),
    'implementation/plan.md',
    EXECUTION_PACKET_CONTRACT_CURRENT
  );
  assert(inventoryPath.present, 'expected derivation words inside a path not to trigger the compound-item lint');
}

function runGranularityRefusalSelfTests(): void {
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([
          packet({
            ...packetFixture('P1'),
            checklist: ['Checklist prose without an enumerated item.']
          })
        ]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    ['P1', 'Checklist', 'at least one checklist item', 'concrete path in backticks']
  );
  assertGranularityItemRefusal(
    '- [ ] Convert every direct importer capability by capability, matching local convention.',
    ['P1', 'Convert every direct importer', 'concrete path in backticks', 'edit authority']
  );
  assertGranularityItemRefusal(
    '- [ ] Derive the importer list live under `nudge/` and convert it capability by capability.',
    ['P1', 'Derive the importer list live', 'split its derivation', 'preliminary authoring step']
  );
  // A packet written before these rules existed refuses with its offending item named, which is a
  // repair instruction; it never reads as a malformed plan.
  assertGranularityItemRefusal('- [ ] Reshape the validation core so both callers share one set of checks.', [
    'implementation/plan.md',
    'P1',
    'concrete path in backticks'
  ]);
}

function assertGranularityItemRefusal(item: string, messages: readonly string[]): void {
  assertThrowsContaining(
    () =>
      parseExecutionPackets(
        plan([
          packet({
            ...packetFixture('P1'),
            checklist: [item]
          })
        ]),
        'implementation/plan.md',
        EXECUTION_PACKET_CONTRACT_CURRENT
      ),
    messages
  );
}

// Size caps warn and never block: a mis-cut packet is still the judge's to re-cut, and refusing the
// parse would hide every other packet in the plan.
function runSizeWarningSelfTests(): void {
  const oversized = packet({
    ...packetFixture('P1'),
    checklist: [...Array(45).keys()].map((index) => `- [ ] Patch \`nudge/step-${index + 1}.ts\` at its spawn call.`),
    groundFirst: [...Array(9).keys()].map((index) => `- \`file-${index + 1}.ts\` — why it matters.`)
  });
  const parsed = parseExecutionPackets(plan([oversized]), 'implementation/plan.md', EXECUTION_PACKET_CONTRACT_CURRENT);
  assert(parsed.present && parsed.packets.length === 1, 'expected an oversized packet to parse rather than refuse');
  const warnings = executionPacketWarnings(parsed);
  assert(warnings.length === 2, `expected one warning per breached cap, got ${warnings.join('; ')}`);
  assert(
    warnings[0].includes('45') && warnings[0].includes(String(EXECUTION_PACKET_MAX_CHECKLIST_LINES)),
    `expected the checklist warning to name both counts, got ${warnings[0]}`
  );
  assert(warnings[1].includes('9 files'), `expected the ground-first warning to name the count, got ${warnings[1]}`);
}
