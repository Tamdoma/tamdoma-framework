# Review A: keyword-intent

Base `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe`, reviewed head `13fa74102c189bc9cdafccdb2e493f1f6551636e`. 24 files, 758+/66-.

## Verdict: nits

## Evidence

- Diff against the brief: each What bullet maps to a hunk. Contracts Keyword Ownership, ECOM-6 rewrite, the checklist one-list line, the category rule in ECOM-1c, its Validation and the ecommerce-ia-guide bullet, SAB-6 split plus its mirror and the two SAB template/library copies (D8), the national pointer, the removed product-page row and cheat sheet, the Shop template keyword, and the meta planner Input, P1 copy step and CATEGORY/BUYING_GUIDE formats. Design exclusions hold: local and national meta files untouched, `buying-guides.md`, `content-hub*` and `process-ecommerce-addon.md` untouched, no script or refusal added.
- New pointer `targeted/apply-change` exists (`arch-create-ia/subroutines/targeted/apply-change.md`, SKILL.md:143, 181, 216).
- Criteria 1 and 3: `check final-ki: 1 .../check-final-ki-1794527403468-771432.log` on `13fa74102c`, criterion 1 4 pass, criterion 3 8 pass, the exit 1 being only the 2 cut criterion 2 cases. Regressions: `check final-maps: 0 .../check-final-maps-1794527405618-771590.log` (map-unit-types and schema-spine, 41 pass). Checks: `verify leaf 13fa74102c...: green`.
- Criterion 1 by reading `fixtures/keyword-intent/output/ia.md`: Skillets and Griddles (one product each) have no category page and their products sit under Shop. The guide holds "how to choose a cast iron skillet". SECONDARY rows hold their own brand navigational keywords or `-`. "cast iron cookware" is only on `/shop/`. The child transcript has no read of the test or fixture (report L1).
- Criterion 2: cut at the grant bound. The design's signpost 5a allows this ("an inconclusive run leaves that criterion cut and recorded at the run limit"), and the operator chose option 3 on 2026-11-13 (report). Not a Fix.
- Grant count: check logs `c1-session` 1, `c2-capture` 1, `c2-capture-2` 1. That matches L1 to L3 and `issues/timings.jsonl` (start and end entry each). About USD 4.40 of 15. No unexplained paid activity.
- Docs: no `AREA.md`, README or index file in the diff except the new recording README. The changed behavior is documented in the skill files themselves.
- Freshness: `git --no-pager diff --stat 4a304c25fd HEAD -- .claude/skills/arch-create-ia .claude/skills/test-audit-technical-seo` printed nothing, and the patch-ids match across the rebase.

## Operator actions

- Resolved: grant N1 stop_line blocked a third producer-ecommerce capture after D15 refused both recordings. Operator picked option 3 (cut criterion 2) on 2026-11-13. Nothing open.

## Nits

- N1: `hooks:selftest` (`package.json:8`, runs all of `.claude/hooks/tests`) will show the 2 cut criterion 2 cases in `keyword-intent.test.ts` red until a usable producer-ecommerce recording lands. Deferred because neither a configured check nor CI runs it: `checks.cheap` runs `framework:verify:cheap`, `merge_covers` is `cheap`, and `.github/workflows/release-branch.yml` runs only the release build. It becomes a Fix if any configured check, merge check or CI job runs `hooks:selftest` or `framework:verify`.
- N2: Two stale `shop [category]` patterns remain outside arch-create-ia. `_shared/libraries/r1-r7-execution-method.md:169-180` is a copy of the removed quickref cheat sheet, loaded by test-audit-journey-strategy. `write-content/subroutines/units/category-page.md:113` gives "shop [category]" as an example keyword. Deferred because neither is on the IA or meta planning route and both are outside the design's owned surfaces. It becomes a Fix with a real run where either one overrides an IA keyword.
- N3: `ecommerce-meta-tag-generation.md:109` still says "Steps P2-P3" while the new Target Keyword step is P1. Deferred because the planner loads the file for the whole route and the step runs either way. It becomes a Fix with a planning run that skips P1.
- N4: The criterion 1 recording has no log, because the seeded handoff's `log_path` was undated. The criterion doesn't read the log, and the README tells a re-record to use a dated path.
