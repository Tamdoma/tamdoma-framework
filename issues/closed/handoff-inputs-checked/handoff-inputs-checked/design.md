# Design: handoff-inputs-checked

## Binding decisions, verbatim

### Seed decision #820 (issues/chart/mini-blueprint-path/forks/seed-820.md)

## Operator decision (Ivan Juras, 2026-11-22)

- Fix this in the framework, not only on this site.

seed decision from Tamdoma/tamdoma-framework#820, taken at import on 2026-11-22, not asked, decided by ivanjuras

### Run-time inputs in a plan (issues/chart/mini-blueprint-path/forks/run-time-inputs.md)

A's pick under autopilot, 2026-11-22: 1a, 2a.

- 1a: delete the convention and the template values in "Design Request Walk" and `kit/quickref.md`; the plan holds planner-known inputs only, run-time inputs are filled by the runbook's existing rule ("Verify-Phase Handoffs"). Reason: removes the source (signpost "simplify"). Rejected: 1b (trap stays in every plan).
- 2a: in `validate-handoff-schema.ts`, every provided declared input is checked against its manifest type; `validateNoFillInputValue` runs over every `inputs` value, not only manifest entries; one anchored whole-value entry matching `<filled-by-orchestrator...>` joins `NO_FILL_VALUE_PATTERNS`; `objective` and `outputs` are not scanned. Reason: one existing home, already imported by `enforcement/rules/handoff-schema.ts` and `hooks/scripts/validate-handoff.ts` (signposts 3a, 4a); C's evidence that path inputs accept the token is covered by the anchored entry. Rejected: 2b (second copy of the rule; a broad `<...>` refuses valid values), 2c (prose copies, paid spawn before refusal).
- Binding mechanisms: whole-value anchoring; replay of committed fixtures and a copy of Buffalo's handoffs before landing to name any newly refused handoff.
- Standing dissent: C on a shared module also called from `draft`.

### 2026-11-22 note after the final-shape check (issues/chart/mini-blueprint-path/forks/run-time-inputs.md)

A's reading under autopilot: `operator_prompt` is scanned like every other input. A typed request that is only `todo` or `tbd` is refused, which is accepted, because such a prompt carries no request.

### 2026-11-22 correction after the leaf review (../slots/leaves-review-B.md, ../slots/leaves-review-C.md)

A's corrections under autopilot, one batch.

- The type check on every provided declared input (2a, first clause) is dropped. It refuses values the manifests document as valid: empty `writer_brief_section` ("empty means the whole file"), absolute `dist_root`, `target_url: ''` in an existing test, `component_map` strings in four proof runners, all in skills outside this leaf (B H2). The seed's expected behavior is the token refusal only. Reason: removes a change with a wide blast radius that the seed does not need (signpost "simplify").
- Kept and widened: the anchored whole-value `<filled-by-orchestrator...>` entry in `NO_FILL_VALUE_PATTERNS` is checked against every `inputs` value and array item, including keys the manifest does not declare and skills with no `inputs` manifest. Today `validateManifestInputs` returns early for 51 of 101 skills (B H1). Path inputs already refuse the token through `validatePathSecurity` (B ran it), so the brief no longer says they accept it.
- Cost: with the convention gone, a plan omits `unit_ids`, and `write-review-copy` reviews the whole pages dir, as its manifest documents. That scope is visible in the approved plan, not silent. A run-time unit scope for review phases would need plan references, which were rejected under lock 4. Recorded off route (B H4).
- The replay before landing covers the committed handoff JSON under `hooks/tests/fixtures` and `workflow/scripts/recordings`, run on main and on the branch, listing every newly refused file. No Buffalo replay is needed for a token-only change (B H3).
- "Open for the plan" type question removed: every manifest type has a validator (C, B).
- Standing dissent: none recorded. B proposed type validation at map time, and its own review supplied the reason to drop it.

### 2026-11-22 correction after final-shape check 2 (../slots/final-shape-2-B.md Y3)

A's correction under autopilot: `mini-blueprint-plan.md` "Verify-Phase Handoffs" gains one rule for `test-audit-design-impeccable`: `inputs.phase_handoff_path` is the path to the phase handoff being audited, as for `test-verify`. Without it, deleting the placeholder leaves the Design Request Walk's `rendered-review` with no rule for a required input. File overlap with walk-gates-carry-phase, merge order only.

### Signposts (issues/chart/mini-blueprint-path/forks/signposts.md)

A's picks under full autopilot (signposts: A), 2026-11-22: 1a, 2a, 3a, 4a, 5a, 6a, 7a. Reading of "simplify": a check that runs at the boundary of the step that owns the rule and lets a later agent step, stored copy or full-site rerun be deleted counts as simplification; a check added on top of an unchanged pipeline does not. 5a: proof by committed fixtures and Buffalo copies. 6a: new walks only, no migration, no change to the Buffalo site.

Exclusions: forks/gate-route.md and forks/walk-runbook.md belong to walk-gates-carry-phase, not here.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

How the lines apply here: a whole-value literal token has one right answer (a fixed string), so the validator decides it. Free text (`objective`) is never pattern-matched. Proof runs the real validator at `hooks/scripts/validate-handoff.ts` and its tests on committed fixtures. The planner doc change is a model-facing input of admin-design-mini-blueprint. No recording replays planner output, and the planner's new rule is read, not tested, so no paid call.

## Leaf architecture

Owned:
- `.claude/hooks/validation/validate-handoff-schema.ts` `validateNoFillInputValue` call site (every `inputs` value, outside the manifest guard in `validateManifestInputs`), `NO_FILL_VALUE_PATTERNS`
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` "Phase Plan Shape" and "Design Request Walk" YAML blocks; `kit/quickref.md` "Phase Plan"
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` "Verify-Phase Handoffs" (one `test-audit-design-impeccable` rule)
- committed fixtures: a copy of Buffalo handoff `a4534fc4` with client text cut, and the negative and edge inputs of criteria 1 and 2

Interfaces:
- The one definition stays in `validate-handoff-schema.ts`. `enforcement/rules/handoff-schema.ts` (pretool) and `hooks/scripts/validate-handoff.ts` already import it, so both refuse with no new call site.

Changed state and consumers:
- Only a whole-value token is newly refused. Criterion 3 shows no committed handoff changes verdict. Optional inputs keep today's type rules.
- `operator_prompt` (admin-mini-blueprint) is scanned like every other input, so a prompt of only `todo` or `tbd` is refused (accepted cost).
- walk-gates-carry-phase edits other sections of `mini-blueprint-plan.md`: file overlap, merge order only.
- `hook-guards` (open chart) may move the pretool handoff-schema rule. The check moves with the shared definition. No wait.

Exclusions:
- no shared placeholder module and no call from `handoff-resolver.ts` `draft` (run-time-inputs 2a)
- no broad `<...>` pattern, no scan of `objective` or `outputs`
- no new type check on optional inputs (forks/run-time-inputs.md correction)
- no run-time unit scope for review phases (Off route)
- no typed plan references or plan runner
- stale `outputs.deliverable_path` examples in `kit/quickref.md` stay (Off route)
- no change to mode or phase derivation (walk-gates-carry-phase)

Open for the plan:
- none
