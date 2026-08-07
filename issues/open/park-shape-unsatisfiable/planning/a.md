# Position

Slot A (strategist), initial independent planning position. Written from `planning/plan.md`, the seed, and the live surfaces named below. `planning/b.md` was not read.

Interview scan:

- Scope — `asked` (batch 1, question 1). The seed asked for both a narrowed park assertion and a shared parkability/dispatchability vocabulary, which are materially different sizes of change. Operator locked: narrow the park assertion only; the shared vocabulary falls out of the park step ceasing to hold a routing opinion.
- Decision triggers — `asked` (batch 1, question 2). `skill-shape-contract.md:78-96` contradicts `validate-handoff-schema.ts:233-236`, which makes the seed's "the dispatch rule enforces a real contract" premise contestable and gates whether this issue may touch the validator. Operator locked: repair the documentation row to match validator behavior; validator untouched.
- Acceptance criteria — `asked` (batch 1, questions 3 and 4). "Supported consumer shape" named nothing that exists, and the seed's broadest criterion was unfalsifiable as written. Operator locked: the joint test enumerates park roles × legal handoff encodings; the global boundary-operation claim becomes a stated design principle, not a testable criterion.
- Non-goals — `no material fuzz`. The seed's `## Constraints And Exclusions` names five prohibitions and each maps to a live surface: the two role conditions in `admin-create-resume-state/SKILL.md:72-73`, `validateBlueprintContinuity` at `validate-handoff-schema.ts:199-247`, the hand-edit prohibition (a process rule, not a surface), the already-remediated local park, and the sibling issue `output-declaration-unrepresentable`.
- Risk/rollout posture — `asked` (batch 1, question 3). The joint test's reach was undefined; the exhaustive option would have pulled 216 shipped phases into the blast radius. Operator locked the bounded encoding cross-product.

## What is actually broken

Two independently authored preconditions on one artifact, with an empty intersection for a whole class of work. Both confirmed against live code this pass.

**Precondition 1 — the park side.** `.claude/skills/admin-create-resume-state/SKILL.md:71`, Step 2 item 4: `Validate $schema: "handoff-v1", mode: "blueprint", and the selected role without inferring it.` Failure raises `INVALID_HANDOFF` (`SKILL.md:128`), which halts the park.

**Precondition 2 — the dispatch side.** `.claude/hooks/validation/validate-handoff-schema.ts:233-236`, inside `validateBlueprintContinuity`: when the resolved blueprint phase declares no `subroutines:` and the handoff carries a non-empty `subroutines` array, the validator errors `handoff-subroutines-without-phase-controller`. The whole function is gated on `h.mode === 'blueprint'` (`validate-handoff-schema.ts:206`), and `resolveHandoffPhaseContext` returns an empty phase context for any non-blueprint handoff (`validate-handoff-schema.ts:178-180`). So the rule exists only in blueprint mode.

For an exact-target continuation on a phase declaring no target controller: precondition 2 forces the handoff off blueprint mode, precondition 1 refuses anything that is not blueprint mode. No shape satisfies both. The seed's characterization is exact.

## The assertion is provably unconsumed

The strongest evidence for the operator's locked fix is not that the assertion is inconvenient — it is that nothing reads the value it asserts:

- `.claude/schemas/resume-state.schema.yaml` v1.2.0 — the artifact the park writes. `required_fields` lists eleven fields; `fields` defines twelve. There is no mode field of any kind.
- `.claude/workflow/orchestrator/compact-boundary-resume.md:14` — park shape selection names `armed_gate` and `reentry_reference` and nothing else. Line 26, the resume re-verification, checks "path, digest, timestamp, and role condition."
- `.claude/workflow/orchestrator/startup.md:157` — the same resume readiness check: "handoff path, digest, freshness timestamp, and declared park role."
- `.claude/hooks/validation/freshness-predicates.ts` — resume-state freshness and role-specific handoff evidence. Searched this pass; contains no `mode` reference.

The park step reads the handoff, digests it, and records a pointer. It never dispatches. `SKILL.md:45` says so explicitly: "The skill does not dispatch the next phase." An assertion on routing mode is therefore a precondition on a dimension the enforcing step does not consume — precisely the general principle the seed's `## Broken Systemic Contract` names.

One plausible origin worth recording: `SKILL.md:108` instructs `Keep mode: blueprint. Do not write awaiting_operator_resume into mode.` That is the *workspace runtime state's* mode — a different field on a different artifact. Step 2's assertion on the *parked handoff's* mode reads like conflation between the two. This is inference from adjacency, not established fact, but it explains how the rule got written without anyone noticing it constrained anything.

## The encoding the seed treated as forced is richer than it assumed

The seed states that direct mode "is not a stylistic preference but the only legal encoding," and `planning/plan.md` carried an open question about whether dropping to direct mode costs downstream validation. I resolved it this pass, and the answer changes the risk picture favorably.

`validateBlueprintModeContext` (`validate-handoff-schema.ts:1224-1231`) requires `blueprint` and `phase` **when mode is blueprint**. Nothing anywhere forbids a direct-mode handoff from *also* carrying `blueprint` and `phase`. And `validate-phase-sequence.ts` resolves its target from the handoff's `phaseName`/`blueprintName` against canonical runtime state (`resolveRequestedTarget`, `validate-phase-sequence.ts:319-336`), not from `handoff.mode`.

So `mode: direct` + `blueprint` + `phase` + non-empty `subroutines` is a legal encoding that keeps full phase-sequence validation and escapes `validateBlueprintContinuity`. The class of work in question is not being pushed into an unvalidated lane; it is being pushed out of one specific continuity check. That materially reduces the cost of the operator's locked fix: after the park assertion is removed, this encoding becomes parkable, and it was never validation-poor to begin with.

Two residual costs of direct mode, both minor and both worth naming in the brief rather than discovering later:

- `validateObjective` (`validate-handoff-schema.ts:1250-1256`) requires a non-empty `objective` in blueprint mode; in direct mode an empty one is only a warning. A direct-mode park therefore preserves slightly less intent prose.
- If the direct-mode handoff omits `phase` and the target skill appears in more than one phase of the active blueprint, `resolveNamedPhase`'s ambiguity branch (`validate-phase-sequence.ts:296-301`) refuses the dispatch with "Add phase or scope to disambiguate." Carrying `phase` avoids this entirely.

# Recommended Direction

Four moves, in order. Each is small, and none creates a new abstraction.

**A1 — Delete the mode clause from `SKILL.md:71` and state what the park step actually depends on.** Rewrite Step 2 item 4 to assert exactly three things: the artifact parses as a JSON object, `$schema` is `handoff-v1`, and the selected role is one of the two named values, taken from input rather than inferred. Add one explicit sentence that routing mode is a dispatch concern the park step does not consume and must not assert. That sentence is the durable fix — deleting the clause alone leaves nothing preventing a future author from re-adding it.

**A2 — Leave Step 2 items 5-7 byte-unchanged.** The `armed_gate` / `reentry_reference` authorization conditions are the load-bearing guard the seed's constraints protect. They are also the only part of Step 2 that tests a property the park step genuinely depends on: whether the parked work is already proceeding. Their halt behavior and `INVALID_HANDOFF` code do not change.

**A3 — Repair `skill-shape-contract.md:92` to describe what the validator does.** The row currently reads "Blueprint follow-up dispatch inside an active phase | omitted or empty unless explicitly targeted | delegated local planning," and the section's opening claim at L80 is that mode is not the dispatch discriminator. For a phase declaring no `subroutines:`, explicit targeting in blueprint mode is refused. Rewrite the row to state that constraint and name the encoding that does work (direct mode carrying `blueprint` and `phase`). The validator is untouched, per the operator's answer to question 2.

**A4 — Add the joint intersection test to `.claude/hooks/tests/test-resume-state-contract.ts`.** Enumerate the two park roles × the legal handoff encodings (blueprint/direct × empty/non-empty `subroutines`, with the phase's declared `subroutines:` present or absent) and assert for each cell that it is either legally parkable or legally undispatchable — never dispatchable-but-unparkable. That file is already the framework's home for both resume-state behavior and normative documentation assertions over `SKILL.md` and the resume runbooks (`test-resume-state-contract.ts:497-515`), so this reuses an existing primitive rather than establishing a parallel one.

**Why this file and not a new one.** `test-resume-state-contract.ts:497-502` already reads `admin-create-resume-state/SKILL.md` and asserts specific normative sentences are present. That is exactly the mechanism needed to lock A1's new sentence against regression, and it is already wired into `framework:verify`. Confirmed this pass: that existing assertion checks `_schema_version: "1.2.0"`, `decisions_register`, and the anti-laundering rule — it does **not** assert the mode sentence, so A1 breaks no existing test.

# Risks

Severity-ordered.

**R1 (highest) — Deleting the clause without replacing it re-opens the defect on the next edit.** The assertion is one clause in a numbered list; nothing records why it is absent. A future author tightening park validation reads "validate the handoff" and re-adds a mode check in good faith. *Smallest safe fix:* A1's explicit prohibition sentence, plus an assertion in `test-resume-state-contract.ts` that `SKILL.md` contains it — the same shape as the existing anti-laundering assertion at `test-resume-state-contract.ts:501`. *Verify:* `bun run hooks:verify` fails when the sentence is removed from `SKILL.md`.

**R2 — The joint test can be written so it cannot fail.** A test enumerating encodings and asserting "parkable or undispatchable" passes trivially if both sides are stubbed or if the enumeration is derived from the same constant the implementation uses. *Smallest safe fix:* drive the park side from the actual `SKILL.md` prose contract and the dispatch side from the real `validateHandoffSchema` entrypoint, as the existing tests in that file already do; include one deliberately-empty-intersection fixture that must fail the assertion, proving the test has teeth. *Verify:* temporarily re-add the mode clause to a fixture copy of `SKILL.md` and confirm the joint test reports the empty intersection.

**R3 — `admin-create-resume-state` is a prose contract, not code, so "validation" is model-executed.** Unlike `validate-handoff-schema.ts`, nothing mechanically enforces Step 2. The fix makes the instruction correct; it does not make it enforced. A worker that still believes blueprint mode is required will still halt. *Smallest safe fix:* keep the change in the imperative voice the rest of Step 2 uses, and make the prohibition explicit rather than implicit by omission. Accept the residual: this class of contract is advisory by construction. *Verify:* the rewritten Step 2 reads as a complete instruction with no reference to mode, and the halt table still maps only role and well-formedness failures to `INVALID_HANDOFF`.

**R4 — Scope drift from A3 into the validator.** Question 2's answer authorizes repairing documentation, and the boundary between "correct the row" and "the row was right, so fix the code" is exactly where this issue would balloon. *Smallest safe fix:* the plan states that `validate-handoff-schema.ts` is not edited by this issue, and the acceptance criteria require existing dispatch fixtures to pass unchanged. If the documented contract is judged correct on the merits, that is a separate issue, logged not fixed. *Verify:* the diff touches no file under `.claude/hooks/validation/`.

**R5 — Contradicting the sibling issue.** `output-declaration-unrepresentable` also concerns a handoff unable to express a legitimate state and also touches handoff validation vocabulary. Both could independently introduce language about what a handoff "must declare." *Smallest safe fix:* before planning synthesis, read the sibling brief and record every shared surface under `## Dependencies`, with an explicit non-conflict statement. *Verify:* the synthesized plan names each shared file and states the non-conflict.

**R6 — Deployed-copy drift.** The framework maintains deployed skill copies and hook checksums (`.claude/hooks/checksums.json`, the `hooks:parity` lane). A `SKILL.md` edit that skips whatever propagation the repo requires fails verification late and confusingly. *Smallest safe fix:* the implementation plan makes propagation an explicit ordered step rather than an afterthought. *Verify:* `bun run hooks:verify`. (Whether `.claude/skills/**` participates in checksum or parity gating was not established this pass; the implementation phase must establish it before relying on either answer.)

# Simpler Alternative

Widen the assertion instead of removing it: change `SKILL.md:71` to require `mode` to be one of `blueprint` or `direct` — the same enum `validate-handoff-schema.ts:1156` enforces.

This is a one-word-class edit, it makes parkability a strict superset of dispatchability by construction (the enum is closed, so accepting all of it cannot be narrower than dispatch), and it preserves a shape check some reviewer may want.

I do not recommend it, and question 1's answer already rules it out, but the reason is worth recording for the synthesis: it leaves the park step still asserting a routing dimension it does not consume. That is the general defect the seed's `## Broken Systemic Contract` identifies — "a precondition should constrain only what its enforcing step actually depends on." Widening satisfies the symptom and preserves the disease, and it re-creates the exact failure the moment a third mode is ever added. It is a legitimate fallback only if the position passes discover a genuine park-side consumer of `mode`, which I searched for and did not find.

# Checklist

Planning-phase checklist. The execution-grade checklist belongs to `implementation/plan.md` after planning synthesis.

Settle before planning synthesis closes:

- [ ] Fix the exact replacement wording for `SKILL.md:71`, including the explicit "park does not consume routing mode" prohibition sentence. (A1, R1)
- [ ] Decide whether the prohibition sentence is locked by a normative assertion in `test-resume-state-contract.ts`, matching the existing anti-laundering pattern at L497-502. (R1)
- [ ] Define the joint test's enumeration precisely: which park roles, which mode values, which `subroutines` states, and which phase-declaration states form the cells. (A4)
- [ ] Decide the negative fixture that proves the joint test can fail. (R2)
- [ ] Fix the replacement wording for `skill-shape-contract.md:92` and confirm the section's L80 opening claim does not also need qualifying. (A3)
- [ ] Read `issues/open/output-declaration-unrepresentable.md` in full and record shared surfaces under `## Dependencies`. (R5)
- [ ] Establish whether `.claude/skills/**` participates in checksum or deployed-copy parity gating. (R6)
- [ ] Record the design principle demoted from acceptance criterion 7 in the brief's prose, per question 4's answer.

Named surfaces the implementation phase will have to plan against:

- [ ] `.claude/skills/admin-create-resume-state/SKILL.md` — Step 2 item 4 (L71) rewritten; items 5-7 (L72-74) and the halt table (L123-132) unchanged.
- [ ] `.claude/workflow/skill-shape-contract.md` — `### Mode-Independent Dispatch` origin table row (L92), and L80 if it needs qualifying.
- [ ] `.claude/hooks/tests/test-resume-state-contract.ts` — joint intersection test plus the normative `SKILL.md` assertion, alongside the existing L497-515 documentation tests.
- [ ] `.claude/docs/reference-index.md` — rows for every materially re-described file.

Preservation constraints that must survive into the implementation contract:

- [ ] `.claude/hooks/validation/validate-handoff-schema.ts` unmodified; `validateBlueprintContinuity` behavior byte-identical.
- [ ] Both park role conditions unchanged: `armed_gate` still requires `user_confirmation.proceed: false`; `reentry_reference` still requires a finalized `authorized_handoffs` record and still refuses an explicit `proceed: false`.
- [ ] `INVALID_HANDOFF` still raised for a malformed artifact, a wrong `$schema`, an unnamed or invalid role, and a failed role condition.
- [ ] `resume-state.schema.yaml` unchanged — this issue adds no field and needs none.
- [ ] Existing dispatch and resume-state fixtures pass unchanged.

## Rebuttal Addendum

### Rebuttal Round 1

Slot A response to slot B's independent position only. Slot B's rebuttal addendum was not read.

**Where we converge, independently derived.** Slot B reached the same direct-mode conclusion I did — that blueprint continuity returns before inspecting phase target declarations for a non-blueprint handoff, and that retaining `blueprint`/`phase` on a direct handoff preserves target fidelity through `resolveRequestedTarget`. Two independent readings of `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBlueprintContinuity`, `resolveHandoffPhaseContext`) and `.claude/hooks/validation/validate-phase-sequence.ts` (`resolveRequestedTarget`) landing on the same encoding is stronger evidence than either pass alone. The open question the imported brief carried is closed from both sides.

**Concession 1 — B's directional framing is better than mine, and I adopt it.** I framed the goal as an intersection; B frames it as containment with a direction: parking is a preservation operation, dispatch is an admission operation, so parkability is intentionally *broader* than dispatchability, and canonical dispatch retains full validation after resume. That framing is more accurate and it supplies the rationale my A1 prohibition sentence was missing. It is also the correct statement of what the joint test proves: `dispatch-valid ⊆ parkable`, not set equality. The synthesized brief should use B's wording.

**Concession 2 — B's risk 1 is not a preference, it is a correctness requirement, and my A1/R1 fix as written is defective.** I proposed locking the fix with the existing whole-file `assertContains` pattern at `.claude/hooks/tests/test-resume-state-contract.ts:497-502`. Confirmed this pass: that test reads the whole `SKILL.md` and asserts substrings. A negative whole-file assertion — "`SKILL.md` does not contain `mode: blueprint`" — would be a false positive, because `.claude/skills/admin-create-resume-state/SKILL.md:108` legitimately instructs `Keep mode: blueprint` about *workspace runtime state*, a different artifact. B's requirement to slice the Step 2 section before asserting is therefore mandatory, not stylistic. My R1 verification wording must be replaced with B's.

**Concession 3 — B's assertion mechanism is stronger than my prohibition sentence, and both belong.** A positive check that a prohibition sentence is present fails only when someone deletes the sentence; a future author can add a mode check and leave the sentence standing. B's sliced-section negative assertion fails on any reintroduction. Take B's mechanism as primary. Keep my sentence anyway, for a different reason than durability: it tells the good-faith author *why* the clause is absent, so the re-add never gets written. They are complementary and both cheap.

**Concession 4 — B's documentation correction is sharper than my A3.** I said "rewrite the row to describe validator behavior." B names the actual confusion: `.claude/workflow/skill-shape-contract.md` `### Mode-Independent Dispatch` conflates *worker execution semantics* (a non-empty admitted `handoff.subroutines` must be executed exactly and in order) with *handoff admission semantics* (blueprint-mode admission additionally requires those targets to match the phase declaration). Both statements are true and only the second one is missing. That decomposition is the repair; my A3 should be restated in those terms.

**Disagreement 1 (material) — B's matrix, as scoped, cannot fail on the defect this issue exists to fix.** B's item 3 proposes the real `predicateParkedHandoffRole` as the park side of the matrix. Confirmed against live code this pass: that predicate takes `ResumeStateFrontmatter`, resolves `next_phase_handoff_path`, and checks only malformed JSON, `user_confirmation.proceed !== false`, and the finalized-authorization branch (`.claude/hooks/validation/freshness-predicates.ts:253-283`). It never inspects `mode` — the file contains no `mode` reference at all. B states this itself in its own risk 1. The consequence B does not draw: a matrix whose park side is that predicate passes *today*, before any edit, on every row. It proves a runtime invariant that was never broken. The defect is entirely in prose, so the only artifact that can detect its regression is B's item 4. That is not an argument for dropping the matrix — locking a currently-correct runtime invariant against future regression is worth having — but the synthesized brief must not present the matrix as the proof that this issue's fix holds. Item 4 is that proof; the matrix is a companion regression lock. Mislabeling them would let a reviewer accept a green matrix as evidence the park boundary is correct.

**Disagreement 2 (material) — test placement. I hold my position, on fixture evidence B did not weigh.** B splits the work across two suites: the matrix into `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`, the Step 2 assertion into `.claude/hooks/tests/test-resume-state-contract.ts`. The matrix spans both sides, so the real question is which suite is cheaper to extend. Checked this pass:

- The resume-state suite already owns the park-side scaffolding: `resumeStatePath()` (L76), `handoffPath()` (L80), `writeHandoff(proceed)` (L115), `finalizeNextPhaseHandoff()` (L254), and a subprocess ledger check that reaches `getAuthorizedHandoff` (L273-274). That machinery is bespoke and is exactly what the `reentry_reference` rows need.
- It does **not** import `validateHandoffSchema`, `state-fixtures`, or `writeActiveWorkspaceState` — searched this pass, zero hits. So the dispatch side must be brought in.
- The subroutine-contracts suite has the dispatch-side scaffolding (`writeBlueprintState` L50, `writeWorkspaceState` L64, and `writeActiveWorkspaceState` imported from `.claude/hooks/tests/harness/state-fixtures.ts` L46), but no park-role or ledger scaffolding at all; its subject matter is subroutine manifests and output-mode parity.

Neither suite is a clean home — that is a genuine cost of the matrix either way, and I was wrong to imply otherwise. But the asymmetry favors the resume-state suite: the dispatch side arrives as one pure-function call plus an import of the *shared* harness `state-fixtures.ts`, whereas reconstructing the ledger and handoff-writing machinery in the subroutine-contracts suite duplicates bespoke fixtures. B's own item 4 already places the Step 2 assertion in the resume-state suite; putting the matrix there too keeps both halves of the containment proof in one file, where a reader sees the prose boundary and the runtime boundary together. B's separation risks a future reader repairing one half and not noticing the other.

**Disagreement 3 (narrow, scope-lock fidelity) — B's matrix rows are a curated subset of the locked enumeration.** The operator locked the supported-shape universe as the cross product of two park roles × legal handoff encodings (mode × `subroutines` state × phase declaration state) — `planning/plan.md` `## Addendum Log`, 2026-08-07. B enumerates four named dispatch shapes and evaluates roles only on dispatch-valid rows, assigning the rejected blueprint-controller combinations to the existing continuity tests. That is defensible engineering — a dispatch-invalid row satisfies the containment claim vacuously, and duplicating continuity fixtures is waste — but it is a narrowing of an operator-locked enumeration, not a free implementation choice. Planning synthesis must either restate the lock as the cross product with explicitly-justified vacuous rows, or record the curation as an amendment. Silently shipping four rows against a locked cross product is the kind of gap the fidelity join is supposed to catch later, and it is cheaper to settle now.

**Withdrawn.** My `## Simpler Alternative` (widen the assertion to the closed mode enum) needs no further defense; B independently rejects the same class of fix and the operator already ruled it out. It stays recorded as the reason widening is wrong, not as a live option.

**Net effect on my `# Checklist`.** Three items change and one is added: the R1 lock item becomes B's sliced-section negative assertion plus my rationale sentence; the A3 wording item becomes B's execution-versus-admission decomposition; the matrix enumeration item must resolve Disagreement 3 before synthesis closes; and a new item records that the matrix is a companion regression lock, not this issue's proof of fix.

## Fidelity Audit

Pending.

## Addendum Log

- 2026-08-07 — Initial independent planning position written after the position interview. Operator locked 1-A (narrow the park assertion only), 2-A (repair the documentation row, validator untouched), 3-A (joint test enumerates park roles × legal handoff encodings), 4-A (the global boundary-operation claim becomes a design principle, not a testable criterion).
- 2026-08-07 — Slot A wrote planning rebuttal round 1 against slot B's independent position. Four concessions (containment framing, sliced-section assertion, negative-assertion mechanism, execution-versus-admission decomposition); three held disagreements (matrix cannot detect the prose defect, test placement, curated matrix rows versus the locked cross product).
- 2026-08-07 — Resolved the open direct-mode question the imported brief carried: `mode: direct` may legally carry `blueprint` and `phase`, and `validate-phase-sequence.ts` resolves its target from those fields rather than from `handoff.mode`, so the forced encoding is not validation-poor. Two minor residual costs recorded under `## What is actually broken`.
