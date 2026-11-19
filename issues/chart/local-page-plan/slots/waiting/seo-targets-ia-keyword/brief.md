# Brief: seo-targets-ia-keyword

## What

SEO planning targets the IA keyword. Meta-tag P1 sets each route's Target Keyword to the page plan entry's `keyword`. One title tag rule lives in `on-page-elements-guide.md` with the ` - ` separator. Scope subroutines keep only their slot values. The 60-character title tag failure is removed everywhere. `check-seo-plan.ts` runs the one keyword check against the plan keyword. Then the ia-spine recordings these chart leaves made stale are re-recorded by real runs: Buffalo stage 4 with its audits, Buffalo stage 6, stage 7 for all three cases, and Buffalo stage 5 only if its parse list changes.

## Why

Seo-planning takes the read query as the keyword, so a borrowed-read page's title tag names a sibling's place (Tamdoma/tamdoma-framework#707). The recordings still hold "near me" cells and the old rules.

## Done-criteria

1. Seed decision #707 item 6, as corrected by A: `check-seo-plan.ts` faults a row whose `primary_keyword` differs from the plan entry's `keyword`, or whose title tag misses a word of it, ignoring case and punctuation. It skips routes whose plan keyword is `-`. Proven on a synthetic meta-mapping: a wrong-place title fails, a `-` row is skipped, a correct row passes, and one deliberate break turns a case red.
2. Items 0 to 5, read by the reviewing seat:
   - The separator rule and the one title tag rule are in `on-page-elements-guide.md`, and the named copies are deleted.
   - The place words of the keyword form the place segment.
   - No title tag length failure remains in `meta-plan-summary.js`, `meta-content-coverage.md` or `on-page-elements-guide.md`. Description caps are unchanged.
   - The H1 rule is loose, with no script check.
3. Item 7: meta-tag P1 in all three planning subroutines takes the Target Keyword from the plan entry's `keyword`. Read by the reviewing seat.
4. ia-spine stage 4 Buffalo and the audit accept and refuse cases are re-recorded by one real run each at the leaf's head. Every re-recorded Buffalo IA cell follows the Keyword Cells rule and holds no "near me" (read by the reviewing seat on the recording), and the stamped plan passes check-page-plan. The README gains the exception for national and e-commerce: they are not re-recorded for local-route rule changes or for script-stamped plan fields.
5. After criterion 4, `evidence/buffalo/scope.yaml` and the two Buffalo wireframe input scopes are re-cut (README hand edits reapplied), and the $0 stage 5 files are rebuilt. Then stage 6 Buffalo and stage 7 buffalo, national and ecommerce are re-recorded by one real run each, after criterion 4. Stage 5 Buffalo is re-recorded only when the fresh `parse-list.yaml` differs, and only under an approved N9 bound. Otherwise the leaf takes the operator-blocker stop. The same stop applies to a stage 8 or 9 replay that only an unnamed capture could fix. Nothing is hand-patched. The full ia-spine suite passes at the final commit, including the stage 7 replays under the item 6 check.
6. The report lists each re-recorded case with its `meta.json` cost and wall time, and each case found still valid with the reason.
