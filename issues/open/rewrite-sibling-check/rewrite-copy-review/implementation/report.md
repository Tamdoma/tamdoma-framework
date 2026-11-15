# Implementation report: rewrite-copy-review

## Grant count lines

Grant: readiness.yaml `grants[0]` (operator 2026-11-12, N1 consumer detail 2026-11-14). Prior use from plan.md: 0 of 1 for each operation.

- G1 capture-website.ts --case rewrite: bound 1 invocation, used 1 of 1 (launch on f9c0d124ec, 2026-11-14T11:04:18Z), unit invocation reaching a paid session. Outcome: exit 0, 7 sessions (prep, write-1, extract-1, rewrite-prep, rewrite-1, review, extract-rewrite-1), USD 3.82 total (review 0.76), case_wall_ms 725768 (12m06s). Absence check: case dir and evidence root absent, trust entries 0; `grep -c 'selected-page-rewrite-64fP8L' ~/.claude.json` printed 0. Log: implementation/check-capture-rewrite-1794655000060-180965.log. Recording committed as edc5a17e31.
- G1b capture-website.ts --case rewrite (operator O1 widened the bound to 2): bound 2 invocations, used 2 of 2 (launch on a26f9c50ed, 2026-11-14T21:02:34Z), unit invocation reaching a paid session. Outcome: pending.
- G1c capture-website.ts --case rewrite (operator O3 widened the bound to 3): bound 3, used 3 of 3 (launch on 9a04e76f30, 2026-11-15T01:03:56Z, TMPDIR=/var/tmp/rewrite-copy-review-evidence), unit invocation reaching a paid session. Outcome: pending.
- G2 capture-review.ts --case record --lanes website: bound 1, used 0 of 1. Not launched: the stop_line ends the attempt after G1.

## Commits

- e9d3192e4e U1, adb937241a U2, d72f87fc5e U3 (wave 1, cherry-picked from worker worktrees).
- f9c0d124ec: review folded into parallel.md step 2 (keeps `apply-change.md:31` "steps 3-5" true); capture DONE check reads the review child's return.
- edc5a17e31: real rewrite recording from G1, Test-Change trailers per changed fixture path.

## Proofs before the paid run (on f9c0d124ec)

- Affected tests: 208 pass, 12 fail, all recording cases (check-pre-affected-1794654148756-115720.log).
- Preflight script (plant, snapshot, validate-handoff, check-review-edit record/check --units) on the old recording: plant `Every visit is the full hour with a licensed physical therapist.` from pelvic-floor what-to-expect, only sports-injury.md changed; validate-handoff VALID; record and check exit 0 (check-pre-plant-handoff-1794654202661-146653.log).
- Criterion 2 grep: exit 0 (check-c2-grep-1794654210310-151143.log).
- cheap: exit 0, 23 s (check-cheap-1794654237351-153380.log).

## Blocker: criterion 4 red on the one granted rewrite recording

Tests on edc5a17e31 (check-post-capture-rewrite-1794655024699-491743.log): 214 pass, 6 fail.

- B1 criterion 4 red (r4, r5). The plant rule picked `You start with an evaluation.` from pelvic-floor `what-to-expect` (plants.json). The review read pelvic-floor and post-surgical-rehab "only to check for repeats" (log Handoff Notes) and made 7 edits, none on that sentence. It stays at the end of sports-injury.md:34. The same sentence also opens pelvic-floor.md:34 and post-surgical-rehab.md:34, so the reviewer treated a 5-word procedural line as acceptable. r4 fails on "sports-injury page", r5 on "a row removes the planted sentence".
- B2 c1, c2, stage-3 link 1. The new prep lists `/.spec/shared/business/voc/research.md` in the writer items' `source_paths`. The old recording did not. The test temp roots copy `website/business`, which has no `voc/`, so `check-batch-reads` refuses (`path not found: /.spec/shared/business/voc/research.md`). This is a test-setup gap, fixable without a new run.
- stage 5 meta test: waits on G2, not run.

Why the pass stops: criterion 4's result cannot be shown from this recording. The grant's stop_line says "a failed or unusable run is not repeated under this grant and ends the attempt as an operator blocker". Changing the plant rule (design leaf architecture, runRewrite step 2) is a locked decision.

- Input: readiness.yaml `grants[0]` (N1), operation `capture-website.ts --case rewrite`, bound 1, used 1 of 1.
- Attempted operation: a second rewrite capture to get a recording where the review removes the plant.
- Identity: the rewrite-copy-review implementer seat on the operator's Claude Code login.
- Error: no run left under the bound. The fix also needs a locked-decision change.
- Owner: operator.
- Evidence: commit edc5a17e31 `.claude/hooks/tests/fixtures/client-voice-spine/website/rewrite/` (plants.json, review log `artifacts/workspaces/website/logs/writing/write-review-copy/2026-11-14-hollow-brook-content-writing-review.md`). The evidence root `/var/tmp/akr-1000/6855/898b454c/run-HrIkgO/selected-page-rewrite-64fP8L` was removed by the capture on success.
- Operator action: choose one.
  - O1: change the plant rule so it picks a discretionary sentence found on no other page (for example, at least 8 words and absent from every writer page except the source), and grant one more `capture-website.ts --case rewrite` run (about USD 3.8). The G2 review capture stays at 0 of 1.
  - O2: keep this recording and change criterion 4 to accept a reviewer that keeps a short procedural line shared by several untouched pages.

## Pass 2 (2026-11-14, after operator O1)

- 28481c7df5: B2 fixed. Rewrite replay roots install `voc/research.md`. Tests on that head: c1, c2 and link 1 pass.
- a26f9c50ed: plant rule per O1. A qualifying sentence also has at least 8 words and appears on no writer page other than pelvic-floor. Preflight on the edc5a17e31 pages picked `You are seen in a private treatment room.`, VALID, record and check exit 0 (check-pre2-plant-handoff-1794690091023-1732055.log). Affected tests 217 pass, 3 fail (r4, r5, stage 5 meta, all waiting on recordings). cheap 0, criterion 2 grep 0.
- G1b failed before the review session: no sentence on the newly written pelvic-floor page met the rule.

## Blocker 2: the second rewrite capture found no plantable sentence

- Input: readiness.yaml `grants[0]`, operation `capture-website.ts --case rewrite`, bound 2, used 2 of 2.
- Attempted operation: a third rewrite capture.
- Identity: the rewrite-copy-review implementer seat on the operator's Claude Code login.
- Error: `no plantable sentence from service-pages/pelvic-floor.md for service-pages/sports-injury.md`. The stop_line says a failed run beyond the second is not repeated.
- Evidence root: `/var/tmp/akr-1000/6855/898b454c/run-GBdO74/selected-page-rewrite-vRlF5s` (failure copy `failure-rewrite-2026-11-14T21-12-23-832Z/rewrite`). It no longer exists, because `akrogon run-check` removed its run temp folder on exit, so the pelvic-floor page that failed the rule cannot be read.
- Cause: the rule depends on text the model writes in the same run, and it runs only after 5 paid sessions. The 8-word floor was my reading of "sales sentence". The operator's text said only "a sales sentence that appears on no other page". The floor may have removed the only candidates.
- Owner: operator.
- Operator action: choose one.
  - O3: grant one more rewrite run and let the plant rule fall back instead of failing. Keep the uniqueness and no-proper-noun conditions, drop the 8-word floor, and search every body section of pelvic-floor, not just three. Only if nothing qualifies, fail.
  - O4: plant a fixed sentence that the driver first appends to pelvic-floor and then to sports-injury after the writer sync. It always exists and is unique. Criterion 4's "untouched pelvic-floor byte-identical to post-sync" still holds if the append to pelvic-floor happens before the post-sync snapshot. This needs a design change, since the design says the sentence comes from pelvic-floor's own text.
  - Also set the capture's evidence root outside the `run-check` temp folder, or copy the failure folder into the leaf, so a failed run can be inspected.
