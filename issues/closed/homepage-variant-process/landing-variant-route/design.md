# Design: landing-variant-route

## Binding decisions, verbatim

### forks/landing-scope.md · L1-A
Operator 2026-09-23: "1a - same process | 3a | 4a"

- L1-A: advertising-landing-page uses the shared planner, 3 isolated workers and the shared review path. Briefs carry audience, offer, conversion action, approved copy and form intent. The prep-then-preview-validator `landing-variants` route is removed; its useful checks (clear first screen, one conversion action, mobile use) move into P1's rendered review. Foreclosed: thin route alias (B).

### forks/landing-scope.md · L3-A
Operator 2026-09-23: "1a - same process | 3a | 4a"

- L3-A: M1-M4, T1-T4, K1-K5 and P1-P3 apply to landing with no exception. Old landing prose fixing spacing/form/button tokens, 7-10 layouts and static-fallback previews is removed. No forced nav removal, fixed hero or animation cap. Foreclosed: landing-specific policies (B).

### forks/landing-scope.md · L4-A
Operator 2026-09-23: "1a - same process | 3a | 4a"

- L4-A: all 3 variants use the same approved primary copy and CTA wording. Headline/CTA alternatives stay for a later copy decision. Coverage verifier unchanged. Never stuff all alternatives onto a page or paraphrase. Foreclosed: per-variant copy map (B).

### forks/exploration-freedom.md · Q4-A
Operator 2026-09-23: "1a | 2a | 3 - I agree with your recommendation, but what is the planner, and where does it come into play? ... | 4a"

- Q4-A: always 3 variants, fixed in all four blueprints, planner, finalizer and Lens expectations. The E2E run uses the same count. Foreclosed: 4 (4-B), configurable count.

Excluded here: the planner, the brief format and `client_direction` (Q1-A, Q3-A, K1-A, G1-A) belong to variant-brief-planner. The workers, the phase triple for website blueprints and the functional contract (K2-A, K3-A, V1-A, V3-A) belong to isolated-variant-workers. The review script, repairs and HALTs (P1-A, P2-A, V2-A, V4-A, V5-A) belong to rendered-variant-review, except the landing measures. Code and motion carry (M2-A, M3-A) and font carry (T2-A to T4-A) belong to their own leaves. Headline and CTA alternatives stay for a later copy decision and are not built here. The shared `no-navigation` validator is not changed. Lens testing, the post-merge E2E, the Safari tester prerequisite, model and effort pins and E1-E6 are excluded. (B)

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation:
- Tests: landing fixtures for `verify-variant-plan.ts`, the handoff-validator test for `landing`, the `approved-nav` and `two-actions` fixtures for `review-variants.mjs`, and the updated hook test. (B)
- Negative and edge cases: an empty landing field, an unreadable approved copy file, a unit missing the copy, `landing-page-variants.md` in `content_files`, `landing: "yes"`, two different conversion actions, approved navigation not rejected, and `landing` absent (homepage plans are unaffected). (B)
- Measured vs judged: `landing-measures.mjs` writes measured fields only. The reviewer judges the first screen, the single conversion action and approved navigation. (A)
- End-to-end artifact: the rendered review is a browser flow. It runs through browser-core, as V2-A and V4-A require, not Playwright. Logs go to `.temp/homepage-variant-process/landing-variant-route/`.
- Section order: the landing copy prep gives a "recommended" section order (`advertising-landing-page.md:422`). Under L3-A with no exception, the planner may use it for one variant, and the other briefs still commit to different orders.
- Human prerequisites: none.
- Secrets: none.

## Leaf architecture
Owned surfaces:
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`: 40-57 (phases), 480, 486-515 (Phase 3b), 782, 789, 793, 989, 1172-1173, 1344. (B)
- `.claude/skills/design-create-mockup/SKILL.md`: the new `landing` input after 65, context_loading 143-146, route 183-186, rows 220-221. (B)
- `.claude/skills/design-create-mockup/subroutines/validation/above-the-fold.md` and `mobile-first.md`: delete.
- `.claude/skills/design-create-mockup/subroutines/prep/variant-planner.md`: the `landing` input, its copy to `meta.landing`, and the `landing` data block. (B)
- `.claude/skills/design-create-mockup/scripts/verify-variant-plan.ts` and `test/variant-plan-fixtures/`: the landing checks and fixtures.
- New `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/landing-measures.mjs` and its call site in `review-variants.mjs`. (A)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md`: the landing checks. `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/`: the `approved-nav` and `two-actions` fixtures. (B)
- `.claude/hooks/tests/parallel-execution-mandate.test.ts`: 452-465. A new handoff-validator test for `landing` in `.claude/hooks/tests/`. (B)
- `.claude/docs/browser-pack-candidates.md`: 67-68.
Interfaces:
- Handoff input `landing` (boolean, optional), declared in `design-create-mockup/SKILL.md` and `variant-planner.md`. `_variant-assignments.yaml` field `meta.landing`. (B)
- `_variant-assignments.yaml` block when `meta.landing` is true: `landing: {audience, offer, conversion_action, approved_copy_path, form_intent}`. `approved_copy_path` is repo-relative and appears in every unit's `content_files`. Briefs cover the same facts in free prose with no fixed headings. (B)
- Measured fields added to `variant-NN.json` when `meta.landing` is true: `first_screen: {"360": {text: [], controls: []}, "1440": {text: [], controls: []}}` and `conversion_actions: [{destination, elements}]`. (A)
- Phase names `mockups-prep`, `mockups`, `mockups-finalize`. Route names `variant-planner`, `variant-finalize`, `rendered-variants`. `repairs_with: design-variant-batch`.
- Review output from rendered-variant-review: `[output_path]/_variant-review/variant-NN.json`, `summary.json`, `repairs.json`, screenshots `variant-NN-360.png` and `variant-NN-1440.png`.
Exclusions: no landing-only policy on nav, hero or animation. No per-variant copy map. No change to the coverage verifier, the Lens connector, the shared `no-navigation` validator or the build scripts. `bun run hooks:verify` rewrites `.claude/hooks/tests/context-loading-coverage.md`. This leaf commits the regenerated file. On a merge conflict, re-run `bun run hooks:verify` and commit its output. (A)
Dependencies: variant-brief-planner (`verify-variant-plan.ts`, the plan format, `client_direction`), isolated-variant-workers (`design-variant-batch` execution, route `variant-finalize`), and rendered-variant-review (route `rendered-variants`, the review subroutine and `review-variants.mjs`, which this leaf extends). (B)
Credentials: none.
