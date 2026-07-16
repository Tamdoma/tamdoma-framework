# Position

The `library-mode-mismatch-plural` block is a category error with zero true positives, and deleting it is the complete repair for this issue.

The two enforcement layers assign incompatible meanings to `handoff.subroutines`. The continuity validator treats it as process structure that must be carried byte-exact from the blueprint phase (`.claude/hooks/validation/validate-handoff-schema.ts:151-194`). The injection rule treats it as a targeted-load selection that must be absent under `legacy_full` (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:149-157`). The documented contract settles which layer is wrong: the orchestrator MUST carry a non-empty blueprint `subroutines:` array verbatim into the first spawn handoff (`.claude/workflow/skill-shape-contract.md:113,119`), and `legacy_full` is defined exclusively as loading behavior — "the library-injection hook loads required `default_load: true` libraries automatically" (`.claude/workflow/orchestrator/handoff-schema.md:302`). No configured doc authorizes the injection-side prohibition; I searched `.claude/docs/` and `.claude/workflow/` for `legacy_full` and found only loading-behavior definitions (`.claude/workflow/guides/skill-partitioning-migration.md:88,225`).

The block also defends against a harm that cannot occur. Under `legacy_full`, the full `default_load` kit is injected regardless of any selection, so every document any carried subroutine could need is already present; executing carried subroutines with the full kit loaded is byte-identical in loading terms to the skill local-planning those same subroutines, which the block permits (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:159-178`). Meanwhile the harm the block causes is measured: ~50 (blueprint phase, skill) pairs across all 8 blueprints deadlock on first blueprint-mode spawn, per the materialization-pass scan recorded in the brief, because ten legacy_full skills with `libraries.required` are referenced with pinned subroutines (scan over `.claude/workspaces/*/blueprints/*.md` against each skill's `SKILL.md` frontmatter).

One nuance the repair must respect: the block only ever fired for skills with `libraries.required`, because `getSkillContextLoadingContract` returns null when the libraries list is empty (`.claude/hooks/infrastructure/skill-registry.ts:394-403`). A legacy_full skill without required libraries already dispatches fine with carried subroutines today. Deleting the block therefore makes behavior uniform across the legacy_full population rather than introducing anything new — which is also the strongest argument that no hidden consumer depends on the block.

The test surface confirms the zero-true-positives read: no test in the suite asserts `library-mode-mismatch-plural` — the block shipped with no coverage, and every existing legacy_full case dispatches without a `subroutines` field (`.claude/hooks/tests/test-library-injection.ts:165-225`). Deleting the block breaks zero existing tests; the only test work is additive.

# Recommended Direction

Delete the guard at `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:152-157` (the `Array.isArray(handoff?.subroutines) && selectedEntries.length > 0` conditional with its `pushBlock` and early return). The legacy_full branch then falls through to its existing obligations unchanged: `library-default-load-required` enforcement (`library-injection.ts:159-165`) and full-kit injection via `getSkillLibraries(..., { defaultLoadOnly: true })` (`library-injection.ts:167-178`).

If the `selectedEntries` binding at `library-injection.ts:151` becomes unused in that branch after the deletion, remove the binding too; `getCanonicalSubroutines` stays imported because the conditional branch still uses it (`library-injection.ts:74,188`).

No change to `validate-handoff-schema.ts`: with the block gone, the carried-subroutines shape passes injection, and `validateBlueprintContinuity` already accepts the byte-matched carry. No doc changes: the prohibition being removed appears in no configured doc, so the docs already describe the post-fix system.

Test surface — all additive, nothing to update: no existing case asserts `library-mode-mismatch-plural`, so the deletion is invisible to the current suite (`.claude/hooks/tests/test-library-injection.ts`). Add the acceptance fixture using the harness's existing primitives: `writeTempSkill` already scaffolds `subroutines/units/one.md` in every temp skill (`test-library-injection.ts:54,62`), so the fixture is `legacyFrontmatter(true)` + `makeInvocation(..., { subroutines: ['units/one'] })` → no blocks, full default_load kit in the injected prompt. Note the injection rule keys only on the handoff's `subroutines` field, never on blueprint/phase, so the rule-level fixture needs no blueprint-mode scaffolding; the seed-shape blueprint-continuity acceptance (carried subroutines byte-matching the phase declaration, e.g. the `arch-create-ia` seven from `.claude/workspaces/website/blueprints/national-brand-website.md:20-27`) belongs with the `validateBlueprintContinuity` tests, which already accept the byte-matched carry. Existing preservation coverage is already strong and must stay green unchanged: the two legacy_full byte-equivalence snapshots (`write-content.txt`, `dev-build-astro.txt` at `test-library-injection.ts:205-225`) lock the fall-through injection path, and `library-default-load-required`, `conditional`-mode selection, `library-target-uncovered`, and `library-injection-missing` fail-closed all have live assertions (`test-library-injection.ts:165-191,227-296`).

# Risks

- Hidden reliance on the block as a proxy gate. Something could have relied on legacy_full dispatches never carrying subroutines — e.g. a downstream rule assuming `handoff.subroutines` implies conditional loading. I checked the enforcement pipeline's other consumers of `getCanonicalSubroutines` (`subroutine-registry` consumers surfaced via the brief's grounding pass) and found the schema validator and injection rule as the two subroutine-shape enforcers; no third rule keys loading behavior on subroutine presence. Residual risk is low but the regression suite (`bun run hooks:verify`) is the backstop.
- Context-cost regression, not correctness: a legacy_full skill pinned for a narrow subroutine subset still receives its whole kit (7 libraries for `arch-create-ia`). This is the pre-existing documented cost of `legacy_full`, now merely reachable through blueprint mode. Migration to `conditional` is the cure and is an explicit non-goal here.
- The systemic enabler survives: hooks are tested in isolation and no ship-time coherence check exists, so a future cross-hook contradiction can merge green again — the introducing commit `2b56b6cb` did exactly that. Accepted per the operator's scope lock; follow-up seed material.

# Simpler Alternative

There is none within the accept-at-dispatch direction — deleting the block is already the floor. The nearest alternative shapes are both larger or weaker:

- Downgrading the block to a notice preserves dead vocabulary (`library-mode-mismatch-plural` as a warning) and still implies subroutines mean load selection under legacy_full, which is the exact confusion being repaired. More surface, less clarity.
- Stripping `subroutines:` from the affected blueprint phases avoids hook edits but touches 8 blueprints, forfeits author-time determinism, contradicts the operator's lock, and leaves the block armed for the next author who pins a list.

# Checklist

- [ ] Remove the `library-mode-mismatch-plural` guard (`library-injection.ts:152-157`) and the then-unused `selectedEntries` binding if applicable.
- [ ] Add acceptance fixture in `test-library-injection.ts`: `legacyFrontmatter(true)` temp skill + handoff `subroutines: ['units/one']` → no blocks, full default_load kit injected (all-additive; no existing assertion covers the removed block).
- [ ] Add seed-shape continuity fixture alongside the `validateBlueprintContinuity` tests: blueprint-mode handoff carrying the phase's seven declared subroutines byte-matched → passes.
- [ ] Confirm preservation coverage stays green unchanged: legacy_full byte-equivalence snapshots (`write-content`, `dev-build-astro`); empty-subroutines legacy_full injection; `library-default-load-required` still blocks; `conditional` selection and `library-target-uncovered` unchanged; `library-injection-missing` fail-closed unchanged.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` green.
- [ ] Confirm no doc states the removed prohibition (expected none; spot-check `skill-shape-contract.md` and `handoff-schema.md`).

## Rebuttal Addendum

Codex's independent position and mine agree on every load-bearing point: delete only the `library-mode-mismatch-plural` block and its `selectedEntries` calculation, leave `validateBlueprintContinuity` untouched, keep the `getCanonicalSubroutines` import for the conditional path, change no docs or blueprints, and treat the test work as purely additive because no existing test asserts the removed identifier. I verified Codex's import-retention claim live: `selectedLoadSet` calls `getCanonicalSubroutines` and the conditional branch calls it again, so only the legacy_full-local use at line 151 dies with the block (`.claude/hooks/infrastructure/enforcement/rules/library-injection.ts:69-74,151,186-188`).

The one substantive difference is Codex's cross-layer composition regression: run one real `arch-create-ia` national-brand `information-architecture` handoff through `validateHandoffSchema`, then through the injection rule, asserting schema validity, zero blocks, and all seven default-load libraries injected. My position had split this — rule-level fixture in `test-library-injection.ts`, continuity acceptance left with the `validateBlueprintContinuity` tests — which locks each layer but never re-proves their intersection is non-empty. Codex is right that the intersection is the incident: commit `2b56b6cb` shipped the deadlock precisely because each hook was green in isolation. I concede this fork; the composition test is the strongest single regression this issue can add, and my split-coverage plan under-protected against exactly the recurrence class that matters.

I also verified the proposed placement is host-codebase-fitting, which was my main worry before reading the file. `test-handoff-schema-subroutine-contracts.ts` already owns real blueprint-mode continuity fixtures against a live blueprint (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts:743-856`) and already reads live skill and subroutine files as its source of truth, so a live `arch-create-ia` composition case extends an existing convention rather than inventing one; no new test file is created (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts:1-12,180-250`).

Two cautions on the composition test, neither blocking:

- The file's stated purpose is manifest-resolution and schema validation; it currently imports nothing from the enforcement pipeline (`.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts:17-23`). The new case should invoke the injection rule through the same invocation shape `test-library-injection.ts` already uses rather than hand-rolling a second harness, so the two files keep one way of running the rule (`.claude/hooks/tests/test-library-injection.ts`).
- Asserting exactly seven library sections couples the fixture to the live skill's library count and the live phase's subroutine list. Codex names this coupling as intentional and I agree — that exact coherence is the contract under protection — but the assertion messages should name the coupled sources so a future legitimate skill edit fails loudly toward the right file (`.claude/skills/arch-create-ia/SKILL.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`).

One correction of emphasis rather than substance: Codex states the planning brief overstates existing test coverage, but the live brief already carries that correction — the deliverable and Doc/Code Tensions sections now say no `library-mode-mismatch-plural` assertion exists and the case must be added, matching both of our findings (`issues/open/reconcile-legacyfull-subroutines/planning/plan.md` as read this pass). Synthesis should treat coverage-is-additive as settled agreement, not an open dispute.

Net: adopt Codex's checklist item 4 (composition regression in `test-handoff-schema-subroutine-contracts.ts`) on top of the shared deletion-plus-isolated-unit-case core; everything else in the two positions is already convergent.

## Addendum Log

- 2026-07-16: Scaffolded at import.
- 2026-07-16: Independent planning position written against the grill-locked brief.
- 2026-07-16: Position deepened after reading `test-library-injection.ts` live: the removed block has zero existing test coverage, so the test work is all-additive; fixture mechanics and preservation snapshots named concretely.
- 2026-07-16: Rebuttal addendum written against Codex's independent position; conceded the cross-layer composition regression, verified its placement fits `test-handoff-schema-subroutine-contracts.ts` conventions live.
