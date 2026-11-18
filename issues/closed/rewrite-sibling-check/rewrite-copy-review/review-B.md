# Review B: rewrite-copy-review (check.review, initial)

- Base: 8f7d680b12 (merge-base with origin/main). Reviewed head: a6069248b0 (tree equals 3ca532b5b9 plus two empty trailer commits).
- Inputs read: brief.md, design.md, plan.md with Implementation notes (O1, O3), readiness.yaml grants[0], implementation/report.md, full non-fixture diff, the four changed tests, the rewrite review log and plants.json.

## Verification

- `check b-affected: 0 implementation/check-b-affected-1794706394540-3171671.log`: batch-lane-rewrite, website-rewrite, output-dir-identity, client-voice-spine, check-review-edit-selection, capture-ecommerce, reader-focused-copy, direction-instructions. 277 pass, 0 fail.
- `check b-c2-grep: 0 implementation/check-b-c2-grep-1794706394924-3174739.log` (criterion 2 command).
- A's `akrogon verify` on 3ca532b5b9 is green (report). The two later commits are empty, same tree.
- Kept recordings: `git diff --stat 8f7d680b12...HEAD` over `ecommerce`, `local`, `review/landing`, `review/pitch`, `website/happy` prints nothing.
- Removed names: grep over the whole worktree (excluding recorded transcripts) finds `sibling_heroes` only in output-dir-identity.test.ts, which asserts the key is absent.

## Criteria

1. Pass. `rewriteItemsFor` calls the shared `batchItems` (batch-lane.ts:357). Tests 4 (product-title siblings, exit 0, deep-equals create) and 5 (size unchanged with 3 more siblings) pass. Plan recorded both red on the old head.
2. Pass (grep above).
3. Pass. website-rewrite r1, r2 (route website, `unit_ids` = sports-injury, summit, no `manifest_path`, validate-handoff VALID in a temp project), r3 (recorded `check … --units` reruns to exit 0). The recorded review handoff in `06-review/transcript-child.jsonl` line 1 carries those inputs.
4. Pass. plants.json picked `These can be hard things to talk about.` from pelvic-floor service-intro. The review log row on sports-injury.md (lens `sense`) removes it and its reason calls it "a stray pelvic-floor line" and says pelvic-floor.md and post-surgical-rehab.md "stay as they are". r4, r5 and r6 pass. The report quotes the row. The O3 shared-line allowance was not needed.
5. Pass. c2 checks that the create step after the sync printed nothing, comes before `check-review-edit record`, and that a real create emits exactly the changed selected units.
6. Pass. Stage 5 website plants and the new meta test pass. capture-review.ts `writeMeta` records `--lanes website`.
7. Pass in substance. lanes/website.md items 4 and 5 state every clause the criterion names. The parallel.md sync-status sentence is present. The report quotes both.

## Docs

- parallel.md step 2 gains the review. Steps 3-5 keep their numbers, so `write-content/subroutines/targeted/apply-change.md:31` ("steps 3-5") stays true. `handoff-drafting.md` and `invoke-contract.md` Step 5 exist. `handoff-resolver.ts` accepts `draft <skill> --mode --phase --overlay <json-file>` (:1244).
- ecommerce-website.md principle 14 points to parallel.md. write-batch SKILL.md paragraph removed. No `AREA.md` in the diff. No other doc names the removed parts.

## Test-Change trailers in 8f7d680b12..HEAD

- 3103d88536 (batch-lane-rewrite, output-dir-identity, client-voice-spine, website-rewrite): cite brief criteria 1-6 and the 2026-11-14 "D2 yes". The deleted expectations encoded `sibling_heroes` and the refusal the brief removes. Accepted.
- e11700a88b, 4f23bc1f49, 3ca532b5b9: re-recorded fixtures from granted runs (G1, G1c, G2). Real model output. Accepted. G1's files are replaced by G1c.
- 564007e713 (website-rewrite, client-voice-spine): replay roots install `voc/research.md`. Source: recorded writer items list it in `source_paths`, and the capture writes `RESEARCH_SOURCE` there (capture-website.ts:110, :337), the same file the tests copy. No expectation changed. Accepted.
- 771b13cc6c (website-rewrite r4/r5): cites operator O3 in readiness.yaml grants[0] ("loosen criterion 4 so a reviewer keeping a line several untouched pages share does not fail it"). Real operator source. Accepted.
- 1e8b131ab1, a6069248b0: empty commits that add trailers for the driver, README and recording files added in earlier commits. No expectation changed. Accepted.

## Grant count audit

Four capture launches in `issues/timings.jsonl` (capture-rewrite, capture-rewrite-2, capture-rewrite-3, capture-review-website). They match the report's G1, G1b, G1c and G2 and the four `check-capture-*` logs. Bounds after O1 and O3: 3 rewrite and 1 review, used 3 and 1. Spend is about USD 11.5, inside the USD 15 N1 cap. No unexplained paid activity.

## Findings

No Fix.

### Nits

- N1: r4 and r5 return early when the planted line stays on sports-injury and two or more unselected pages hold it (O3). A future re-record where the reviewer keeps such a line passes the replay, while brief.md criterion 4 still says the sentence is gone. Deferred because the operator authorized the loosening, plan.md Implementation notes record it, and this recording meets the strict wording. It becomes a Fix if a recording passes only through that early return while the brief keeps the strict text.
- N2: r5 accepts any mention of the holder unit in the reason cell, so it cannot tell "names the page where the passage stays" from any other mention. This recording's reason says the line came from pelvic-floor and that pelvic-floor.md stays, which meets the criterion in substance. Deferred because it is assertion strength with no failure today. A recorded row that mentions the holder without saying the passage stays there and still passes would promote it.

Neither Nit is a reusable lesson, so no `learnings/` line is written.

## Verdict

nits

## merge (attempt c4546693-188e-4239-8513-04048076d498, wake=red, red run 7aa139e1), 2026-11-15

- Rebase target 8f7d680b12 (origin/main), tested head a6069248b0 (top unchanged from the reviewed head).
- Red run 7aa139e1 (`implementation/check-verify-1794707095427-3179481.log`), `akrogon verify --attempt c4546693-…`: `framework:verify:core` exit 1. Only failure: `hooks:selftest | (fail) skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, "LESSONS.md must no longer name the fixed-list history file", Expected false, Received true.
- Cause, not in the leaf diff: `git diff 8f7d680b12 HEAD -- learnings` is empty. `eed335d93c` retired the line (`git show eed335d93c:learnings/LESSONS.md` has 0 matches). Main's own commit `8f7d680b12 add issues` added it back (`learnings/LESSONS.md | 2 +`), so `origin/main:learnings/LESSONS.md:291` names `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`. The base fails the same test by construction.
- Retry, `akrogon verify --attempt c4546693-…` on the unchanged head: red (`implementation/check-verify-1794707835449-3462242.log`). The same skills-typecheck-switch failure, plus `test:emdash-routes | (fail) route-buckets conversion … [17571.74ms] ^ a beforeEach/afterEach hook timed out`. That test passed in run 7aa139e1, and the leaf touches no emdash or dev-build-astro file. Reading: a load timeout.
- Known-red, `akrogon verify --attempt c4546693-… --known-red`: refused with "No merge leaf for attempt: c4546693-…". While the retry ran, the command started a new batch, attempt `f26bcf45-d0ff-4551-b5b8-b00ba38d54bb` with owner command and the same top a6069248b0. Attempt c4546693 is stale, so this pass makes no phase call.
- For the next pass: the skills-typecheck-switch red will repeat on any leaf built on 8f7d680b12 until main drops `learnings/LESSONS.md:291` again. The base-red filing through seed-issue waits on an agreeing known-red judgment under a live attempt.

## merge (attempt f26bcf45-d0ff-4551-b5b8-b00ba38d54bb, wake=red, red run b8977c0f), 2026-11-15

- Rebase target 8f7d680b12, tested head a6069248b0 (tree 4668a499a1), top unchanged.
- Red run b8977c0f (`implementation/check-verify-1794707972265-3633626.log`), `bun run framework:verify` through `akrogon verify --attempt f26bcf45-…`: `framework:verify:core` exit 1. Only failing test: `hooks:selftest | (fail) skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied` (LESSONS.md must no longer name the fixed-list history file; Expected false, Received true). emdash-routes passed in this run, so the earlier hook timeout did not repeat.
- Retry: this head and tree were already red on the same test in 7aa139e1 and 64694ada (the retry, attempt c4546693). b8977c0f is the third red on the identical tree, so the red retry is established without a fourth run.
- Known-red, `akrogon verify --attempt f26bcf45-… --known-red` (run 783b8e1d): "verify merge 8f7d680b12…: red", "verify known-red a6069248b0…: pass", exit 0. Base log `implementation/check-verify-1794708589996-4024725.log`.
- Judgment, agreeing: the head's only red name, `skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`, is a real test title and fails on the base too. The base also fails `test:form-delivery c3: WebSockets are blocked…`, which the head passed. That is a base-only failure and does not count against the head. Both runs ended by their own verdict (runner summaries, stage exit codes). The cause is main's commit 8f7d680b12, which added `learnings/LESSONS.md:291` back. The leaf diff touches no file under `learnings/`.
- Leaf done-criteria proofs passed on their own at check.review (`check-b-affected-1794706394540-3171671.log`, 277 pass).
- Base red filed through seed-issue Lifecycle filing: https://github.com/Tamdoma/tamdoma-framework/issues/640
  - Last operation: created https://github.com/Tamdoma/tamdoma-framework/issues/640
  - Next: none intake submitted
- `akrogon phase rewrite-copy-review merged --slot B --check --attempt f26bcf45-…` was refused: "Leaf is failed. A seat cannot resume it. Operator recovery omits --slot after the blocker is resolved. Reason: seat B ended 3 turns without reporting". B ended its turns while the retry and known-red runs (about 10 minutes each) ran in the background, and the command counted each one as a turn with no report. Nothing is wrong with the code or the checks. The known-red judgment above agrees, so the next step is `merged --check` and then `merged` on a6069248b0.
- Operator action: recover the leaf with the slot omitted (for example `akrogon phase rewrite-copy-review merge`, so the command starts a fresh merge turn). The tested head a6069248b0 has a known-red pass recorded in run 783b8e1d.

## merge (attempt e0de8744-9230-44f6-bad0-86520d283c5b, wake=red, red run b498dbe9), 2026-11-15

- Operator recovered the leaf to merge. Rebase target 8f7d680b12 (origin/main unchanged after fetch), tested head a6069248b0, worktree clean.
- Red run b498dbe9 (`implementation/check-verify-1794710293912-143858.log`), `bun run framework:verify`: the only failure is `hooks:selftest | (fail) skills-typecheck-switch > the fixed-list lesson is retired and its history records Applied`. This is the fourth red on the identical tree, so the red retry is established.
- Known-red, `akrogon verify --attempt e0de8744-… --known-red`: "verify merge 8f7d680b12…: red", "verify known-red a6069248b0…: pass", exit 0. Base log `implementation/check-verify-1794710908528-426955.log`. The base's only failing test is the same `skills-typecheck-switch` title.
- Judgment: agrees. A real test title fails on both, the runs ended by their own verdict, the cause is main's 8f7d680b12 (`learnings/LESSONS.md:291`), and nothing under `learnings/` is in the leaf diff. Already filed as https://github.com/Tamdoma/tamdoma-framework/issues/640, so there is no new filing.
