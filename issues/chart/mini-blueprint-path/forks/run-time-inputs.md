# Run-time inputs in a plan (#820)

## Question

Q1. Should the `<filled-by-orchestrator>` convention exist (1a delete, with the `"<operator direction>"`-style template values; 1b keep as hint)?
Q2. Where is a leftover placeholder refused: extend the existing no-fill rule in `validate-handoff-schema.ts` (2a), a new shared module at `draft` and the validator (2b), or each skill's Step 0 (2c)?

### Carries

Seed decision #820 (forks/seed-820.md). Signposts 3a, 4a. Lock 4.

## Findings

Merged notes F3; rebuttals B D12-D15, C item 4.
- Research (better-than-training, 2026-11-22): the token appears only in `admin-design-mini-blueprint/SKILL.md` and `kit/quickref.md`; `manifestInputsToValidate` skips optional inputs without integer, boolean, `path_class`, `minimum`, `nonempty` or `max_items_from`, so `unit_ids` (optional array) was never type-checked (B, C); `path-security.ts` `validatePathSecurity` and `validateStringInput` accept the token in path and string inputs (C); `STRATEGY_PLACEHOLDER_RE` is unanchored and scoped to strategy path keys (B D12); every Buffalo placeholder with a fill rule was filled, `unit_ids` leaked into 3 handoffs (A, B).

## Taken

A's pick under autopilot, 2026-11-22: 1a, 2a.

- 1a: delete the convention and the template values in "Design Request Walk" and `kit/quickref.md`; the plan holds planner-known inputs only, run-time inputs are filled by the runbook's existing rule ("Verify-Phase Handoffs"). Reason: removes the source (signpost "simplify"). Rejected: 1b (trap stays in every plan).
- 2a: in `validate-handoff-schema.ts`, every provided declared input is checked against its manifest type; `validateNoFillInputValue` runs over every `inputs` value, not only manifest entries; one anchored whole-value entry matching `<filled-by-orchestrator...>` joins `NO_FILL_VALUE_PATTERNS`; `objective` and `outputs` are not scanned. Reason: one existing home, already imported by `enforcement/rules/handoff-schema.ts` and `hooks/scripts/validate-handoff.ts` (signposts 3a, 4a); C's evidence that path inputs accept the token is covered by the anchored entry. Rejected: 2b (second copy of the rule; a broad `<...>` refuses valid values), 2c (prose copies, paid spawn before refusal).
- Binding mechanisms: whole-value anchoring; replay of committed fixtures and a copy of Buffalo's handoffs before landing to name any newly refused handoff.
- Standing dissent: C on a shared module also called from `draft`.

### 2026-11-22 note after the final-shape check (../slots/final-shape-B.md minor note)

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
