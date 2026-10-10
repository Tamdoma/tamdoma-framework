# Brief 2 — U3: Mini-blueprint guidance (real blueprint identity + explicit-route contract)

## 1. Goal

Implement plan.md U3 for leaf `variant-count-and-briefs`: `admin-design-mini-blueprint/SKILL.md` guides design requests into a five-phase mockup walk carrying real blueprint identity, and its handoff examples conform to the explicit-route contract. Decision D5 of the leaf plan.

## 2. Acceptance criteria

1. The SKILL.md contains a section (or extension of Phase Plan Shape) showing the design-request walk: phases `variant-planner` (skill `design-create-mockup`, route `variant-planner`), `variant-batch` (skill `design-variant-batch`, expanded per `parallel.md` batching), `variant-finalize` (`design-create-mockup`, route `variant-finalize`), `content-verify` (`test-verify`, route `mockup-content`), `rendered-review` (`test-audit-design-impeccable`, route `rendered-variants`).
2. The guidance states: every phase handoff the orchestrator writes for this walk carries `mode: blueprint` and `blueprint: <a real, existing blueprint name>` (e.g. `website/local-business-website`) — real blueprint identity is required because prep, review and repair refuse a null blueprint; a fabricated blueprint name is never emitted. This is a planner instruction (the orchestrator writes handoffs per `mini-blueprint-plan.md`); the recipe tells it which blueprint name governs and to pass operator `variant_count`/`supplied_briefs` through the first phase's `inputs`.
3. "Output Convention" (:144-146) is corrected: the log path contract is `outputs.log_path` (and `outputs.deliverable_dir` when the manifest isn't `output-type: log`); `outputs.deliverable_path` is a removed field and must not appear. The corrected text and every example in the file contain no `subroutines` or `outputs.deliverable_path` fields.
4. The existing Phase Plan Shape example keeps `inputs.deliverable_paths` under `test-audit-deliverable` — that is an input key, legal — and phase `outputs:` examples use only legal keys.

## 3. Read-first list

- `issues/open/mockup-delivery/mockup-build/variant-count-and-briefs/plan.md` (D5) and `design.md`
- `.claude/skills/admin-design-mini-blueprint/SKILL.md` — whole file
- `.claude/workflow/orchestrator/mini-blueprint-plan.md` — Handoff Construction + Route Resolution sections (binding contract for what the orchestrator writes)
- `.claude/workflow/orchestrator/handoff-schema.md` — "Removed Fields" (~:163) and `outputs` contract (~:229)
- `.claude/workspaces/website/blueprints/local-business-website.md:67-90` — the real phase set the walk mirrors
- ponytail.md from the implement-issue skill folder

## 4. Change list and needed interfaces

- `.claude/skills/admin-design-mini-blueprint/SKILL.md` only.
- No code. Validation is by grep: `grep -n "deliverable_path\|subroutines" .claude/skills/admin-design-mini-blueprint/SKILL.md` must return no match after your edit (the current `deliverable_paths` input key contains the substring `deliverable_path` — keep the input key intact; prove your check with `deliverable_path:`/`"deliverable_path"`/`outputs.deliverable_path` and `subroutines` patterns that don't self-match the legal `deliverable_paths` input).

Paths this unit owns: that one file. Shared test resource: none. Prerequisite: none.

## 5. Do-not

- Do not create a new blueprint file, route, or schema field — the walk reuses an existing blueprint name (D5); inventing one violates the "real blueprint identity" rule.
- Do not change `mini-blueprint-plan.md`, the schema, or any hook — U3 is guidance only.
- Do not delete the `deliverable_paths` input from the example — it is legal input data.
- Restated: conflicts with these boundaries return a mismatch with evidence to the seat, never a scope change.

## 6. Ordered steps

1. Read the file and the two runbook/schema refs.
2. Add the design-request walk section per criteria 1-2.
3. Fix Output Convention and scrub removed fields per criterion 3.
4. Run the grep checks; paste results.

Advisory: 1 file, under 8 turns.

## 7. Commands

- `AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c bun run hooks:parity && bun run contracts:verify`
- `grep -nE 'deliverable_path["'"'"':]|"subroutines"|subroutines:|outputs\.deliverable_path' .claude/skills/admin-design-mini-blueprint/SKILL.md` (expect no output)

## 8. Done-when, evidence and report

All criteria green; pasted grep + contracts-verify output; report lists the added section and the removed fields.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
