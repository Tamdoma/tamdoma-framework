# Implementation report: landing-variant-route

- Leaf: `landing-variant-route` (slot B, phase implement)
- Base: `e82caed8ab25b47f5f0ffed1c72ed1cf130934ce`
- Head: `e12399723` on branch `landing-variant-route`
- Mode: 5 sequential worker sub-briefs + B direct repairs and full verification

## Changed files and reasons

Blueprint (brief-1, worker sa-1):
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: frontmatter phases 40-57 replaced with the website triple (`mockups-prep`, `mockups`, `mockups-finalize`, content-verify, impeccable-audit with `rendered-variants` + `design-variant-batch`, lens review, refine); Phase Contracts PCC-LAND-007/008 repointed + `mockups` no-blocking row; Phase 3b rewritten to 3 variants with `landing: true` prep handoff and no preview validators; 480/989/Tier2/1344 cleaned; 782/789/793 drop no-navigation; Phase Index + Prerequisites kept consistent (N1).

Skill manifests and deletions (brief-2, worker sa-2):
- `.claude/skills/design-create-mockup/SKILL.md`: optional boolean `landing` after `reference_url`; `landing-variants` route, two `context_loading` entries, and two catalog rows deleted.
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`: optional `landing`, copy to `meta.landing`, landing data block + brief rules + one-variant section-order rule.
- Deleted `subroutines/validation/above-the-fold.md`, `subroutines/validation/mobile-first.md`.
- `.claude/docs/browser-pack-candidates.md`: two rows deleted, renumbered 1-5.

Verifier and fixtures (brief-3, worker sa-3):
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts`: landing gate at end of `verifyPlan` with `VARIANT_PLAN_LANDING_FIELD/COPY/CONTENT/FORBIDDEN`; skips when `meta.landing` false/absent; self-test +5 rows.
- 5 new `variant-plan-fixtures/` dirs: `landing-pass` + 4 fails, each failing on its intended code.

Hook tests (brief-4, worker sa-4):
- `.claude/hooks/tests/validate-handoff-schema-landing.test.ts` (new): real-validator proof that `landing: true` and absent pass, `"yes"` fails.
- `.claude/hooks/tests/parallel-execution-mandate.test.ts`: non-batch subroutines swapped to existing ones (assertions unchanged); catalog counts 90→88 / 74→72; landing phase names updated to prep/finalize.

Review script and fixtures (brief-5, worker sa-5):
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/landing-measures.mjs` (new): `EXPR_FIRST_SCREEN` + `EXPR_CONVERSION_ACTIONS`, measured only.
- `.../kit/scripts/review-variants.mjs`: gated call site (`meta.landing === true`), per-case `plan` override, two new self-test cases.
- `.../subroutines/phases/rendered-variant-review.md`: Step 2b landing judge block, failures are `functional` repairs.
- New fixtures `approved-nav/`, `two-actions/`, `_variant-assignments-landing.yaml`.

B direct repairs (1-2 lines each, no phase change):
- Blueprint Handoff 6: "Variant notes and preview links" → "Variant notes" (`_preview-links.md` deleted); removed "Mockup validation subroutines passed" (subroutines deleted; audit line covers it). Line 578 "two phases" kept: identical to the website blueprint reference.
- `validate-handoff-schema.ts` 1 line (brief-4 R1): optional-boolean type check. The worker's mismatch was confirmed: provided optional booleans skipped validation, so C6 (`"yes"` rejected) could not hold. Narrow fix, no test pinned the lax behavior.
- `phase-actor.test.ts` 33→35 phases and `user-phase-gate.test.ts` deployment-prep index 28→30: stale expectations from the phase split, verified against frontmatter.

Design note: `conversion_actions` excludes `a[href]` inside `<nav>`. The brief hint said "all a[href]" but C14 requires `approved-nav` (which carries nav links) to report one destination; the criterion wins, and the exclusion matches "approved navigation is not a failure".

## Commands run with results

Six suites (criterion C16):
- `bun run test:variant-plan` → exit 0, `[PASS] variant-plan fixtures verified (5 pass, 11 fail)`.
- `bun run test:variant-review` → exit 0, `self-test ok: 13 cases` in real Chrome.
- `bun run hooks:verify` → exit 0 (selftest green after expectation updates; `context-loading-coverage.md` unchanged, nothing to commit).
- `bun run skills:scan` → exit 0, `compliant=82 failures=0`.
- `bun run contracts:verify` → exit 0, `contracts: ok` (pre-existing backlink-portfolio warnings only).
- `bun run framework:verify` → red ONLY on two failures proven identical at base (see below). All 49 post-lint steps pass individually, including `test:audit-design-impeccable`.

Leaf E2E (criterion C17), logs in `.temp/homepage-variant-process/landing-variant-route/`:
- `bun run test:variant-plan` → exit 0 (`test-variant-plan.log`).
- `review-variants.mjs --variants-dir .../approved-nav --plan .../landing.yaml --out .../approved-nav` → exit 0; `conversion_actions=[{"destination":"#signup","elements":4}]`, `first_screen` has 360+1440.
- Same for `two-actions` → exit 0; two destinations `#signup`, `#demo`.

Base reproductions (detached worktrees of AKROGON_BASE, since removed):
- `bun run lint`: 19 findings at base, byte-identical to leaf (`diff` empty); none in touched files. Worktree lacked `node_modules`, so `bun install` was run first (deps already recorded in `package.json`).
- `bun run test:schema-version-bumps`: fails identically at base (`browser-pack.schema.yaml` unbumped by a merged commit); this leaf has zero diff under `.claude/schemas/`.

Other checks:
- Owned-files grep for `landing-variants|validation/above-the-fold|validation/mobile-first` → empty.
- `git status` confirms no diff in `test-verify/`, the `mockup-content` route, or `_shared/.../no-navigation.md`.

## Known limitations

- `framework:verify` is red at base (lint findings + schema bump); this leaf adds zero new findings. Per precedent, C16 is read as "no new errors in touched files".
- Plan open limitation stands: blueprint lines 1150-1151 and Tier 3 row 1180 still describe `no-navigation` as the pre-deploy check (outside owned lines; follow-up owns them).
- Nav heuristic: header links outside a `<nav>` element count as conversion destinations; the reviewer falls back to screenshots/HTML source per the subroutine.
- `first_screen` uses rect-intersects-viewport, not full containment. `form[action]` counts only forms with an explicit action attribute.

## Unverified criteria

- C16 `framework:verify` exit 0 as literally written: unverifiable, red at base for unrelated reasons (evidence above). All other criteria C1-C15, C17 verified.
