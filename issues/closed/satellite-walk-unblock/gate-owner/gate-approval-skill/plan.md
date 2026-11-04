# Plan: gate-approval-skill

Plan for the `gate-approval-skill` leaf under epic `satellite-walk-unblock` (issue #515).
A blueprint phase may name the skill that owns its checkpoint's approval through an
optional `approval_skill` field; a generic `Approve`/`A`/`approved.` or
`CHECKPOINT OVERRIDE: SKIP` on a gate carrying it is refused with a reply naming that
skill, and `admin-satellite-approve` still resolves the same armed gate.

## Read-first

- `brief.md`, `design.md` (this folder) — done-criteria and locked fork decisions.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleCheckpoint` (~:141),
  `handleCheckpointOverride` skip path (~:213-237).
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts` — `armManualCheckpointGateForPhase`
  (~:237-247), `transientSkipTarget` (~:266-288), `unrunCheckpointSkipTarget`,
  `resolveGateTransition`, `setCheckpointGate`.
- `.claude/hooks/infrastructure/hook-state-core.ts:51` — `CheckpointGateState`.
- `.claude/hooks/posttool/posttool-core.ts:~410-428` — completion-time gate record build.
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase` (:47-61), `normalizePhase`
  (:305-326), `optionalString`.
- `.claude/schemas/blueprint.schema.yaml` — `phases` `item_fields`.
- `.claude/hooks/validation/validate-yaml-frontmatter.ts` — `SchemaItemFieldRules` (:42),
  unknown-phase-field pre-legacy scan (:192-202), `isLegacy` early return (:204-208),
  item_fields type checks (:330-360).
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — `network-human-gate` (:75-78).
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` — `approveSatelliteGate`
  calls `resolveCheckpointGate({action:'approve'})`.
- Tests: `.claude/hooks/tests/checkpoint-skip.test.ts` (harness + blueprint fixture),
  `.claude/hooks/tests/resolve-gate.test.ts` (renderer approval fixture),
  `.claude/hooks/tests/validate-yaml-frontmatter.test.ts` (schema boundary fixture).
- Docs naming checkpoint semantics: `.claude/docs/phase-lifecycle.md:36`,
  `.claude/workflow/orchestrator/interaction-checkpoints.md:284-288`,
  `.claude/workflow/orchestrator/invoke-contract.md:115`.

## Decisions

- **D1 — Field declaration.** `ParsedPhase` gains `approval_skill?: string`; `normalizePhase`
  populates it with `optionalString(phase.approval_skill)`, so a non-string value is silently
  dropped at parse (schema validation is the refusal surface, not the parser, per the
  `checkpoint === true` / `parallelizable === true` normalization style).
- **D2 — Gate record field.** `CheckpointGateState` gains `approval_skill?: string`. Gates
  armed before this change lack the field and behave exactly as today (design lock).
- **D3 — Copy at every record production.** `approval_skill` is copied from the `ParsedPhase`
  at all three sites that construct a gate record: `armManualCheckpointGateForPhase`
  (hook-state-checkpoint.ts), `transientSkipTarget` (hook-state-checkpoint.ts), and the
  completion-time record in `posttool-core.ts`. Design names the first two; posttool-core
  is the third gate-shaped producer the design's own enumeration misses — without it a
  `checkpoint: true` skill phase carrying `approval_skill` would arm unprotected. It is the
  same act ("arming a checkpoint gate copies the field"), not widened scope.
- **D4 — Prompt refusal, approve path.** In `handleCheckpoint`, inside the existing
  `decision.action === 'approve'` branch and before `deliverableRefusal`, a gate whose
  `approval_skill` is set is refused: emit BLOCK, write `additionalContext` naming the
  skill (e.g. `Phase "network-human-gate" is approved only through admin-satellite-approve;
  run that skill with its arguments; this prompt resolved nothing`), return true, gate
  stays armed, state unchanged. `review`/`changes`/`stop` are unchanged (design: "other
  replies and phases are unchanged").
- **D5 — Prompt refusal, skip path.** In `handleCheckpointOverride`, after the persisted-
  gate guards and `target` is computed (`gate ?? unrunCheckpointSkipTarget()`) and before
  `deliverableRefusal`, a `target` carrying `approval_skill` is refused the same way.
  This covers both the persisted gate and the transient skip target for an unrun phase
  (design correction: transientSkipTarget also carries the field), because the check reads
  the record shape, not its provenance.
- **D6 — Real blueprint.** `satellite-network-v2.md` phase `network-human-gate` gains
  `approval_skill: admin-satellite-approve` and frontmatter gains `_schema_version: "1.0.4"`.
  The pin is required for criterion 5 to hold for this blueprint: `validateFrontmatter`
  returns early on legacy-version docs before item_fields type checks, so an unpinned
  blueprint's bad `approval_skill` value would be silently dropped (see limitation L1).
- **D7 — Schema.** `blueprint.schema.yaml` version `1.0.3` -> `1.0.4` (the
  `test:schema-version-bumps` producer gate requires it since file bytes change);
  `phases.item_fields` gains `approval_skill: { type: string, required: false,
  always_check_type: true, pattern: "^[a-z][a-z0-9-]*$" }`. The pattern matches existing
  skill-name fields (`browser_packs` items, `invokes_blueprint`); a wrong-shaped value
  would name no runnable skill.
- **D8 — Legacy-gap closure.** `SchemaItemFieldRules` gains optional `always_check_type?: boolean`;
  in `validateFrontmatter`'s pre-legacy `phaseFields` scan, alongside the unknown-field error,
  a present item key whose rules carry `always_check_type: true` and `type: 'string'` also
  errors `phases[i].<key>: must be a string` when `typeof value !== 'string'`. This is the
  only field opt-ed in; generic strictness for old pins is not changed (would refuse
  pre-existing blueprints pinned below a field's version for fields that long predate
  type checking). Without it, criterion 5 fails for every unpinned or low-pinned
  blueprint — `normalizePhase` would silently drop the malformed value and the gate
  would arm unprotected, the same silent class this leaf exists to remove.
- **D9 — Test helper.** `setCheckpointGate` gains an optional `approvalSkill?: string`
  parameter copied onto the built record, so tests seed the same shape arming produces.
- **D10 — Nothing else touches the gate.** `resolveGateTransition`,
  `resolveCheckpointGate`, `checkpoint-gate.ts` enforcement rule, `reconcileChecked`,
  `enter-blueprint.ts` and `admin-satellite-approve`/`admin-satellite-reject` read no new
  field: `resolveCheckpointGate` resolves any action unconditionally, which is exactly the
  mechanism `admin-satellite-approve` uses — the refusal lives at the prompt layer only.

## Interface / consumer audit

Every reader of `CheckpointGateState`: `getCheckpointGate` consumers in
`userprompt-controls.ts`, `enforcement/rules/checkpoint-gate.ts`, both `resolve-gate.ts`
skill scripts, `run-fixture-network.ts` / `v2-entry-phases.test.ts` /
`test-satellite-network-blueprint.ts` seeders, `reconcileChecked` phase remap (mutates
`phaseIndex`/`phase_entered_at` in place; preserves the rest of the record),
`resolveGateTransition` (reads `status`, `phase`, `phaseIndex`, `blueprint`,
`phase_entered_at`; an added optional field changes none of them). `syncPendingCheckpoint`
writes a fixed yaml block from `phase`/`skill` only. Confirmed: an added optional field is
inert for every existing reader; only the two prompt handlers added in D4/D5 read it.

## Waves

- **W1U1 — Schema + validator** (owns: `.claude/schemas/blueprint.schema.yaml`,
  `.claude/hooks/validation/validate-yaml-frontmatter.ts`,
  `.claude/workspaces/seo/blueprints/satellite-network-v2.md`,
  `.claude/docs/phase-lifecycle.md`,
  `.claude/workflow/orchestrator/interaction-checkpoints.md`,
  `.claude/workflow/orchestrator/invoke-contract.md`). Implements D6, D7, D8 + doc lines.
- **W1U2 — Runtime plumbing + prompt refusals** (owns: `.claude/hooks/infrastructure/
  phase-actor.ts`, `.claude/hooks/infrastructure/hook-state-core.ts`,
  `.claude/hooks/infrastructure/hook-state-checkpoint.ts`,
  `.claude/hooks/posttool/posttool-core.ts`,
  `.claude/hooks/userprompt/userprompt-controls.ts`). Implements D1-D5, D9, D10.

Waves: one wave, two units — owned paths disjoint, no shared test resource, no ordering
dependency (the units land different files; tests exercise the union). New test files are
written and committed in this plan pass, before product code.

Affected docs: `.claude/docs/phase-lifecycle.md` (one line: `approval_skill` names the
skill that owns approval; generic approve/skip refused), `.claude/workflow/orchestrator/
interaction-checkpoints.md` (A/Approve + SKIP bullets each gain the `approval_skill`
refusal), `.claude/workflow/orchestrator/invoke-contract.md` (SKIP row gains the refusal).
No agent docs affected.

## Done-criteria -> observation -> proof command

### C1 — Generic approve refused on armed approval_skill gate

With `network-human-gate` armed (carrying `approval_skill: admin-satellite-approve`),
prompts `Approve`, `A`, `approved.` each leave `checkpoint_gate` armed, `state.md`
unchanged, and the reply names `admin-satellite-approve`. Before: each advanced to
`per-site-domain-purchase`.

- Boundary: real `userprompt-controls.ts` UserPromptSubmit entry point spawned by bun
  against real hook-state + state.md in a temp repo (checkpoint-skip.test.ts harness).
- New test: `checkpoint-approval-skill.test.ts` case T1 — seeds blueprint state at
  `network-human-gate`, arms the gate through the real `resolveGateTransition` skip on the
  preceding checkpoint phase (proving the D3 arming copy end-to-end), then sends each
  prompt; asserts gate still armed, state.md byte-identical, stdout names
  `admin-satellite-approve`.
- Conditions checked: "leaves the gate armed" (D2, D4) — gate record identity +
  `awaiting_user` asserted, not just presence; "phase unchanged" — state.md bytes
  compared, not just `phase:` line; "reply names the skill" — stdout contains
  `admin-satellite-approve`, and the prior decision loop covers all three alias prompts
  through the same armed gate (refusal leaves it live).
- Command: `akrogon run-check --name approval-skill-tests -- bun test --timeout=60000
  ./.claude/hooks/tests/checkpoint-approval-skill.test.ts`
- Red on base: prompts currently resolve the armed gate and advance state; the armed-gate
  assertion and the skill-name assertion both fail. Deliberate-break run at planning:
  none needed beyond base (the broken behavior *is* base).
- Size: minutes. Rerun: when `userprompt-controls.ts`, `hook-state-checkpoint.ts`,
  `phase-actor.ts`, `posttool-core.ts`, or the seeded blueprint frontmatter change —
  inputs are the spawned hook, copied `satellite-network-v2.md`, and test fixture;
  replayed by the same bun test.

### C2 — Skip refused, persisted and transient

`CHECKPOINT OVERRIDE: SKIP` on the armed gate is refused identically, and on an unrun
`network-human-gate` (no persisted gate, transient target) is refused identically:
gate/state unchanged, reply names `admin-satellite-approve`.

- Same file, cases T2 (armed gate) and T3 (unrun phase, transient target via
  `unrunCheckpointSkipTarget`).
- Conditions checked: the check reads the record field on both producers (D3 transient
  copy, D5 ordering before `deliverableRefusal` and before `resolveCheckpointGate`) —
  T3 fails if `transientSkipTarget` drops the field or if the skip path checks only the
  persisted gate; `checkpoint_outcomes` empty and state.md bytes unchanged prove nothing
  resolved.
- Command: same as C1.
- Red on base: skip currently advances through the checked transition.
- Size: minutes. Same rerun triggers as C1.

### C3 — Owning skill still resolves

`admin-satellite-approve`'s `resolve-gate.ts` (`approveSatelliteGate`) resolves the same
armed `approval_skill` gate, records approval + caps (`purchase_approval`,
`gate_opened_at`), and advances the phase to `per-site-domain-purchase`.

- Boundary: `resolve-gate.test.ts` renderer fixture — real `approveSatelliteGate` against
  seeded 0.4.0 ledger + reviews + real hook-state/state.md. New case T4 seeds the gate
  with `approval_skill: 'admin-satellite-approve'` (D9 helper) and asserts
  `getCheckpointGate() === null`, ledger `purchase_approval` recorded with caps, and
  workspace state.md advanced past `network-human-gate`.
- Conditions checked: "still resolves" — the resolution path must ignore the field (D10);
  a case that fails if `resolveGateTransition` or `resolve-gate.ts` were to honor
  `approval_skill`. Shown red at planning by a temporary edit in
  `resolveGateTransition` (`liveGate.approval_skill -> invalid-gate`), discarded before
  the test commit; red output recorded below.
- Command: `akrogon run-check --name resolve-gate-tests -- bun test --timeout=120000
  ./.claude/hooks/tests/resolve-gate.test.ts`
- Size: minutes (renderer fixture hashing). Rerun: when `hook-state-checkpoint.ts`
  transition logic, `resolve-gate.ts`, or the gate record shape changes.

### C4 — Gate without approval_skill still approves

Existing tests prove it: `checkpoint-skip.test.ts` "SKIP at backlink-review ... approve
advances to backlink-promote" (seeded manual gate without the field -> `APPROVE` ->
advanced) and "qualified batch handoff ... approval" (`worker_gate` -> `APPROVE` ->
`manual_gate`). No new test.

- Command: `akrogon run-check --name checkpoint-skip-tests -- bun test --timeout=120000
  ./.claude/hooks/tests/checkpoint-skip.test.ts`

### C5 — Non-string approval_skill refused by blueprint validation

`validateYamlFrontmatter` on a blueprint whose phase sets `approval_skill` to a non-string
returns `allowed: false` naming `phases[i].approval_skill`; a string value validates.
Holds at every declared `_schema_version` (none, 1.0.0, 1.0.4) because of D8.

- Boundary: `validate-yaml-frontmatter.test.ts` fixture `validateBlueprint`.
  New case T5a: `approval_skill: 3` (and `_schema_version` variants including unpinned)
  refused with `must be a string`. T5b: `approval_skill: admin-satellite-approve` allowed.
- Conditions checked: the pre-legacy ordering (D8) — a third case at `_schema_version:
  "1.0.0"` (legacy pin) proves the refusal is not skipped for old docs; the `isLegacy`
  early return is the exact condition a naive schema-only addition would break.
- Red on base: the string-acceptance assertion fails (unknown phase field error, allowed:
  false for the wrong reason); the non-string-at-current-version case is refused with the
  wrong message (assert on `must be a string` fails).
- Command: `akrogon run-check --name frontmatter-tests -- bun test
  ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`
- Size: seconds. Rerun: on changes to `blueprint.schema.yaml` or
  `validate-yaml-frontmatter.ts`.

### Cheap gate

`checks.cheap` (install + guard + `framework:verify:cheap`, which includes
`test:schema-version-bumps` proving the 1.0.4 bump is present): run at implement end via
`akrogon verify`, not rerun here.

## Decision x condition matrix

- D3 copies the field at all three record producers; C1 arms through the real transition
  (would catch a missing arm-copy), C2/T3 catches a missing transient copy; posttool copy
  has no direct case — traced: its gate never appears in these tests, and the copy is one
  line on a record the same tests' schema already type-checks; residual risk accepted and
  noted (the seeded-record tests cover refusal behavior, and arming-shape parity is a
  one-line constructor read).
- D4/D5 refusals precede `deliverableRefusal` — T1/T2 assert the reply names the skill
  and not a verification failure even with zero dispatch records (deliverable check is a
  no-op there anyway; ordering asserted by reply content).
- D8 — T5's legacy-pin case fails if `always_check_type` is skipped for legacy docs.
- D10 — T4 red-proofed with a temporary `resolveGateTransition` honoring the field.

## Known limitations

- **L1**: blueprints pinned at legacy `_schema_version` get the `approval_skill` type
  refusal only through D8's `always_check_type`; other fields' type rules remain
  legacy-skipped as before (unchanged compatibility contract).
- **L2**: the refusal names the skill but does not inject its arguments; the operator runs
  `/admin-satellite-approve` (or its aliases) per skill docs — matching the locked design
  ("tells the operator to run the owning skill").
- Posttool-armed `approval_skill` copying (D3) is untested end-to-end; see matrix.

## Red results (recorded at planning)

Tests committed on the leaf branch before product code (commit bbc2d01be, with the
`Test-Change` trailers the trailer rule requires for the two extended files).

- `check approval-skill-tests: 1` — all 5 new cases red on base.
  T1-T2 (generic approve x3 + armed skip) fail at the arming-copy assertion
  `armed gate carries the phase approval_skill: Expected "admin-satellite-approve",
  Received: undefined` — real reconcile-arming produces an unprotected gate today.
  T3 (unrun skip) fails on `reply names the owning skill`: base stdout shows
  `"Checkpoint skipped for \"network-human-gate\" — advanced to \"per-site-domain-purchase\"."`
  — the #515 bug, reproduced at the transient skip target. (Test file: T1/T2 show red
  first at the record copy, so the refusal-path assertions run only once the copy lands.)
- `check frontmatter-tests: 1` — T5 cases red on base:
  `legacy pin`/`current pin`/`unpinned` non-string cases are refused with the wrong
  reason `phases[0].approval_skill: unknown phase field` (expected
  `must be a string`); the string-acceptance case fails `allowed: Expected true,
  Received: false`.
- `check resolve-gate-tests: 0` — T4 is a preservation criterion, green on base by
  design (`approval_skill` not yet on the record type, so the seeded field is inert);
  red shown at planning through a temporary edit — `setCheckpointGate` accepted
  `approvalSkill` and `resolveGateTransition` refused any gate carrying
  `approval_skill` — producing `approval_skill gate resolved by the owning skill:
  Expected: true, Received: false` (run fef93d73, discarded before the test commit).
- `check checkpoint-skip-tests: 0` — 15/15 pass; criterion 4 (approve on a
  fieldless gate still advances) already covered.

Log paths: implementation/check-*-17935162*.log under this leaf folder
(`check approval-skill-tests: 1 .../check-approval-skill-tests-1793516260624-890289.log`,
`check frontmatter-tests: 1 .../check-frontmatter-tests-1793516265779-892163.log`,
`check resolve-gate-tests: 1 .../check-resolve-gate-tests-1793516292533-910361.log`,
`check resolve-gate-tests: 0 .../check-resolve-gate-tests-1793516302355-912096.log`,
`check checkpoint-skip-tests: 0 .../check-checkpoint-skip-tests-1793516313893-914493.log`).
