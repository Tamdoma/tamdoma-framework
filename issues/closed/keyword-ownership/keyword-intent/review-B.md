# Review B: keyword-intent (check.review)

- Base: `21c0a3a14f8b8c806be0f1dd6db1a08b66ab18fe` (AKROGON_BASE, after A's final refresh)
- Reviewed head: `13fa74102c189bc9cdafccdb2e493f1f6551636e`
- Verdict: **fix**

## Verification evidence

- `akrogon run-check --name b-ki -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts` on the reviewed head: `check b-ki: 1 .../implementation/check-b-ki-1794527530300-835201.log`. 12 pass, 2 fail. Failing: `criterion 2: every keyworded fixture route has Target Keyword equal to its fixture keyword` and `criterion 2: CATEGORY and BUYING-GUIDE descriptions name their own keyword and not the other's` (`meta-mapping has no route /shop/day-packs/`).
- A's `akrogon verify` receipt: `verify leaf 13fa74102c...: green` (cheap only). A's `final-maps` (map-unit-types + schema-spine): 41 pass.
- Recorded IA `fixtures/keyword-intent/output/ia.md` read row by row against `catalog.md`: Skillets and Griddles have no category page, products sit under Shop; Dutch Ovens and Care categories hold queries distinct from their products; guide "how to choose a cast iron skillet"; comparison "enameled vs bare cast iron dutch oven"; head term "cast iron cookware" on Shop only, Home "emberline ironworks"; SECONDARY rows carry brand navigational keywords or `-`; FUNCTIONAL rows `-`. A's judgment table holds. Child transcript has 0 matches for `schema-spine.test`, `keyword-intent.test` or `fixtures/keyword-intent`.
- Freshness: `meta.json` `framework_revision` `4a304c25fd`; A's diff-stat and patch-id check across the rebase hold (no instruction change after the recording).
- Grant count audit: 3 paid launches (`c1-session`, `c2-capture`, `c2-capture-2`), matching three `check-*` logs in `implementation/` and three `check_start`/`check_end` pairs in `issues/timings.jsonl`. 1 of 2 arch-create-ia sessions, 2 of 2 captures, about USD 4.40 of 15. No overrun.
- Criterion 3: all 7 diff cases pass. Read in the diff: the e-commerce checklist `### Keywords` one-list line, the `ia_keyword` Input row, the `targeted/apply-change` routing sentence (`.claude/skills/arch-create-ia/subroutines/targeted/apply-change.md` exists), the national guide pointer, and the Keyword Ownership heading it points to in `kit/contracts.md`.
- `process-ecommerce-addon.md:28` "only if 10+ products" checked: it gates on catalog size with ADDON-1's table (D9), not on products per category. Not a criterion 3 miss.

## Docs and AREA files

No `AREA.md` in the diff. The changed skill files are the documented behavior. The new pointers (quickref, national guide) resolve to the existing `### Keyword Ownership` section. No other documented behavior changed.

## Test-Change trailers in `21c0a3a14f..HEAD`

- 8 trailers for added files under `fixtures/keyword-intent/`: new files, no expectation changed. Accepted.
- `.claude/hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md` (change in `933b5418de`, trailer in `13fa74102c`): cites the brief bullet that adds one CATEGORY and one BUYING_GUIDE row and sets Cart to `-`. The brief outcome contradicts the old fixture. Accepted.
- `keyword-intent.test.ts` is new (frozen at `15d9e3e60c`, unchanged since planning). No planned test skipped or filtered. Final proof run `final-ki` on `13fa74102c` postdates the recording commit.

## Fixes

### F1. Two committed test cases are red on the merged head, so `hooks:verify` and `framework:verify` go red for everyone after merge

- Source: `bun run hooks:verify`, the "full hook verification" command the project `CLAUDE.md` names, runs `hooks:selftest`, which runs every file in `./.claude/hooks/tests` (package.json `hooks:selftest`), including `keyword-intent.test.ts`. `framework:verify:core` runs the same `hooks:selftest`.
- Consequence today: `check b-ki: 1` above. After merge, every developer and every later leaf running `hooks:verify` or `framework:verify` hits these 2 failures with no cause in their own diff. A's report R1 states this and leaves it.
- Gap: criterion 2 was cut at the grant bound (signpost 5a, operator stand-in option 3). The cut is design-sanctioned. Leaving its proof cases red in the shared suite is not. The committed `recordings/producer-ecommerce/` is also the old `347afdf4da` recording, which the recordings README trigger ("any change to a planning subroutine") marks stale for this diff.
- Repair is not B's: either (a) a usable producer-ecommerce recording lands, which needs operator approval for one capture past the bound plus the capture.ts consumer change (report option 2), or (b) the cut is carried into the test file so the suite is green with criterion 2 recorded as unverified. Both are test-expectation or grant decisions, so B hands this to A in repair.

## Nits

### N1. `kit/process-ecommerce.md:15` still lists `[product name]`, `buy [product]` as the e-commerce keyword pattern

- Concern: the Scope Characteristics line keeps the per-page patterns D2 says "go", and `buy [product]` is the page-type variant Keyword Ownership forbids. The file loads on every e-commerce run.
- Why deferred: the real recorded run followed ECOM-6 and Keyword Ownership. No output shows this line causing a collision. Criterion 3 does not name it.
- Promote to Fix with: a recorded e-commerce run that assigns `buy X` or a product-name keyword that collides with another row.

### N2. Criterion 1 recording has no session log

- Concern: the seeded handoff's undated `log_path` was refused by `validate-spec-path.ts`, so `log_written: false`.
- Why deferred: criterion 1 does not read the log. The recording README tells the next re-record to use a dated path.
- Promote with: a consumer of `fixtures/keyword-intent/output/log.md`.

## Operator actions

None from this seat. F1 option (a) needs operator approval and is the operator's choice. Option (b) does not.

## check.repair (2026-11-13)

Head `13fa74102c189bc9cdafccdb2e493f1f6551636e`. Fixes read from `review-A.md` (verdict nits, no Fix) and `review-B.md` (F1). B repaired nothing and made no commits or runs.

### Handed to A

- F1 (2 criterion 2 cases red in `keyword-intent.test.ts`, so `hooks:verify` and `framework:verify` go red after merge): the exception is a correction of a test expectation. Carrying the criterion 2 cut into the test file changes planned assertions. The other route, a new producer-ecommerce capture past grant N1's 2-capture bound, is a widened live action that needs operator approval under the grant `stop_line`. A picks the route in check.fix, and makes the operator stop if it takes the capture route.

## Re-check after check.fix (2026-11-13)

- Prior reviewed head `13fa74102c`, handed-off base `21c0a3a14f` (unchanged, no refresh), head `a6f4f7379a0326a5f19c3e98a3fd298165bf8150`. Repair diff: one commit, `keyword-intent.test.ts` only.
- F1 confirmed resolved. The two recording cases become `test.skipIf(preLeafRecording)`, gated on `recordings/producer-ecommerce/meta.json` `framework_revision` equal to the pre-leaf `347afdf4da...`. No assertion changed. A re-record turns them back on. A showed the gate opens (`check fix-f1-gate-open: 0`, 3 pass with capture 2 output placed temporarily, then restored). This skip carries the design-sanctioned cut (signpost 5a, operator option 3) and is the route F1 named, so it is not a disabled planned test.
- `Test-Change` trailer on `a6f4f7379a` cites the operator decision and F1. Accepted.
- B's run: `akrogon run-check --name b-recheck-ki -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts`: `check b-recheck-ki: 0 .../implementation/check-b-recheck-ki-1794527784702-972165.log`, 12 pass, 2 skip, 0 fail. A's `check fix-f1-selftest: 0` (`hooks:selftest`, 5109 pass, 2 skip) and `verify leaf a6f4f7379a...: green`.
- No defect introduced by the repair. Criterion 2 stays recorded as unverified.
- Verdict: **nits** (N1, N2 above stand).
- Lessons: N2 matches `learnings/LESSONS.md:107` (unprefixed handoff `log_path`). The case is appended to `learnings/history/2026-09-19-handoff-log-path-date-prefix.md`, no new line. `/seed-issue` was blocked by the worktree `pretool-skill.ts` hook, recorded in that history file for the operator. N1 is specific to this leaf and is not a reusable lesson.
