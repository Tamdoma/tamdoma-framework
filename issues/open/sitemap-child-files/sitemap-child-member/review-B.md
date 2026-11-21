# Slot B review

Date 2026-11-21. Verdict `fix`.

- Base `3c82a850ed8dd1f815fe4adeaa5166dc72356355`
- Reviewed head `925ec9ba0e693f3a553d28fa68f00b5f22e9646a`

## Fix

**F1. A top-level sitemap index can still be reported as missing.** The index→child→page export in brief criterion 1 puts the top-level index in `Source` only. The mapper records that URL in `sitemapSources` at lines 230–237, then builds `sitemapFiles` from destinations only at lines 252–265. The missing loop at line 421 ignores `sitemapSources`. If Internal:All reports the listing index as indexable `text/html`, the mapper puts it in `sitemap_membership.missing` and emits a `missing_from_sitemap` finding for it. This breaks criterion 1's requirement to keep both sitemap file URLs out of the section and findings. The locked design uses the source rule independently of content type. The current criterion 1 test gives the top-level index `application/xml`, which the missing loop already excludes.

Ran the mapper CLI on the hand-written index shape with the root index reported first as `application/xml` and then as `text/html`. The latter produced both the false section entry and the false finding. This is evidence for the named criterion using the planned synthetic crawl shape. No live crawl was used. Use the existing source set in the missing scan and cover the root-source case in the criterion 1 proof. Log `implementation/check-review-b-sitemap-cli-1795274560295-3356443.log`.

## Verification

- The implementation ran the planned `bun run test:technical-page-inventory` through the unchanged runner. Read back `implementation/check-technical-page-inventory-1795274329951-3196365.log` with 114 passes, zero failures and all six new cases. The frozen test file is identical in the test commit and reviewed head. Read back the criterion 1 fail-before log `implementation/check-child-member-tests-red-unfixed-1795274164962-3014895.log` and the E2–E4b deliberate-break logs named in the plan. The fail-before log also shows the separate orphan-parity case failing, contrary to the explanatory sentence in the plan. The current green log includes both cases.
- Compared the base and head mapper CLI output on the committed flat g2b bundle. The entire membership section and the mapper's findings are identical, with 57 members and zero mapper findings. Same review log as F1.
- The leaf verify receipt `3ca1810f-1ca4-4906-8d17-431159f821d3` matches the reviewed commit and tree. The configured cheap check exited 0. Read back `implementation/check-cheap-1795274375613-3225650.log`.
- Followed the ingest subroutine from the audit skill and checked its sitemap membership section and the consumer design note. Both describe the intended exclusions from the mapper output. No AREA or index was changed. Triage and the raw link emitter are outside the diff.
- No covered operations or grants. The implementation check logs and timings record local checks only.

## Test-Change trailers

`f1106f25effc77ce5641995d25bf87a6e8113398`

> Test-Change: .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts new 'sitemap membership child sitemap files' describe (brief criteria 1-4 + stated limits); no existing expectation changed

The file matches the `test` path segment and `.test.ts` basename rules in Akrogon's `src/test-files.ts`. The brief and locked design support all six added cases. The diff only adds cases and preserves existing expectations. F1 identifies what the criterion 1 case still misses.

## check.repair · 2026-11-21

**F1 repaired.** The earlier exclusion tracked only removed destinations, so the top-level listing source never reached the missing scan's exclusion set. The mapper now collects all listing sources directly into that set and adds successful XML destinations as it filters members. The missing scan and member filter use that same set. A search of the ingest scripts found one `missing_from_sitemap` emitter. Both ingest and the direct CLI call this mapper.

- `97676cab306683c92dac0898608cf0b48dee6702` adds one regression case using the existing hand-written CLI fixture and leaves its earlier expectations intact. Its `Test-Change` trailer cites brief criterion 1 and F1.
- `ca3762088f94a032af9a8fb58403389c020f5d2b` fixes the mapper.
- `bun run test:technical-page-inventory` with the reproduction and the reviewed mapper exited 1. The new case alone failed because the root index appeared in `missing` with `missing_from_sitemap`. Log `implementation/check-sitemap-root-red-1795274682151-3409586.log`.
- The same planned command exited 0 on the repaired head with 115 passes. The original criterion tests passed alongside the reproduction. Log `implementation/check-sitemap-root-green-1795274711313-3417509.log`.
- The committed g2b crawl produced identical mapper output on base and repaired head, with 57 members and zero findings. Log `implementation/check-sitemap-root-g2b-parity-1795274723347-3430383.log`.

The index proof uses the hand-written crawl shape specified by the design. No live or paid operations were needed.

`akrogon verify` passed the configured cheap check on `ca3762088f94a032af9a8fb58403389c020f5d2b`. Receipt `e91765b9-404b-47b6-85e9-5e52fae87987`. Log `implementation/check-cheap-1795274758275-3431601.log`.

## merge · 2026-11-21

Attempt `f7b68b8e-3444-48b3-a739-c5f2b47a346d`. Rebase target `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`. Tested top `05fc6a8e13143cd31458d52c69813d756c219190`. The pre-rebase and rebased ranges match patch-for-patch across all four commits.

The automatic merge verify run `2d162dad-a402-41a7-bf22-6b5ea8a1a59a` ran `bun run framework:verify` and exited 1. The failure was in `hooks:selftest` at `.claude/hooks/tests/capture-review.test.ts:76`. The satellite replay test timed out at its 120,000 ms limit and observed `result.status = null` instead of 1. That replay injects committed model output and expects `VERIFY_PHASE_ENTRY` from the verifier. The leaf changes only sitemap membership code, its tests, and two SEO docs. The failing test, its replay fixtures and the verify runner are outside that diff. The same merge run completed the leaf's planned technical SEO suite with 117 passes. Initial log `implementation/check-verify-1795286589055-605733.log`.

Started one `akrogon verify --attempt f7b68b8e-3444-48b3-a739-c5f2b47a346d` retry on the unchanged top.

The identical retry, run `a93faed5-f6c2-45ea-9074-1dc90fa29e6d`, ran `bun run framework:verify` on the same rebase target and tested head. It exited 1 at `test:variant-review`. The original satellite replay test passed in 107.5 s, and the leaf's technical SEO suite passed all 117 tests again. Retry log `implementation/check-verify-1795287695651-2970922.log`.

The retry's failing subcommand was `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test` inside `bun run test:variant-review`. The `reduced-motion-hidden` case returned exit 1 from `blepsis press_key` because a Blepsis browser was already running in unknown mode with three open pages. The leaf does not touch variant review, browser setup, or either command. To reproduce narrowly in check.fix, use the configured variant-review subcommand above and the failing satellite test in `.claude/hooks/tests/capture-review.test.ts` if investigating the original run. The full verify command failed on both attempts, with different failing tests.

`akrogon verify --attempt f7b68b8e-3444-48b3-a739-c5f2b47a346d --known-red` exited 1 with `verify known-red 05fc6a8e13143cd31458d52c69813d756c219190: fail`. The rebase target already has green merge receipt `51f3e742-1845-4c58-a7a4-bb7622b5632e`, so the command did not run a base comparison. The merge remains blocked by the red retry. Routing to `check.fix`.

## check.review re-check · 2026-11-21

Verdict `ready`. The rejected and handed-off base are both `4884e34cb76ed56c8a84560a7ba3d958ba8fdd50`. The rejected and handed-off head are both `05fc6a8e13143cd31458d52c69813d756c219190`. The range-diff shows the same four commits. The repair diff is empty. No documented behavior changed in this pass.

The implementation report records the rejected `bun run framework:verify` runs, their base and head, and each failure. Both focused reruns executed on that same base and head. Read back the logs and confirmed the results.

- `bun run test:variant-review` ran the same variant-review script as the rejected merge check and passed `reduced-motion-hidden` along with the other cases. Exit 0 in `implementation/check-repro-variant-review-1795287816085-492896.log`.
- `bun test --timeout=30000 --isolate ./.claude/hooks/tests/capture-review.test.ts` ran the timed-out satellite replay case and passed its three assertions. Exit 0 in `implementation/check-repro-capture-review-1795287850004-538464.log`. The earlier filter without `./` matched no files and was excluded from the evidence.

The leaf changes no inputs to either failing test. The full merge results remain red and the focused reruns support returning for a fresh merge verification. No product repair or planned proof command changed. The planned `bun run test:technical-page-inventory` ran all 117 tests, including the F1 root-index regression, with zero failures. Log `implementation/check-technical-page-inventory-1795287869393-573216.log`. The configured cheap check passed for this exact commit and tree in leaf receipt `6f651ed9-926c-42c2-8053-a85cb65f3428`. Log `implementation/check-cheap-1795287924496-584696.log`. No covered operations were recorded.

The rebased range carries these two test citations. The first adds the planned cases and the second adds the criterion 1 regression for F1. Both preserve existing expectations.

> b574a831ef — Test-Change: .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts new 'sitemap membership child sitemap files' describe (brief criteria 1-4 + stated limits); no existing expectation changed
>
> 45bd225ca7 — Test-Change: .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts Brief criterion 1 and review-B F1 require the top-level XML Sitemap source to stay out of findings when Internal:All reports it as indexable HTML.
