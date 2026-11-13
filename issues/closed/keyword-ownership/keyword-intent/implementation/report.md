# Implementation report: keyword-intent

Base `b0af6392815c5a48566cdb238d8aacf0ceddc851`. Refresh at pass start: `git fetch origin` then `git rebase origin/main` printed "Current branch keyword-intent is up to date"; base and head unchanged (head `4ed9ec926e`).

## Grant count lines

Grant: `readiness.yaml` grants[0] (operator 2026-11-12, N1). Prior use from plan.md: 0 of 2 arch-create-ia sessions, 0 of 2 producer-ecommerce captures.

- L1 (before launch): arch-create-ia session, bound 2 sessions, count so far 0, this launch is 1 of 2. Paid call: `akrogon run-check --name c1-session -- sh /var/tmp/akr-1000/6855/c359d6a2/claude-1000/-home-ivan--akrogon-worktrees-framework-keyword-intent/a215c20c-63c3-4030-b8c6-c7dd300ff13c/scratchpad/c1/launch.sh` (script copied verbatim into the recording meta.json `launch_command`): `claude -p --output-format json --model claude-opus-5-5 --effort medium <prompt> --allowedTools Skill` in `/home/ivan/Work/infra/tamdoma/framework/.temp/keyword-intent/consumer`, session env vars of the launching seat unset (`CLAUDE_CODE_SUBAGENT_MODEL=claude-opus-5-5` with `_FORCE=1` would override the skill pin). Leaf head at launch `4a304c25fd`. Outcome: `check c1-session: 0 .../implementation/check-c1-session-1794525168625-3259434.log`, 23:08:59 to 23:12:52 UTC (3 min 53 s). Session `bf2f777c-993f-4985-bf83-8949c1feefe9`, is_error false, cost USD 1.33, parent and child model `claude-opus-5-5` (44 of 44 child model fields). Child transcript has no read of `keyword-intent.test.ts` or `fixtures/keyword-intent`. Used: 1 of 2 sessions, USD 1.33 of 15. Session 2 not needed.
- L2 (before launch): producer-ecommerce capture, bound 2 invocations, count so far 0, this launch is 1 of 2. Paid call: `akrogon run-check --name c2-capture -- env -u <the 19 variables in fixtures/keyword-intent/meta.json env_unset> bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-ecommerce` in the leaf worktree. One claude -p session at capture.ts LAUNCH (sonnet, high), child test-audit-technical-seo at its pin (claude-opus-5-5, high), as grants[0] targets name. Leaf head at launch `2ba4e917e2`, worktree clean. Spend so far USD 1.33 of 15. Outcome: `check c2-capture: 0 .../implementation/check-c2-capture-1794525728179-3694060.log`, 23:15:56 to 23:22:08 UTC (6 min 12 s). Session `07997f2e-68da-4da8-83af-c97de3db37a2`, child `claude-opus-5-5` (86 of 86 model fields), checkChildTier passed, cost at most USD 1.75 (parent transcript costUSD fields 0.09 and 1.65). With that recording in place, criterion 2 passed (`check c2-keywords: 0 .../check-c2-keywords-1794525737910-3853125.log`, 3 pass) and so did the spine replay (`check c2-spine: 0 .../check-c2-spine-1794525739512-3853293.log`, 30 pass). Not used: the child ran `sed -n '60,140p;320,420p' hooks/tests/schema-spine.test.ts` in the consumer (transcript line 63, "Read spine test producer checks"), and D15 refuses such a recording. Recording restored to HEAD with `git checkout` and `git clean` of its captures. Used: 1 of 2 captures, about USD 3.08 of 15.
- L3 (before launch): producer-ecommerce capture, bound 2 invocations, count so far 1, this launch is 2 of 2 (D15 retry inside the bound). Same paid call and env as L2. Leaf head at launch `2ba4e917e2`, worktree clean. If this child also reads a replay test, criterion 2 is cut at the bound (stop_line). Outcome: `check c2-capture-2: 0 .../implementation/check-c2-capture-2-1794526130649-3905988.log`, 23:23:09 to 23:28:50 UTC (5 min 41 s). Session `c9729018-3f11-429c-a623-50f74b29d2d3`, child `claude-opus-5-5` (65 of 65), checkChildTier passed, cost at most USD 1.32 (costUSD 0.02 and 1.30). Not used: the child ran `grep -n "tokens\|bracket\|page-url\|site-url" .claude/hooks/tests/schema-spine.test.ts` (transcript line 73) and `sed -n 355,395p .claude/hooks/tests/schema-spine.test.ts` (line 81). D15 refuses such a recording. Output kept unchanged at `implementation/c2-capture-2-recording/` (10 files, 755+/464- against HEAD), worktree recording restored to HEAD. Used: 2 of 2 captures, 1 of 2 arch-create-ia sessions, about USD 4.40 of 15.

## Criterion 1: recorded arch-create-ia run

Recording committed `2ba4e917e2` at `.claude/hooks/tests/fixtures/keyword-intent/`. `output/ia.md` and `output/navigation.md` are byte copies of the session's `architecture.md` and `navigation.md`.

Proof: `akrogon run-check --name c1-ia -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts -t "criterion 1"` on `2ba4e917e2`: `check c1-ia: 0 .../implementation/check-c1-ia-1794525286381-3648284.log`, 4 pass, 0 fail.

Reading judgment, row by row:

| Row | Keyword | Judgment |
|-----|---------|----------|
| Skillets (1 product) | no category page, product under Shop "10 inch cast iron skillet" | Correct. ia.md says a category page would answer the same query as its product. |
| Griddles (1 product) | no category page, product under Shop "reversible cast iron grill griddle" | Correct, same reason. |
| Dutch Ovens (3) | "cast iron dutch ovens", products carry size queries | Distinct from each product. |
| Care (2) | "cast iron care products", products "cast iron seasoning oil", "chainmail scrubber" | Distinct. |
| Guide | "how to choose a cast iron skillet" | Buyer question, distinct from the skillet product. |
| Comparison | "enameled vs bare cast iron dutch oven" | The choice. |
| Head term | "cast iron cookware" on Shop only, Home "emberline ironworks" | One holder. |
| SECONDARY | Contact, FAQ, Shipping, Returns own brand navigational keywords; Privacy, Terms `-` | Matches ECOM-6. |
| FUNCTIONAL | Cart, Checkout, Order Tracking `-` | Matches ECOM-6. |

Limitation: the session wrote no log. The handoff I seeded had the undated `log_path` `.../arch-create-ia/keyword-intent.md`, which `validate-spec-path.ts` refused. This is a fault in the test input, not in the leaf's product. The criterion does not read the log. The recording README says a re-record should use a dated `log_path`.

Test-Change: commit `2ba4e917e2` also carries the trailer for `.claude/hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md`, changed in `4a304c25fd` without one.

## Criterion 2: cut at the grant bound (blocker)

- Name: grant N1 (`readiness.yaml` grants[0]), plan decision D15, stage `producer-ecommerce`.
- Attempted operation: `bun .claude/hooks/tests/fixtures/schema-spine/scripts/capture.ts --stage producer-ecommerce`, twice (L2, L3), on leaf head `2ba4e917e2`.
- Identity: the operator's local Claude Code login, consumer `.temp/proof-34b/consumer`.
- Error: both test-audit-technical-seo children read `.claude/hooks/tests/schema-spine.test.ts` in the consumer. capture.ts builds the consumer from the whole worktree and does not delete replay tests (lesson line 207). D15 refuses a recording whose child read them. Both captures in the bound are used.
- What was read: only schema-spine's stage 4 and 5 checks (plan scope, routes bound to declared templates, residual tokens). Neither child read `keyword-intent.test.ts` or `fixtures/keyword-intent/` (0 matches in both transcripts). Capture 1 output passed every criterion 2 case and the spine replay. Capture 2 was not run against the tests.
- Owner: operator.
- Next action, operator picks one:
  1. Accept capture 2 despite D15 (it read no keyword expectation). A then copies `implementation/c2-capture-2-recording/` into the recording folder unchanged, runs the criterion 2 and spine proofs, and commits. No paid call.
  2. Approve a change to capture.ts so it deletes replay tests from the consumer, plus one more producer-ecommerce capture past the bound (USD ~2).
  3. Accept criterion 2 cut. The leaf merges with criteria 1 and 3 proven and criterion 2 recorded as unverified.

Not done in this pass: final refresh, `akrogon verify`, the diff-stat freshness check. Criteria 1 and 3 are green on `2ba4e917e2` (c1-ia, check w1-landed criterion 3 cases).

## Operator decision on criterion 2 (2026-11-13)

Operator stand-in (t6), option 3: criterion 2 is cut at the grant bound and recorded as unverified. Reason: D15 refuses both producer-ecommerce recordings because each child read `schema-spine.test.ts` in the consumer. `implementation/c2-capture-2-recording/` is kept unchanged and unused. Capture 1's output was already restored to HEAD in the previous pass, so no capture 1 folder exists. The committed `recordings/producer-ecommerce/` is the old recording from framework `347afdf4da`.

## Final refresh

`git fetch origin` then `git rebase origin/main`: base `b0af6392815c` to `21c0a3a14f8b`, head `2ba4e917e2` to `13fa74102c`. Main's new commits touch only redirect files. `git --no-pager diff --stat 2ba4e917e2 HEAD -- .claude/skills/arch-create-ia .claude/skills/test-audit-technical-seo .claude/hooks/tests/keyword-intent.test.ts .claude/hooks/tests/fixtures .claude/skills/_shared/libraries/meta-slice .claude/skills/write-content/scripts/map-unit-types.ts` printed nothing.

## Freshness check (criterion 1, C1.5)

`git --no-pager diff --stat 4a304c25fd HEAD -- .claude/skills/arch-create-ia .claude/skills/test-audit-technical-seo` on head `13fa74102c` printed nothing. `git patch-id --stable` matches across the rebase: `3b1de01558` and `e93dbd2199` both `1730016d54`, `4a304c25fd` and `933b5418de` both `401d830c13`. The recording saw every instruction change.

## Proofs on head 13fa74102c

| Criterion | Command | Result |
|-----------|---------|--------|
| 1 | `akrogon run-check --name final-ki -- bun test --isolate ./.claude/hooks/tests/keyword-intent.test.ts` | criterion 1 4 pass, criterion 3 8 pass. `check final-ki: 1 .../check-final-ki-1794527403468-771432.log`, the exit 1 is only the 2 cut criterion 2 cases |
| 2 | same command | unverified, cut. Fixture case passes, the 2 recording cases fail against the old recording |
| 3 | same command | 8 pass |
| regressions | `akrogon run-check --name final-maps -- bun test --isolate ./.claude/hooks/tests/map-unit-types.test.ts ./.claude/hooks/tests/schema-spine.test.ts` | 41 pass. `check final-maps: 0 .../check-final-maps-1794527405618-771590.log` |
| checks | `akrogon verify` | `verify leaf 13fa74102c189bc9cdafccdb2e493f1f6551636e: green`, 23:50:09 to 23:50:35 UTC (26 s) |

## Changed files and reasons

- `.claude/skills/arch-create-ia/` (13 files, `e93dbd2199`): Keyword Ownership rule in `kit/contracts.md`, intent-based ECOM-6, category page only when it answers its own query, removed per-page keyword formulas and the cheat sheet, distinct SAB Service Area formula (D1-D9).
- `.claude/skills/test-audit-technical-seo/subroutines/planning/ecommerce-meta-tag-generation.md` (`933b5418de`): copy the IA keyword, CATEGORY and BUYING_GUIDE descriptions from the page's own keyword (D10).
- `.claude/hooks/tests/fixtures/schema-spine/family/ia/ecommerce.md` (`933b5418de`): CATEGORY and BUYING-GUIDE rows, Cart `-` (D11). Trailer carried in `13fa74102c`.
- `.claude/hooks/tests/keyword-intent.test.ts` (`86aab805de`, planning): criteria 1-3.
- `.claude/hooks/tests/fixtures/keyword-intent/` (`13fa74102c`): criterion 1 recording.

## Worker returns

- U1 (haiku, worktree `keyword-intent-u1`): items 1-13 applied, u1-c3 green except the meta case owned by U2, map-unit-types green. Note: the contracts format line reads `"target keyword"`, not `"keyword"`. Cherry-picked, diff reviewed.
- U2 (haiku, worktree `keyword-intent-u2`): both items applied, u2-c3meta, u2-c2fixture and u2-spine green. Cherry-picked, diff reviewed. Its commit lacked the `Test-Change` trailer for the spine fixture, added in `13fa74102c`.

## Deviation

A ran the paid launches (U3, U4) itself instead of delegating them, so grant counting and the stop_line stayed with one seat.

## Risks and limitations

- R1 (resolved in check.fix, `a6f4f7379a`): the 2 cut criterion 2 cases skip while the pre-leaf recording stands, so `hooks:selftest` is green.
- Criterion 1 recording has no log (handoff's undated `log_path`). The criterion does not read it.
- Criterion 2 unverified: the meta planner change is proven only by the criterion 3 text cases and by capture 1's unused output, which passed every criterion 2 case.
- Grant use: 1 of 2 arch-create-ia sessions, 2 of 2 captures, about USD 4.40 of 15.

## check.fix (2026-11-13)

Prior reviewed base `21c0a3a14f`, head `13fa74102c`. Refresh: `git fetch origin` then `git rebase origin/main` printed "Current branch keyword-intent is up to date". Handed-off base `21c0a3a14f`, head `a6f4f7379a`.

F1 (review-B, handed to A): the 2 cut criterion 2 cases were red in `hooks:selftest`, which `hooks:verify` and `framework:verify:core` run. Route (b) taken. Route (a) needs a capture past grant N1's bound, which the operator declined (option 3).

- Commit `a6f4f7379a`: the two recording cases in `keyword-intent.test.ts` become `test.skipIf(preLeafRecording)`. They skip only while `recordings/producer-ecommerce/meta.json` `framework_revision` is the pre-leaf `347afdf4da`. No assertion changed. `Test-Change` trailer cites the operator decision and F1.
- Before: `check b-ki: 1 .../check-b-ki-1794527530300-835201.log` on `13fa74102c` (12 pass, 2 fail).
- After: `check fix-f1-ki: 0 .../check-fix-f1-ki-1794527650029-884994.log` (12 pass, 2 skip, 0 fail).
- Gate opens on a re-record: with capture 2's unused output copied in temporarily (new revision), `check fix-f1-gate-open: 0 .../check-fix-f1-gate-open-1794527656749-885435.log` ran all 3 criterion 2 cases (3 pass). The recording was restored with `git checkout` and `git clean` right after. This is not criterion 2 proof.
- B's source command: `akrogon run-check --name fix-f1-selftest -- bun run hooks:selftest`: `check fix-f1-selftest: 0 .../check-fix-f1-selftest-1794527734247-886489.log`, 5109 pass, 2 skip, 0 fail, 23:54:31 to 23:55:34 UTC (1 min 3 s).
- Criteria 1 and 3: inputs unchanged since `final-ki`; `fix-f1-ki` above reran them on `a6f4f7379a`'s test content (12 pass).
- `akrogon verify`: `verify leaf a6f4f7379a0326a5f19c3e98a3fd298165bf8150: green`, 23:55:44 to 23:56:07 UTC (23 s).
