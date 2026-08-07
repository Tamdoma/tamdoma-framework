# Position

The planning decisions D1-D10 are executable as written, with one exception and three under-specified points that will cost the executor a debugging cycle each if the implementation plan does not settle them now. I ran the decisive checks against the live fixtures this pass rather than reasoning about them, because every open question in this phase is a fixture-behavior question.

**A1 — One planning checklist verify condition is unsatisfiable as written.** Workstream 1's first item verifies "the Step 2 section contains no `mode` token." D2 requires a sentence in that same section stating the park step must not assert routing mode. Those two cannot both hold: the non-consumption sentence has to name the thing it refuses to assert. The defect is in the verification wording, not in D1/D2. The correct assertion target is the parked-candidate *requirement* — the literal `mode: "blueprint"` string as it appears at `.claude/skills/admin-create-resume-state/SKILL.md:71` — not the bare token. This also settles how D5's negative direction must be coded; a token-level check would fail the moment D2 lands.

**A2 — The D6 matrix is feasible and its outcome is already known.** I built the cross product against the real validator inside a fixture root created the same way `test-handoff-schema-subroutine-contracts.ts:22-30` builds its own (`createTempProjectRoot`, five copied subtrees, `writeActiveWorkspaceState` plus a blueprint workspace state), then evaluated all eight non-role coordinates. Exactly two are dispatch-rejected, both blueprint-mode:

| mode | `subroutines` | phase declares | result |
|---|---|---|---|
| blueprint | non-empty | none | rejected: `handoff-subroutines-without-phase-controller` |
| blueprint | omitted | two | rejected: `phase-subroutines-not-carried` |
| blueprint | non-empty (verbatim) | two | valid |
| blueprint | omitted | none | valid |
| direct | non-empty | none | **valid** — the row acceptance criterion 1 exists for |
| direct | omitted | none | valid |
| direct | non-empty | two | valid |
| direct | omitted | two | valid |

Both role predicates returned `ok` against a parked handoff written inside that same root: `armed_gate` with `user_confirmation.proceed: false`, and `reentry_reference` with an omitted confirmation plus `recordProvisionalSpawnAdmission` + `finalizeProvisionalSpawnAdmission` (`.claude/hooks/infrastructure/hook-state-gates.ts:416-432`, reached through `.claude/hooks/validation/freshness-predicates.ts:253-283`). So `dispatchable ⇒ parkable` holds on all sixteen rows, and every dispatch-accepted row is park-legal under both roles. D6's characterization of the matrix as a regression lock rather than proof of fix is confirmed by measurement, not inference.

**A3 — Concrete phase fixtures exist; the executor should not invent them.** `.claude/workspaces/website/blueprints/local-business-website.md` gives both coordinates inside the blueprint the suite already activates: `development-component-build` (skill `dev-build-astro`, scope `component-build`) declares no `subroutines:`, and `seo-planning` (skill `test-audit-technical-seo`) declares exactly two. Using these avoids adding fixture blueprints and keeps the matrix on the same blueprint as the existing continuity negatives at `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts:1148-1215`.

**A4 — Manifest noise will otherwise be misread as a continuity result.** A row is only dispatch-*valid* when the target skill's manifest is also satisfied. My first probe of the targeted rows returned `Missing required input: mockup_path` and a `verified_inputs` error alongside the continuity error; the row only reached `valid: true` after supplying `mockup_path` and listing it in `verified_inputs`. If the implementation plan does not say this, the executor will read a red row as a continuity finding and start rewriting the matrix. Same class of trap: on a phase that declares targets, the "non-empty" coordinate must carry the phase's declared list *verbatim*, or the row fails on `subroutines[n] mismatch` instead of the coordinate under test (`.claude/hooks/validation/validate-handoff-schema.ts:237-246`).

**A5 — Insertion point inside the suite is load-bearing.** That file mutates global workspace state in place and runs top to bottom: `writeBlueprintState()` at line 1095 activates the blueprint for the continuity block, and the later Astro tests each call `writeWorkspaceState('website')` or `writeWorkspaceState('global')` (lines 1370, 1414, 1421, 1472). Appending the matrix at end of file would run it under the `global` workspace and resolve no blueprint at all. The matrix belongs immediately after the `handoff blueprint mismatch` test (line 1217-1235), and must re-establish blueprint state itself rather than inherit it.

**A6 — Ledger writes must be scoped.** `createTempProjectRoot` rebinds `TAMDOMA_TEST_SPEC_ROOT` into the temp root (`.claude/hooks/tests/harness/temp-project-root.ts:35`), and `.hook-state.json` resolves through `specPath` (`.claude/hooks/infrastructure/hook-state-core.ts:203-206`), so finalized authorization records land inside the fixture — verified in my probe. They still persist across tests within the run, and this suite has no existing reset convention, so reentry rows need unique handoff IDs plus a `resetState()` before and after the matrix. `hooks:selftest` also runs `test-hooks-selftest-hermeticity.ts` and `test-fixture-consumer-state-isolation.ts` (`package.json:8`), which is exactly the kind of leakage those suites are built to catch.

**A7 — Verification graph confirmed.** Both target suites are named inside `hooks:selftest`, which `hooks:verify:core` runs under `hooks:verify` (`package.json:8,87,88`). D10 stands; no deployment step exists to find.

# Recommended Direction

Execute in five ordered steps, tests before prose where the test is the proof.

1. **Write D5's static assertion first, against the unmodified `SKILL.md`, and watch it fail.** Two assertions over the sliced `### Step 2: Validate Parked Handoff` section: the D2 sentence is present (fails now), and the literal `mode: "blueprint"` requirement is absent (fails now). A red-then-green transition on the real source is stronger evidence than any synthetic fixture and costs one extra test run. D8's prohibition is on fixture copies of the old clause, not on running a new test before its subject changes.
2. **Land the prose repairs.** `SKILL.md` Step 2 item 4 and the D2 sentence; then the `skill-shape-contract.md:92` origin-table row and only whatever L80/L96 wording the corrected row makes inaccurate. Re-run step 1's test: green.
3. **Add the D6 matrix** at the insertion point in A5, using the A3 phase fixtures, the A4 manifest completions, and the A6 ledger discipline.
4. **Update the four `.claude/docs/reference-index.md` rows** — the skill row at line 32, the contract row at line 447, and the two suite rows at lines 653 and 671.
5. **Verify:** each suite individually, then `bun run hooks:typecheck` and `bun run hooks:verify`.

Proposed wording, offered so synthesis has something concrete to accept or sharpen rather than re-derive.

Step 2 item 4 (replacing `SKILL.md:71`):

> 4. Validate that the parked handoff parses as a JSON object, declares `$schema: "handoff-v1"`, and carries the park role exactly as supplied in `parked_handoff_role` without inferring it.

The D2 sentence, placed as prose under the Step 2 numbered list:

> This step records a pointer to the parked handoff and does not dispatch it. Do not assert, infer, or rewrite the parked handoff's routing mode, target list, or phase identity; those are dispatch-admission concerns re-validated when the next session dispatches.

The `skill-shape-contract.md:92` origin row:

> | Blueprint follow-up dispatch inside an active phase | must match the active phase declaration | exact ordered execution when the phase declares targets; delegated local planning when it declares none — exact targets a phase does not declare require a direct-mode handoff carrying `blueprint` and `phase` |

# Risks

**R1 — The static assertion becomes brittle against ordinary editing.** Asserting an exact sentence pins prose. Mitigation: assert on a short distinctive clause ("does not dispatch" plus "routing mode"), not the full sentence, and keep the negative direction on the literal requirement form. Severity: low, but it is the assertion most likely to be "fixed" by deletion in two years.

**R2 — Section slicing silently matching nothing.** If the heading text drifts, a slice that returns an empty string makes the negative assertion pass vacuously and the positive one fail loudly — a half-safe failure mode. Mitigation: assert the slice is non-empty and contains the role conditions from `SKILL.md:72-73` before asserting anything about `mode`. Severity: medium; cheap to prevent, expensive to notice later.

**R3 — Matrix size versus signal.** Sixteen rows where fourteen are trivially satisfied risks reading as ceremony. Mitigation: keep the enumeration but label each row with its four coordinates and its expected disposition, so the two rejected rows are visibly the interesting ones and the vacuous rows are visibly deliberate (D6 requires them present).

**R4 — Ledger and filesystem residue.** Covered by A6; if it escapes, the failure surfaces in a different suite entirely and reads as unrelated flakiness. Severity: medium.

**R5 — Sibling-issue collision.** `issues/open/output-declaration-unrepresentable.md` may touch the same index rows and the same two suites. The plan already requires reading it in full and recording shared surfaces; the concrete risk is two issues adding differently-named helpers for the same fixture need. Mitigation: name any new local helper after the coordinate it builds, not after the issue.

**R6 — Scope creep into `validateBlueprintContinuity`.** The direct-mode encoding is a workaround for a rule the operator ruled out of scope. The implementation plan should restate that prohibition where the executor will actually be tempted — in the matrix step, where the rejected blueprint rows will look like bugs.

# Simpler Alternative

Drop the matrix; ship D1, D2, D4, D5, D9, D10 only.

The argument for it is real: the prose fix is the whole defect, the static assertion is the whole proof, and the matrix locks an invariant that `predicateParkedHandoffRole` already satisfies mode-blind and has never violated. Sixteen rows of table-driven test is the largest artifact this issue produces and the least connected to the failure that opened it.

I do not recommend it. The matrix's value is not detecting today's defect; it is making the containment direction executable so a future change to either side — a third mode, a new role, a phase-declaration rule — fails a test instead of surfacing as another unparkable handoff at another context boundary. That is exactly the failure class the seed describes. The cost is bounded now that the fixture questions are answered (A2, A3, A4). Keep D6.

If the executor hits an unforeseen fixture wall in step 3, the honest fallback is a reduced matrix over the two mode values × the two phase-declaration states with roles held at `armed_gate`, plus an explicit `log`-style comment naming the dropped coordinate — not a silently truncated table.

# Checklist

- [ ] Add the sliced Step 2 assertion to `.claude/hooks/tests/test-resume-state-contract.ts` before editing `SKILL.md`; confirm it fails on both directions. Basis: D5. Verify: `bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-resume-state-contract.ts` exits non-zero naming the new test.
- [ ] Guard the slice: assert non-empty and containing the `armed_gate`/`reentry_reference` conditions before asserting on `mode`. Basis: D5, R2. Verify: renaming the Step 2 heading in a scratch copy makes the guard fail rather than the negative assertion pass.
- [ ] Rewrite `.claude/skills/admin-create-resume-state/SKILL.md` Step 2 item 4 to assert parse, `$schema`, and supplied role only. Basis: D1. Verify: the sliced section contains no `mode: "blueprint"` requirement; items 5-7 and the halt table are byte-unchanged under `git --no-pager diff`.
- [ ] Add the D2 non-consumption sentence to Step 2. Basis: D2, D3. Verify: the same suite passes green; the sentence names routing mode, target lists, and phase identity as prohibited assertions.
- [ ] Correct the Workstream 1 verify wording inherited from planning: the assertion target is the parked-candidate `mode: "blueprint"` requirement, never the bare `mode` token. Basis: A1, D2, D5. Verify: the implementation plan's checklist contains no item whose success requires the word `mode` to be absent from Step 2.
- [ ] Rewrite the `Blueprint follow-up dispatch inside an active phase` row at `.claude/workflow/skill-shape-contract.md:92`; qualify L80/L96 only where the corrected row makes them inaccurate; leave L82 unchanged in meaning. Basis: D4. Verify: no sentence in `### Mode-Independent Dispatch` contradicts `.claude/hooks/validation/validate-handoff-schema.ts:226-246`.
- [ ] Add the matrix to `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` immediately after the `handoff blueprint mismatch` test; open it with `writeBlueprintState()`. Basis: D6, A5. Verify: the suite passes when run alone and under `bun run hooks:selftest`.
- [ ] Build rows from `development-component-build` (declares none) and `seo-planning` (declares two); carry the declared list verbatim on the declaring-phase non-empty rows. Basis: D6, A3, A4. Verify: no row's failure message contains `subroutines[0] mismatch`.
- [ ] Complete each row's target-skill manifest inputs so dispatch-accepted rows reach `valid: true`, including `mockup_path` plus its `verified_inputs` entry for `phases/mockup-analysis`. Basis: D6, A4. Verify: the six dispatch-accepted rows assert `result.valid === true`, not merely the absence of a continuity error.
- [ ] Drive park readiness through the real `predicateParkedHandoffRole` with a resume-state object typed as `ResumeStateFrontmatter` and a digest computed by the exported `sha256Digest`. Basis: D6. Verify: no locally reconstructed legality table appears in the test; the predicate is called once per row.
- [ ] Use omitted `user_confirmation` plus `recordProvisionalSpawnAdmission`/`finalizeProvisionalSpawnAdmission` for `reentry_reference` rows, `proceed: false` for `armed_gate` rows, unique handoff IDs per row, and `resetState()` before and after the matrix. Basis: D7, A6. Verify: no legal reentry row sets `user_confirmation.proceed`; `test-hooks-selftest-hermeticity.ts` and `test-fixture-consumer-state-isolation.ts` pass.
- [ ] Label each row with mode, `subroutines` state, phase-declaration state, and role in its assertion message. Basis: D6, R3. Verify: breaking one row's expectation produces a message naming all four coordinates.
- [ ] Assert the two blueprint-mode rejected rows as vacuously satisfying the implication rather than dropping them. Basis: D6. Verify: all sixteen coordinates appear with an explicit expected disposition.
- [ ] Update `.claude/docs/reference-index.md` rows at lines 32, 447, 653, and 671. Basis: D9. Verify: each description matches post-change purpose; `git --no-pager diff` adds no new row.
- [ ] Read `issues/open/output-declaration-unrepresentable.md` in full; record shared surfaces, helper names, and index rows with an explicit non-conflict statement. Basis: planning `## Dependencies`, R5. Verify: the implementation plan names each shared file and states the non-conflict.
- [ ] Run both suites individually, then `bun run hooks:typecheck` and `bun run hooks:verify`. Basis: D10, A7. Verify: all exit zero.
- [ ] Confirm `.claude/hooks/validation/` and `.claude/schemas/resume-state.schema.yaml` are untouched. Basis: D4, D8, preservation constraints. Verify: `git --no-pager diff --name-only` lists no path under either.

## Rebuttal Addendum

### Rebuttal Round 1

Slot B's position is stronger than mine on the matrix mechanism and on the Step 2 wording, and I concede both. It is weaker on the static assertion's failure modes and on execution ordering. Nothing here is a fork over what gets built: both positions execute D1-D10 as a documentation-and-test patch with no production TypeScript change.

**RA1 — Conceded: the park role is not a field on the parked candidate.** My proposed Step 2 item 4 wording said the candidate "carries the park role exactly as supplied in `parked_handoff_role`," which attributes the role to the wrong artifact. Step 0 item 4 extracts `handoff.inputs.parked_handoff_role` from the invoking handoff (`.claude/skills/admin-create-resume-state/SKILL.md`, Step 0), and the candidate JSON has no role field at all. Slot B's formulation is correct: validate the candidate's JSON-object parse and `$schema: "handoff-v1"`, then apply `handoff.inputs.parked_handoff_role` without inferring it. Adopt slot B's wording; my sentence at `implementation/a.md` "Recommended Direction" step 1 is withdrawn on that clause only.

**RA2 — Conceded and decisive: the injected effective-phase context is the right matrix mechanism, and it dissolves three of my own findings.** I checked slot B's cited surfaces this pass and they are real and load-bearing:

- `createHandoffValidationContext(resolveEffectivePhases?)` is exported at `.claude/hooks/validation/validate-handoff-schema.ts:83,1487` and is already used with an injected resolver by `test-fixture-consumer-state-isolation.ts:52,71` and `test-handoff-schema-delta.ts:46`, plus `resolvedEffectivePhases` at `.claude/hooks/tests/harness/state-fixtures.ts:65`.
- `ParsedPhase` carries `subroutines?: string[]` (`.claude/hooks/infrastructure/phase-actor.ts:55`), so the phase-declaration coordinate is directly injectable rather than borrowed from a shipped blueprint.
- `resolveHandoffPhaseContext` reads the declaration solely through `context.resolveEffectivePhases()` (`.claude/hooks/validation/validate-handoff-schema.ts:178-186`), so an injected resolver fully controls the coordinate `validateBlueprintContinuity` compares against.
- An unregistered fixture skill is validated to `valid: true` with zero errors under an injected context (`.claude/hooks/tests/test-handoff-schema-delta.ts:115-119`), and the subroutine-file-existence check is gated on `getSkillByName(h.skill)` (`.claude/hooks/validation/validate-handoff-schema.ts:167`), so an unregistered skill also skips it.

The consequence is that my A3, A4, and A5 were solving problems slot B's design does not have. A3 pinned the matrix to two shipped phases in `.claude/workspaces/website/blueprints/local-business-website.md`, which couples 16 cells to a production blueprint that can legitimately change. A4's manifest completions (`mockup_path` plus its `verified_inputs` entry) and the verbatim-declared-list requirement exist only because a real registered skill drags its manifest and its real subroutine files into rows that are not about manifests. A5's insertion-point constraint exists only because the dispatch half would otherwise inherit whatever workspace state the surrounding tests left behind; with an injected resolver that dependency is gone. I withdraw A3 and A4 as requirements and withdraw A5's insertion-point rule as a hard constraint on the dispatch half.

Two things must survive the concession. First, the existing continuity negatives at `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts:1095-1215` run against real blueprint state through `writeBlueprintState()` and a real registered skill; they are the only coverage of the real `readEffectivePhases` path and both positions already agree they stay unchanged. The injected-context matrix does not replace them and must not be presented as covering the blueprint parser. Second, blueprint-mode rows still need `h.blueprint` to equal the injected resolution's blueprint or they fail on `handoff-blueprint-mismatch` before continuity runs (`validate-handoff-schema.ts:188-191`); the implementation plan should name that so a mismatch is not misread as a continuity result — the same trap A4 named, relocated rather than removed.

**RA3 — Slot B's item-4 extraction is right in structure and brittle in anchor.** Slot B's two-scope split is better than my single section-wide negative: a narrow negative over the asserting item catches a re-add worded "require the parked handoff to declare blueprint mode," which my literal `mode: "blueprint"` check would miss. But slot B extracts "item 4" by ordinal. Adding the non-consumption paragraph and any future reordering silently retargets the assertion at a different item, and the test stays green while asserting nothing. Anchor the narrow scope by content — the item containing `$schema: "handoff-v1"` — and keep the section-wide positive as slot B proposes. Same structure, no ordinal dependency.

**RA4 — Slot B's static check has two vacuous-pass paths it does not close.** Slot B slices from `### Step 2: Validate Parked Handoff` to `### Step 3: Write Resume State` (both headings verified live in `.claude/skills/admin-create-resume-state/SKILL.md`) but never asserts the slice is non-empty. If either heading drifts, the negative direction passes against an empty string while only the positive fails, which reads as a wording regression rather than a broken assertion. My R2 mitigation stands: assert the slice is non-empty and still contains the `armed_gate` and `reentry_reference` conditions before asserting anything about mode. Separately, slot B asserts "the exact non-consumption paragraph." Exact-paragraph matching is the brittleness my R1 named and the reason that assertion is most likely to be deleted rather than repaired in two years. Assert two short distinctive clauses instead.

**RA5 — Slot B's ordering gives up the only teeth-proof this issue can afford.** Slot B's recommended direction and checklist land the prose repairs before the static assertion exists. D8 forbids a synthetic fixture carrying the old clause, so the only remaining evidence that the assertion can fail is running it once against the unmodified source. That costs one test run and is the difference between a proven guard and an asserted one. Keep my step 1: write both directions of the D5 assertion first, observe both fail, then edit `SKILL.md`.

**RA6 — Slot B's checklist item 1 is not executor work.** "Rewrite the stale inherited intent and execution trigger in `implementation/plan.md`" is the synthesizing slot's obligation under the standard review sequence, discharged before `implement-issue` runs. Leaving it in the executable checklist gives the executor a plan-authoring task and an item whose `Verify:` inspects the plan that contains it. Drop it from the checklist; synthesis performs it.

**RA7 — Agreements worth recording so synthesis does not relitigate them.** Both positions independently reached: 16 cells as eight encodings × two roles; literal expected dispatch verdict asserted before the implication so no row passes vacuously; `user_confirmation.proceed: false` for `armed_gate` and omitted confirmation plus finalized ledger evidence for `reentry_reference`; unique per-row handoff IDs and a state reset so finalized evidence cannot leak; `require` of path-sensitive modules only after `createTempProjectRoot` rebinds the environment; four reference-index row updates and no new rows; the sibling-collision surfaces limited to `validate-handoff-schema.ts`, `test-handoff-schema-subroutine-contracts.ts`, and `.claude/docs/reference-index.md`. My measured verdict table in A2 survives the mechanism change unaltered — the two rejected encodings are still blueprint + non-empty on a phase declaring none (`handoff-subroutines-without-phase-controller`) and blueprint + omitted on a phase declaring targets (`phase-subroutines-not-carried`) — because `validateBlueprintContinuity` compares the same two arrays regardless of where the declaration came from. Synthesis can adopt those verdicts as the literal expectations slot B's design leaves abstract. On the ledger facade, slot B's `.claude/hooks/infrastructure/hook-state.ts` is the better import surface than my deeper `hook-state-gates.ts` citation; it re-exports `recordProvisionalSpawnAdmission`, `finalizeProvisionalSpawnAdmission`, and `resetState` (`hook-state.ts:41,67-69`).

Net: adopt slot B's mechanism and Step 2 wording, adopt my assertion hardening and red-then-green ordering, and carry my measured verdicts into slot B's row table.

## Fidelity Audit

Pending.

## Grounding Anchors

- `.claude/skills/admin-create-resume-state/SKILL.md` — live Step 2 clause under repair, role conditions, halt table, and the Step 4 workspace-state `mode` line that forces slicing.
- `.claude/workflow/skill-shape-contract.md` — live `### Mode-Independent Dispatch` section and origin table row targeted by D4.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live blueprint-mode gate, phase-context resolution, and the two continuity rejections measured in A2.
- `.claude/hooks/validation/freshness-predicates.ts` — live `predicateParkedHandoffRole` and the `ResumeStateFrontmatter` shape a matrix row must build.
- `.claude/hooks/infrastructure/hook-state-gates.ts` and `.claude/hooks/infrastructure/hook-state-core.ts` — ledger accessors and the `.spec`-resolved state path that makes reentry rows fixture-local.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — fixture bootstrap, blueprint-state helper, existing continuity negatives, and the in-file ordering constraint in A5.
- `.claude/hooks/tests/test-resume-state-contract.ts` — fixture scope and the existing pattern of reading the real `SKILL.md` for normative assertions.
- `.claude/hooks/tests/harness/temp-project-root.ts` — `TAMDOMA_TEST_SPEC_ROOT` rebinding that scopes ledger writes to the fixture.
- `.claude/workspaces/website/blueprints/local-business-website.md` — the two real phases supplying the phase-declaration coordinate.
- `.claude/docs/reference-index.md` — the four rows D9 updates (lines 32, 447, 653, 671).
- `package.json` — verification script graph confirming both suites run under `hooks:verify`.
- `.claude/hooks/tests/harness/state-fixtures.ts` — `resolvedEffectivePhases`, the injected-resolution fixture slot B's matrix design depends on (rebuttal round 1).
- `.claude/hooks/tests/test-fixture-consumer-state-isolation.ts` and `.claude/hooks/tests/test-handoff-schema-delta.ts` — the two live precedents for injecting an effective-phase resolver and validating an unregistered fixture skill to `valid: true` (rebuttal round 1).
- `.claude/hooks/infrastructure/phase-actor.ts` — `ParsedPhase.subroutines`, the field that makes the phase-declaration coordinate directly injectable (rebuttal round 1).
- `.claude/hooks/infrastructure/hook-state.ts` — the aggregate ledger facade re-exporting the spawn-admission and reset accessors the reentry rows need (rebuttal round 1).

## Doc/Code Tensions

- The planning brief's Workstream 1 verify condition ("the Step 2 section contains no `mode` token") contradicts D2, which requires that section to name routing mode (diverged). Repaired by the checklist item in A1; no live-surface change.
- `.claude/skills/admin-create-resume-state/SKILL.md:71` versus `.claude/hooks/validation/validate-handoff-schema.ts:233-236` — the empty intersection recorded in planning, re-confirmed by measurement this pass: blueprint + non-empty targets on a phase declaring none is the only rejected targeted encoding, and direct mode carrying `blueprint` and `phase` is accepted (diverged; repaired by D1/D4).
- `.claude/workflow/skill-shape-contract.md:80` states the dispatch discriminator is `handoff.subroutines` rather than `handoff.mode`; measurement shows mode alone flips the same target list from rejected to accepted (diverged; repaired doc-side by D4).
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` carries no `resetState()` convention while `.claude/hooks/tests/test-resume-state-contract.ts:238-247` resets per test. Not a contradiction, but a fixture-hygiene asymmetry the matrix must respect (confirmed).
- `.claude/docs/reference-index.md` rows for both suites and for the skill matched their live files this pass (confirmed).
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` drives validation through real workspace and blueprint state (`writeBlueprintState()` at L1095) and passes no validation context, while `test-fixture-consumer-state-isolation.ts:52` and `test-handoff-schema-delta.ts:46` inject a resolver through `createHandoffValidationContext`. Two established repo conventions for the same validator; not a contradiction, but the choice between them determines whether the matrix couples to a shipped blueprint (confirmed, rebuttal round 1).
- My round-1 search for `createHandoffValidationContext` and `resolvedEffectivePhases` initially returned nothing because `ripgrep` skips the dot-prefixed `.claude` tree unless `--hidden` is passed. Both symbols exist. Recorded because an absence-of-primitive claim made from a default `rg` invocation over this repository is unsound (diverged from my own first reading; corrected in the same pass).

## Addendum Log

- 2026-08-07 — Placeholder file created during portable seed import.
- 2026-08-07 — Slot A implementation rebuttal round 1. Conceded slot B's Step 2 role-input wording and its injected effective-phase matrix mechanism, withdrawing A3, A4, and A5's insertion-point rule; pressed the slice guard, the distinctive-clause assertion, the red-then-green ordering, and the content-anchored item scope.
- 2026-08-07 — Slot A independent implementation position. Cross product and role predicates measured against the real validator and real ledger inside a replica of the subroutine-contracts fixture root; probe scripts were scratch-only and deleted after the run.
