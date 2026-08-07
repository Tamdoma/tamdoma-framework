# Planning Brief

Seed: `issues/open/park-shape-unsatisfiable.md`

Status: planning approved and synthesized; amended 2026-08-07 under block `b722b784-419a-4fa7-829f-0f3c32d4ce63` (D10 verification gate). The implementation join and every earlier fidelity verdict are invalidated until implementation synthesis and the fidelity audit are refreshed.

## User Intent Snapshot

**Requested change** — Make the park step's parked-handoff validation stop asserting a routing dimension it does not consume, so that any handoff the dispatch layer accepts can also be parked across a context boundary.

**Outcome sought** — A focused, single-purpose continuation that names exact execution targets on a blueprint phase declaring no target controller can be parked through `admin-create-resume-state` without violating any documented assertion, and resumed with full fidelity in the next session.

**Why this matters now** — The conflict fires at a context boundary, when the operator has already decided to stop. The worker's only two moves are halt (destroying operator-directed work at exactly the moment it becomes unrecoverable) or proceed while violating a documented assertion. The park that surfaced this survived only because the worker classified the assertion as unsatisfiable rather than merely unmet and recorded the deviation; a stricter implementation would have been correct by the letter of its contract and destroyed the work.

**Constraints and exclusions** — Do not relax the check that a parked handoff is unauthorized (`armed_gate` requires `user_confirmation.proceed: false`; `reentry_reference` requires a finalized ledger record). Do not weaken `validateBlueprintContinuity`'s target-controller rule. Do not resolve this by requiring operators to hand-edit a handoff's `mode` before parking, which would make the artifact misstate how the work must actually be dispatched. The specific park that surfaced this is already remediated locally and is out of scope. Sibling issue `output-declaration-unrepresentable` covers a different unrepresentable park shape — plan them jointly, do not merge them.

**Decision trigger** — Planning is complete when both consultants agree on: (a) what the park step's parked-handoff validation is actually allowed to assert, (b) whether the shared vocabulary between parkability and dispatchability is a code primitive or a documented contract, and (c) the shape and reach of the joint intersection test. All three are settled below; see `## Decision`.

## Scope

Named live surfaces this issue touches or reads.

The park-side assertion (the surface that owns the fix):

- `.claude/skills/admin-create-resume-state/SKILL.md`
  - Step 2 "Validate Parked Handoff", item 4 (L71) — `Validate $schema: "handoff-v1", mode: "blueprint", and the selected role without inferring it.` This is the blueprint-mode assertion at issue and the only clause this issue rewrites.
  - Step 2 items 5-7 (L72-74) — the role conditions (`armed_gate` / `reentry_reference`) that are load-bearing and stay byte-unchanged.
  - Step 3 (L76-98) — the resume-state write. Nothing here reads `mode`.
  - Step 4 (L100-108) — parks workspace runtime state and keeps `mode: blueprint`. This is the *workspace runtime state's* mode, a different field on a different artifact from the parked handoff's `mode`. This distinction is load-bearing for the test design; see D5.
  - Halt table (L123-132) — `INVALID_HANDOFF` is the code the assertion raises; unchanged.

The dispatch-side rule (explicitly not changed):

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - `validateBlueprintContinuity` (L199-247) — gated on `h.mode === 'blueprint'` (L206). At L233-236 it errors `handoff-subroutines-without-phase-controller: handoff.subroutines is non-empty but blueprint phase declares none`. This is the rule that forces exact-target work off blueprint mode when the phase declares no `subroutines:`.
  - `resolveHandoffPhaseContext` (L173-197) — returns early for non-blueprint handoffs (L178-180), which is why direct mode escapes the rule entirely.
  - Mode enum (L1156-1157) — `blueprint` and `direct` are the only legal values.
  - `validateBlueprintModeContext` (L1224-1231) — blueprint mode additionally requires `blueprint` and `phase`; nothing forbids a direct-mode handoff from also carrying them.
  - `validateObjective` (L1250-1256) — a non-empty `objective` is required in blueprint mode and only warned in direct mode.

Consumers of the parked handoff after the boundary (evidence that `mode` is unconsumed):

- `.claude/schemas/resume-state.schema.yaml` (v1.2.0) — the full field list. It carries `parked_handoff_role`, path, digest, dispatch cue, registers. There is no mode field anywhere in the schema.
- `.claude/hooks/validation/freshness-predicates.ts`
  - `predicateParkedHandoffRole` (L253-283) — the executable post-boundary role check. Reads the resume state's `parked_handoff_role`, resolves `next_phase_handoff_path`, and checks malformed JSON, then `user_confirmation.proceed !== false` for `armed_gate`, or handoff `id` plus a finalized `getAuthorizedHandoff` record for `reentry_reference`. The file contains no `mode` reference at all.
  - `evaluateResumeReadiness` (L285-305) — the predicate chain the resume path runs.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — `## Park Before Compact` (L11-19) selects the park shape as `armed_gate` or `reentry_reference` only; `## Resume After Compact` step 4 (L26) re-verifies path, digest, timestamp, and role condition. Mode appears in neither.
- `.claude/workflow/orchestrator/startup.md` L156-157 — the same resume readiness check: path, digest, freshness timestamp, park role.

The documented dispatch contract (source of the live contradiction repaired by D4):

- `.claude/workflow/skill-shape-contract.md` `### Mode-Independent Dispatch` (L78-96) — L80 states the dispatch discriminator is `handoff.subroutines`, not `handoff.mode`; L82 states non-empty targets are mandatory exact ordered execution; the origin table row at L92 reads `Blueprint follow-up dispatch inside an active phase | omitted or empty unless explicitly targeted | delegated local planning`; L96 states `handoff.mode` remains first-class for non-dispatch concerns.
- `.claude/workflow/orchestrator/invoke-contract.md` L54, L101, L118 — `--subroutines` is repeatable and a non-empty ordered array is mandatory exact execution.

Test surfaces (placement settled by D5 and D6):

- `.claude/hooks/tests/test-resume-state-contract.ts` — resume-state versions, park roles, freshness predicates, resume-dispatch blocking. Its fixture (L13-22) creates a temp project root and copies only `.claude/schemas` files plus a `.claude/workflow/templates` directory; it does not materialize the skill registry, workspace blueprints, or effective-phase inputs. It already reads the real `admin-create-resume-state/SKILL.md` source for normative prose assertions (L497-502).
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — subroutine handoff validation. Its fixture copies the `skills`, `schemas`, `workflow`, `workspaces`, and `extensions` subtrees (L24), establishes active blueprint and workspace state (`writeBlueprintState` L50, `writeWorkspaceState` L64, `writeActiveWorkspaceState` imported from the shared harness at L46), invokes the real `validateHandoffSchema`, and owns the existing matching/missing/unexpected phase-target fixtures.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `createTempProjectRoot` (L28-49), the shared fixture-root primitive both suites use.
- `.claude/docs/reference-index.md` — rows for every materially re-described file.

## Non-Goals

- Relaxing the unauthorized-handoff guard in either park role.
- Weakening, narrowing, or exempting `validateBlueprintContinuity`'s target-controller rule.
- Requiring or documenting an operator hand-edit of a handoff's `mode` before parking.
- Retroactive remediation of the specific park that surfaced this.
- Merging this issue with `output-declaration-unrepresentable`.
- Introducing a general "acknowledged deviation" override in park or dispatch validation.
- Introducing any production parkability predicate, schema field, fallback path, or validator exemption.
- Deciding whether the documented mode-independent-dispatch contract is correct on the merits. This issue records that doc and code disagree and repairs the doc to describe the code; arguing the code should change instead is a separate issue.

## Deliverables

- A corrected parked-handoff validation contract in `admin-create-resume-state/SKILL.md` Step 2 asserting only what the park step depends on, plus an explicit statement that routing mode is not consumed.
- A repaired `skill-shape-contract.md` `### Mode-Independent Dispatch` section that separates worker execution semantics from handoff admission semantics, with the validator untouched.
- A bidirectional static contract assertion over the sliced Step 2 section.
- A table-driven encoding matrix asserting `dispatchable ⇒ parkable` across the full cross product, using the real validator and the real role predicate.
- `.claude/docs/reference-index.md` rows updated for every materially re-described file.

## Inputs Reviewed

- `issues/open/park-shape-unsatisfiable.md` (seed report).
- The live surfaces enumerated under `## Scope`, read across the import grounding pass, both position passes, and both rebuttal passes.
- `.claude/docs/reference-index.md` (partial: lines 1-156 read directly; the skills, workflow, schema, and hooks rows for this issue's anchors located by targeted search rather than full read).
- `issues/open/output-declaration-unrepresentable.md` (sibling seed, first 30 lines — enough to confirm it is a distinct park-artifact expressiveness defect).
- `package.json` verification-script graph (`hooks:verify`, `hooks:verify:core`, `hooks:selftest`, `hooks:parity`, `framework:verify:core`).

## Findings

**F1 — The empty intersection is real, and both consultants confirmed it independently.** The park side (`SKILL.md:71`) requires `mode: "blueprint"`. The dispatch side (`validate-handoff-schema.ts:233-236`, inside a function gated on blueprint mode at L206) refuses a blueprint handoff carrying non-empty `subroutines` when the resolved phase declares none. For an exact-target continuation on such a phase, no encoding satisfies both. The seed's characterization is exact.

**F2 — The asserted value is provably unconsumed.** No park-artifact consumer reads `mode`: `resume-state.schema.yaml` v1.2.0 has no mode field; `compact-boundary-resume.md:14,26` and `startup.md:157` re-verify path, digest, freshness, and role; `freshness-predicates.ts` contains no `mode` reference anywhere. `SKILL.md:45` states the skill does not dispatch. The assertion constrains a dimension the enforcing step does not use.

**F3 — The forced direct-mode encoding is not validation-poor.** Both consultants reached this independently. `validateBlueprintModeContext` (`validate-handoff-schema.ts:1224-1231`) requires `blueprint` and `phase` only when mode is blueprint; nothing forbids a direct handoff from carrying them, and `resolveRequestedTarget` (`validate-phase-sequence.ts:319-336`) resolves the target from those fields rather than from `handoff.mode`. So `mode: direct` + `blueprint` + `phase` + non-empty `subroutines` keeps full phase-sequence validation while escaping `validateBlueprintContinuity`. This closes the open question the imported brief carried. Two residual costs: `objective` is required in blueprint mode and only warned in direct mode (`validate-handoff-schema.ts:1250-1256`), and omitting `phase` on a direct handoff can hit `resolveNamedPhase`'s ambiguity branch (`validate-phase-sequence.ts:296-301`) when the target skill appears in more than one phase — carrying `phase` avoids it.

**F4 — The defect lives entirely in prose, so only a static assertion can detect its regression.** `predicateParkedHandoffRole` is already mode-agnostic today (`freshness-predicates.ts:253-283`). Any matrix driven by that predicate passes before the fix as well as after. Slot A raised this as the reason not to label the matrix as this issue's proof of fix; slot B reached the same split from the other direction, arguing that the prose contract is not an executable predicate and a matrix that pretended to call it would be testing a locally reconstructed definition of parkability. Both are correct and they compose: the static assertion proves the fix, the matrix locks the runtime invariant.

**F5 — Test placement is settled by fixture scope, not by helper inventory.** Slot A initially argued for consolidating both halves in `test-resume-state-contract.ts` on the grounds that its park-side helpers (`writeHandoff` L115, `finalizeNextPhaseHandoff` L254, the ledger subprocess check L273) are bespoke while the dispatch side is one function call. Slot B supplied the decisive counter-evidence: that suite's temp root copies only `.claude/schemas` files and a `workflow/templates` directory (L13-22), so it cannot materialize the skill registry, blueprints, or effective-phase inputs a mode × target-state × phase-declaration matrix needs, whereas the subroutine-contracts suite already copies five subtrees including `skills`, `workflow`, and `workspaces` (L24) and already owns the phase-target fixtures. Verified this pass. Slot A's argument counted helpers and did not check what the fixture root actually materializes; it is withdrawn.

**F6 — The `reentry_reference` prose obligation is stricter than the runtime predicate, and the matrix must not quietly relax it.** `SKILL.md:73` says an omitted `user_confirmation` is valid but an explicit `user_confirmation.proceed: false` is contradictory for `reentry_reference` and must halt. `predicateParkedHandoffRole` checks `proceed` only on the non-reentry branch (`freshness-predicates.ts:265-270`); for `reentry_reference` it checks handoff `id` and a finalized authorization record and never inspects `proceed` (L272-282). Slot B identified this; confirmed this pass. Consequence: legal reentry matrix rows must use an omitted confirmation plus finalized authorization, and the explicit-false prohibition must be preserved by the static Step 2 assertion, or the matrix would silently redefine the prompt contract down to the narrower runtime predicate.

**F7 — A synthetic negative fixture is unnecessary and would test itself.** Slot A proposed re-adding the old mode clause to a fixture copy of `SKILL.md` to prove the test has teeth. Slot B's counter is correct: if the Step 2 assertion is bidirectional over the sliced section, reintroducing the clause in the live source fails the test naturally, whereas a synthetic park classifier encoding the old clause would duplicate the defect rather than exercise a production boundary. Withdrawn.

**F8 — A whole-file positive assertion is not merely weaker, it is wrong here.** `SKILL.md:108` legitimately instructs `Keep mode: blueprint` about *workspace runtime state*. A whole-file negative check for that string would false-positive against a correct line. Section slicing is therefore mandatory, not stylistic. Both consultants converged on this from different angles: slot B raised the slicing requirement, slot A supplied the concrete false-positive line that makes it non-negotiable.

**F9 — No install-tree deployment step is required, and `hooks:parity` is not evidence of one.** `hooks:parity` resolves to `test-enforcement-parity.ts` (`package.json:9`), which is enforcement-rule parity, not install-tree checksum verification. Both affected test suites already run inside `hooks:selftest`, which `hooks:verify:core` runs (`package.json:8,88`). Skill-shape scanning lives further out in `framework:verify:core` via `skills:scan` and `sections:scan` (`package.json:75`). Slot A's R6 concern is closed: `bun run hooks:verify` is the gate, and no separate propagation step is planned.

**F11 — The original zero-exit gate was unsatisfiable against this brief's own scope constraints.** Recorded during execution as block `b722b784-419a-4fa7-829f-0f3c32d4ce63`. `bun run hooks:typecheck` and `bun run hooks:verify` exit 2 on four TypeScript diagnostics in `issues/.scripts/lifecycle/` files this issue does not touch and did not modify. The brief simultaneously required those commands to exit zero and forbade work outside the five target surfaces; in this repository both cannot hold. The five target surfaces and every focused suite pass. Repairing the lifecycle scripts is a scope expansion the operator declined; the gate is therefore narrowed to a named baseline rather than waived. This finding is the basis of D10's amended form and post-dates the original synthesis.

**F10 — Widening the assertion is rejected.** Changing `SKILL.md:71` to accept the closed mode enum (`blueprint | direct`) would make parkability a superset of dispatchability by construction, but leaves the park step still asserting a routing dimension it does not consume — the exact general defect the seed names — and re-creates the failure the moment a third mode is added. Both consultants rejected it and the operator ruled it out at the position interview.

## Judge Synthesis

The two positions agreed on the substance from the start: remove the mode assertion, keep both authorization guards, repair the documentation row rather than the validator, add no production primitive. Round 1 produced no fork over what the system should do. It produced one genuine engineering disagreement — where the proof lives — and three corrections that each side accepted.

The proof question resolved into a decomposition rather than a choice, because the two halves are proving different things. The defect is a sentence in a prompt contract; the invariant it violates is also expressed at runtime by a predicate that happens to be correct already. A test that mixes them either invents a second interpretation of the prose (slot B's objection) or presents a green runtime matrix as evidence about prose (slot A's objection). Splitting them satisfies both objections at once, and the split is not a compromise — each half now has a failure mode it can actually detect.

Placement then follows from fixture scope, and slot A loses that argument on evidence it had not gathered. Counting which helper functions exist in a suite is the wrong measure; what matters is what the temp project root materializes. The resume-state suite's root holds two schema files, so a matrix varying phase declarations cannot run there without rebuilding a second handoff-validation fixture. The subroutine-contracts suite's root already holds the skills, workflow, and workspace subtrees and the phase-target fixtures. The static prose assertion, by contrast, reads the real source file rather than the temp root, so it is unaffected by fixture scope and stays where the existing normative skill assertions already live.

Slot B's reentry finding (F6) is the most consequential thing either pass surfaced beyond the seed, because it is a live divergence between the prompt contract and the runtime predicate that this issue would have widened by accident. Slot A's preservation constraint said `reentry_reference` "still refuses an explicit `proceed: false`" — true of the prose, not of the predicate. Had the matrix been written to the predicate, the contract would have been quietly narrowed. The divergence itself is out of scope to fix; it is recorded, and the fixture choice routes around it.

What remains genuinely uncertain is small and named: the exact replacement wording, the precise cell list, and coordination with the sibling issue. None of those change the shape of the work, so planning is complete.

## Decision

Ten decisions, stable IDs.

**D1 — Rewrite `SKILL.md` Step 2 item 4 to assert only parse, schema identity, and explicit role.** The clause becomes: the parked handoff must be readable as a JSON object, must declare `$schema: "handoff-v1"`, and must carry the selected park role taken from input rather than inferred. `mode` is not asserted, not inferred, and not rewritten. Basis: F1, F2.

**D2 — Add an explicit non-consumption sentence to Step 2.** State in Step 2 that the park step records a pointer and does not dispatch, so routing mode, target lists, and phase identity are dispatch concerns the park step must not assert. This sentence exists to stop a good-faith re-add, not to carry enforcement; enforcement is D5. Basis: F2, F4.

**D3 — State the boundary as directional containment, not intersection.** Parking is a preservation operation; dispatch is an admission operation. The contract is `dispatch-valid ⇒ parkable`, not set equality. Parkability is intentionally broader: parking does not promise that a malformed or later-stale candidate will dispatch, because canonical dispatch re-validates after resume. This wording is slot B's and it replaces the "intersection" framing used in the seed and in the earlier acceptance criteria. Basis: F2, F4.

**D4 — Repair `skill-shape-contract.md` `### Mode-Independent Dispatch` by separating execution semantics from admission semantics.** Worker execution semantics are unchanged and must stay unchanged: a non-empty admitted `handoff.subroutines` array is mandatory exact ordered execution (L82). The missing statement is admission: blueprint-mode admission additionally requires those targets to match the active phase declaration, so exact follow-up targets a phase does not declare use a direct handoff carrying `blueprint` and `phase`. Correct the L92 origin table row to say that. `validate-handoff-schema.ts` is not edited by this issue. Basis: F1, F3.

**D5 — Put the bidirectional static contract assertion in `test-resume-state-contract.ts`, sliced to the `### Step 2: Validate Parked Handoff` section.** Assert both directions: the D2 non-consumption sentence is present, and no parked-candidate `mode: "blueprint"` requirement appears within that section. Slice first — a whole-file check would false-positive against the legitimate workspace-state line at `SKILL.md:108`. This assertion is this issue's proof of fix. It reuses the suite's existing mechanism of reading the real skill source for normative assertions (L497-502) and adds no new mechanism. Basis: F4, F7, F8.

**D6 — Put the table-driven encoding matrix in `test-handoff-schema-subroutine-contracts.ts`, beside the existing continuity fixtures.** Enumerate the full cross product — two park roles × mode (`blueprint`, `direct`) × `subroutines` state (omitted/empty, non-empty) × phase declaration state (declares `subroutines:`, declares none) — and for every row assert the D3 implication `dispatchable ⇒ parkable`. Drive dispatchability from the real `validateHandoffSchema` and park readiness from the real `predicateParkedHandoffRole` plus finalized ledger state. Rows that dispatch rejects satisfy the implication vacuously and stay owned by the existing continuity negatives; assert them as vacuous rather than dropping them, so the enumeration on disk matches the operator-locked cross product. Placement follows fixture scope, not helper inventory. This matrix is a companion regression lock on an already-correct runtime invariant; it is not the proof that this issue's fix holds. Basis: F4, F5.

**D7 — Legal `reentry_reference` matrix rows use an omitted `user_confirmation` plus a finalized authorization record.** Do not encode an explicit `proceed: false` into a legal reentry row. The prose prohibition at `SKILL.md:73` is stricter than `predicateParkedHandoffRole` and is preserved by D5's static assertion, not by the matrix. Record the prose/predicate divergence; do not repair it here. Basis: F6.

**D8 — No synthetic negative fixture, and no new production primitive.** The static assertion gets its teeth from rejecting the forbidden clause in the live source; the matrix gets its teeth from the real direct exact-target row that dispatch accepts and from the real role predicates. No `isParkable` predicate, no schema field, no fallback path, no validator exemption, no fixture copy of `SKILL.md` carrying the old clause. Basis: F7, F10.

**D9 — Update existing `.claude/docs/reference-index.md` rows for every materially re-described file; add no new row unless implementation creates a genuinely new file.** The planned work re-describes existing files and adds tests to existing suites, so the expected outcome is row updates only. Basis: F5, host-codebase convention.

**D10 — `bun run hooks:verify` is the verification gate, satisfied by a zero exit or by the exact pre-existing out-of-scope baseline named below; no install-tree deployment or checksum step is planned.** Both affected suites run inside `hooks:selftest` under `hooks:verify:core`. If implementation discovers a live repository script that does require propagation for source-skill edits, add it then with the script named as evidence; a script name alone is not evidence. Basis: F9, F11.

Every issue-owned command is an unconditional zero-exit gate: both focused suites, both hermeticity suites, `git --no-pager diff --check`, and `git --no-pager diff --name-only`. `bun run hooks:typecheck` and `bun run hooks:verify` must still be run in full and may exit non-zero only when their complete TypeScript diagnostic set is exactly these four, in files this issue does not touch and must prove unmodified:

- `issues/.scripts/lifecycle/artifact-registry-codec.ts` — `TS2550`, ES2020 does not expose `String.replaceAll`.
- `issues/.scripts/lifecycle/cli/cli-self-test-contract.ts` — `TS1343`, CommonJS does not allow `import.meta`.
- `issues/.scripts/lifecycle/run-status-boundaries.ts` — `TS2353`, installed `LoadOptions` does not declare `maxAliases`.
- `issues/.scripts/lifecycle/run-status-concurrency-self-test.ts` — `TS1343`, CommonJS does not allow `import.meta`.

Any fifth diagnostic, any changed diagnostic, any diagnostic in an issue target surface, or any diff in one of those four files is blocking. The result must be reported as `baseline failure reproduced` with its exit code and the four diagnostics; reporting these commands as passing when they did not is a workflow-compliance defect. This decision does not import the lifecycle-script defects into this issue's scope or authorize repairing them here.

## Dependencies

- Sibling issue `output-declaration-unrepresentable` concerns a different handoff-expressiveness defect (output policy and deliverable posture) but touches overlapping vocabulary and may touch the same reference-index rows and test-suite helper names. Coordinate helper naming and index wording; do not import its acceptance surface into this issue. The implementation phase must read that seed in full and record shared surfaces before landing either.
- Any change to `admin-create-resume-state/SKILL.md` is a skill-contract change and interacts with `.claude/workflow/skill-shape-contract.md`.
- D6 depends on the subroutine-contracts fixture continuing to materialize the `skills`, `workflow`, and `workspaces` subtrees; if that fixture is narrowed by other work, the matrix placement must be revisited.

## Detailed Checklist

### Workstream 1 — Park-step contract repair

- [ ] Rewrite `.claude/skills/admin-create-resume-state/SKILL.md` Step 2 item 4 to assert parse, `$schema: "handoff-v1"`, and the explicitly supplied park role, with no reference to `mode`. Basis: D1. Verify: the Step 2 section contains no `mode` token, and the rewritten item names all three asserted properties.
- [ ] Add the non-consumption sentence to Step 2, in the imperative voice the surrounding numbered items use, stating that the park step records a pointer without dispatching and must not assert routing mode, target lists, or phase identity. Basis: D2, D3. Verify: the sentence is present inside the `### Step 2: Validate Parked Handoff` section and states non-consumption as a prohibition, not as an omission.
- [ ] Leave Step 2 items 5-7 (`SKILL.md:72-74`) byte-unchanged, including the `reentry_reference` explicit-`proceed: false` prohibition. Basis: D7. Verify: `git --no-pager diff` shows no change on those lines.
- [ ] Leave the halt table (`SKILL.md:123-132`) unchanged; `INVALID_HANDOFF` still covers a malformed artifact, a wrong `$schema`, an unnamed or invalid role, and a failed role condition. Basis: D1, D7. Verify: `git --no-pager diff` shows no change to the halt table.
- [ ] Leave Step 3 and Step 4 unchanged, including `Keep mode: blueprint` at `SKILL.md:108`, which concerns workspace runtime state and is unrelated. Basis: D1, F8. Verify: `git --no-pager diff` shows no change on those lines.

### Workstream 2 — Dispatch documentation repair

- [ ] Rewrite the `Blueprint follow-up dispatch inside an active phase` origin-table row at `.claude/workflow/skill-shape-contract.md:92` to state that blueprint-mode admission requires exact targets to match the active phase declaration, and that exact follow-up targets an active phase does not declare use a direct handoff carrying `blueprint` and `phase`. Basis: D4. Verify: the row names the phase-declaration condition and the direct-mode encoding, and matches `validate-handoff-schema.ts:233-236` behavior.
- [ ] Confirm whether the section's opening claim at L80 and the closing paragraph at L96 need qualifying once the row is corrected, and qualify only what is inaccurate. The execution rule at L82 must retain its current meaning. Basis: D4. Verify: L82's mandatory-exact-ordered-execution statement is unchanged in meaning, and no remaining sentence in the section contradicts `validateBlueprintContinuity`.
- [ ] Do not edit any file under `.claude/hooks/validation/`. Basis: D4. Verify: `git --no-pager diff --name-only` lists no path under `.claude/hooks/validation/`.

### Workstream 3 — Static contract assertion (proof of fix)

- [ ] Add a test to `.claude/hooks/tests/test-resume-state-contract.ts` that reads the real `admin-create-resume-state/SKILL.md`, slices the `### Step 2: Validate Parked Handoff` section, and asserts the D2 sentence is present. Basis: D5. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-resume-state-contract.ts` passes; deleting the sentence from `SKILL.md` fails it.
- [ ] In the same test, assert the sliced section contains no parked-candidate `mode: "blueprint"` requirement. Basis: D5, F8. Verify: same command; re-adding the old clause to `SKILL.md:71` fails it, while `SKILL.md:108` remains untouched and does not trigger it.
- [ ] Slice by section boundary, not by whole-file substring search. Basis: D5, F8. Verify: the assertion's input is the Step 2 section text only, and a copy of the forbidden clause placed in Step 4 does not affect the result.
- [ ] Follow the suite's existing normative-assertion shape (`test-resume-state-contract.ts:497-502`); introduce no new assertion helper unless the existing `assertContains` cannot express the negative direction. Basis: D8, host-codebase convention. Verify: the new test uses the suite's existing `test`/assert primitives.

### Workstream 4 — Encoding matrix (regression lock)

- [ ] Add a table-driven test to `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` enumerating two park roles × mode × `subroutines` state × phase declaration state. Basis: D6. Verify: the cell count equals the full cross product and each cell is labeled with its four coordinates.
- [ ] For each row, evaluate dispatchability through the real `validateHandoffSchema` and park readiness through the real `predicateParkedHandoffRole` with the appropriate ledger state; assert `dispatchable ⇒ parkable`. Basis: D6. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` passes, and no row's legality is computed from a locally reconstructed table.
- [ ] Assert dispatch-rejected rows as vacuously satisfying the implication rather than omitting them, so the on-disk enumeration matches the operator-locked cross product. Basis: D6. Verify: every cross-product coordinate appears in the table with an explicit expected disposition.
- [ ] Include the real direct-mode exact-target row (`mode: direct` + `blueprint` + `phase` + non-empty `subroutines` on a phase declaring none) as a dispatch-accepted, park-legal row. Basis: D3, F3. Verify: that row passes both sides and is the row that would have failed under the pre-fix park contract.
- [ ] Use an omitted `user_confirmation` plus a finalized authorization record for every legal `reentry_reference` row. Basis: D7, F6. Verify: no legal reentry row sets `user_confirmation.proceed` at all.
- [ ] Make each assertion report the failing row's coordinates and park role. Basis: D6. Verify: a deliberately broken row's failure message names mode, `subroutines` state, phase declaration state, and role.
- [ ] Leave the existing continuity negatives for omitted required phase targets and unexpected blueprint targets passing unchanged. Basis: D6. Verify: same suite command; `git --no-pager diff` shows no edit to those existing tests.

### Workstream 5 — Index, coordination, and verification

- [ ] Update `.claude/docs/reference-index.md` rows for `admin-create-resume-state/SKILL.md`, `skill-shape-contract.md`, `test-resume-state-contract.ts`, and `test-handoff-schema-subroutine-contracts.ts`. Basis: D9. Verify: each row's description matches the file's post-change purpose; no new rows added.
- [ ] Read `issues/open/output-declaration-unrepresentable.md` in full and record every shared surface, helper name, and index row under this brief's `## Dependencies`, with an explicit non-conflict statement. Basis: dependency above. Verify: the implementation plan names each shared file and states the non-conflict.
- [ ] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-resume-state-contract.ts`. Basis: D5, D10. Verify: exits zero.
- [ ] Run `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`. Basis: D6, D10. Verify: exits zero.
- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` in full; substitute no narrower command. Basis: D10. Verify: each exits zero, or reproduces only D10's exact four-diagnostic baseline with `git diff --quiet HEAD` clean on all four named files, reported as `baseline failure reproduced`.

### Preservation constraints

- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` unmodified; `validateBlueprintContinuity` behavior identical.
- [ ] `.claude/hooks/validation/freshness-predicates.ts` unmodified; `predicateParkedHandoffRole` behavior identical.
- [ ] Both park role conditions unchanged: `armed_gate` still requires `user_confirmation.proceed: false`; `reentry_reference` still requires a finalized `authorized_handoffs` record and its prose still refuses an explicit `proceed: false`.
- [ ] `.claude/schemas/resume-state.schema.yaml` unchanged — this issue adds no field and needs none.
- [ ] Existing dispatch, continuity, and resume-state fixtures pass unchanged.
- [ ] Worker execution semantics in `skill-shape-contract.md:82` unchanged in meaning.

## Acceptance Criteria

1. An exact-target continuation on a phase declaring no target controller, encoded as `mode: direct` carrying `blueprint` and `phase`, can be parked through `admin-create-resume-state` without violating any assertion in its Step 2.
2. `admin-create-resume-state/SKILL.md` Step 2 asserts only parse, `$schema` identity, and the explicitly supplied park role, and states that routing mode is not consumed.
3. The static assertion in `test-resume-state-contract.ts` fails if the non-consumption sentence is removed from the Step 2 section, and fails if a parked-candidate `mode: "blueprint"` requirement is reintroduced into that section. It does not fail on `SKILL.md:108`.
4. The matrix in `test-handoff-schema-subroutine-contracts.ts` covers the full cross product of two park roles × mode × `subroutines` state × phase declaration state, and asserts `dispatchable ⇒ parkable` on every row using the real validator and the real role predicate.
5. Legal `reentry_reference` matrix rows omit `user_confirmation` entirely, and the explicit-`proceed: false` prohibition remains asserted only by the Step 2 static check.
6. `skill-shape-contract.md` `### Mode-Independent Dispatch` no longer contradicts `validateBlueprintContinuity`, and its worker-execution rule is unchanged in meaning.
7. Both park role conditions are unchanged and still refuse an already-authorized `armed_gate` handoff and a `reentry_reference` handoff with no finalized ledger record.
8. `validateBlueprintContinuity` behavior is unchanged; existing dispatch and continuity fixtures pass unchanged.
9. Every issue-owned verification command exits zero, and `bun run hooks:typecheck` and `bun run hooks:verify` each either exit zero or reproduce only D10's exact four-diagnostic baseline in unchanged out-of-scope lifecycle files, honestly reported as a baseline failure rather than a pass.
10. `.claude/docs/reference-index.md` rows are current for every materially re-described file.

Stated design principle, not an acceptance gate: a boundary operation should never reach a state where the only options are violating a documented rule or discarding operator work. This is guidance for future contract authors, demoted from a testable criterion at the operator's direction because it is unfalsifiable as written.

## Done Means

`admin-create-resume-state` Step 2 constrains only what the park step consumes; the documented dispatch contract describes what the validator actually does; a sliced static assertion fails on any reintroduction of the mode requirement; a cross-product matrix locks `dispatchable ⇒ parkable` against the real validator and the real role predicate; both authorization guards and all dispatch-side behavior are untouched; every issue-owned verification command exits zero; and each full gate either exits zero or honestly reproduces only D10's exact four-diagnostic baseline in unchanged out-of-scope lifecycle files.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured `grounding.index`; first lookup surface for framework file purpose and related docs.
- `.claude/skills/admin-create-resume-state/SKILL.md` — live contract for the park step's parked-handoff validation, park roles, halt codes, and workspace-state park.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live contract for the blueprint target-controller rule, mode enum, blueprint-mode field requirements, and objective requirements.
- `.claude/hooks/validation/validate-phase-sequence.ts` — live target resolution from `blueprintName`/`phaseName` and the named-phase ambiguity branch.
- `.claude/hooks/validation/freshness-predicates.ts` — live post-boundary role predicate and resume-readiness chain; searched for mode dependence and found none.
- `.claude/schemas/resume-state.schema.yaml` — live schema for the artifact the park writes; evidence that no mode field is persisted.
- `.claude/workflow/orchestrator/compact-boundary-resume.md` — vocabulary source for park shapes and the park/resume runbook.
- `.claude/workflow/orchestrator/startup.md` — live resume-readiness check consumed after the boundary.
- `.claude/workflow/skill-shape-contract.md` — vocabulary source for `### Mode-Independent Dispatch` and the dispatch-origin table.
- `.claude/workflow/orchestrator/invoke-contract.md` — vocabulary source for `--subroutines` selection and exact-target execution.
- `.claude/hooks/tests/test-resume-state-contract.ts` — existing home for resume-state behavior tests and normative skill-prose assertions; fixture scope established this pass.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — existing home for handoff-validation matrices and phase-target fixtures; fixture scope established this pass.
- `.claude/hooks/tests/harness/temp-project-root.ts` — shared fixture-root primitive both suites use.
- `package.json` — verification script graph establishing which suites run under `hooks:verify` and what `hooks:parity` actually covers.

## Doc/Code Tensions

- `admin-create-resume-state/SKILL.md:71` requires the parked handoff to declare `mode: "blueprint"`, while `validate-handoff-schema.ts:206,233-236` rejects a blueprint-mode handoff carrying non-empty `subroutines` when the resolved phase declares none. For an exact-target continuation on such a phase the two preconditions have an empty intersection. Confirmed against live code by both consultants (diverged). Repaired by D1.
- The park step asserts `mode` but never reads it. `resume-state.schema.yaml` v1.2.0 has no mode field; `compact-boundary-resume.md:14,26` and `startup.md:157` re-verify path, digest, freshness, and role only; `freshness-predicates.ts` contains no `mode` reference. The assertion constrains a dimension no consumer of the park artifact depends on (confirmed). Repaired by D1 and D2.
- `skill-shape-contract.md:80,92` states the dispatch discriminator is `handoff.subroutines` rather than `handoff.mode` and anticipates blueprint follow-up dispatch with explicit targets, while `validate-handoff-schema.ts:233-236` refuses exactly that shape when the phase declares no controller. The documented contract and the live validator disagree (diverged). Repaired doc-side only by D4; whether the code should change instead is explicitly out of scope.
- `SKILL.md:73` requires `reentry_reference` to halt on an explicit `user_confirmation.proceed: false`, but `freshness-predicates.ts:272-282` checks only handoff `id` and a finalized authorization record on that branch and never inspects `proceed`; the `proceed` check at L265-270 applies only to the non-reentry branch. The prompt contract is stricter than the runtime predicate (diverged). Recorded, not repaired: D7 routes the matrix around it and D5 preserves the prose obligation.
- `compact-boundary-resume.md:11-19` presents parking the next-phase handoff as an ordinary four-step operation with no documented behavior for a handoff whose only legal dispatch shape its own validation refuses (diverged). Addressed indirectly by D1; no edit to this runbook is planned.
- `test-resume-state-contract.ts:13-22` materializes a temp project root containing only `.claude/schemas` files and a `workflow/templates` directory, so it cannot host a phase-declaration matrix, while `test-handoff-schema-subroutine-contracts.ts:24` copies `skills`, `schemas`, `workflow`, `workspaces`, and `extensions`. Not a doc/code contradiction, but a fixture-scope fact that determined D6's placement and refuted slot A's initial recommendation (confirmed).
- `hooks:parity` resolves to `test-enforcement-parity.ts` (`package.json:9`), which is enforcement-rule parity rather than install-tree checksum verification; the script name alone had suggested a deployment obligation that does not exist (confirmed). Closes slot A's R6.
- This brief originally asserted that `bun run hooks:verify` passes, while `tsconfig.hooks.json`'s ES2020/CommonJS boundary makes it exit 2 on four diagnostics in unchanged `issues/.scripts/lifecycle/` files (diverged). The brief's own scope constraints forbid repairing them, so the two requirements were jointly unsatisfiable. Repaired by D10's amended form, which narrows the permitted non-zero result to that exact baseline and keeps every issue-owned command at zero exit.
- The role conditions in `SKILL.md:72-73` are internally consistent and correctly scoped to authorization state; nothing in this issue disturbs them (confirmed).
- The seed's `## Grounding Anchors` list resolved fully: all six named files exist and carry the contracts attributed to them. No seed-asserted contract resolved to nothing.

## Addendum Log

- 2026-08-07 — Imported from `issues/open/park-shape-unsatisfiable.md` through `consult-issue`. Seed grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`.
- 2026-08-07 — Scope lock (operator, position interview): the fix narrows the park step's parked-handoff validation only. No shared parkability/dispatchability predicate is introduced in code; the shared vocabulary is achieved by the park step ceasing to hold a routing opinion.
- 2026-08-07 — Scope lock (operator, position interview): the `skill-shape-contract.md` / `validate-handoff-schema.ts` contradiction is resolved by repairing the documentation row to describe actual validator behavior. `validate-handoff-schema.ts` is not edited by this issue. If the documented contract is judged correct on the merits, that is a separate issue.
- 2026-08-07 — Scope lock (operator, position interview): "supported consumer shape" in acceptance criterion 3 means the cross product of the two park roles and the legal handoff encodings (mode × `subroutines` state × phase declaration state), not the 216 shipped blueprint phases.
- 2026-08-07 — Scope lock (operator, position interview): the seed's global "no boundary operation can reach…" criterion is demoted to a stated design principle and removed from the testable acceptance criteria.
- 2026-08-07 — Established fact (slot A position pass): `mode: direct` may legally carry `blueprint` and `phase` (`validate-handoff-schema.ts:1224-1231` constrains blueprint mode only), and `validate-phase-sequence.ts:319-336` resolves its target from those fields rather than from `handoff.mode`. The forced direct-mode encoding is therefore not validation-poor, which closed the open question this brief previously carried. Independently confirmed by slot B in rebuttal round 1.
- 2026-08-07 — Round-2 classification: `not-required`. Round 1 left no fork that changes observable behavior or policy. The one engineering disagreement (test placement) resolved on fixture-scope evidence supplied by slot B and verified at synthesis; the remaining differences were conceded defects and wording, which the policy excludes from fork classification.
- 2026-08-07 — Planning amendment (slot A, operator-directed under block `b722b784-419a-4fa7-829f-0f3c32d4ce63`). D10 refined in place — ID preserved, not superseded — to satisfy the verification gate by a zero exit or by an exact four-diagnostic baseline in four unchanged out-of-scope `issues/.scripts/lifecycle/` files, with every issue-owned command still an unconditional zero-exit gate and honest baseline reporting required. Finding F11 added as its evidence; Workstream 5's verify item, acceptance criterion 9, `## Done Means`, and `## Doc/Code Tensions` updated to match. The operator chose this over expanding the issue to repair the lifecycle-script defects. This amendment invalidates the implementation join and every earlier fidelity verdict until implementation synthesis and the fidelity audit are refreshed. No other decision changed; no ID renumbered or reused.
- 2026-08-07 — Planning synthesis. Decisions D1-D10 assigned. Slot A's A4 placement recommendation superseded by D6 on the evidence in F5; slot A's synthetic negative fixture superseded by D8 on the reasoning in F7; the seed's "intersection" framing superseded by D3's directional containment. No decision ID was reused or renumbered.
