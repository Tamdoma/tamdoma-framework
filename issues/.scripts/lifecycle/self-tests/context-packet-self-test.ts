#!/usr/bin/env bun

import * as fs from 'fs';
import * as path from 'path';
import { runCliCore } from '../cli/cli-core';
import { clonedFixtureRepo, fixtureConfigYaml, writeFixtureFile } from '../self-test-support';
import { extractSlotSections, renderBoundedContextPacket, renderContextPacket } from '../context-packet-codec';
import type { ContextPacketStepKey } from '../context-packet-model';
import {
  CONTEXT_PACKET_MAX_BYTES,
  CONTEXT_PACKET_PROTOCOL,
  CONTEXT_PACKET_STEP_KEYS,
  ContextPacketSizeError
} from '../context-packet-model';
import { CONTEXT_PACKET_READ_RULES } from '../context-packet-policy';
import { CONTEXT_PACKET_STEPS } from '../context-packet-steps';
import { buildContextPacket, buildQaPacketForTarget } from '../context-packet-repository';
import { asContextPacketStepKey } from '../context-packet-routing';
import { runBlockRecoveryPacketSelfTests } from './block-recovery-packet-self-test';
import { clearGroundingManifests, recordGroundingManifest } from '../grounding-manifest';
import { QA_PACKET_PROTOCOL, renderQaPacket } from '../qa-packet';
import { EXECUTION_POLICIES, renderExecutionPolicyScopeNote } from '../execution-policy';
import {
  ALIGNMENT_FIXTURE,
  runContestedRowSelfTests,
  runRiskClaimsPacketSelfTests,
  runSynthesisPacketSelfTests
} from './aligned-packet-self-test';
import { runCheckReviewShapeSelfTests, runClassifyTrimSelfTests } from './check-packet-shape-self-test';

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function throws(operation: () => void, message: string): void {
  try {
    operation();
  } catch {
    return;
  }
  throw new Error(message);
}

const SLOT_FILE = [
  '# Position',
  'position body',
  '',
  '### C1 — the claim the table cites',
  'CLAIM-EVIDENCE',
  '',
  '### C2 — a claim no contested row cites',
  'UNCITED-CLAIM',
  '',
  '# Recommended Direction',
  'direction body',
  '',
  '# Risks',
  'risk body',
  '',
  '# Simpler Alternative',
  'alternative body',
  '',
  '# Checklist',
  '- one',
  '',
  '## Decision Table',
  '',
  '| Fork | Decision | Choice | Why | Risk | Claims |',
  '| --- | --- | --- | --- | --- | --- |',
  '| F1 | Which | This | Because | X breaks | C1 |',
  '| F2 | Which other | That | Therefore | Y breaks | C2 |',
  '',
  '## Outside Frame',
  'unframed body',
  '',
  '## Rebuttal Addendum',
  'REBUTTAL-SECRET',
  '',
  '## Fidelity Audit',
  'audit body',
  '',
  '## Addendum Log',
  'log body',
  ''
].join('\n');

const PLANNING_PLAN = [
  '# Sample planning brief',
  '',
  '## Grounding Anchors',
  '',
  '- `issues/config.yaml` - configured lifecycle roots',
  '- `docs/absent-surface.md` - a surface that no longer exists',
  '- `issues/open/sample/` - a directory surface anchored whole',
  '',
  '## Decision',
  '',
  'D1 do the thing.',
  ''
].join('\n');

const ARTIFACT_ROOT = 'issues/open/sample';

const INDEX_PATH = 'docs/reference-index.md';

// The fixture config points `grounding.index` elsewhere and registers no scopes, so slicing needs a
// config that names both. Every other key is the fixture's own.
const SCOPED_CONFIG = fixtureConfigYaml
  .replace(
    '  index: .claude/docs/reference-index.md',
    `  index: ${INDEX_PATH}\n  indexed_scopes:\n    - docs/\n    - issues/.scripts/`
  )
  .replace(/\r?\n$/, '\n');

const INDEX_FIXTURE = [
  '# Repository Reference Index',
  '',
  '## repository root',
  '',
  '| Path                 | Responsibility | Consult when |',
  '| -------------------- | -------------- | ------------ |',
  '| `issues/config.yaml` | Config.        | Resolving.   |',
  '',
  '## docs/',
  '',
  '| Path                   | Responsibility | Consult when |',
  '| ---------------------- | -------------- | ------------ |',
  '| `docs/architecture.md` | Vocabulary.    | Naming.      |',
  '',
  '## issues/.scripts/',
  '',
  '| Path                           | Responsibility | Consult when |',
  '| ------------------------------ | -------------- | ------------ |',
  '| `issues/.scripts/lifecycle.ts` | Lifecycle CLI. | SCRIPT-ROW.  |',
  ''
].join('\n');

function seedIssueFixture(root: string): void {
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/plan.md`, PLANNING_PLAN);
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/alignment.yaml`, ALIGNMENT_FIXTURE);
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/a.md`, SLOT_FILE);
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/b.md`, SLOT_FILE);
  writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/plan.md`, '# Sample implementation brief\n');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/a.md`, SLOT_FILE);
  writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/b.md`, SLOT_FILE);
  writeFixtureFile(
    root,
    `${ARTIFACT_ROOT}/run-status.yaml`,
    'protocol: completion-records/v2\nnext_step: implementation.execute\nrecords:\n  planning.position.a: complete\n  planning.position.b: complete\n'
  );
}

function packetFor(root: string, stepKey: ContextPacketStepKey): string {
  return renderContextPacket(
    buildContextPacket({ execRoot: root, locator: { target: 'issue', slug: 'sample' }, stepKey })
  );
}

// Every semantic key the execution-policy table carries must state what its pass may read, and
// every packet step key must resolve to a key that table knows.
function runPolicyCoverageSelfTests(): void {
  const policyKeys = Object.keys(EXECUTION_POLICIES).sort();
  assert(
    JSON.stringify(Object.keys(CONTEXT_PACKET_READ_RULES).sort()) === JSON.stringify(policyKeys),
    'expected one read rule per configured semantic key'
  );
  for (const stepKey of CONTEXT_PACKET_STEP_KEYS) {
    const step = CONTEXT_PACKET_STEPS[stepKey];
    assert(
      step.semanticKey in EXECUTION_POLICIES,
      `expected ${stepKey} to resolve to a configured semantic key, observed ${step.semanticKey}`
    );
    assert(step.expectedPostconditions.length > 0, `expected ${stepKey} to state its postconditions`);
  }
  for (const stepKey of ['unified.synthesize', 'planning.synthesize', 'implementation.synthesize'] as const) {
    assert(
      CONTEXT_PACKET_STEPS[stepKey].expectedPostconditions.some((postcondition) =>
        postcondition.includes('`## Execution Packets`')
      ),
      `expected ${stepKey} to require the packet execution contract`
    );
  }
  assert(
    CONTEXT_PACKET_READ_RULES.planning_position.peerSlotSections.length === 0 &&
      CONTEXT_PACKET_READ_RULES.implementation_position.peerSlotSections.length === 0,
    'expected an independent position to be denied every peer section'
  );
  for (const key of ['unified_synthesize', 'planning_synthesize', 'implementation_synthesize'] as const) {
    const rule = CONTEXT_PACKET_READ_RULES[key];
    assert(
      rule.mergedDecisions &&
        rule.ownSlotSections.includes('# Position') &&
        rule.ownSlotSections.includes('## Addendum Log') &&
        rule.peerSlotSections.includes('# Position') &&
        rule.peerSlotSections.includes('## Addendum Log'),
      `expected ${key} to read both whole positions and the merged decisions`
    );
  }
  for (const key of ['planning_rebuttal_round1', 'implementation_rebuttal_round1'] as const) {
    assert(
      !(CONTEXT_PACKET_READ_RULES[key].peerSlotSections as readonly string[]).includes('## Rebuttal Addendum'),
      `expected ${key} to be denied the peer's rebuttal addendum`
    );
  }
  assert(
    CONTEXT_PACKET_READ_RULES.fidelity_audit.peerSlotSections.length === 0,
    "expected the fidelity audit to be denied the peer's implementation position"
  );
  throws(() => asContextPacketStepKey('block.resolve', 'step-key'), 'expected an unroutable step key to be refused');
}

function runSectionExtractionSelfTests(): void {
  const sections = extractSlotSections(SLOT_FILE, ['# Position', '# Checklist']);
  assert(
    JSON.stringify(sections) ===
      JSON.stringify([
        {
          heading: '# Position',
          body: [
            'position body',
            '',
            '### C1 — the claim the table cites',
            'CLAIM-EVIDENCE',
            '',
            '### C2 — a claim no contested row cites',
            'UNCITED-CLAIM'
          ].join('\n')
        },
        { heading: '# Checklist', body: '- one' }
      ]),
    `unexpected extracted sections ${JSON.stringify(sections)}`
  );
  assert(extractSlotSections(SLOT_FILE, []).length === 0, 'expected an empty permission list to extract nothing');
}

function runDeterminismSelfTests(root: string): void {
  const first = packetFor(root, 'planning.rebuttal.round1.a');
  const second = packetFor(root, 'planning.rebuttal.round1.a');
  assert(first === second, 'expected an unchanged repository to render a byte-identical packet');
  assert(
    first.startsWith(`=== ${CONTEXT_PACKET_PROTOCOL} ===\n\naction `),
    `unexpected packet prefix ${first.slice(0, 80)}`
  );
  const positionPrefix = packetFor(root, 'planning.position.a').split('\n\ntarget ')[0];
  assert(
    positionPrefix === packetFor(root, 'planning.position.a').split('\n\ntarget ')[0],
    'expected the front-loaded prefix to be a pure function of the step key'
  );
}

function runReadRestrictionSelfTests(root: string): void {
  const position = packetFor(root, 'planning.position.a');
  assert(!position.includes('planning/b.md'), 'expected a position packet to carry no peer artifact');
  const rebuttal = packetFor(root, 'planning.rebuttal.round1.a');
  assert(rebuttal.includes('planning/b.md'), "expected round 1 to carry the peer's independent position");
  const peerBlock = rebuttal.slice(rebuttal.indexOf('--- artifact peer-slot'));
  // W2 scopes the round to the peer's table: neither the peer's prose nor its addendum is input.
  assert(
    peerBlock.includes('## Decision Table') &&
      !peerBlock.includes('position body') &&
      !peerBlock.includes('REBUTTAL-SECRET'),
    'expected round 1 to carry the peer decision table alone'
  );
  assert(
    rebuttal.slice(rebuttal.indexOf('--- artifact own-slot')).includes('REBUTTAL-SECRET'),
    "expected round 1 to carry the active slot's own rebuttal addendum"
  );
  const alignedPacketRequest = {
    root,
    artifactRoot: ARTIFACT_ROOT,
    slotFile: SLOT_FILE,
    packetFor: (stepKey: ContextPacketStepKey) => packetFor(root, stepKey)
  };
  runContestedRowSelfTests(alignedPacketRequest);
  runSynthesisPacketSelfTests(alignedPacketRequest);
  runRiskClaimsPacketSelfTests(alignedPacketRequest);
}

function runIntegritySelfTests(root: string): void {
  const before = packetFor(root, 'planning.position.a');
  const hashLine = /--- artifact own-slot ([^\s]+) (sha256:[0-9a-f]+) ---/.exec(before);
  assert(hashLine !== null, `expected an own-slot artifact hash in ${before.slice(0, 400)}`);
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/a.md`, `${SLOT_FILE}\nedited\n`);
  const after = packetFor(root, 'planning.position.a');
  assert(!after.includes(hashLine[2]), 'expected an edited artifact to change its hash');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/planning/a.md`, SLOT_FILE);
  assert(
    before.includes(
      '"alreadyConfirmedAnchors":[{"path":"issues/config.yaml","locator":"configured lifecycle roots","hash":"sha256:'
    ),
    `expected a hashed grounding anchor in ${before.slice(0, 800)}`
  );
  assert(
    before.includes('{"path":"docs/absent-surface.md","locator":"a surface that no longer exists","hash":"absent"}'),
    'expected an anchor whose surface is gone to be recorded absent'
  );
  assert(
    /\{"path":"issues\/open\/sample\/","locator":"a directory surface anchored whole","hash":"sha256:[0-9a-f]+"\}/.test(
      before
    ),
    'expected a directory anchor to hash its entry listing instead of crashing'
  );
  assert(
    before.includes(`"executionPolicy"`) === false &&
      before.includes('execution-policy {"version":"execution-policy/v1"'),
    'expected the resolved execution policy to be attached as its own block'
  );
}

function runExecutionPolicyScopeSelfTests(root: string): void {
  const implementation = packetFor(root, 'implementation.execute');
  const repair = packetFor(root, 'repair.execute');
  const implementationLines = implementation.split('\n');
  const executionPolicyIndex = implementationLines.findIndex((line) => line.startsWith('execution-policy '));
  assert(
    executionPolicyIndex >= 0 &&
      implementationLines[executionPolicyIndex + 1] === renderExecutionPolicyScopeNote('implementation_execute'),
    'expected implementation pass-context to place the packet-lane scope note immediately after execution-policy'
  );
  assert(
    !repair.split('\n').some((line) => line.startsWith('execution-policy-scope ')),
    'expected repair pass-context to carry no packet-lane scope authorization'
  );
}

function runSizeCeilingSelfTests(root: string): void {
  const packet = buildContextPacket({
    execRoot: root,
    locator: { target: 'issue', slug: 'sample' },
    stepKey: 'planning.position.a'
  });
  assert(
    Buffer.byteLength(renderBoundedContextPacket(packet), 'utf8') <= CONTEXT_PACKET_MAX_BYTES,
    'expected a fixture packet to fit inside the ceiling'
  );
  throws(() => renderBoundedContextPacket(packet, 32), 'expected an over-budget packet to be refused');
  try {
    renderBoundedContextPacket(packet, 32);
  } catch (error) {
    assert(error instanceof ContextPacketSizeError, `expected a ContextPacketSizeError, observed ${String(error)}`);
    assert(error.maxBytes === 32, 'expected the refusal to carry the ceiling it measured against');
    // The refusal has to be actionable without reopening the read-restriction question: it names
    // every artifact the step's read rules already permitted, and nothing else.
    assert(
      JSON.stringify(error.artifacts.map((artifact) => artifact.role)) ===
        JSON.stringify(packet.artifacts.map((artifact) => artifact.role)),
      `expected the refusal to name the permitted artifacts, observed ${JSON.stringify(error.artifacts)}`
    );
    assert(
      error.artifacts.every((artifact) => artifact.bytes > 0),
      'expected the refusal to size each named artifact'
    );
  }
}

function runCliSelfTests(root: string): void {
  const logs: string[] = [];
  const log = (message: string): void => {
    logs.push(message);
  };
  assert(
    runCliCore(['pass-context', 'issue', 'sample', 'planning.position.a'], root, log) === 0,
    'expected pass-context to exit 0'
  );
  assert(logs[0].includes(CONTEXT_PACKET_PROTOCOL), `unexpected pass-context output ${logs[0]}`);
  assert(
    fs.readFileSync(path.join(root, ARTIFACT_ROOT, 'run-status.yaml'), 'utf8') ===
      'protocol: completion-records/v2\nnext_step: implementation.execute\nrecords:\n  planning.position.a: complete\n  planning.position.b: complete\n',
    'expected packet generation to leave lifecycle state untouched'
  );
  // One call is the whole bootstrap: the omitted step key is the run status' own successor.
  assert(
    runCliCore(['pass-context', 'issue', 'sample'], root, log) === 0,
    'expected pass-context to default its step key to the run status successor'
  );
  assert(
    logs[logs.length - 1].includes('"stepKey":"implementation.execute"'),
    `expected the fixture successor to name the pass, observed ${logs[logs.length - 1].slice(0, 200)}`
  );
  throws(
    () => runCliCore(['pass-context', 'issue', 'sample', 'not-a-step'], root, log),
    'expected an unknown step key to be refused'
  );
}

// The slice is driven by what the pass can observe: the anchors the plan recorded, plus the changed
// files when the step's read rules include the diff. A planning position on a fresh brief observes
// neither, so it is handed no slice and reads the configured index whole, exactly as before.
function runIndexSliceSelfTests(root: string): void {
  const unsliced = packetFor(root, 'planning.position.a');
  assert(unsliced.includes('"indexScopes":[]'), `expected an anchorless plan to carry no index slice ${unsliced}`);
  assert(!unsliced.includes('--- artifact grounding-index'), 'expected no grounding-index artifact without a slice');

  writeFixtureFile(root, 'issues/config.yaml', SCOPED_CONFIG);
  writeFixtureFile(root, INDEX_PATH, INDEX_FIXTURE);
  const sliced = packetFor(root, 'planning.position.a');
  assert(
    sliced.includes('"indexScopes":["repository root","docs/"]'),
    `expected the anchor's scope to be selected ${sliced.slice(0, 1200)}`
  );
  assert(
    sliced.includes(`--- artifact grounding-index ${INDEX_PATH} sha256:`),
    'expected the selected slice to be attached as its own artifact'
  );
  assert(!sliced.includes('SCRIPT-ROW'), 'expected an untouched scope to stay out of the packet');
  assert(
    sliced.includes('| `issues/config.yaml` | Config. | Resolving. |') &&
      !sliced.includes('| `docs/architecture.md` |'),
    'expected matching rows to be emitted without column padding and unrelated rows to be absent'
  );
  assert(
    sliced.indexOf('--- artifact grounding-index') < sliced.indexOf('--- artifact phase-plan'),
    'expected the least volatile artifact to lead'
  );
}

function runManifestSelfTests(root: string): void {
  const withoutManifest = packetFor(root, 'planning.rebuttal.round1.a');
  assert(
    withoutManifest.includes('"manifestPath":null') && withoutManifest.includes('"reopenSinceManifest":[]'),
    'expected no baseline to claim nothing'
  );
  recordGroundingManifest({
    controlRoot: root,
    targetKey: 'issue:sample',
    phaseFolder: 'planning',
    planRepoPath: `${ARTIFACT_ROOT}/planning/plan.md`,
    now: () => '2026-08-09T00:00:00.000Z'
  });
  const grounded = packetFor(root, 'planning.rebuttal.round1.a');
  assert(
    grounded.includes('"manifestPath":"issues/run/grounding-manifest/issue%3Asample/planning.json"'),
    `expected the recorded baseline to be pointed at ${grounded.slice(0, 1500)}`
  );
  assert(grounded.includes('"reopenSinceManifest":[]'), 'expected an unmoved baseline to reopen nothing');
  writeFixtureFile(root, 'issues/config.yaml', `${SCOPED_CONFIG}\n`);
  const moved = packetFor(root, 'planning.rebuttal.round1.a');
  assert(
    moved.includes('"reopenSinceManifest":["issues/config.yaml"]'),
    `expected a moved anchor surface to be named for reopening ${moved.slice(0, 1500)}`
  );
  writeFixtureFile(root, 'issues/config.yaml', SCOPED_CONFIG);
  clearGroundingManifests({ controlRoot: root, targetKey: 'issue:sample' });
}

// One call is the whole bootstrap, so the locators a pass would otherwise discover for itself — the
// worktree and the pair record — are in the target block. The pair record's content is not: slot
// provenance is validated against a read taken immediately before the pass writes.
function runBootstrapSelfTests(root: string): void {
  const unbound = packetFor(root, 'planning.position.a');
  assert(!unbound.includes('pairFilePath'), 'expected an unbound target to carry no pair locator');
  writeFixtureFile(root, `${ARTIFACT_ROOT}/pair.yaml`, 'a: { runtime: claude, role: strategist }\n');
  const bound = packetFor(root, 'planning.position.a');
  assert(
    bound.includes(`"pairFilePath":"${ARTIFACT_ROOT}/pair.yaml"`),
    `expected a bound target to carry the pair locator ${bound.slice(0, 900)}`
  );
  assert(!bound.includes('strategist'), 'expected the packet to carry the pair locator without its content');
}

function runQaPacketSelfTests(root: string): void {
  const rendered = renderQaPacket(
    buildQaPacketForTarget({ execRoot: root, locator: { target: 'issue', slug: 'sample' } })
  );
  assert(rendered.startsWith(`=== ${QA_PACKET_PROTOCOL} ===\nauthority `), `unexpected QA brief prefix ${rendered}`);
  assert(
    rendered.includes('"childRole":"bounded-qa"') && rendered.includes('"maySpawnChildren":false'),
    'expected the QA brief to carry the authority the execution policy decides'
  );
  assert(rendered.includes('No remedy-free finding'), 'expected the QA brief to carry the executable-remedy contract');
  assert(
    rendered.includes(`"path":"${ARTIFACT_ROOT}/implementation/plan.md","hash":"sha256:`),
    `expected the QA brief to name the plan the packet vouched for ${rendered}`
  );
  assert(
    !rendered.includes('# Sample implementation brief'),
    'expected the QA brief to carry the plan locator rather than its body'
  );
  assert(rendered.includes('"completedIds":[]'), 'expected an absent recovery packet to yield an empty checklist');
  fs.rmSync(path.join(root, ARTIFACT_ROOT, 'implementation', 'plan.md'));
  throws(
    () => buildQaPacketForTarget({ execRoot: root, locator: { target: 'issue', slug: 'sample' } }),
    'expected a missing implementation plan to refuse a QA brief'
  );
  writeFixtureFile(root, `${ARTIFACT_ROOT}/implementation/plan.md`, '# Sample implementation brief\n');
}

// W8b: every pass learns its lane from the packet rather than inferring it. The fixture is a
// split-lane target; a unified one reports `unified` from the same block, so `check-issue` and
// `implement-issue` can skip the fidelity-audit gate without reading an artifact to guess.
function runPhaseDepthSelfTests(root: string): void {
  const splitStatus = fs.readFileSync(path.join(root, ARTIFACT_ROOT, 'run-status.yaml'), 'utf8');
  assert(
    packetFor(root, 'planning.position.a').includes('"phaseDepth":"split"'),
    'expected a split-lane target to report its lane'
  );
  writeFixtureFile(
    root,
    `${ARTIFACT_ROOT}/run-status.yaml`,
    'protocol: completion-records/v5\nnext_step: implementation.execute\nrecords:\n  unified.position.a: complete\n  unified.position.b: complete\n  unified.synthesize: complete\n'
  );
  assert(
    packetFor(root, 'implementation.execute').includes('"phaseDepth":"unified"'),
    'expected a unified target to report its lane'
  );
  writeFixtureFile(root, `${ARTIFACT_ROOT}/run-status.yaml`, splitStatus);
}

export function runContextPacketSelfTests(): void {
  runPolicyCoverageSelfTests();
  runSectionExtractionSelfTests();
  const { root } = clonedFixtureRepo();
  try {
    seedIssueFixture(root);
    runDeterminismSelfTests(root);
    runReadRestrictionSelfTests(root);
    runIntegritySelfTests(root);
    runExecutionPolicyScopeSelfTests(root);
    runSizeCeilingSelfTests(root);
    runBootstrapSelfTests(root);
    runIndexSliceSelfTests(root);
    runManifestSelfTests(root);
    runPhaseDepthSelfTests(root);
    runCheckReviewShapeSelfTests(root);
    runClassifyTrimSelfTests(root);
    runQaPacketSelfTests(root);
    runCliSelfTests(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  runBlockRecoveryPacketSelfTests();
}
