# Rebuttal B: mini-blueprint-path

Slot B, 2026-11-22. Disagreements only. Read: slots/forks-merged.md. Paths are under `.claude/`.

## Item 1. F1: O1 stays my pick over C's direct-accepting table

- D1. The owner guard C relies on does not cover the gate in the seed. `skills/_shared/scripts/gate-repairs.ts` `REPAIR_OWNERS` holds three kinds: `missing_fields`, `component`, `design`. The #816 gate is render, whose kinds are `failing_checks` and `rendered_review` (`ROUTE_KINDS` `development-render-verify`). Consequence: a `mode: direct` repair handoff for `dev-assemble-batch` passes with no owner check at all, because `phase-sequence` and `phaseAdmitsSkill` are skipped for direct.
- D2. That outcome reverses an operator decision. #779 D1 (2026-11-20): "Keep the phase guard strict. `phaseAdmitsSkill` ... admits only the phase skill and its `repairs_with`." C's option needs the operator to reopen #779. O1 keeps it as is.
- D3. `blueprint: "direct"` in the envelope is a made-up identity. Leaf repair-round-bound criterion 4 keys a chain on findings `route` and `blueprint`. Consequence: every direct walk on a site shares one chain, and the original build's runs of the same gate sit in another. The count is wrong in both directions.
- D4. The "no paid re-record" fact (merged line 13) is not true for C's option. `skills/test-verify/SKILL.md` "Repairs epilogue" tells the worker to fill `route` and `phase` from `handoff.phase` and `blueprint` from `handoff.blueprint`. A direct handoff has none of them, so that text must change. It is a model-facing input of test-verify, which makes `hooks/tests/fixtures/finished-site-review/recordings/*` stale. My "none" was stated for O1 with F3 O1 and O3a only.
- D5. The one gain, walks with no blueprint state, has no case behind it. Buffalo had state. The only stateless walk on record is the Design Request Walk, which already carries blueprint identity (`workflow/scripts/check-variant-count-proofs.ts` case 3).
- D6. Misattribution, merged line 19 "B as O3". My O3 only moves the kinds and owner table to (skill, route). It keeps blueprint identity for dispatch and I wrote that M2 and M6 remain. I did not propose direct repair handoffs or direct accepted everywhere.

## Item 2. F2: `draft` derives, not a planner key

- D7. The planner already made this choice once and got it wrong. Buffalo planner log :332: "Governing mode: `direct`. No blueprint is needed", on a site whose state was blueprint mode with a matching gate phase. Consequence of a planner key: the same failure, moved one field over.
- D8. A planner key does not remove the script lookup. `hooks/validation/validate-handoff-schema.ts` `resolveBlueprintPhase` must still check the named phase against the effective blueprint (`phase-not-in-blueprint`, `skill-not-allowed-in-phase`). So F2b ends with a model value and a script lookup that can disagree. F2a has the lookup alone.

## Item 3. `runDir` on direct: I change my own line, and still disagree with a plain exit 1

- D9. A's objection to my PF9 is right in one case. A walk gate hand-written as direct, bypassing `draft`, on a site whose blueprint has the match, would print `NOT_REPAIRS_GATE` and lose its repairs silently. That is #816 again.
- D10. A plain exit 1 is wrong in the other case. A direct gate with no match has no declared repair owner. The epilogue documents two outcomes only, `NOT_REPAIRS_GATE` or a run directory. On exit 1 the worker improvises: 13 Buffalo logs each wrote their own "Report only" line.
- D11. Revised position: `runDir` on a direct handoff runs the same (skill, route) lookup `draft` uses, imported from one function. A match in the state's blueprint: exit 1 naming the phase the handoff should carry. No match or no blueprint state: `NOT_REPAIRS_GATE`. Both answers are one-right-answer checks and the epilogue text does not change.

## Item 4. #820: no shared placeholder module

- D12. `hooks/infrastructure/handoff-resolver.ts` `STRATEGY_PLACEHOLDER_RE` is `/\[.+?\]|<.+?>/`, unanchored, and is applied only to strategy path keys in `interpolateStrategyPathValue`. Merged into a rule for all inputs, it refuses any value containing brackets or angle text. Narrowed to the two named tokens, it checks for conventions the same leaf deletes, so it has nothing to catch. That is a check on top of an unchanged pipeline, which the signposts' reading of "simplify" excludes.
- D13. The real residue is my PF6: a string-typed input holding an invented token. If A wants it covered, the existing home is enough: one whole-value anchored entry in `NO_FILL_VALUE_PATTERNS`, which `validateNoFillInputValue` already applies through arrays and objects. No new module, and no second regex with different meaning folded in.
- D14. C's module has one advantage I did not cover: it scans undeclared inputs. The small form of that is running `validateNoFillInputValue` over every `inputs` value in the same file, not only manifest entries. I would accept that line. I would not accept the `outputs` scan: `validateSubroutineOutputParity` and `validateOutputPaths` already own unresolved output paths.
- D15. Merged line 34 says C "removes `<operator...>` via its pattern". A pattern removes nothing from `skills/admin-design-mini-blueprint/SKILL.md`. The three template values must be deleted from "Design Request Walk" first, or the validator refuses the planner's own example. Unverified: whether `hooks/tests/variant-handoff-examples.test.ts` parses that example.

## Item 5. F5 belongs in this chart

- D16. O1 does not make the runbook's walk claims true. A shaped handoff for an earlier phase ends `refused` in `hooks/posttool/posttool-core.ts` `checkedProgression`, and a direct one returns `progression: null` in `hooks/posttool/skill-completion.ts` `evaluateSkillCompletion`. Neither creates a `checkpoint_gate` or a state row.
- D17. Consequence seen on Buffalo: the last render result was PARTIAL (`TV/2026-11-22-83a62e88...md`), and the review-deploy and final-audit handoffs were written after it. The runbook's "auto-advances after deterministic verification passes" had nothing behind it. With O1 the gate now writes repairs, but the walk's stop rule after a failed gate is still that false sentence.
- D18. The #816 leaf already has to edit "Plan Walking" and "Handoff Construction" in `workflow/orchestrator/mini-blueprint-plan.md`, and repair-round-bound criterion 5 adds a pointer in the same file. Cheapest form: fold the deletions (R2) and the acceptance line (a fresh gate run with `repairs: []`, never `advance-phase.ts`) into the #816 leaf. I drop the separate third leaf. I keep the handoff-id rule for resume as optional.

## Attribution fixes

- D19. Merged line 8 credits me with `batch-size-fit.ts` `batchHandoffJson`. I cited `batch-lane.ts` `blueprintOf` and the `repair` arguments. I have not read `batch-size-fit.ts`.
- D20. Merged line 10 credits me with the INFO name `stale-phase-completion`. I verified only the `refused` result in `checkedProgression`.
