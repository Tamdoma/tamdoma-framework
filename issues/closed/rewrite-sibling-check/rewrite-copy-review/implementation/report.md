# Implementation report: rewrite-copy-review

## Grant count lines

Grant: readiness.yaml `grants[0]` (operator 2026-11-12, N1 consumer detail 2026-11-14). Prior use from plan.md: 0 of 1 for each operation.

- G1 capture-website.ts --case rewrite: bound 1 invocation, used 1 of 1 (launch on f9c0d124ec, 2026-11-14T11:04:18Z), unit invocation reaching a paid session. Outcome: exit 0, 7 sessions (prep, write-1, extract-1, rewrite-prep, rewrite-1, review, extract-rewrite-1), USD 3.82 total (review 0.76), case_wall_ms 725768 (12m06s). Absence check: case dir and evidence root absent, trust entries 0; `grep -c 'selected-page-rewrite-64fP8L' ~/.claude.json` printed 0. Log: implementation/check-capture-rewrite-1794655000060-180965.log. Recording committed as edc5a17e31.
- G1b capture-website.ts --case rewrite (operator O1 widened the bound to 2): bound 2 invocations, used 2 of 2 (launch on a26f9c50ed, 2026-11-14T21:02:34Z), unit invocation reaching a paid session. Outcome: exit 1 after 5 paid sessions, `no plantable sentence`, cost unknown (not printed on failure); trust entries 0. See Blocker 2.
- G1c capture-website.ts --case rewrite (operator O3 widened the bound to 3): bound 3, used 3 of 3 (launch on 9a04e76f30, 2026-11-15T01:03:56Z, TMPDIR=/var/tmp/rewrite-copy-review-evidence), unit invocation reaching a paid session. Outcome: exit 0, 7 sessions, USD 3.97 (review 0.96), case_wall_ms 735694 (12m16s). Absence: case dir and evidence root absent, trust entries 0, `grep -c rewrite-copy-review-evidence ~/.claude.json` printed 0. Log: implementation/check-capture-rewrite-3-1794705381886-3076503.log. Recording committed as 5f0b72a2b5.
- G2 capture-review.ts --case record --lanes website: bound 1, used 1 of 1 (launch on 5f0b72a2b5, 2026-11-15T01:24:23Z, TMPDIR=/var/tmp/rewrite-copy-review-evidence). Outcome: exit 0, write-review-copy opus55-medium plus test-verify, plants 7/7, edits 6/6, approved 1/1, check exit 0, review cost USD 0.98, wall 172 s. Absence: trust entries 0, `grep -c rewrite-copy-review-evidence ~/.claude.json` printed 0; evidence root gone, Claude Code temp folders from the TMPDIR override removed. Log: implementation/check-capture-review-website-1794706122723-3134087.log. Committed as 637e81e790.

## Commits

- e9d3192e4e U1, adb937241a U2, d72f87fc5e U3 (wave 1, cherry-picked from worker worktrees).
- f9c0d124ec: review folded into parallel.md step 2 (keeps `apply-change.md:31` "steps 3-5" true); capture DONE check reads the review child's return.
- edc5a17e31: real rewrite recording from G1, Test-Change trailers per changed fixture path.

## Proofs before the paid run (on f9c0d124ec)

- Affected tests: 208 pass, 12 fail, all recording cases (check-pre-affected-1794654148756-115720.log).
- Preflight script (plant, snapshot, validate-handoff, check-review-edit record/check --units) on the old recording: plant `Every visit is the full hour with a licensed physical therapist.` from pelvic-floor what-to-expect, only sports-injury.md changed; validate-handoff VALID; record and check exit 0 (check-pre-plant-handoff-1794654202661-146653.log).
- Criterion 2 grep: exit 0 (check-c2-grep-1794654210310-151143.log).
- cheap: exit 0, 23 s (check-cheap-1794654237351-153380.log).

## Blocker 1 (resolved by operator O1, then O3): criterion 4 red on the one granted rewrite recording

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

## Blocker 2 (resolved by operator O3): the second rewrite capture found no plantable sentence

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

## Pass 3 (2026-11-15, after operator O3)

Spend across the leaf: G1 USD 3.82, G1b unknown (5 sessions, about 2.7 by the G1 per-session costs), G1c USD 3.97, G2 review USD 0.98 plus test-verify (cost printed only for the review). About USD 11.5, inside the N1 USD 15 cap.

Commits on the leaf branch after the refresh (pre-refresh SHA in brackets):

- 3103d88536 [364679cd3d] criterion tests. 1e10f96214 [e9d3192e4e] U1. b9f99bca38 [adb937241a] U2. 70809c3908 [d72f87fc5e] U3.
- fa75880504 [f9c0d124ec] review folded into parallel.md step 2; capture DONE check reads the child return.
- e11700a88b [edc5a17e31] G1 recording (later replaced by G1c).
- 564007e713 [28481c7df5] replay roots install voc/research.md (B2).
- 4ea6171ba7 [a26f9c50ed] O1 plant rule.
- 771b13cc6c [ace9d0fabc] O3 criterion 4 test change. 68c8a952dd [9a04e76f30] O3 plant rule fallback.
- 4f23bc1f49 [5f0b72a2b5] G1c rewrite recording. 3ca532b5b9 [637e81e790] G2 review/website recording.

Refresh: prior base 5ea2048d4a, prior head 637e81e790; new base 8f7d680b12, new head 3ca532b5b9. Main changed six `dev-build-astro` kit and library files (emdash). No recorded session read any of them (grep over the rewrite transcripts and handoffs: 0 each), so both recordings stand.

### Done-criteria on 3ca532b5b9

Proofs: `bun test ./.claude/hooks/tests/batch-lane-rewrite.test.ts ./.claude/hooks/tests/website-rewrite.test.ts ./.claude/hooks/tests/output-dir-identity.test.ts ./.claude/hooks/tests/client-voice-spine.test.ts ./.claude/hooks/tests/check-review-edit-selection.test.ts ./.claude/hooks/tests/capture-ecommerce.test.ts`: 235 pass, 0 fail (check-final-affected-1794706225287-3151478.log). `akrogon verify`: "verify leaf 3ca532b5b9...: green", 21 s.

1. batch-lane-rewrite tests 4 and 5 (product-title siblings exit 0, item deep-equals create, size unchanged with more siblings), website-rewrite c1 and c4, client-voice-spine stage-3 link 1: pass.
2. `sh -c "! grep -rnE 'sibling_heroes|siblingHeroes|SIBLING_HERO_MISSING|## Rewritten units' .claude/skills .claude/workflow .claude/workspaces"`: exit 0 (check-c2-grep-1794706225651-3155058.log).
3. website-rewrite r1 (review after writer sync, before extraction rewrite), r2 (route website, unit_ids = sports-injury, summit, no manifest_path, validate-handoff VALID), r3 (recorded `check-review-edit check website ... --units` reruns to exit 0): pass.
4. r4, r5, r6: pass. The plant was `These can be hard things to talk about.` (pelvic-floor service-intro, a line on no other page). The review removed it. The shared-line allowance from O3 was not needed. The removing row:

   > | service-pages/sports-injury.md | sense | Every visit is one-on-one with a licensed physical therapist for the full hour. No aides run your exercises and no one is double-booked. You see the same therapist from evaluation to discharge. These can be hard things to talk about. | The therapist who evaluates you is the one who discharges you. No aide takes over your exercises, and your therapist is never double-booked. | .spec/shared/business/business/info.md:22-23 | "These can be hard things to talk about" is a stray pelvic-floor line that makes no sense here. The first sentence repeats the hero on this page. The rest repeated the what-to-expect passage on pelvic-floor.md and post-surgical-rehab.md nearly word for word, which stay as they are. Same facts, new wording. |

5. c2: the recorded create after the writer sync printed nothing, and a real create on the final pages emits exactly the selected units changed since `hashes-post-sync.json`: pass.
6. client-voice-spine stage 5 website lane (plants 7/7 in the capture line: "opus55-medium | website | tier pass | plants 7/7 | edits 6/6 | approved 1/1 | acceptable true | check exit 0") and the meta test for `--lanes website`: pass. The other website reviews (local S6, ecommerce good, omit-fact, contradict-fact, equivalent-fact) were not re-recorded and replay green in the same run.
7. Lane sentences (`.claude/skills/write-review-copy/subroutines/lanes/website.md:19-20`):

   > 4. On this lane this rule takes precedence over SKILL.md Step 4's repeat rule. Across pages, these are not repeat defects: a sentence stating that page's own `state: known` purchase fact, the hero CTA line (its wording may still change) and the spec's internal link. Approved spans and a legal page's legal source text are never removed as repeats. Repeats within one page, and every other repeat, stay under SKILL.md Step 4.
   > 5. An `## Edits` row that removes a cross-page repeat names, in its reason, the page where the passage stays.

   parallel.md sync-status sentence:

   > After the review, writer `complete` is the status text from the pre-review sync, and the writer outcome record is stale for pages the review edited, as after a full-run review.

### Condition reds (plan U6), temporary fixture edits restored by `git checkout`, on 637e81e790

Log: check-u6-condition-reds-1794706183852-3149612.log. Worktree clean after (0 changed paths).

- r6, one byte appended to pelvic-floor.md: 1 fail, "error: .spec/workspaces/website/deliverables/writing/pages/hollow-brook/service-pages/pelvic-floor.md".
- r4, planted sentence added to sports-injury.json: 1 fail, "error: sports-injury page JSON".
- r5, kept-page name replaced in the removing row: 1 fail, "error: the reason names pelvic-floor".
- r2, `manifest_path` added to the review handoff inputs: 1 fail.
- c2, one byte appended to unselected post-surgical-rehab.md: 1 fail, "error: post-surgical-rehab changed but was not selected".
- r1, `check-review-edit check` swapped with `batch-lane rewrite extract` in scripts.json: 1 fail (toBeLessThan).

### Other results

- U2 F1: `.claude/skills/write-content/subroutines/targeted/apply-change.md:31` cites "Selected-page rewrite procedure, steps 3-5". The review went into step 2 (as design.md says) so steps 3-5 keep their meaning and that file stays untouched (plan.md Implementation notes).
- `unit_ids` description reach: the review child transcripts mention `unit_ids` (rewrite 06-review: 4 lines, review/website 01-review: 3 lines) from the handoff and lane text, but neither contains the frontmatter description text. Frontmatter input descriptions do not reach the reviewer.
- Test-file trailers: every commit changing an old fixture or test path carries one `Test-Change:` line per changed path.
- Pre-existing, not from this leaf: biome warning for the unused `seedHookState`.

### Wall times

- Capture G1 12m06s, G1b about 8 min to failure, G1c 12m16s, G2 about 4 min (review 172 s).
- Affected tests about 30 s each run. cheap 23 s. `akrogon verify` 21 s.

### Known limitations

- Criterion 4's test now accepts a kept planted line that two or more untouched pages share (operator O3). This recording did not need that allowance.
- The rewrite captures ran with `TMPDIR=/var/tmp/rewrite-copy-review-evidence` so failure evidence would survive run-check's temp cleanup. The folder was removed after the runs.

Handoff head: a6069248b0, two trailer-only empty commits on top of 3ca532b5b9 (same tree; `akrogon verify` reused receipt 2faf6833 for tree 4668a499a1). Base 8f7d680b12.
