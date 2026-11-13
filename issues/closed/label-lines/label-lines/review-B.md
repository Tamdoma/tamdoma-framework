# Review B: label-lines

check.review, slot B, 2026-11-13. Base `b0af6392815c5a48566cdb238d8aacf0ceddc851`, reviewed head `f928b45f8ce3e6411a70f023f6557efcfddbff43`.

Verdict: **nits**

## Scope read

Brief, design, plan (D1 to D13, C1 to C8), implementation report, and the full source diff: `page-measure.mjs`, `page-measure.d.mts`, `satellite-site-capture.ts`, the rubric, `site-design.md`, the five test files, and the rendered-review builder and fixtures (sampled: nav-wrap header captures at all four widths, the label_lines values for all distinct-15/stub captures, the C7 test body).

## Criteria

| Criterion | Evidence | Result |
|---|---|---|
| C1 | `label-lines header measure > criterion 1, 5` (bar.html, nested `<span>`), red at base (`check-c1-5-red-base`), green at 4b15e22926 (`check-proof-c1-c6: 0`) | met |
| C2 | `criterion 2, 3` phone wrap/short at 360 and 390, same logs | met |
| C3 | `criterion 2, 3` and `criterion 3` (brand-mix, brand-logo, menu-inline, no-root), deliberate breaks V1b/V2/V3/V9 red | met |
| C4 | `criterion 4, 5` shapes.html, V5/V6b/V10 red | met |
| C5 | bar.html `broken_labels: 0`, CTA soft-hyphen 0, nested-broken 1, existing broken-label and package-desktop-nav cases green, V7 red | met |
| C6 | `stub capture adds state entries`, red at base (`check-c6-red`), green | met |
| C7 | nav-wrap recording: 1024 home `header` P1 `fail`, one `design` finding naming all four labels; stub and distinct-15 replay `pass` under the new rubric binding. Rerun by B on the committed head: `check review-b-c7: 0 .../implementation/check-review-b-c7-1794526232448-27924.log` (38 pass, 0 fail) | met |
| C8 | `design-instructions.test.ts` sentence test, red at base (`check-c8-red`), green (`check-proof-c8: 0`) | met |

Commits after 4b15e22926 touch only `fixtures/unit-outcome/rendered-review/**` (`git diff --name-only 4b15e22926..HEAD` outside that path is empty), so the C1 to C6 and C8 green runs still apply. The report's C7 run was on an uncommitted tree, so B reran it on the committed head (above).

Configured `checks`: `akrogon verify` green on f928b45f8c (report, Verify). B did not rerun it because no code changed.

## Proof commands and tests

- The report runs the planned commands. It runs the full page-measure file instead of the `-t "label-lines"` filter, which is a superset. Nothing since planning skips, filters or disables a planned test or the runner config.
- The frozen test hashes in `state.yaml` match the blobs at HEAD for all five test files.
- No test mocks the unit under test. page-measure tests drive real managed Chromium. C7 replays a real recorded session.

## Test-Change trailers (`b0af639281..HEAD`)

- a27dd38d13: page-measure.test.ts, satellite-site-capture.test.ts, package-desktop-nav.test.ts. Each existing `header_fit` `toEqual` shape gains `label_lines: []`, citing brief criteria 1 to 3 and 6 (a new field on every header capture). Accepted. design-instructions.test.ts and check-unit-outcome-proof.test.ts update the case set for the new committed nav-wrap case (criterion 7). Accepted.
- 6b2c34838b: nav-wrap builder, labels and case files. All of them are new files. Accepted.
- f383b9ffe1: 68 stub/distinct-15 header captures and mirrors, seeded-files, evidence `re_derived`, and README. Each cites criterion 7's re-derivation clause and precedent 3f6e2e05cd. Accepted. The only change is an added `label_lines: []`, which `check-u5-measure` measured on every distinct-15 site and width.
- f928b45f8c: nav-wrap recording. All new files. Accepted.
- e28627cca2, 300a8c2e63, 4b15e22926: change no test file. No trailer is needed.

## Docs

- No `AREA.md` is in the diff.
- The rubric (`rendered-satellite-review.md`) is the changed doc. Its `broken_labels` text now matches the code (a top-level item with a word split across lines or straddling the viewport edge). The `label_lines` P1 condition and the line-77 reword match D7.
- `rendered-satellite-variety.md:51` lists `header_fit` fields without `label_lines`. That is deliberate (plan D12: the phase compares PNGs), and it makes no wrong claim.
- No other documented behavior changed.

## Grant count audit

Grant readiness grants[0]: at most 4 recorder invocations, USD 15 cap. One launch is recorded (report, Launch 1, count 1 of 4). That matches the single `check-rec-nav-wrap-1-*.log` and the single `rec-nav-wrap-1` start/end pair for label-lines in `issues/timings.jsonl`. No paid activity is unexplained. The driver did not print a cost, and the report says so. No overrun.

## Fixes

None.

## Nits

- N1 `broken_labels` misses a mid-word split whose two parts sit in separate text nodes, for example `Wa<span>ter</span>` breaking at the span boundary. `labelLines` builds words per text node (`page-measure.mjs`, JS_LABEL_LINES `node.textContent.split`), so each part is its own word on one line. It is deferred because no package or renderer output with a word split across elements is shown, and criterion 5 names nested-span splits inside one text node, which the test covers. A built package whose nav label splits a word across inline elements and wraps at that boundary would promote it to a Fix.
- N2 The distinct-15 and stub re-derivation (f383b9ffe1) adds `label_lines` but does not re-measure `broken_labels`, whose computation 4b15e22926 also changed (nested text, centre-based line grouping). `check-u5-measure` records only `label_lines`. It is deferred because the recordings judge the committed capture bytes. The rubric's `broken_labels` change is wording only, and no replay or criterion reads a fresh measurement of those dists. A new-code measurement of any distinct-15 dist giving `broken_labels > 0` would promote it to a Fix. That would mean the committed captures no longer show what the current measure yields for a case labelled acceptable. Recorded as a lesson: `learnings/LESSONS.md` (2026-11-13 line) and `learnings/history/2026-11-13-rederived-capture-stale-fields.md`, left for the operator to commit.
- N3 The control set is limited to the chrome root (`JS_CHROME_ROOT`). On a page with both `.site-topbar` and a `.site-header` holding the CTA, the root is the topbar, so the header CTA goes unmeasured unless it is a list item. This matches the brief's wording and no package shipping both is shown, so it does not block. A real package with a topbar plus a header CTA would promote it.

## Operator actions

None.

## Process note

`akrogon phase label-lines merge --slot B --verdict nits` ran in the same batch as a blocked Write of this file (pretool hook error on CLAUDE_PROJECT_DIR). The verdict and findings above were already final, and this file was written right after through the shell with unchanged content.

# merge (solo), 2026-11-13

Attempt `a8ba7fbf-de2b-4dd6-be7f-97ea061a1edb`, solo. Prior reviewed head `f928b45f8c`, old base `b0af639281`, rebase target `origin/main` `0345a2e6e9` (57 commits ahead), resolved head `c93d89ec0f`.

## Rebase

- One conflict, in `.claude/workflow/scripts/check-unit-outcome-proof.test.ts` while replaying `a27dd38d13`. Both sides added a rendered-review case to the same two case-list expectations (main: `photo-carry`, leaf: `nav-wrap`). Resolved by keeping both: `['distinct-15', 'nav-wrap', 'photo-carry', 'stub']` and the same plus `zz-second`. The leaf's nav-wrap test was kept whole. No expectation was otherwise changed.
- Range-diff `b0af639281..f928b45f8c 0345a2e6e9..c93d89ec0f`: 7 commits. Only `a27dd38d13 -> 5172809fb0` differs, in the conflict hunk above. The other 6 are identical patches (`45cc3f6f1d`, `d65df229fb`, `98298f87f3`, `bc1a165021`, `898a5343e7`, `c93d89ec0f`).
- Retired-lesson removal: `none`.

## Red: C7 rubric pin after rebase

- Command: `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` on `c93d89ec0f`. Result: `check merge-c7-rebased: 1 .../implementation/check-merge-c7-rebased-1794533101173-3686604.log` (42 pass, 1 fail: "recording revisions pin the current rubric").
- Cause: main's photo-carry (`258bc65a48`) changed `rendered-satellite-review.md`. The rebased rubric is now main's rubric plus label-lines D7, which matches no recording's bound revision:
  - `stub` and `distinct-15` are bound to `re_derived.revision` `300a8c2e63`, the pre-rebase leaf rubric without photo-carry text.
  - `nav-wrap` is bound to `source_revision` `f383b9ffe1`, which was live-recorded on the rubric without photo-carry text.
  - `photo-carry` is bound to `source_revision` `f252d0ab9a`, which has the rubric without D7 and is not on any remote branch.
- Base: the same test on `origin/main` `0345a2e6e9` is already red (`check merge-main-pin: 1 .../implementation/check-merge-main-pin-1794533166358-3689029.log`, "distinct-15 recording bound at 3f6e2e05cdbd does not contain the current rubric"). That part of the red is on the base. Filed through seed-issue lifecycle filing: https://github.com/Tamdoma/tamdoma-framework/issues/622
- C7 is a leaf done-criterion, so a base red does not cover it. It must pass on the leaf head.
- Why this is not a B merge repair: the plan's D13 assigned only a SHA refresh to the merge seat. Here the rubric bytes changed under every recording. Re-binding needs a D10-style argument per recording that the other side's rubric lines cannot change its judgment:
  - photo-carry's carry and photo-finding text, against `stub`, `distinct-15` and `nav-wrap`;
  - label-lines D7, against `photo-carry`, whose header captures carry no `label_lines` and would need measuring with the new code on its dists;
  - or a re-record of `nav-wrap` within grant 1 (count 1 of 4).
  That is a judgment and plan-level choice (re-derive or re-record, per recording), not mechanical output.
- `akrogon verify --attempt` was not run, because the head already fails a done-criterion proof.

Handed to A via `check.fix`: make "recording revisions pin the current rubric" green on the rebased head for all four rendered-review recordings, by re-deriving or re-recording each under the combined rubric with the judgment argument recorded.

# Re-check after check.fix, 2026-11-13

Prior reviewed base `b0af639281`, prior reviewed head `f928b45f8c`. Handed-off base `d7927a6b0f`, handed-off head `9111b58163`. Verdict: **nits**

## Range-diff `b0af639281..f928b45f8c d7927a6b0f..9111b58163`

- Commits 2 to 7 are identical patches (`=`).
- Commit 1 (`a27dd38d13 -> f86cab0be2`) differs only by the merge seat's conflict resolution. Its `check-unit-outcome-proof.test.ts` blob (`a4229dd747`) is the same as B's resolved `5172809fb0`.
- Repair commits: `27a6055ff0` (re-bind all four recordings to the combined rubric) and `9111b58163` (D13 SHA refresh to `97d9a9ebb5`). Main's commits are not reviewed as repair.

## Repair checked

- `97d9a9ebb5:rendered-satellite-review.md` equals HEAD's blob. All four `re_derived.revision` values are `97d9a9ebb5`.
- photo-carry text against stub, distinct-15 and nav-wrap: these cases have 0 `photos.json` files and 0 carry files. Every recorded `site-review.json` has an empty `photos` array and 0 `photo` findings (stub 1 review, distinct-15 15, nav-wrap 1). The re-derivation premise holds.
- label-lines D7 against photo-carry: `check-fix-pc-measure` shows all 8 header captures `label_lines []`. site-1 has no changed existing field. site-2's `form` at 1024 (none to collapsed) and `links` at 1440 (3 to 2) differ, but main's measure code gives the same differences (`check-fix-pc-measure-main`), so this drift predates label-lines. Those fields were left as recorded. The D7 condition cannot fire.
- Trailers: `27a6055ff0` has 25 `Test-Change` lines and `9111b58163` has 8, one per changed path. Each cites the merge red in review-B and plan D10/D13.
- Red-merge ending evidence in the report: the recorded command and failing output, the rejected base `0345a2e6e9` and head `c93d89ec0f`, the same narrow command rerun green on the repaired head, and the refresh base and head. No proof-command correction was made.

## Verification

- B reran C7 on `9111b58163`: `check recheck-b-c7: 0 .../implementation/check-recheck-b-c7-1794534823490-374920.log` (43 pass, 0 fail).
- The report's runs on the same head: C1–C6 `check-fix2-c1-c6` 64 pass, C8 `check-fix2-c8` 20 pass, photo-carry consumer `check-fix2-photo-carry` 28 pass, and `akrogon verify` green on `9111b581634e`. The repair touches only recording metadata and fixtures, so B did not rerun those.

## Findings

- No new Fix. The repair introduces no defect.
- N1 to N3 stand.
- N4 photo-carry peer site-2 header captures differ from the current measure (`form`, `links`) on main's code as well. This is pre-existing and outside label-lines, and site-2 is the peer, not the reviewed site. A rubric judgment that reads site-2's header fields would promote it, under the photo-carry case owner.
