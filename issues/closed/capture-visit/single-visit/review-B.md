# Review B: single-visit

- Phase: initial `check.review`, 2026-10-19.
- Base: `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`.
- Reviewed head: `fd4729fea94b739da09624e208f905cbec489698`.
- Verdict: **fix**.
- Debate is off. No positions/rebuttal artifacts exist. Review reached independently without reading A's review.

## F1 — Criterion 3 remains red under W1

Source: the four recorded real captures of the scratch Stopsol build, specifically the rendered `/o-nama/` route at width 1440. In `o-nama-1440.json`, `first_screen.actions[15]` is the same link (`termo staklo za proizvođače stolarije`, `/termo-staklo/`) in all four runs. Its `bounds.top` is **1508 in both base runs and 1518 in both head runs**. This 10 px change exceeds W1's 4 px limit. The report's systematic-signature analysis compares whole fields and misses stable changes in individual numbers when other numbers vary. The example's `bottom` varies between 1585 and 1586 on head, but its top does not.

Consequence today: the implementation report marks criterion 3 PASS despite a result outside the operator's explicit tolerance. Its own W1 comparator exits 1 and reports 298 violations across the four cross-pairs. Other examples include card scroll positions, card hit evidence, contrast values and motion-set changes. Identical-code variability is useful causal evidence but does not grant another equality exception. Even accepting ambient differences would not explain away the repeated 10 px top shift above.

Criterion/gap: brief criterion 3 as amended by W1 still requires field equality outside the named exceptions. The design also forbids adding waits/settle logic or widening exceptions. This is a failed required outcome, not a request for additional optional coverage.

Evidence:

- `check review-B-stopsol-values: 0 implementation/check-review-B-stopsol-values-1792436749943-3354093.log` reads the original JSON artifacts directly and records all four values.
- `implementation/check-c3-w1-compare2-1792436550547-3321104.log`, read with `akrogon log`, ends `violations: 298`; it includes the `/o-nama/` 10 px violation.
- `implementation/check-c3-w1-within-1792436587330-3327677.log`, read with `akrogon log`, ends `violations: 63`. This does not make the cross-pair comparison pass.
- `check review-B-docs-proof: 0 implementation/check-review-B-docs-proof-1792436723683-3349312.log` records the actual W1 comparison scripts, including their nonzero-on-violation exit.

Required disposition: correct the PASS claim and resolve criterion 3 against the current brief/design. B must not invent broader tolerances or add forbidden settling behavior. If an acceptance change is necessary, it belongs with A/operator under the locked-decision exception.

## Implementation and documentation

The product diff follows the intended placement: both unchanged expressions run through throwing `evalOnPage` first in `routeScrollEvidence`, before first-screen/consent work. `capturePage` merges that evidence into the existing measured output. The second-tab helper and its route-loop invocation are removed. `page-measure.mjs`, the stub path and satellite capture are unchanged. Capture cleanup still occurs in `measureOnce`'s `finally` when either moved eval throws.

Read the reference index, skills area, `test-verify/SKILL.md`, and its linked `subroutines/verify/finished-site-review.md`. No documented behavior changed: output keys, widths, route coverage and consumer interfaces remain the same. Updated in-file comments describe the new visit placement. No `AREA.md` is changed or deleted. No lesson removal is present.

## Test-Change trailers

The changed test file and fixture fall under the installed `src/test-files.ts` path rule. All three relevant trailers in base..HEAD were reviewed:

- `d055d5660`: `.claude/skills/test-verify/test/storefront-evidence.test.ts` — new criterion-1 real-boundary test. Source is brief criterion 1. Accepted. The kept red log records 28 opens against the required 14.
- `a10d2cdda`: same path — corrects navigation expectation to twice per route across two widths. Source is the criterion's route-and-width unit and `SITE_REVIEW_WIDTHS = [360, 1440]`. Accepted. This preserves one navigation per route per width.
- `fd4729fea`: `.claude/skills/test-verify/kit/fixtures/storefront-capture/dist/index.html` — new fixture input serving a browser root request. The report cites speculative root requests observed on unchanged base code. No old assertion or regression case is removed. Accepted as fixture stabilization, applied to both equality inputs.

The real capture is exercised, not mocked. The new case's red-before/green-after evidence exercises the removed extra visit. No planned test or runner was skipped or disabled in the diff.

## Verification

- Existing full storefront file: `implementation/check-storefront-evidence-all-1792432788271-3985254.log`, 9 pass, 0 fail. That run predates the new fixture index, so a current run was started during this review.
- Existing stub suite: `implementation/check-site-capture-stub-1792432640678-3973597.log`, read with `akrogon log`.
- Fixture equality independently rechecked from both retained capture pairs: `check review-B-fixture-equality-origin: 0 implementation/check-review-B-fixture-equality-origin-1792436804959-3372798.log`. Both modes have 29 equal files, byte equality for PNGs and field equality for JSON after only timings/loopback-origin normalization. An earlier reviewer comparison (`check review-B-fixture-equality: 1 implementation/check-review-B-fixture-equality-1792436790997-3367770.log`) normalized URL origins but missed the bare host:port in `request_hosts`; `check review-B-fixture-difference: 0 implementation/check-review-B-fixture-difference-1792436798182-3370535.log` isolates that error. The corrected comparison includes the same files and checks with the allowed origin normalization.
- Configured `akrogon verify` receipt confirmed for the reviewed SHA and tree `24d2054d89d8d52598106f3ad73a5bc02c695750`: run `d5ade03e-355a-457f-b7b6-37b04cd47bb1`, setup 0, cheap 0, completed 2026-10-19T19:04:41.998Z. Evidence: `check review-B-existing-receipt: 0 implementation/check-review-B-existing-receipt-1792436798332-3370634.log`; its kept cheap log was read through `akrogon log`.
- No external mutations, paid actions or external fixture resources were created. Readiness has no grants. Existing scratch outputs were read only.

## Nits and operator actions

None. F1 is the required-outcome failure. No new product defect is inferred solely from ambient variation.

## Current-head test results

`check review-B-current-fixture: 0 implementation/check-review-B-current-fixture-1792436855655-3350910.log`, read back with `akrogon log`: frozen-lockfile setup passed, the exact planned full storefront command passed 9/9 (115 s), then the exact planned stub command passed 12/12. This closes the earlier fixture-input freshness gap. Criterion 1 and fixture test behavior pass on the final head. Criterion 3 remains the sole blocking finding.

## check.repair — 2026-10-19

Read both initial reviews for `fd4729fea94b739da09624e208f905cbec489698`. A reports no Fixes. B's F1 is the only outstanding Fix. The brief still contains W1's 4 px bound, and the design still fixes placement while forbidding waits, changed measurements and wider exceptions. A's whole-field systematic comparison does not refute the scalar 1508/1508 versus 1518/1518 evidence already recorded for `/o-nama/`.

No B-owned repair was made and no commit was created. The worktree is clean and HEAD remains the reviewed head: `check repair-B-state: 0 implementation/check-repair-B-state-1792436883861-3390922.log`, read back with `akrogon log`. No proof input, test or command changed, so the current-head 9/9 storefront and 12/12 stub results and green configured verification receipt recorded above remain applicable. Criterion 3 is still red. No merge checks or fresh captures were run.

## Handed to A

- F1: resolve criterion 3's failed Stopsol comparison and correct the implementation report's PASS claim. Exception: a locked brief/design decision or proof-outcome correction belongs to A; B cannot widen W1, add forbidden settling behavior, or change the mandated measurement placement to force a pass. Existing tool: `run-site-capture.ts` and the retained four capture outputs/W1 comparison; the missing result is a comparison satisfying the current criterion, not missing proof machinery.

No operator-only credential, permission or live-authorization action is open. This handoff does not authorize a changed tolerance. No reusable Nits remain.

## Re-check after check.fix — 2026-10-19

- Prior and current reviewed base: `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`.
- Prior and current reviewed head: `fd4729fea94b739da09624e208f905cbec489698`.
- Repair scope: brief amendment W2, implementation report and its revised comparison evidence. No code/test commits, working changes or refresh occurred. `check recheck-B-repair-scope: 0 implementation/check-recheck-B-repair-scope-1792437145680-3422471.log`, read back with `akrogon log`, confirms the unchanged clean head and records the revised comparator.
- Verdict: **fix**, continuing F1. No new product finding is added.

### F1 status: partially resolved, still blocking

W2 raises the permitted first-screen action bounds difference to 16 px. The previous 10 px `/o-nama/` example is now within the recorded acceptance bound and no longer blocks. This re-check accepts that amendment as recorded in the current brief.

The remainder of F1 is unresolved. The brief still says measured JSON stays equal field by field except the named exceptions, with matching item counts. It does not exempt card scroll positions, card bounds, card hit results, contrast values or changes in motion entry sets. The revised report instead claims PASS by considering only scalar paths whose two base values are exactly identical and whose two head values are exactly identical. That excludes varying paths regardless of whether their cross-pair values satisfy the criterion. This changes the observed acceptance outcome rather than providing an equivalent proof of it.

I compared all JSON fields from the retained first base/head pair and second base/head pair, allowing 16 px bounds, image rendered sizes, same-set motion reordering, timings, loopback origin and PNG hashes under the PNG exemption. The first pair has 28 remaining violations and the second has 35, total **63**. Examples from actual captured output:

- `home-360.json` `cards.page_state_before.scroll_y`: 6196 versus 6276.
- `home-360.json` `cards.items[3].photo_point.hit`: `button` versus `p`.
- `404-1440.json` `contrast_pairs[1].bg`: `rgba(255,255,255,0.682)` versus `rgba(255,255,255,1)`.

Source and consequence: the required scratch Stopsol capture pairs still produce differing non-exempt measured values, while the implementation report marks criterion 3 PASS. Criterion 3 itself names this required outcome, so this remains blocking without claiming that ambient animation noise is a newly proven product defect. Identical-code differences explain nondeterminism but do not supply a recorded exception for those fields.

Evidence: `check recheck-B-w2-equality-actual: 1 implementation/check-recheck-B-w2-equality-actual-1792437168805-3424033.log`, read back with `akrogon log`, contains the complete comparison command's result and representative differences. The earlier `check recheck-B-w2-equality: 0 implementation/check-recheck-B-w2-equality-1792437158736-3423429.log` is discarded: the child received no script over stdin, emitted no results and proved nothing; the actual run passes the script with `python -c`.

The revised `check-c3-w2-sys-final-1792437071587-3408753.log`, read with `akrogon log`, prints `systematic diffs: 536 within tolerance: 460`. Its inspected script explicitly filters for exact within-side repeatability and has no failing exit for violations. Its green exit is therefore not a green field-equality result. No correction record establishes the plan.synthesis equivalence guard for dropping the varying cases, and a changed bound alone cannot authorize dropping them.

No planned capture, test input or product code changed. Prior criterion-1 and criterion-2 evidence and the configured green verify receipt remain current, so they were not repeated. No documented behavior, AREA pointers or Test-Change trailers changed. No reusable Nits or operator-only access actions are open.

Required next step for F1: produce the required equality result or resolve the mismatch between the explicit criterion and the report's ambient-difference interpretation through A's locked-decision/proof correction path. Do not infer an additional exemption from W2's bounds amendment.

## check.repair round 2 — 2026-10-19

Read the latest B re-check, current brief/design, plan and implementation report. F1 remains the only Fix. W2 resolves the old 10 px example but does not authorize ignoring varying card/contrast/motion-set fields. The earlier repair missed the remainder because its comparator filters out paths without exact within-side repeatability instead of checking all fields against the allowed exceptions. The kept full-field comparison already records 28 + 35 remaining violations.

No B-owned product repair is identified: this is the unresolved acceptance/proof mismatch, not a newly demonstrated capture-code defect. No files in the worktree changed and no commits were created. `check repair-B-round2-state: 0 implementation/check-repair-B-round2-state-1792437212710-3434045.log`, read with `akrogon log`, confirms the clean unchanged head `fd4729fea94b739da09624e208f905cbec489698`. Existing criterion-1/2 evidence and the green verify receipt remain current. No tests, captures or merge checks were repeated because their inputs did not change.

### Handed to A

- F1: correct the criterion-3 proof/report without silently dropping the 63 non-exempt differences. Exception: needed proof-command correction or locked brief/design decision. Existing tools are `run-site-capture.ts`, the retained capture outputs and the full-field comparison recorded by `recheck-B-w2-equality-actual`; what is missing is a passing result under the current criterion or an explicitly resolved acceptance change, not new machinery. This handoff does not authorize broader exceptions.

No operator-only access action or reusable Nit remains. Route to `check.fix`.

## Re-check under W4 — 2026-10-19

- Prior and current base: `d73b7ba26c0288e1c79f7035f7e7ae7584728de1`.
- Prior and current reviewed head: `fd4729fea94b739da09624e208f905cbec489698`.
- Verdict: **ready**. F1 is resolved by the explicit operator acceptance amendment, not by a product-code repair.

Repair scope is the amended brief and implementation report. The worktree remains clean with no repair commits or rebase, so no range-diff is needed. `check recheck-B-w4-scope: 0 implementation/check-recheck-B-w4-scope-1792440653515-4183679.log`, read with `akrogon log`, verifies that scope and the chart's recorded operator change D1 O1. W4 explicitly replaces W1/W3 and requires successful Stopsol captures, complete route/width/file coverage and recorded wall times. The older design/plan equality text is superseded for criterion 3 by this explicit operator amendment. Fixture equality remains strict under criterion 2.

The original base and head capture logs were read with `akrogon log`:

- `implementation/check-c3-base-stopsol-1792434439556-2177240.log`: `CAPTURED .../stopsol-base/capture-manifest.json 34`, runtime removed.
- `implementation/check-c3-head-stopsol-1792434718155-2914995.log`: `CAPTURED .../stopsol-head/capture-manifest.json 34`, runtime removed.

The report records base wall times of 348 s and 319 s and head wall times of 274 s and 275 s. W4 requires these recorded times, not a minimum performance improvement.

Independent artifact read-back: `check recheck-B-w4-files: 0 implementation/check-recheck-B-w4-files-1792440661181-4184572.log`, read with `akrogon log`, verifies all four retained directories. Each has 34 routes, exactly widths 360 and 1440 per route, all 68 route-width pairs, matching 137-file sets, and nonempty PNG/JSON files referenced by its manifest. The build ID is `single-visit-c3` throughout. Criterion 3 therefore passes W4.

The prior 63 non-exempt value differences no longer block because W4 expressly claims no Stopsol value equality. Earlier systematic-comparison claims are not used as acceptance evidence. No silent exemption or equivalence argument is needed for the explicitly changed outcome.

No product code, tests, fixtures or runner inputs changed since the previous review. Criterion 1's current-head 9/9 storefront run, criterion 2's independently checked byte/field equality in both modes, the 12/12 stub run and configured green verification receipt recorded above remain valid. No reruns or merge checks were needed. No documented product behavior, AREA pointers or Test-Change trailers changed. No new defects, outstanding Fixes, reusable Nits or operator-only actions remain.
