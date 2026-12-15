# Implementation report: geo-areas-halt

Base: `190ab94ce2b7e2462dcc703436e0aaf96d3683b3` (`origin/main`, `AKROGON_BASE`). Committed head: `24b0a0dcce79e97ea9b7e74b7ed574dccff5fea4`. Branch: `geo-areas-halt` (planner test commit `3be2287590`, implement commit `93d537e070`, census commit `24b0a0dcce`).

Refresh: `git fetch origin --prune` before the first step and again after committing. `origin/main` stayed `190ab94ce2` both times, equal to `AKROGON_BASE`, so no rebase moved the branch (prior base = new base, prior head = new head at each refresh).

## Changed files

- `.claude/skills/arch-research-keywords/scripts/keyword-research.ts`: `GEO_AREAS_MISSING` joins `KeywordResearchCode`; `officeTowns` throws it for a missing `locations/<office>/geo-areas.md` (relative path in the detail, one town per line via `admin-amend-business-records`, an empty file means no towns) instead of returning no towns. Existing-file behavior unchanged. `localPlan` is the only caller, so only the local route halts.
- `.claude/skills/arch-research-keywords/scripts/plan-keywords.ts`: header lists `GEO_AREAS_MISSING` and that an empty file means no towns.
- `.claude/skills/arch-research-keywords/SKILL.md`: Run Rules bullet lists `GEO_AREAS_MISSING`, the relative path, creating it with one town per line through `admin-amend-business-records`, and that an empty file means no towns.
- `.claude/hooks/tests/ia-spine.test.ts` (+2 lines, planned in plan.md fixture scope): the `[opl-c7]` case (d) `buffalo-second` office gains an empty `locations/buffalo-second/geo-areas.md` so its `OFFICE_PAGES_REFUSED` assertion runs instead of the new halt preempting it. No expectation changed. The implement commit carries the `Test-Change:` trailer for this.
- `.claude/test-growth/geo-areas-halt.md` (new): test-census reason for the +24 `.claude/hooks` lines (22 planner step + 2 fixture lines). Added after the first `akrogon verify` went red on `check:test-census` naming this rise; cause was in this leaf's diff, so repaired here, not known-red.

## Proof results

Criterion 1 (missing file halts before any write; empty file plans with `geo_areas: []`):

- Red before, on `3be2287590`: `akrogon run-check --name geo-red -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/ia-spine.test.ts -t geo-areas-halt` exited 1 (1 fail at the missing-file status assertion; the planner's `check-criteria-red` run in plan.md shows the same). Log: `check geo-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-landing-services/geo-areas-halt/implementation/check-geo-red-1797269652338-2315251.log`. The kept step went red on the base, so no deliberate-break run was owed for it.
- Green on committed head `24b0a0dcce`: `akrogon run-check --name geo-green-final -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/ia-spine.test.ts -t "geo-areas-halt|opl-c7"` exited 0 (2 pass, 0 fail, 36 expect calls). Log: `check geo-green-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-landing-services/geo-areas-halt/implementation/check-geo-green-final-1797269750092-2337437.log`.
- Whole kept file on the `93d537e070` content (identical test and product content at `24b0a0dcce`; that commit adds only the census reason file): `akrogon run-check --name ia-spine-full -- bun test --timeout=10000 --isolate ./.claude/hooks/tests/ia-spine.test.ts` exited 0 (152 pass, 0 fail, 11167 expect calls, 20.60s). Log: `check ia-spine-full: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-landing-services/geo-areas-halt/implementation/check-ia-spine-full-1797269686566-2316427.log`.

Criterion 2 (header and SKILL.md list the code and the empty-file meaning): read both in full; `akrogon run-check --name criterion2-docs-final -- grep -n GEO_AREAS_MISSING .claude/skills/arch-research-keywords/scripts/plan-keywords.ts .claude/skills/arch-research-keywords/SKILL.md` on `24b0a0dcce` exited 0, matching `plan-keywords.ts:13` and `SKILL.md:116`, each also stating an empty file means no towns. Log: `check criterion2-docs-final: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-landing-services/geo-areas-halt/implementation/check-criterion2-docs-final-1797269750213-2337608.log`.

## Verification

- `akrogon verify` on `93d537e070`: red (`verify cheap: 1 .../check-cheap-1797269715095-2331258.log`), sole failure `check:test-census` (+24 lines, no reason file). Repaired by the census reason file above.
- `akrogon run-check --name test-census -- bun .claude/hooks/scripts/check-test-census.ts` on `24b0a0dcce`: exit 0 (`test-census: ok`). Log: `check test-census: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/local-landing-services/geo-areas-halt/implementation/check-test-census-1797269731419-2335672.log`.
- `akrogon verify` on `24b0a0dcce`: green. `verify setup: 0 .../check-setup-1797269735364-2336052.log`; `verify cheap: 0 .../check-cheap-1797269745228-2336052.log`; `verify leaf 24b0a0dcce...: green`.

All commands finished in under a minute except the full `ia-spine.test.ts` run at 20.60s; no slow or paid run was needed, and none ran.

## Known limitations

None. Both criteria are proven above; no criterion is left unverified.
