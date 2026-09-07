# Implementation Brief

Budget exceeded: each packet's `#### Acceptance` carries its authored test verbatim, which `## Authored Acceptance` requires and the phase-plan counter charges to the narrative.

Series: `issues/open/satellite-producer-contracts/SERIES.md`
Phase: `01-producer-contracts`
Issue root: `issues/open/satellite-producer-contracts/01-producer-contracts/01p-design-tokens-path/`

## Inherited Intent Snapshot

- Requested change: The satellite design-system producer has no canonical output-path pin, so regenerated tokens can land in a folder downstream consumers do not read while image-bootstrap and build silently consume a stale token file.
- Execution outcome sought: Re-running `per-site-design-system` writes the tokens image-bootstrap and per-site build actually consume, and a blocking gate halts the phase when it does not.
- Why this implementation matters now: see `SERIES.md` `## Series Context`
- Constraints and exclusions: see `## Constraints` below and `planning/plan.md` `## Constraints And Exclusions`
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Decision trigger: Whether the producer is pinned to the consumer path, a promotion step reconciles them, or a blocking path check refuses the mismatch; and which of the two design folders is the documented token home.
- Execution trigger: The unified synthesis below is the settled direction; execution starts at `## Execution Packets` P1.

## Scope

- `.claude/skills/design-create-design-system/` — the producer manifest, its `### Deliverable Location` contract, a new `subroutines/finalize/satellite-tokens.md`, `verification-gates.json`, and `scripts/verify-satellite-tokens.mjs`.
- `.claude/workspaces/seo/blueprints/satellite-network.md` — the `per-site-design-system` phase entry and one `## Phase Contracts` row.
- `.claude/workspaces/seo/satellite-network/README.md` — the per-site folder ownership statement.
- `.claude/hooks/tests/` — three new test files carrying this plan's authored acceptance.

## Non-Goals

- Editing `.claude/workspaces/seo/satellite-network/phase-input-map.json`: it already declares the canonical path (D8).
- Editing `.claude/hooks/infrastructure/shared-promotion.ts`, the token schema, per-site data, or `design-bootstrap-image-slots/SKILL.md`.

## Inputs Reviewed

`planning/plan.md`; `planning/a.md` and `planning/b.md` including both `## Rebuttal Addendum` rounds; `planning/alignment.yaml` (3 `conflict` rows, 7 `unmatched` rows all answered `adopt`, escalation `none`); the live surfaces in `## Grounding Anchors`.

## Decisions

No decision-table row was agreed by the alignment matcher; every decision below the merge is a judge ruling.

- **D1 — The satellite token home is `<siteRoot>/05-design-system/`, and it is the only one.** Evidence: `a-C7`, `b-C4`. Every satellite consumer already reads it, and the workspace/shared deliverables tree stays the client-brand dispatch's home for a different dispatch of the same skill. The design-scratch/layout folder is working context and never a phase result. Losing option: slot A's `F5` phrasing of "two homes", which reads as two satellite homes and fails the brief's single-home criterion.
- **D2 — Reconciliation is a direct producer write.** Evidence: `a-C8`, `b-C1`, `b-C2`. Losing options: any promotion, copy, sync, or mirror step, and the gate-only path both positions rejected in their `# Simpler Alternative` — `a-C2` shows a gate alone converts a silent stale read into a permanently blocked phase.
- **D3 — The pin is expressed satellite-only, through a new `finalize/satellite-tokens` subroutine declaring `ownership: workspace`, selected on the blueprint's `per-site-design-system` phase entry.** Evidence: `a-C2`, `a-C3`, `b-C2`, `b-F3`. `shared-promotion.ts:resolveEffectiveOwnership` resolves subroutine ownership before the `output_scope: shared` manifest branch, and `subroutines/finalize/brand-tokens.md` is the working precedent for the declaration shape. Losing option: setting `outputs.ownership` on the handoff, which is legal (`resolveEffectiveOwnership` returns `source: 'skill'` for it) but is per-invocation rather than registered, and `orchestrator-wrapper.ts` composes no design-system handoff to carry it.
- **D4 — The satellite dispatch's `output_path` stays the site root; the subroutine writes `[output_path]/05-design-system`; the gate's canonical anchor is `${output_path}/05-design-system/tokens.yaml`.** Evidence: `a-C4`, `b-C1`. Losing option: `b-C1`'s directory-valued `output_path` following `design-pick-from-pool`, because it reduces the gate's canonical anchor to a second copy of the same caller value instead of an independent assertion of the folder contract; the site root is also what `orchestrator-wrapper.ts:buildImageBootstrapHandoffInputs` already passes as `output_path`.
- **D5 — Do not add `path_class: workspace-artifact-root` to the producer's `output_path`.** `a-C1` is rejected on new evidence: `validate-handoff-schema.ts:validateWorkspaceArtifactRoot` resolves against the runtime active workspace root through `path-security.ts:isActiveNamedWorkspaceArtifactPath`, and the client-brand deliverable location under `.spec/workspaces/<workspace>/deliverables/design/systems/` is not under that root, so the declaration would refuse the non-satellite dispatch. The satellite pin is carried by D3 and D6 instead.
- **D6 — The location assertion lives in the existing phase-scoped `satellite-tokens-schema` gate, which gains a required `--canonical-path`, and file identity is decided before schema validity.** Evidence: `a-C4`, `a-C5`, `b-C3`, `b-F4`. The gate's `phase` is `per-site-design-system`, so the client-brand dispatch never runs it; ordering matters because the current verifier reports a wrong-path file as `SATELLITE_TOKEN_SCHEMA_DRIFT`, which names the wrong defect.
- **D7 — Register the edge as one blocking `## Phase Contracts` row for `per-site-design-system -> per-site-image-bootstrap`.** Evidence: `a-C6`. Every existing row from that source checks token content; none checks location, and the absent row is why the divergence was silent rather than merely unverified.
- **D8 — Consumers are asserted, not edited.** Evidence: `b-F5`, `b-C4`, slot A's round-1 response. `phase-input-map.json` already declares `05-design-system/tokens.yaml` for `per-site-image-bootstrap` and `per-site-build`, and the map is input-only, so the brief's deliverable 2 is discharged by a regression assertion.
- **D9 — The token-home statement lands in the producer `SKILL.md` `### Deliverable Location` and the satellite README's ownership section, and nowhere else.** Evidence: slot A's round-1 contested edit target against `b-C4`. `design-bootstrap-image-slots/SKILL.md` declares `design_tokens_path` as a caller-resolved input and defines no producer location, so restating the home there duplicates a contract it does not own.
- **D10 — The verification boundary is producer destination, gate identity, consumer resolution, and replay.** Evidence: `b-C5`, `b-F6`.

## Ground First

- [ ] `.claude/hooks/infrastructure/shared-promotion.ts` — `resolveEffectiveOwnership`, `matchSubroutineOwnership`, `getPrimaryDeliverablePath`. The precedence order is what makes D3 work; read it before writing the subroutine.
- [ ] `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` — the `outputs_written` declaration shape the new subroutine copies.
- [ ] `.claude/skills/design-create-design-system/SKILL.md` — frontmatter `output_scope`, `inputs.required.output_path`, `## Subroutines` table, `## Output` `### Deliverable Location`.
- [ ] `.claude/skills/design-create-design-system/verification-gates.json` — the single `satellite-tokens-schema` gate and its `args`.
- [ ] `.claude/hooks/posttool/posttool-skill.ts` — `resolveTemplateValue` (which template keys resolve) and `runVerificationGates` (phase scoping, and that gate scripts spawn with `process.execPath`).
- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md` — the `per-site-design-system` phase entry and the `## Phase Contracts` table shape, including the highest `PCC-SAT-` code in use.
- [ ] `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` — `tokensPathFromArgs` and `main`, the whole surface being extended.
- [ ] `.claude/hooks/tests/harness/test-harness.ts` and `harness/asserts.ts` — the `test`/`finish`/`assert*` API the authored tests use.

## Execution Packets

### Packet P1 — Pin the satellite producer output

grade: contract
Basis: D1, D2, D3, D4, D5, D9
acceptance: llm-reviewed

#### Context

`design-create-design-system` is dispatched two ways: the client-brand run, which writes the workspace deliverables tree and is promoted to the shared root, and the satellite run at `per-site-design-system`, which must write `<siteRoot>/05-design-system/`. Today the second has no output contract, and the skill manifest's `output_scope: shared` makes a site-root write fail promotion. This packet gives the satellite dispatch its own registered ownership declaration without touching the client dispatch.

#### Ground first

- [ ] `.claude/hooks/infrastructure/shared-promotion.ts` — `resolveEffectiveOwnership` precedence and `matchSubroutineOwnership` template matching.
- [ ] `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` — the declaration shape to mirror.
- [ ] `.claude/skills/design-create-design-system/SKILL.md` — `## Subroutines` table and `### Deliverable Location`.
- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md` — the `per-site-design-system-impeccable-audit` entry, which is the `subroutines:` selection shape to copy.

#### Checklist

- [ ] Create `.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md` with frontmatter mirroring `subroutines/finalize/brand-tokens.md`: `name: finalize/satellite-tokens`, `parent_skill: design-create-design-system`, a required `output_path` input described as the satellite site root, `outputs_written` with a single entry `path: "[output_path]/05-design-system"` and `ownership: workspace`, and an `outputs` entry `deliverable_dir`. Body states that it writes `design-system.md` and `tokens.yaml` into the site's `05-design-system/` folder.
- [ ] Add one row to the `## Subroutines` table in `.claude/skills/design-create-design-system/SKILL.md` for `finalize/satellite-tokens`, in the column shape the existing `finalize/brand-tokens` row uses.
- [ ] Add `subroutines:` with the single entry `finalize/satellite-tokens` to the `- name: per-site-design-system` phase entry in `.claude/workspaces/seo/blueprints/satellite-network.md`, matching the indentation of the `per-site-design-system-impeccable-audit` entry's `subroutines:` block.
- [ ] Rewrite `### Deliverable Location` in `.claude/skills/design-create-design-system/SKILL.md` to name both homes and the dispatch that selects each: the existing `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/` pair for the client-brand dispatch, and `[output_path]/05-design-system/` for the satellite dispatch running `per-site-design-system` with `finalize/satellite-tokens`.
- [ ] Create `.claude/hooks/tests/test-satellite-token-output-contract.ts` from the verbatim source in `#### Acceptance`.

#### Constraints

- Do not add `path_class` to the producer's `output_path` input (D5).
- Do not change `output_scope: shared` in the producer frontmatter, and do not edit `.claude/hooks/infrastructure/shared-promotion.ts`.
- Do not select `finalize/brand-tokens` on the satellite phase: two owned entries with different ownership resolve to `subroutine-conflict`, which leaves ownership unchanged.
- Agent Markdown band: one H1, no skipped heading levels, examples consistent with their governing rules, and machine-parsed frontmatter keys preserved byte-for-byte except where this packet changes them.

#### Acceptance

Authored test path: `.claude/hooks/tests/test-satellite-token-output-contract.ts`

Synthesis probe: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-output-contract.ts`
Gate: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-output-contract.ts`

Reader-judged clause (why this packet is `llm-reviewed`): the subroutine's prose body and the rewritten `### Deliverable Location` wording are judged for accuracy and for the Agent Markdown band; the tests assert only the machine-readable facts.

Verbatim source:

```ts
#!/usr/bin/env bun
/**
 * Satellite Token Output Contract Tests
 *
 * The satellite design-system dispatch must resolve workspace ownership from its own
 * finalize subroutine, so the producer writes the site's 05-design-system folder instead
 * of being intercepted by the skill manifest's shared promotion.
 */

import * as fs from 'fs';
import * as path from 'path';

import { test, finish } from './harness/test-harness';
import { assert, assertEqual, assertContains } from './harness/asserts';
import { resolveEffectiveOwnership } from '../infrastructure/shared-promotion';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const SITE_ROOT = 'seo/satellite-network/example-network/example-site';
const PRODUCER_SKILL = '.claude/skills/design-create-design-system/SKILL.md';
const SUBROUTINE = '.claude/skills/design-create-design-system/subroutines/finalize/satellite-tokens.md';
const BLUEPRINT = '.claude/workspaces/seo/blueprints/satellite-network.md';

function read(repoRelative: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, repoRelative), 'utf8');
}

function satelliteHandoff(): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'satellite-token-output-contract',
    skill: 'design-create-design-system',
    mode: 'blueprint',
    subroutines: ['finalize/satellite-tokens'],
    inputs: { output_path: SITE_ROOT },
    outputs: { deliverable_dir: `${SITE_ROOT}/05-design-system` }
  };
}

test('the satellite finalize subroutine declares workspace ownership of the site token folder', () => {
  const source = read(SUBROUTINE);
  assertContains(source, 'ownership: workspace', 'satellite-tokens must declare workspace ownership');
  assertContains(source, '[output_path]/05-design-system', 'satellite-tokens must write the site token folder');
});

test('a satellite handoff selecting that subroutine resolves workspace ownership from the subroutine', () => {
  const resolved = resolveEffectiveOwnership(satelliteHandoff() as never);
  assertEqual(resolved.ownership, 'workspace', 'satellite dispatch must be workspace-owned');
  assertEqual(resolved.source, 'subroutine', 'ownership must come from the subroutine, not the manifest');
});

test('the same skill without the subroutine keeps shared ownership for the client-brand dispatch', () => {
  const clientHandoff = {
    $schema: 'handoff-v1',
    id: 'client-brand-dispatch',
    skill: 'design-create-design-system',
    mode: 'direct',
    inputs: { output_path: '.spec/workspaces/website/deliverables/design/systems/acme' },
    outputs: { deliverable_dir: '.spec/workspaces/website/deliverables/design/systems/acme' }
  };
  const resolved = resolveEffectiveOwnership(clientHandoff as never);
  assertEqual(resolved.ownership, 'shared', 'the client-brand dispatch must stay shared');
  assertEqual(resolved.source, 'skill-manifest', 'shared ownership must still come from the manifest');
});

test('the shared producer input keeps no workspace-artifact-root path class', () => {
  const producer = read(PRODUCER_SKILL);
  const frontmatter = producer.slice(0, producer.indexOf('\n---', 4));
  const outputPathEntry = frontmatter.slice(
    frontmatter.indexOf('- key: output_path'),
    frontmatter.indexOf('- key: business_name')
  );
  assert(
    !outputPathEntry.includes('path_class'),
    'path_class would refuse the client-brand deliverable location, which is not under the active workspace root'
  );
});

test('the blueprint selects the subroutine on the per-site-design-system phase', () => {
  const blueprint = read(BLUEPRINT);
  const phaseBlock = blueprint.slice(
    blueprint.indexOf('- name: per-site-design-system'),
    blueprint.indexOf('- name: per-site-design-system-impeccable-audit')
  );
  assertContains(phaseBlock, 'finalize/satellite-tokens', 'the phase entry must select the satellite finalize subroutine');
});

test('the producer documents the satellite token home beside the client-brand home', () => {
  const producer = read(PRODUCER_SKILL);
  const sectionStart = producer.indexOf('### Deliverable Location');
  const outputSection = producer.slice(sectionStart, producer.indexOf('### ', sectionStart + 4));
  assertContains(outputSection, '05-design-system', 'the producer must name the satellite token home');
  assertContains(outputSection, 'deliverables/design/systems', 'the producer must keep the client-brand home');
});

finish();
```

#### Done

All six assertions in the authored test pass, and `bun run hooks:selftest` is unchanged apart from the new file being available to run.

### Packet P2 — Make the token gate decide location before schema

grade: contract
Basis: D4, D6
acceptance: llm-reviewed
after: P1

#### Context

`verification-gates.json` passes the gate one path, `${deliverable_dir}/tokens.yaml`, which is the same field that chose the wrong folder — so the gate cannot see location. `resolveTemplateValue` resolves `handoff.inputs[key]` too, so `${output_path}` is already available as an independent anchor. The verifier currently reads the file and validates the schema, so a wrong-path file is reported as `SATELLITE_TOKEN_SCHEMA_DRIFT`, naming the wrong defect. This packet lands after P1 because a location gate on a producer that cannot legally write the canonical folder blocks the phase permanently.

#### Ground first

- [ ] `.claude/skills/design-create-design-system/verification-gates.json` — the gate's `phase`, `blocking`, and `args`.
- [ ] `.claude/hooks/posttool/posttool-skill.ts` — `resolveTemplateValue` and `runVerificationGates`.
- [ ] `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` — `tokensPathFromArgs`, `main`, and the existing `HALT: SATELLITE_TOKEN_SCHEMA_DRIFT` message form.

#### Checklist

- [ ] Extend the `satellite-tokens-schema` gate's `args` in `.claude/skills/design-create-design-system/verification-gates.json` to `["--tokens-path", "${deliverable_dir}/tokens.yaml", "--canonical-path", "${output_path}/05-design-system/tokens.yaml"]`, leaving `phase`, `blocking`, `script`, and `timeout_ms` unchanged.
- [ ] In `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs`, generalize `tokensPathFromArgs` into one flag reader that both `--tokens-path` and `--canonical-path` use, and make a missing `--canonical-path` a halt that names the flag.
- [ ] In `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs`, resolve both paths to their real file identity and halt with `HALT: SATELLITE_TOKEN_PATH_DIVERGENCE:` naming both supplied paths when they differ or when either cannot be resolved, before any call to `loadSatelliteTokens`.
- [ ] Keep the existing `loadSatelliteTokens` schema call as the step after the identity check in `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs`, with its message form unchanged.
- [ ] Create `.claude/hooks/tests/test-satellite-token-location-gate.ts` from the verbatim source in `#### Acceptance`.
- [ ] Add `output_path` to the satellite-phase fixture handoff's `inputs` in `.claude/hooks/tests/test-verification-gates.ts`, so the gate this packet made `${output_path}`-dependent still resolves and executes in that pre-existing regression. In the same fixture, also write the tokens file at `${output_path}/05-design-system/tokens.yaml` rather than `fixtureRoot/deliverable/tokens.yaml`, so the canonical path the gate now resolves actually exists; supplying the input without the matching file leaves the gate unable to find it. Change nothing else in that file: both edits are mechanical consequences of the `args` change above, not new assertions.

#### Constraints

- Do not weaken or replace the schema check; the location check is added ahead of it (`planning/plan.md` `## Constraints And Exclusions`).
- Do not add a second gate file or a gate whose `phase` is `*`: the client-brand dispatch has no `05-design-system` folder.
- Do not change `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` or `schemas/satellite-tokens.schema.json`.
- Tier 1: the new flag reader and identity check stay under cyclomatic complexity 10, under 50 physical lines per function, and at most 3 declared parameters; the two flag reads are one helper, not two copies.

#### Acceptance

Authored test path: `.claude/hooks/tests/test-satellite-token-location-gate.ts`

Synthesis probe: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-location-gate.ts`
Gate: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-location-gate.ts`

Reader-judged clause (why this packet is `llm-reviewed`): whether the halt message is legible to an operator, and whether "real file identity" is resolved the way the host resolves paths elsewhere, are reader judgements; the tests assert the exit codes, the ordering, and the named paths.

Verbatim source:

```ts
#!/usr/bin/env bun
/**
 * Satellite Token Location Gate Tests
 *
 * The phase-scoped token gate must decide file identity before schema validity, so a
 * gate-passing token file written outside the canonical consumer folder halts the phase
 * instead of being reported as a schema outcome.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { spawnSync } from 'child_process';

import { test, finish } from './harness/test-harness';
import { assert, assertContains } from './harness/asserts';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const GATES = path.join(REPO_ROOT, '.claude/skills/design-create-design-system/verification-gates.json');
const VERIFIER = path.join(REPO_ROOT, '.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs');

const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-token-gate-'));
const emitted = path.join(sandbox, 'design-scratch', 'tokens.yaml');
const canonical = path.join(sandbox, '05-design-system', 'tokens.yaml');
fs.mkdirSync(path.dirname(emitted), { recursive: true });
fs.mkdirSync(path.dirname(canonical), { recursive: true });
fs.writeFileSync(emitted, 'not: a valid token projection\n', 'utf8');
fs.writeFileSync(canonical, 'not: a valid token projection\n', 'utf8');

function runVerifier(args: readonly string[]): { status: number; output: string } {
  // `posttool-skill.ts:runVerificationGates` spawns gate scripts with `process.execPath`, so the
  // verifier runs under the hook runtime. Node cannot resolve the transitive `ajv/dist/2020` import
  // in `satellite-tokens.mjs`, which is why this probe must not hardcode `node`.
  const result = spawnSync(process.execPath, [VERIFIER, ...args], { encoding: 'utf8' });
  return { status: result.status ?? -1, output: `${result.stdout ?? ''}${result.stderr ?? ''}` };
}

test('the gate passes an independently sourced canonical path', () => {
  const gates = JSON.parse(fs.readFileSync(GATES, 'utf8')) as { gates: { id: string; args: string[] }[] };
  const gate = gates.gates.find((entry) => entry.id === 'satellite-tokens-schema');
  assert(gate !== undefined, 'the satellite-tokens-schema gate must exist');
  assertContains(gate!.args.join(' '), '--canonical-path', 'the gate must pass a canonical path argument');
  assertContains(
    gate!.args.join(' '),
    '${output_path}/05-design-system/tokens.yaml',
    'the canonical path must resolve from output_path, not from deliverable_dir'
  );
});

test('a divergent emitted path halts before schema validation and names both paths', () => {
  const { status, output } = runVerifier(['--tokens-path', emitted, '--canonical-path', canonical]);
  assert(status !== 0, 'a divergent path must exit nonzero');
  assertContains(output, 'SATELLITE_TOKEN_PATH_DIVERGENCE', 'the failure must be a location failure, not a schema failure');
  assertContains(output, emitted, 'the error must name the emitted path');
  assertContains(output, canonical, 'the error must name the canonical path');
});

test('identical paths fall through to schema validation', () => {
  const { status, output } = runVerifier(['--tokens-path', canonical, '--canonical-path', canonical]);
  assert(status !== 0, 'an invalid token projection must still fail');
  assert(
    !output.includes('SATELLITE_TOKEN_PATH_DIVERGENCE'),
    'identical paths must reach the schema check rather than the location check'
  );
});

test('a missing canonical file is reported as a location failure', () => {
  const absent = path.join(sandbox, '05-design-system', 'absent.yaml');
  const { status, output } = runVerifier(['--tokens-path', emitted, '--canonical-path', absent]);
  assert(status !== 0, 'a missing canonical file must exit nonzero');
  assertContains(output, absent, 'the error must name the missing canonical path');
});

test('the canonical path argument is required', () => {
  const { status, output } = runVerifier(['--tokens-path', canonical]);
  assert(status !== 0, 'omitting the canonical path must exit nonzero');
  assertContains(output, '--canonical-path', 'the refusal must name the missing argument');
});

finish();
```

#### Done

All five assertions pass, and `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-verification-gates.ts` still passes.

### Packet P3 — Register the edge and lock the consumer side

grade: contract
Basis: D1, D7, D8, D10
acceptance: llm-reviewed
after: P1, P2

#### Context

`## Phase Contracts` registers `per-site-design-system` only as a content source; there is no row at all for the edge into `per-site-image-bootstrap`, which is why a path divergence produced no failure code. This packet registers that edge against the gate P2 built, states the single token home in the network README, and turns "consumers are unchanged" into an assertion rather than an assumption.

#### Ground first

- [ ] `.claude/workspaces/seo/blueprints/satellite-network.md` — the `## Phase Contracts` table, the `satellite-image-prop-wiring` row as the shape to copy, and the highest `PCC-SAT-` code in use.
- [ ] `.claude/workspaces/seo/satellite-network/README.md` — the per-site folder ownership table and its heading case.
- [ ] `.claude/workspaces/seo/satellite-network/phase-input-map.json` — the two consumer entries that must not change.
- [ ] `.claude/workflow/scripts/test-satellite-network-blueprint.ts` — the blueprint fixture check the new row must survive.

#### Checklist

- [ ] Add one `## Phase Contracts` row to `.claude/workspaces/seo/blueprints/satellite-network.md` for `per-site-design-system -> per-site-image-bootstrap`, with `enforced_by: skill-gate-script`, the target `satellite-tokens-schema`, the next free `PCC-SAT-0NN` code, and `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` as the enforcing file, in the column order the `satellite-image-prop-wiring` row uses.
- [ ] Add to the per-site folder ownership section of `.claude/workspaces/seo/satellite-network/README.md` a statement that `05-design-system/` is the sole satellite token home and that a design-scratch or layout folder is not a valid phase result and not a downstream token source.
- [ ] Create `.claude/hooks/tests/test-satellite-token-edge-registration.ts` from the verbatim source in `#### Acceptance`.

#### Constraints

- Do not edit `.claude/workspaces/seo/satellite-network/phase-input-map.json` (D8); the test asserts it byte-equal in content to today's two consumer entries.
- Do not add the producer's own output to `phase-input-map.json`: the map is phase-input resolution only.
- Do not renumber or reword existing `PCC-SAT-` rows.
- Agent Markdown band: keep the README's existing heading case and table shape; the added statement is prose in the same section, not a new heading.

#### Acceptance

Authored test path: `.claude/hooks/tests/test-satellite-token-edge-registration.ts`

Synthesis probe: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-edge-registration.ts`
Gate: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-edge-registration.ts`

Reader-judged clause (why this packet is `llm-reviewed`): whether the chosen `PCC-SAT-` code is genuinely the next free one, and whether the README wording reads as a contract rather than a note, are reader judgements.

Verbatim source:

```ts
#!/usr/bin/env bun
/**
 * Satellite Token Edge Registration Tests
 *
 * The producer-to-consumer token-path edge must be a registered blocking blueprint contract,
 * and the consumer declarations it protects must stay exactly where they already are.
 */

import * as fs from 'fs';
import * as path from 'path';

import { test, finish } from './harness/test-harness';
import { assert, assertContains, assertDeepEqual } from './harness/asserts';

const REPO_ROOT = path.resolve(__dirname, '../../..');
const BLUEPRINT = '.claude/workspaces/seo/blueprints/satellite-network.md';
const INPUT_MAP = '.claude/workspaces/seo/satellite-network/phase-input-map.json';
const README = '.claude/workspaces/seo/satellite-network/README.md';

function read(repoRelative: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, repoRelative), 'utf8');
}

function phaseContractRows(): string[] {
  const blueprint = read(BLUEPRINT);
  const section = blueprint.slice(blueprint.indexOf('## Phase Contracts'));
  return section
    .split(/\r?\n/)
    .filter((line) => line.startsWith('|') && line.includes('per-site-design-system'));
}

test('a blocking contract row registers the design-system to image-bootstrap token edge', () => {
  const row = phaseContractRows().find(
    (line) => line.includes('per-site-design-system') && line.includes('per-site-image-bootstrap')
  );
  assert(row !== undefined, 'the token-path edge must have a Phase Contracts row');
  assertContains(row!, 'skill-gate-script', 'the edge must be enforced by the gate script');
  assertContains(row!, 'satellite-tokens-schema', 'the edge must block at the token gate');
  assert(/PCC-SAT-\d{3}/.test(row!), 'the edge must carry a PCC-SAT failure code');
});

test('the consumer declarations are unchanged by this leaf', () => {
  const map = JSON.parse(read(INPUT_MAP)) as Record<string, string[]>;
  assertDeepEqual(
    map['per-site-image-bootstrap'],
    ['01-persona/persona.json', '02-schema/schema.json', '05-design-system/tokens.yaml'],
    'image bootstrap inputs must stay as declared'
  );
  assertDeepEqual(
    map['per-site-build'],
    ['04-content/pages', '05-design-system/tokens.yaml', '06-images'],
    'build inputs must stay as declared'
  );
  assert(
    !JSON.stringify(map).includes('design-scratch'),
    'no phase may declare the scratch folder as an input'
  );
});

test('the network README names one satellite token home and rules out the scratch folder', () => {
  const readme = read(README);
  // The section is located case-insensitively and bounded by the next top-level heading.
  const start = readme.toLowerCase().indexOf('## per-site folder ownership');
  assert(start >= 0, 'the README must carry a per-site folder ownership section');
  const nextHeading = readme.indexOf('\n## ', start + 4);
  const section = readme.slice(start, nextHeading < 0 ? undefined : nextHeading);
  assertContains(section, '05-design-system', 'the ownership table must keep the token folder');
  assertContains(
    section.toLowerCase(),
    'not a valid phase result',
    'the ownership section must state that scratch output is not a phase result'
  );
});

finish();
```

#### Done

All three assertions pass and `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts` passes with the added row.

## Constraints

- Framework-contract change only: no per-site data is patched, and no hand-authored folder promotion is introduced as the standing mechanism.
- Do not fold in the image-bootstrap input-shape seed or the persona and deliverables path-resolution seed; both are separate leaves.
- `phase-input-map.json` edits are out of scope for this leaf entirely (D8); the sibling `page-kind-propagation` leaf owns its other entries.
- Untouchable in this leaf: `.claude/hooks/infrastructure/shared-promotion.ts`, `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json`, `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`, `.claude/skills/design-bootstrap-image-slots/SKILL.md`.
- Advisory quality standards carried as execution constraints: Tier 1 complexity, function size, signature width, and DRY on the verifier change (P2); the Tier 2 Agent Markdown band on every skill, blueprint, and README edit (P1, P3), including the byte-for-byte preservation of machine-parsed frontmatter, identifiers, and paths outside the changed contract.

## Verification

- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-output-contract.ts`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-location-gate.ts`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-token-edge-registration.ts`
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts` — consumer resolution and replay determinism unchanged (D10).
- `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-shared-promotion-automation.ts` and `.claude/hooks/tests/test-handoff-schema-ownership.ts` — the client-brand shared path is unregressed.
- `bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`
- `bun run quality:maintainer:diff` mid-cycle, and the `R-00` gate at first `C-ready` and at merge at the scope the changed surfaces owe.
- Walk-through: with `finalize/satellite-tokens` selected, dispatch `per-site-design-system` for a site whose `output_path` is the site root, point `outputs.deliverable_dir` at a scratch folder, and observe the gate halt with `SATELLITE_TOKEN_PATH_DIVERGENCE` naming both paths; repoint `deliverable_dir` at `<siteRoot>/05-design-system` and observe the phase complete with the token file the next `per-site-image-bootstrap` run reads.

## Acceptance Criteria

Re-running the design-system phase updates the tokens image-bootstrap and per-site build consume with no orchestrator copy step; a blocking check halts the pipeline when the produced artifact does not reach the canonical consumer path; producer and consumer paths are provably the same for every supported site root; exactly one satellite design folder is the documented token home with the client-brand home stated as a different dispatch; and existing canonical-path sites build unchanged.

## Done Means

P1, P2, and P3 are complete with every authored test passing, the verification commands above pass, and the client-brand dispatch's ownership, output location, and promotion behavior are demonstrably unchanged.

## Risks And Open Questions

- The `PCC-SAT-` code for the new row is the next free one at execution time; the plan does not pin a number because concurrent sibling leaves may claim one first.
- `matchSubroutineOwnership` falls back to the single owned entry when the path template does not match the handoff's `deliverable_dir`. That fallback makes P1 forgiving, but it also means a wrong `deliverable_dir` still resolves as workspace-owned; P2's gate is what catches that case, which is why P2 is not optional.
- `finalize/brand-tokens` and `finalize/satellite-tokens` must never be selected together: `resolveEffectiveOwnership` returns `subroutine-conflict` and leaves ownership unchanged, which silently restores today's behavior. P1's Constraints state it; no test covers a selection nobody makes.

## Grounding Anchors

- `.claude/skills/design-create-design-system/SKILL.md` - the satellite design-system producer, its `output_scope`, `inputs.required.output_path`, `## Subroutines` table, and `### Deliverable Location`.
- `.claude/skills/design-create-design-system/subroutines/finalize/brand-tokens.md` - the `outputs_written` ownership declaration precedent.
- `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` - the token gate that validates schema without checking location.
- `.claude/skills/design-create-design-system/verification-gates.json` - the phase-scoped `satellite-tokens-schema` gate and its args.
- `.claude/hooks/infrastructure/shared-promotion.ts` - `resolveEffectiveOwnership` precedence and `matchSubroutineOwnership`.
- `.claude/hooks/posttool/posttool-skill.ts` - gate template resolution, phase scoping, and the `process.execPath` gate runner.
- `.claude/hooks/validation/validate-handoff-schema.ts` - `validateWorkspaceArtifactRoot`, the basis for rejecting `path_class` on the shared producer input.
- `.claude/hooks/infrastructure/path-security.ts` - `isActiveNamedWorkspaceArtifactPath`, which resolves that check against the runtime active workspace root.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - `interpolatePattern` and `DependencyEntry.output_path_pattern`, which show a per-site path is not statically declarable.
- `.claude/workspaces/seo/blueprints/satellite-network.md` - the `per-site-design-system` phase entry and the `## Phase Contracts` registry.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - the consumer declarations this leaf asserts rather than edits.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - the two exported handoff builders and the site-root `output_path` convention.
- `.claude/workspaces/seo/satellite-network/README.md` - the per-site folder ownership section.
- `.claude/skills/design-pick-from-pool/SKILL.md` - the satellite-native `output_path` precedent.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` - the downstream token consumer that defines no producer location.
- `.claude/hooks/tests/harness/test-harness.ts` - the `test`/`finish` API the authored tests use.

## Doc/Code Tensions

- `a-C4` `Verify:` proposes running the verifier with `node`. `posttool-skill.ts:runVerificationGates` spawns gate scripts with `process.execPath`, and under Node the transitive `ajv/dist/2020` import in `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs` fails to resolve. The authored tests use `process.execPath`; the tension is recorded here rather than repaired, because the import shape is outside this leaf.
- `b-C1` and `b-C4` cite `.claude/workspaces/seo/satellite-network/README.md:## Per-Site Folder Ownership`. The live heading is title-case (`## Per-Site Folder Ownership`). The authored test locates it case-insensitively.
- `.claude/skills/design-create-design-system/SKILL.md` declares no `produces` block, so the write-lane reachability validator (`.claude/hooks/validation/validate-write-lane-reachability.ts`) has nothing to check for this producer. Not repaired here: `handoff-resolver.ts:interpolatePattern` expands only `[workspace]`, `[project]`, `[project_slug]`, and `[skill]`, so a per-site path cannot be declared as a static `output_path_pattern`.

### Quality Self-Check

Assessed inventory: the three authored tests, the amended `test-verification-gates.ts` fixture, `verify-satellite-tokens.mjs`, `verification-gates.json`, the producer `SKILL.md`, the new satellite finalize subroutine, the satellite blueprint, the satellite README, and the C-fix repair addition to `.claude/docs/reference-index.md` (three index rows plus two Purpose refreshes, Markdown-only, outside every Tier 1 measurement surface), plus the second C-fix repair one-line argv amendment in `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` (test-only caller fix, no product surface). The implementation plan is also modified for the authorized fixture amendment and this self-check, but it is bookkeeping rather than a product surface and is excluded from the Tier 1 and Tier 2 measurements. The direct dependency and clone relationships are the verifier-to-gate edge, the blueprint-to-subroutine selection, and the three test-to-contract surfaces.

Host measurements: `cd issues/.scripts && bun --no-install run duplication` completed with a non-empty jscpd source set; `cd issues/.scripts && bun --no-install run dead-code` completed with `resolvedProjectAndEntryFiles=744`; and `bun run quality:maintainer:diff` passed with `no gate-relevant changes (ignored=[all 10 changed files])`. A direct `cd issues/.scripts && bun --no-install run architecture` invocation stopped before analysis because `.dependency-cruiser-known-violations.json` is absent in the host root; no baseline or implementation change was added for that pre-existing setup condition.

Tier 1 hand sweep: `pathFromArgs` measures cyclomatic complexity 4 from one `if` and two `||` conditions, 8 body lines, and 2 parameters; `assertSameFileIdentity` measures complexity 4 from two `if` conditions and one `||` plus the base path, 13 body lines, and 2 parameters; and `main` measures complexity 1, 8 body lines, and 0 parameters. The changed test helpers are each below 50 body lines and 3 parameters, with no clone family at the 100-token and 10-line threshold.

Tier 2 hand sweep: the new subroutine is 51 total lines with one H1 and no skipped heading level; the edited skill is 406 lines, the blueprint is 176 lines, and the README is 159 lines. The changed Markdown preserves existing identifiers, paths, frontmatter, table shape, and heading case outside the requested contract. No advisory threshold is exceeded.

## Review Addendum

### Review - A

- Checked by slot: A
- Last review date: 2026-08-25
- Merge readiness: merge-ready, awaiting peer verdict
- Summary: Delta-scoped recheck (inspector 1) over the post-bounce repair delta `90baa67e`, `f4376172`, `788032b5`; no broad-re-review trigger fired — the delta is one product-adjacent line (`pipeline-contract.test.js` argv), the untracking of generated run state, and plan bookkeeping, amending no contract. Slot B's required fix is verified closed. One new finding: the earlier `.claude/docs/reference-index.md` repair was lost when the branch was rebuilt into `2b1ff7a6`, and the drift auditor reports three `added` rows again; non-blocking at `reviewRounds` 2, so it is seed-filed as `issues/open/reference-index-rows-lost-in-branch-rebuild.md` and checked off rather than bounced. All eight risk-critical obligations plus `R-09` reproduced green at this revision, the diff-scoped gate is green, and the merge gate `R-00`/`V-11` is satisfied at the current fingerprint `692950bb`. Residual risk unchanged: claim `A9 b-F6` stays unresolved — no gate test exercises a repo-relative `output_path` against the runner's `cwd`.

#### Fix Checklist

- [x] `.claude/docs/reference-index.md` carries no rows for the three indexed files this leaf added, and its two rows for the indexed files this leaf changed still describe pre-change behavior. Plan requirement: `## Grounding Anchors` capture obligation for indexed files added or changed by the implementation. Remedy below; acceptance check: `bun issues/.scripts/audit-reference-index-drift.ts --worktree design-tokens-path` returns `"rows": []`.
  - [x] Add three rows to the `## Hooks`-adjacent test area of `.claude/docs/reference-index.md`, in the column shape of the sibling precedent row the auditor names (`.claude/hooks/tests/test-blueprint-checkpoint-cadence.ts`), for `.claude/hooks/tests/test-satellite-token-output-contract.ts`, `.claude/hooks/tests/test-satellite-token-location-gate.ts`, and `.claude/hooks/tests/test-satellite-token-edge-registration.ts`.
  - [x] Refresh `.claude/docs/reference-index.md:91` (`verify-satellite-tokens.mjs`) so its Purpose names the canonical-path identity check that now runs before schema validation.
  - [x] Refresh `.claude/docs/reference-index.md:92` (`verification-gates.json`) so its Purpose names the `${output_path}/05-design-system/tokens.yaml` canonical anchor the gate now passes, not only the produced `tokens.yaml`.
  - [x] Re-run `bun issues/.scripts/audit-reference-index-drift.ts --worktree design-tokens-path` and confirm an empty `rows` array.
- [x] The repair commit `7f811da1` tracks `issues/run/verification/series%3Asatellite-producer-contracts%3Adesign-tokens-path/advisory-quality-standards.md`, an 88-line generated run-state artifact the open finding did not call for. Overreach under `## Review Contract`: `issues/run/verification/` is untracked run state everywhere else — `git status` reports it `?? issues/run/verification/` in the control root, its sibling `ledger.json`, `audit.jsonl`, and `V-*.log` are untracked, `worktree-client-link-scope`, `worktree-lossy-annotation-summary`, and `worktree-research-artifact-reachability` track nothing beneath it, and the leaf's own plan never names the file. Merging installs a frozen per-target copy of a generated standard into `main` that nothing reads and nothing refreshes.
  - [x] In `issues/worktrees/design-tokens-path`, run `git rm --cached "issues/run/verification/series%3Asatellite-producer-contracts%3Adesign-tokens-path/advisory-quality-standards.md"` and commit, leaving the file on disk untracked exactly as the control root holds the `lossy-annotation-summary` sibling.
  - [x] Re-record `R-00` (full `bun run quality:maintainer`) afterwards: the ledger's fingerprint file list includes this path, so untracking it moves the diff fingerprint and stales the `V-11` merge-gate certificate.
  - [x] Acceptance check: `git ls-tree -r --name-only worktree-design-tokens-path -- issues/run/verification` prints nothing, and the file still exists on disk in the worktree.
- [x] The control-root plan's `## Doc/Code Tensions` entry for `b-C1`/`b-C4` states "The live heading is lowercase (`## per-site folder ownership`)". The live heading is title-case (`## Per-Site Folder Ownership`) at `.claude/workspaces/seo/satellite-network/README.md:109` in the worktree, in the main checkout, and at base commit `8a4d1372` — so the recorded tension does not exist. Plan requirement: the `## Doc/Code Tensions` capture obligation, which records real doc-versus-code disagreement, not a fabricated one. The worktree copy of the same line already states the correct case, so the two plan copies also disagree in both directions and whichever one merges silently drops the other's content.
  - [x] Correct line 519 of the control-root `implementation/plan.md` to the worktree copy's wording: "The live heading is title-case (`## Per-Site Folder Ownership`). The authored test locates it case-insensitively."
  - [x] Reconcile the two copies so the merged artifact is not missing repair-pass content: carry the control-root `### Quality Self-Check` assessed-inventory sentence (which names the `.claude/docs/reference-index.md` repair) and the `2026-08-25: C-fix repair pass` `## Addendum Log` line into the worktree copy.
  - [x] Acceptance check: `diff <(sed 's/^- \[x\]/- [ ]/; s/^  - \[x\]/  - [ ]/' <control-root plan>) <(sed 's/^- \[x\]/- [ ]/; s/^  - \[x\]/  - [ ]/' <worktree plan>)` reports no hunk outside `## Review Addendum`.
- [x] Packet P3's `#### Acceptance` block is labelled `Verbatim source:` (plan.md:379), and its lines 443-444 read `// The README's headings are lowercase in the live file, so the section is located` / `// case-insensitively and bounded by the next top-level heading.` The live heading is title-case (`## Per-Site Folder Ownership`, `.claude/workspaces/seo/satellite-network/README.md:109`), so this is the same false assertion the prior `## Doc/Code Tensions` fix removed from plan.md:519, left standing two lines above the code it explains. It is also the only divergence from the shipped tests: P1 and P2's verbatim blocks are byte-identical to `test-satellite-token-output-contract.ts` and `test-satellite-token-location-gate.ts`, while `test-satellite-token-edge-registration.ts:62` already carries the corrected single-line comment. Plan requirement: the `Verbatim source:` contract at plan.md:379, plus the `## Anchor Capture Format` prohibition on ungrounded codebase-contract assertions in plans. Lowest severity of any required fix in this cycle — Markdown-only, no runtime effect — but it is a false grounding statement in an artifact that merges into `main`.
  - [x] Replace plan.md lines 443-444 with the shipped file's single line, at the same two-space indent: `  // The section is located case-insensitively and bounded by the next top-level heading.`
  - [x] Apply the same edit to the worktree copy `issues/worktrees/design-tokens-path/issues/open/satellite-producer-contracts/01-producer-contracts/01p-design-tokens-path/implementation/plan.md` so the two copies stay reconciled outside `## Review Addendum`.
  - [x] Acceptance check: from `issues/worktrees/design-tokens-path`, extracting plan.md's third `` ```ts `` block and diffing it against `.claude/hooks/tests/test-satellite-token-edge-registration.ts` reports no hunk, and `grep -n "headings are lowercase" <both plan copies>` prints nothing.
- [x] Regression of the first item above, reopened at this pass and deferred under `## Bounce Cap`. `worktree-design-tokens-path` carries no commit touching `.claude/docs/reference-index.md`: the branch was rebuilt into the single commit `2b1ff7a6` (`feat(design-tokens-path): finalize changes`, 10 files, none of them the index), which dropped the repair commit that closed the first item. `bun issues/.scripts/audit-reference-index-drift.ts --worktree design-tokens-path` returns the same three `added` rows for `test-satellite-token-output-contract.ts`, `test-satellite-token-location-gate.ts`, and `test-satellite-token-edge-registration.ts`, and `reference-index.md:91`/`:92` again describe pre-change verifier and gate behavior. Plan requirement: the `## Grounding Anchors` capture obligation for indexed files added or changed by the implementation. Classification: non-blocking — documentation-index drift with no runtime effect, no data loss or corruption, no breaks-main, no security exposure, and `bun run quality:maintainer` (`R-00`/`V-11`) is green at the current fingerprint. Filed seed: `issues/open/reference-index-rows-lost-in-branch-rebuild.md`. Checked off per `## Review Standard` step 6 so it no longer holds the merge.
  - [x] Confirmed the loss is confined to this one repair: `f4376172` (run-state untracking), the corrected `## Doc/Code Tensions` title-case wording, the P3 verbatim comment, and slot B's `90baa67e` argv fix are all present at `788032b5`, and every packet requirement `R-01`..`R-09` reproduces green.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-CONVENTION-01 — low — Convention drift — `.claude/hooks/tests/test-satellite-token-location-gate.ts` creates its sandbox with `fs.mkdtempSync` at module scope and never removes it; every other `.claude/hooks/tests/*.ts` file that calls `mkdtempSync` pairs it with `rmSync`. Left advisory because the test body is the plan's verbatim authored source and repairing it would diverge code from `#### Acceptance`. Standing at this recheck with its justification intact: P2's verbatim block is byte-identical to the shipped file, so a cleanup edit there really would open a divergence.
- AQ-LEGIBILITY-01 — low — Operator legibility — `assertSameFileIdentity` reports an unresolvable path as `could not resolve tokens path "X" or canonical path "Y"`, so the operator must stat both to learn which side failed. Judged adequate against P2's reader-judged clause because the message names the failure class and both paths.
- AQ-MEASUREMENT-01 — low — Stale disclosure — the implementation's `### Quality Self-Check` records the architecture analyzer as unrunnable because `.dependency-cruiser-known-violations.json` is absent from the host root. The baseline is present at the repo root and `R-00`/`V-11` (`bun run quality:maintainer`) has since run green against this revision, so the dimension is measured and the disclosure is out of date. Left advisory because no measurement is actually missing. Still standing at this recheck: the `### Quality Self-Check` host-measurements paragraph continues to record the analyzer as unrunnable while `.dependency-cruiser-known-violations.json` is present at the repo root and in the worktree.

Measurement note for this recheck: the ledger carries no `qualitySelfCheck` record at the current diff fingerprint `692950bb`, so the implementation's report is stale by the letter of `## Advisory Quality Pass` step 2. Measured rather than assumed: `bun run quality:maintainer` (`R-00`/`V-11`) ran full-tier at exactly this fingerprint and exited 0, and it composes `duplication`, `architecture`, and `dead-code` — so DRY, dependency shape, and dead code are settled at this revision by an attached passing run, not by the stale report. Hand sweep over the delta since the measured revision: one argv literal inside an existing `pipeline-contract.test.js` test plus `issues/open/` plan prose, which reaches no Tier 1 function and no Tier 2 band. No new advisory item; the three above carry forward unchanged.

### Review - B

- Checked by slot: B
- Last review date: 2026-08-25
- Merge readiness: merge-ready, advanced to D-merge
- Summary: Inspector-2 delta-scoped verification (second inspector-2 pass) of inspector 1's post-bounce batch over repair commits `90baa67e`, `f4376172`, `788032b5` (`changedSinceRecorded` empty; fingerprint `692950bb` matches both the diff block and the recorded evidence). All five batch dispositions verified-closed against their named surfaces by an accepted `bounded-delta-verifier` child plus host reproduction of all seven open risk-critical obligations; no new findings; blast radius clean. Dual merge-ready with slot A; leaf advances to `D-merge`.

#### Fix Checklist

- [x] `.claude/skills/design-create-design-system/scripts/verify-satellite-tokens.mjs` now requires `--canonical-path` and runs `assertSameFileIdentity` before schema validation, but the pre-existing direct caller `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js:335` still spawns it with only `--tokens-path`. That test fails at this revision — reproduced in this pass: `satellite token gate accepts valid YAML and rejects malformed contracts`, assertion `1 !== 0`, 15 pass / 1 fail. Plan requirement: D6 / Packet P2 (`--canonical-path` identity check before schema validation) plus the `## Done Means` existing-behavior clause; also a verification gap — none of R-01..R-08 covers this file and the diff-scoped gate cannot see it because the test file itself is unchanged. Remedy: change only line 335's argv to `[script, '--tokens-path', target, '--canonical-path', target]`; do not make `--canonical-path` optional, which would violate D6.
  - [x] Acceptance check: `bun test ./.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js` reports 16 pass, 0 fail (valid-token fixture exits 0, malformed fixtures report `SATELLITE_TOKEN_SCHEMA_DRIFT`). Closed by the 2026-08-25 repair pass below: argv amended exactly as the remedy specifies, acceptance run recorded as V-13 answering new requirement R-09.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- No new advisory item from this pass. The three items carried in `### Review - A` (`AQ-CONVENTION-01`, `AQ-LEGIBILITY-01`, `AQ-MEASUREMENT-01`) stand unchanged, highest severity low; measurement coverage stands on `R-00`/V-11 full-tier `quality:maintainer` at exactly fingerprint `692950bb` plus a hand sweep over the empty changed-since-recorded slice, and this pass disputes no measurement.

## Addendum Log

- 2026-08-24: scaffolded at series materialization; awaiting planning approval.
- 2026-08-24: unified synthesis. Alignment recorded 3 conflicts and 7 unmatched rows, all unmatched answered `adopt`, escalation `none`. Fork A1 (a-F1 / b-F2, reconciliation mechanism) resolved as D2 and D3: both sides chose a producer-side write, and the ruling picks the subroutine expression over the handoff-ownership expression because only the former is registered on the phase entry. Fork A2 (a-F5 / b-F1, token home) resolved as D1 and D9 in favor of slot B's one-home framing; slot A's "two homes" wording is superseded. Fork A3 (a-F3 / b-F4, the location gate) resolved as D6, merging slot A's placement with slot B's ordering. `a-C1` was rejected as D5 on evidence neither position had: `validateWorkspaceArtifactRoot` resolves against the runtime active workspace root, so `path_class` on the shared producer input would refuse the client-brand dispatch. The precedent book (`issues/precedents.md`) is absent, so the tiebreak applied its fail-closed default — grill-locked answers first (smallest_safe_change_bias, decline_new_stores, park_on_doubt), then own judgment — and no precedent entry was appended.
- 2026-08-25: slot A inspector-1 broad first check. One required fix (reference-index rows for the three added and two changed indexed files); 3 advisory items, highest severity low; measurement gap = architecture analyzer unrun (missing `.dependency-cruiser-known-violations.json`). Reused `R-00`/`V-11` (full maintainer gate, fresh, exit 0) and `R-06`; reproduced `R-01`/`V-01`, `R-02`/`V-02`, `R-03`/`V-03`, `R-04`/`V-05`, `R-05`/`V-04`, `R-07`/`V-07`, `R-08`/`V-08`, all green. All 11 `## Risk Claims` rows answered: A1 a-F1, A1 b-F2, A2 a-F5, A3 a-F3, A3 b-F4, A4 a-F2, A7 b-F3 refuted; A2 b-F1, A5 a-F4, A8 b-F5 verified as guarded; A9 b-F6 unresolved as residual risk (no gate test exercises a repo-relative `output_path` against the runner's `cwd`). All three resolved blocked-ledger debts re-priced as paid: the two `plan-amendment` blocks bought the P2 fixture authority, and the amended fixture edit is mechanical and weakens no assertion (`validTokens: false` is used only for phases where the gate never executes); the `pre-existing-quality-failure` block is discharged because `.dependency-cruiser-known-violations.json` is now present at the repo root and `V-11` is fresh at exit 0. `C-ready -> C-fix`.
- 2026-08-25: C-fix repair pass. Slot A's one required fix applied in the worktree: three reference-index rows added beside the `test-blueprint-checkpoint-cadence` precedent row and both stale Purposes refreshed; drift audit returns `rows: []` (V-12). All seven risk-critical obligations reproduced at the post-rebase revision and `R-00` re-recorded as a fresh full `quality:maintainer` run (V-11, exit 0) after `git rebase --autostash main`; merge gate satisfied. The delta-verifier brief escalated to full-scope QA on `repair-baseline-head-moved`; the execution policy permits no QA child, so this session performed the review itself: fix verified, no new findings, the three low-severity advisory items remain advisory. Self-check evidence re-registered for the repair revision.
- 2026-08-25: second C-fix repair pass. Both open slot-A required fixes applied and acceptance-checked in the worktree: commit `b2f9d215` untracks the swept run-state artifact (`issues/run/verification` now empty in the branch tree, file still on disk untracked), and the two plan copies are reconciled byte-for-byte after correcting the false lowercase heading-case tension to the title-case wording confirmed live at `README.md:109` in both checkouts. All seven risk-critical obligations reproduced green (V-01/V-03, V-02, V-05, V-04, V-07, V-08) plus diff-scoped gate V-09 exit 0 at fingerprint `9e2a4382`. The delta-verifier brief escalated to full-scope QA on `repair-baseline-head-moved`; the execution policy permits only a bounded-delta-verifier child, so this session performed the full-scope review itself: both fixes verified closed, no missed files, no overscope, no new findings; the three low-severity advisory items remain advisory. Self-check evidence re-registered for this revision.
- 2026-08-25: slot A inspector-1 delta-scoped recheck over repair commit `7f811da1`; no broad-re-review trigger fired — the `recordedPlanHash` mismatch resolves to checkbox state plus the three plan-copy divergences now filed as a finding, not a contract amendment. Prior required fix verified closed: `bun issues/.scripts/audit-reference-index-drift.ts --worktree design-tokens-path` returns `"rows": []`, the three added rows and two refreshed Purposes match the live surfaces, and every `Related` path in them resolves. Reproduced all seven risk-critical obligations at the current revision, all exit 0: `R-01`/`V-01` (5 passed), `R-02`/`V-02` (31 passed), `R-03`/`V-03` (6 passed), `R-04`/`V-05`, `R-05`/`V-04` (3 passed), `R-07`/`V-07` (6 passed), `R-08`/`V-08` (4 passed). Reused `R-00`/`V-11` and `R-06`. Diff-scoped gate `bun run quality:maintainer:diff` exit 0 (`no gate-relevant changes`). Two new required fixes opened: the swept `issues/run/verification/.../advisory-quality-standards.md` tracking overreach, and the false `## Doc/Code Tensions` heading-case assertion plus the two-way plan-copy divergence behind it. 3 advisory items carried forward, highest severity low, none new. `C-fix -> C-fix` no-write hold.
- 2026-08-25: slot A inspector-1 delta-scoped recheck over repair commits `b2f9d215` and `91414bc5`; no broad-re-review trigger fired — the repair delta is two files (`implementation/plan.md` prose plus the untracked run-state file) and the plan hunks are confined to `## Doc/Code Tensions` line 519, the `### Quality Self-Check` inventory sentence, `## Review Addendum`, and `## Addendum Log`, none of them a contract amendment. All three prior required fixes verified closed by their own acceptance checks: drift audit returns `rows: []` (V-12); `git ls-tree -r --name-only worktree-design-tokens-path -- issues/run/verification` prints nothing while the file remains on disk untracked; and the normalized two-copy plan diff is empty with line 519 now reading title-case, confirmed live at `README.md:109` in both checkouts. Reproduced all seven risk-critical obligations at the current revision, all exit 0: `R-01`/`V-01` (5 passed), `R-02`/`V-02` (31 passed), `R-03`/`V-03` (6 passed), `R-04`/`V-05`, `R-05`/`V-04` (3 passed), `R-07`/`V-07` (6 passed), `R-08`/`V-08` (4 passed). Reused `R-00`/`V-11` (full maintainer gate, fresh, exit 0, mergeGate satisfied) and `R-06`. Diff-scoped gate `bun run quality:maintainer:diff` exit 0. One new required fix: P3's `Verbatim source:` block retains the false lowercase-heading comment at lines 443-444, the only divergence from the shipped tests (P1 and P2 blocks byte-identical). 3 advisory items carried forward, highest severity low, none new; measurement gap = no `qualitySelfCheck` in the ledger at fingerprint `aa8bc534`, inventoried by hand instead. `C-fix -> C-fix` no-write hold.
- 2026-08-25: third C-fix repair pass. Slot A's remaining required fix applied to both plan copies: P3's `Verbatim source:` two-line lowercase-heading comment replaced with the shipped file's single corrected line; extracting plan.md's third ```ts block and diffing it against `.claude/hooks/tests/test-satellite-token-edge-registration.ts` reports no hunk, and the only remaining "headings are lowercase" text is the finding's own quotation in `## Review Addendum`. All seven risk-critical obligations answered at the post-repair revision (V-02/V-03 rerun green, R-01/R-04/R-05/R-07/R-08 re-keyed to standing fresh certificates) and diff-scoped gate V-09 exit 0. The delta-verifier brief escalated to full-scope QA on `findings-scope-unclear`; the execution policy permits only a bounded-delta-verifier child, so this session performed the review itself over the one-file repair delta: fix verified closed, no missed files, no overscope, no new findings; the three low-severity advisory items remain advisory. Self-check evidence registered for the final revision.
- 2026-08-25: slot A inspector-1 delta-scoped recheck over repair commit `a40027e0`; no broad-re-review trigger fired — the delta is one file (`implementation/plan.md`), the P3 comment plus review bookkeeping, amending no contract, and no changed file the open finding did not call for. No spawn API in this pane, so the lens ran here with no ledger child row. The remaining required fix is verified closed: the plan's third ```ts block now diffs clean against `.claude/hooks/tests/test-satellite-token-edge-registration.ts` (75 lines, no hunk), P1 and P2 blocks likewise byte-identical, and the surviving "headings are lowercase" text is only the finding's own quotation. The three earlier fixes re-confirmed stable: drift audit `rows: []` (V-12), `git ls-tree` prints nothing under `issues/run/verification`, the two plan copies are byte-identical outside `## Review Addendum`, and the title-case heading is live at `README.md:109` in both checkouts. Reproduced all seven risk-critical obligations at this revision, all exit 0: `R-01`/`V-01` (5 passed), `R-02`/`V-02` (31 passed), `R-03`/`V-03` (6 passed), `R-04`/`V-05`, `R-05`/`V-04` (3 passed), `R-07`/`V-07` (6 passed), `R-08`/`V-08` (4 passed). Reused `R-00`/`V-11` and `R-06`/`V-06`. Diff-scoped gate `bun run quality:maintainer:diff` exit 0. Audited the merge gate rather than taking `satisfied` on trust: V-11 carries `revisionFingerprint` `aa8bc534` against observed `888dd140`, which `verification-freshness.ts` correctly preserves because the intervening delta is entirely under the `issues/open/` bookkeeping prefix, and full-tier requirements are exempt from risk-critical reproduction by the same module — so the gate is genuine, not a stale citation. Measurement gap from the prior pass closed: `qualitySelfCheck` is valid at fingerprint `888dd140`. No findings. 3 advisory items carried forward, highest severity low, none new. Residual risk: `A9 b-F6` unresolved. Verdict merge-ready; `C-fix -> C-ready`.
- 2026-08-25: slot B inspector-2 delta-scoped verification (first inspector-2 pass; phase entered at `C-ready`, changed-since-recorded slice empty). One accepted `bounded-delta-verifier` child on attempt 1 (ledger row `check-review`/b/judge). Batch dispositions all verified-closed against opened surfaces: F1 reference-index rows and refreshed Purposes match live behavior with resolvable Related paths; F2 run-state artifact untracked while still on disk; F3 title-case tension wording correct in both plan copies against live `README.md:109`; F4 P3 verbatim block matches the shipped edge-registration test. Reproduced in this pane, all exit 0: `R-01`/V-01 (5), `R-02`/V-02 (31), `R-03`/V-03 (6), `R-04`/V-05 PASS, `R-05`/V-04 (3), `R-07`/V-07 (6), `R-08`/V-08 (4); reused `R-00`/V-11 (mergeGate satisfied at fingerprint `888dd140`) and `R-06`; diff-scoped gate exit 0 (`no gate-relevant changes`). One new required fix: `pipeline-contract.test.js:335` calls the verifier without the now-required `--canonical-path` and fails live (15 pass / 1 fail); blast-radius reading found no other stale caller (gate registration passes both flags; consumers unchanged). Residual `A9 b-F6` confirmed correctly classified unresolved, not blocking. Verdict not yet merge-ready; `C-ready -> C-fix`.
- 2026-08-25: repair pass for slot B's required fix. `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js:335` argv amended to pass `'--canonical-path', target` exactly as the remedy specifies; `--canonical-path` stays required (D6 preserved). Acceptance green on first run: 16 pass / 0 fail, recorded as V-13 answering newly registered requirement R-09, closing the verification gap the finding named. All seven risk-critical obligations answered at the post-repair revision (R-01/R-02/R-03/R-05/R-07/R-08 reproduced exit 0; R-04 reused its standing certificate via skipped-unchanged, blueprint untouched by the delta) and diff-scoped gate re-recorded exit 0 (`no gate-relevant changes`) at fingerprint `4183f1c9`. The delta-verifier brief escalated to full-scope QA on `findings-scope-unclear`; the execution policy permits only a bounded-delta-verifier child, so this session performed the review itself over the one-file repair delta plus fresh full-scope checks: fix verified closed, blast-radius grep confirms no remaining stale caller (gate registration and the location-gate test both pass two flags), no missed files, no overscope, no duplication or convention drift, no new findings; the three low-severity advisory items remain advisory. Self-check evidence registered for this revision with the inventory extended to name the test-only argv amendment.
- 2026-08-25: slot A inspector-1 recheck over the post-bounce repair delta `90baa67e`, `f4376172`, `788032b5` (packet generated broad at phase `C-ready`; no broad-re-review trigger fired — the delta is one argv literal in an existing `pipeline-contract.test.js` test, the untracking of generated run state, and `issues/open/` plan prose). No spawn API in this pane, so the lens ran here with no ledger child row. Slot B's required fix verified closed: the one-line remedy was followed exactly, `--canonical-path` stays required so D6 is preserved, and coverage is unweakened — passing the same path makes `assertSameFileIdentity` fall through and the four fixtures still decide on schema. Independent blast radius: the only callers of `verify-satellite-tokens.mjs` are `verification-gates.json` (both flags), `test-satellite-token-location-gate.ts`, and this test; no stale caller remains. Reproduced at this revision, all exit 0: `R-01`/`V-01` (5), `R-02`/`V-02` (31), `R-03`/`V-03` (6), `R-04`/`V-05` PASS, `R-05`/`V-04` (3), `R-07`/`V-07` (6), `R-08`/`V-08` (4), plus `R-09`/`V-13` (16 pass, 0 fail) reproduced beyond the `reproduce` floor because it is the delta's own acceptance. Reused `R-00`/`V-11` and `R-06`/`V-06`; `V-11` is a full-tier run recorded at exactly the observed fingerprint `692950bb`, so the merge gate is genuine rather than carried. Diff-scoped gate `bun run quality:maintainer:diff` exit 0. All three resolved blocked-ledger debts re-priced as paid: the two `plan-amendment` blocks bought the P2 fixture authority and that fixture edit weakens no assertion (31 pass), and the `pre-existing-quality-failure` block is discharged because the dependency-cruiser baseline is present in both checkouts and `V-11` is green. All 11 `## Risk Claims` rows re-answered against a revision whose ten implementation files are byte-identical to the revision they were first answered at; dispositions unchanged, `A9 b-F6` still unresolved as residual risk. One new finding: the `.claude/docs/reference-index.md` repair that closed this cycle's first required fix is absent from the branch — `worktree-design-tokens-path` has no commit touching that file, the rebuild into `2b1ff7a6` dropped it, and the drift auditor returns the same three `added` rows. Non-blocking at `reviewRounds` 2, so seed-filed as `issues/open/reference-index-rows-lost-in-branch-rebuild.md` and checked off under `## Bounce Cap` rather than bounced; the loss is confined to that one repair, every other cycle fix is present. 3 advisory items carried forward, highest severity low, none new; measurement gap = no `qualitySelfCheck` in the ledger at fingerprint `692950bb`, covered instead by the full `quality:maintainer` run at that fingerprint plus a hand sweep over the delta. Verdict merge-ready; phase already `C-ready`, so no `transition`.
- 2026-08-25: slot B inspector-2 delta-scoped verification (second inspector-2 pass; phase `C-ready`, `changedSinceRecorded` empty, fingerprint `692950bb` matching both diff block and recorded evidence). One accepted `bounded-delta-verifier` child on attempt 1 (ledger row `check-review`/b/judge). All five batch dispositions verified-closed against opened surfaces: B1 argv fix present at `pipeline-contract.test.js:335` with `--canonical-path` still required (D6 preserved, R-09/V-13 standing); B2 branch tree empty under `issues/run/verification` while the advisory file remains on disk untracked; B3 title-case wording correct in both plan copies against live `README.md:109`, plan copies reconciled outside `## Review Addendum`; B4 P3 verbatim block byte-identical to the shipped edge-registration test; B5 seed `issues/open/reference-index-rows-lost-in-branch-rebuild.md` exists with accurate content and the drift auditor returns exactly its three `added` rows. Reproduced in this pane, all exit 0: `R-01`/V-01 (5), `R-02`/V-02 (31), `R-03`/V-03 (6), `R-04`/V-05 PASS, `R-05`/V-04 (3), `R-07`/V-07 (6), `R-08`/V-08 (4); reused `R-00`/V-11 (full-tier merge gate satisfied at exactly fingerprint `692950bb`), `R-06`, and `R-09`/V-13; diff-scoped gate exit 0 (`no gate-relevant changes`). Blast radius: callers are `verification-gates.json`, `test-satellite-token-location-gate.ts`, and `pipeline-contract.test.js`, every successful caller passes both flags, no stale consumer. Residual `A9 b-F6` confirmed correctly classified unresolved, not blocking. No new findings; 3 advisory items carried forward, highest severity low, none new. Verdict merge-ready; dual with slot A; leaf advances to `D-merge`.
