# Slot B review

Base `8cb0f14ee1dcdb49cd5c51d030a6f61d51e91b2a`. Reviewed head `d9952bed8d5165fe6ca71e5b5068d622be59cde9`.

## Findings

No fixes or nits.

- **C1.** The P5 CLI checks the same parsed H1s the mapping consumer uses. It groups nonblank, trimmed H1s by exact case-sensitive value across page-plan routes and lists every affected route on exit 1. The test shows both routes on duplicate Buffalo and national inputs. The ecommerce recording has one route and exercises the non-plan row case. No schema, mapping format, or downstream checker changed.
- **C2.** The on-page elements guide states the family definition, varied sentence forms, keyword and place requirements, and the business-record requirement under Mapping Guidelines. All three P4 sections point to the rule, and the local section keeps its outcome-page instruction. The guide is loaded by the three planning targets and whole-skill planning. The skill's Final Verification lists the new code, and the unchanged whole-skill planning page directs to that gate. No area file changed and relevant index pointers resolve.
- **Design limit.** The replay proves the exact-duplicate gate over committed inputs. The Buffalo recording predates the new family instruction, so a fresh planner's use of that instruction remains unverified. The design excludes the paid re-record.

## Test-Change trailers

- `8b90eea67b` records `Test-Change: .claude/hooks/tests/ia-spine.test.ts seo-c7 plants a duplicate H1 across two plan routes, a non-plan row sharing an H1, and names-both assertions for the SEO_PLAN_H1_DUPLICATE gate`. The path matches the installed test-file rule, and the added CLI case exercises brief C1 on the committed sets. Existing assertions and fixtures are intact. This is the sole trailer in `origin/main..HEAD`.

## Verification

- Base behavior returned `SEO_PLAN_OK` on the planted duplicate for Buffalo and national (exit 1 from the test runner, `implementation/check-red-seo-c7-missing-1795498451137-1932015.log`). The one-name and out-of-plan scope breaks each made the new test fail (`implementation/check-red-seo-c7-one-route-1795498504186-2022879.log`, `implementation/check-red-seo-c7-scope-break-1795498474013-1973648.log`).
- The planned whole-file IA spine run in the implementation report passed 182 tests. The timing record ends before the product commit was created, so review ran the same unfiltered command again at the committed head.
- Configured `akrogon verify` passed `cheap` at the reviewed head (`implementation/check-cheap-1795498991358-3100322.log`, timing exit 0). The proof runner, cases, and fixtures are unchanged since the test commit. `git diff --check` passed.
- Review ran `bun test ./.claude/hooks/tests/ia-spine.test.ts` on the committed head. All 182 tests passed, including all `[seo-c1]` and `[seo-c7]` cases (`implementation/check-review-b-ia-spine-1795499467039-3480688.log`).
- The schema spine also invokes the changed gate. Its three recorded producer planning tests passed on this head (`implementation/check-review-b-schema-planning-1795499440246-3437224.log`).

Verdict `ready`.
