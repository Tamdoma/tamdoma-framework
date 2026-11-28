# Repair brief R2 — consistent variant thin_form resolution (check.fix round 1, worker 2 of 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/thin-states-declared-r2. Creation commit: d08b1b883ac7c195d11d2b5f7da964f0c8819c9e.

## 1. Goal

Repair review-B F3: the four gates plus derivation must resolve `thin_form` on the SAME component-map entry — the entry that actually renders. Today `check-candidate-bindings.js` and `check-extracted-entries.js` resolve the selected image variant (via `sectionComponent` in `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` lines 144-161) while `extract-template-family.ts`, `verify-composition-coverage.js` and `verify-thin-state.js` read the base entry `components[section.component]` — so the same content passes in one lane and fails in another. Realistic source (from the review): the Buffalo homepage composition selects `variant: "image"` on `comp-section-local-pests`; the base declares `thin_form` and the selected `comp-section-local-pests-image` does not; the walk's `SectionLocalPests.astro` limits the note to non-image variants.

The resolution rule (already in the leaf's plan.md implementation notes): the effective map key is the base entry's `imageVariant` value when the composition section carries `variant: "image"` AND the base entry exists AND has a nonempty `imageVariant` string; otherwise the section's own component key. The thin declaration is then read on `components[effectiveKey]` with `thinFormDeclares(entry, effectiveKey)`. Variant resolution does not depend on build status — a `needs-creation` entry's thin declaration matters the same way in the write/check lanes.

## 2. Numbered acceptance criteria

1. One new exported helper in `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`, e.g. `thinFormKeyOf(section, components)` returning the effective key per the rule above (or an equivalent single-resolution helper returning the entry+key pair — worker's judgment, one helper only).
2. `verify-composition-coverage.js` `thinFormOf` uses the helper instead of `components[section.component]`.
3. `verify-thin-state.js` uses the helper instead of `components[component]` at its declaration check.
4. `extract-template-family.ts` applies the same rule where it computes `thinForm`/`thinValid` (it is TypeScript and cannot import the CommonJS helper cheaply — mirror the 5-line key computation inline with a comment citing the helper as the canonical rule, or use `createRequire` if the file already does; worker's judgment, smallest diff).
5. `check-candidate-bindings.js` and `check-extracted-entries.js` keep passing their resolved entries but compute `thinForm` through the same helper so all lanes share one rule — verify their current behavior already agrees for matched entries and keep needs-creation entries consistent with the helper (the helper does NOT depend on status, so a needs-creation base entry with `variant: "image"` resolves to the variant key in EVERY lane including these two — this is a behavior change for these lanes and it is intentional: the rule is one key everywhere).
6. `bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts` passes fully in the worker worktree — including the six variant cases A added red-first: candidate lane both directions (already green before your change — they must STAY green), coverage lane both directions and verify-thin-state lane both directions (red before your change).
7. `bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts` passes — including the two new fixtures `fail-template-thin-variant-undeclared` and `pass-template-thin-variant-declared` (red before your change).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared/review-B.md` — the F3 text.
- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js` lines 144-161 — the existing selection rule you are mirroring.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — where the helper lands (`thinFormDeclares`, `collectionRoleOf` already exported there).
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (`thinFormOf`), `.claude/skills/dev-build-astro/scripts/verify-thin-state.js` (the `thinFormDeclares(components[component], component)` call), `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` (the `thinForm` computation around line 668-680), `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` (~line 554-558) and `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (~line 1014-1026).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Files this unit owns:
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`
- `.claude/skills/dev-build-astro/scripts/verify-thin-state.js`
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts`
- `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js`
- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js`

Do NOT touch: any test or fixture file, `pattern-thin-note.md` or any doc (worker 1's lane), `binding-resolution/index.js`, derive.ts beyond the extract-template-family edit above.

The red-first tests already committed on the leaf (commit `test: red-first variant thin-resolution cases`) are the reproduction: they fail on the creation commit and must pass after your change. You change no test; if a red test looks wrong rather than the product, return a mismatch with evidence.

Prerequisite chunks: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit tests or fixtures — red-first cases are A's proof. Reason: tests are locked; exception: a revised brief from A.
- Do not change what `variant` means or add new variant kinds — `section.variant === "image"` is the only selection switch in the framework today (verify in composition-page-map-resolver.js). Reason: scope; exception: none.
- Do not alter `sectionComponent` itself or any resolver behavior beyond thin resolution. Reason: other consumers depend on its exact finding shapes; exception: none.
- Do not run any `git stash` subcommand — every worktree shares one stash. To set work aside: commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's returned commit once.

Restated: scope/interface conflicts return as a mismatch with evidence; the only exception is a revised brief from A. No stash ever; WIP commits fold into one returned commit.

## 6. Ordered steps

1. Read the read-first list; confirm the six red-first cases fail on the creation commit (run the two commands in section 7 and paste the failing case names in your report).
2. Add the helper to section-contract.js; rewire the two JS gates.
3. Rewire candidate-bindings and check-extracted-entries through the helper.
4. Mirror the rule in extract-template-family.ts.
5. Run both targeted commands until green; commit.

Advisory size: about 6 files and under 25 turns.

## 7. Commands

Targeted (both, in the worker worktree):
`cd <worktree> && bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts`
`cd <worktree> && bun .claude/skills/dev-build-astro/scripts/verify-extract-template-family-fixtures.ts`

Keep output through `akrogon run-check --holder /home/ivan/Work/infra/tamdoma/framework/issues/open/thin-collection-state/thin-states-declared --name r2-gates -- sh -c 'cd <worktree> && bun test --isolate ./.claude/hooks/tests/thin-composition-gates.test.ts'` (and likewise `--name r2-extract`) citing the printed `check <name>: <exit> <path>` lines.

## 8. Done-when, evidence and report

All seven criteria green; the before/after case results pasted; one commit on the worker branch; report the four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
