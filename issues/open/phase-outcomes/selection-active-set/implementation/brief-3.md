# Sub-brief 3: free variant count + single-candidate verdicts

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selection-active-set-u3

## 1. Goal

Remove every fixed-count/ceiling gate on mockup variant plans and record `not_applicable` distinctness for single-candidate sets. Plan decisions D7 (count part) and D8.

## 2. Acceptance criteria

1. `verify-variant-plan.ts` no longer halts on count `!= 3`: `VARIANT_PLAN_COUNT` remains only for `variants.length < 1` or `units.length < 1` or `variants.length !== units.length` (plan/manifest cardinality agreement). New pass fixtures `pass-count-1` and `pass-count-12` prove the extremes; the existing `fail-count-2` fixture is reclassified to a passing `count-2` case or repurposed into the >=1 rejection case (`count-0`) — pick the smaller diff, keep the fixture name honest.
2. `variant-plan-runner.test.ts` and `verify-variant-plan.ts --self-test` agree with the new fixture table; `bun run test:variant-plan` (package.json target: `verify-variant-plan.ts --self-test` + `bun test ./.claude/skills/design-create-mockup/test/`) is green.
3. `check-review-summary.ts`: `P2_VALUES` gains `not_applicable`; `variants` requires length >= 1 instead of === 3; when `variants.length === 1` every entry's `p2` MUST be `not_applicable` and when `length > 1` `p2` MUST NOT be `not_applicable` (violation message names the rule); `accepted` is `p1 === 'pass'` for all and `p2 !== 'converged'`. Self-test gains: single-variant `not_applicable` accepted=true case, single-variant `distinct` rejected case, two-variant `not_applicable` rejected case, and the `missing-variant` fixture updated to the new rule (2 variants is now legal — repurpose it to `zero-variants` or a different violation so the red case still guards something real).
4. `design-create-mockup` subroutine `prep/variant-planner.md`: every "exactly 3"/"Writes 3"/`total_variants: 3`/`total_units: 3` becomes the N-the-operator-requested rule with 3 as the default (the doc states the count comes from the operator's ask; the handoff `inputs.variant_count` plumbing is a sibling leaf — this doc just stops pinning 3 and shows `N` in templates). `Step 9` self-check wording adapts to "the N briefs" and the "other two" landing-copy sentence becomes "the other variants". SKILL.md and `kit/contracts.md`, `kit/quickref.md`, `kit/orchestration.md`: replace fixed-three wording where it asserts a requirement.
5. `rendered-variant-review.md` (the consumer doc): Step 3 wording "the three variants" → "the active set"; add the rule "when the active set holds one artifact, record `p2: not_applicable` and skip the cross-variant comparison; `accepted` still requires `p1: pass`"; repair/recheck wording adapts from "across all 3" to "across the active set". Do not touch `check-review-summary.ts` wording beyond what criterion 3 needs.
6. No other file changes. Grep-driven proof: `grep -rn "exactly 3\|expected 3\|length !== 3\|3 variants\|three variants" .claude/skills/design-create-mockup .claude/skills/test-audit-design-impeccable` returns only fixture brief bodies (which are content fixtures describing the planned set, allowed to keep three) and intentional `3` defaults — list whatever remains and justify each in the report.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/phase-outcomes/selection-active-set/plan.md` (D7, D8)
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts` (count halts ~lines 88-92, fixture table ~line 231)
- `.claude/skills/design-create-mockup/test/variant-plan-runner.test.ts` and `test/variant-plan-fixtures/` (copy `explore-freely` as the template for the new pass fixtures)
- `.claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts` (whole file; self-test cases at bottom)
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md` Steps 8-13 (`total_variants`, `total_units`, briefs, assignments shapes)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md` (Step 3, Step 5, Step 6)
- `.claude/skills/design-create-mockup/SKILL.md`, `kit/{contracts.md,quickref.md,orchestration.md}` — grep for "3"/"three"
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/`

## 4. Change list and needed interfaces

- `verify-variant-plan.ts`: change the two count halts to `< 1` checks and add a `variants.length !== units.length` halt reusing `VARIANT_PLAN_COUNT`; update self-test table.
- `check-review-summary.ts`: enum + cardinality + `not_applicable` gating + `accepted` formula + self-test cases per criterion 3. Message text stays functional, e.g. `p2 must be distinct|converged|not_applicable`, `p2 must be not_applicable for a single-artifact review`, `p2 not_applicable requires a single-artifact set`.
- `variant-plan-fixtures`: add `pass-count-1`, `pass-count-12` (minimal: blueprint.yaml, manifest.yaml, assignments yaml with N entries, N brief files; follow `explore-freely` structure exactly).
- The five doc files per criteria 4-5.

Chunks that must land first: none (wave 1). Shared test resource: none. Owned paths: the files listed above only; do not touch `active-set.ts`, `pairing.ts`, `review-variants.mjs`, `select-mockup.ts`, hooks, `hook-state-checkpoint.ts`, `handoff-resolver.ts`, `dev-lens-connector`, or `local-business-website.md` (sibling units own them).

## 5. Do-not, reasons and exceptions

- Do not add `inputs.variant_count` plumbing to handoffs — the sibling leaf `variant-count-and-briefs` owns it; this unit only removes fixed counts.
- Do not change `variants[]` schema fields in `_variant-assignments.yaml` — U1's reader parses the existing shape.
- Do not weaken the `not_applicable` rules to "allowed anywhere" — a fabricated `not_applicable` on a multi-variant set hides a real distinctness gap (this is the concrete consequence the gating guards).
- Do not reword fixture brief prose under `variant-plan-fixtures/` — those describe a concrete 3-variant plan, which stays legal.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory size: ~8 files, under 45 turns.

1. Read the two scripts, the fixture layout, and the docs. Run `bun .claude/skills/design-create-mockup/scripts/verify-variant-plan.ts --self-test` and `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test` for green baselines.
2. Write the new failing fixtures/cases first (`pass-count-1`, `pass-count-12`, `not_applicable` self-test cases); capture the `VARIANT_PLAN_COUNT` failure on a 12-variant fixture as the before-proof of the fixed-count bug.
3. Implement script changes; watch the table flip green.
4. Doc updates (criterion 4, 5).
6. Run `bun run test:variant-plan`, `check-review-summary --self-test`, then `test_changed`.
7. One commit; `Test-Change:` trailers for `variant-plan-runner.test.ts` and any modified fixture `expected.json` (fixtures count under the test-files rule — `fixtures/` is a matched segment; the trailer names what was added and that no existing expectation changed, or cites the brief outcome the change serves: "free variant count S1 removes fixed-3 gate").

## 7. Commands

```bash
export AKROGON_BASE=09f8b8047c826a5cc98d1d02b925427b3afcc062
bun run hooks:parity && bun run contracts:verify
```

Plus targeted: `bun run test:variant-plan`, `bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test`.

## 8. Done-when, evidence and report

All acceptance criteria pass, `test_changed` green, one commit. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
