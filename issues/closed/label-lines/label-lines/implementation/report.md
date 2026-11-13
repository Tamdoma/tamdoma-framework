# Implementation report: label-lines

Slot A, implement, 2026-11-13. Base `b0af639281` (refresh at start: no move, head a27dd38d13 already on origin/main).

## Grant count lines

- Launch 1. Grant: readiness grants[0] (operator 2026-11-12, N1). Bound: at most 4 recorder invocations by leaf seats, at most 2 sessions each, USD 15 cap. Count before: 0 (plan.synthesis made no launch; no earlier artifacts record any). Unit: recorder invocation. Command: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/nav-wrap/case` on head f383b9ffe1. Outcome: exit 0, PASS; session 938ca9e7-8ae7-4464-ae46-dc6b78cd383d (dispatch sonnet-5-5 low plus worker opus-5-5 medium, 2 sessions); source_revision f383b9ffe1; wall 82s (23:11:38Z to 23:13:00Z); cost not printed by the driver; `check rec-nav-wrap-1: 0 implementation/check-rec-nav-wrap-1-1794525180799-3456707.log`. Count after: 1 of 4.

## Commits (on base b0af639281)

| Commit | Unit | Content |
|---|---|---|
| a27dd38d13 | plan | criterion tests C1–C8 (planning) |
| e28627cca2 | U2 | `satellite-site-capture.ts` stubs carry `label_lines: []` (D6) |
| 300a8c2e63 | U3 | rubric `rendered-satellite-review.md` (D7) and `site-design.md` sentence (D8) |
| 4b15e22926 | U1 | `page-measure.mjs` `JS_HEADER_LISTS`/`JS_LABEL_LINES`, `label_lines` in both header shapes, nested-text `broken_labels`; `page-measure.d.mts` field (D1–D6) |
| 6b2c34838b | U4 | `build-review-cases.ts --case nav-wrap`, `case-nav-labels.ts` `NAV_WRAP_LABELS`/`NAV_WRAP_CTA`, generated `nav-wrap/case/` (D9) |
| f383b9ffe1 | U5 | stub and distinct-15 re-derived in place: 68 header JSONs gain `label_lines: []` in case and mirror, seeded-files hashes, `re_derived` bound to 300a8c2e63, README notes (D10) |
| f928b45f8c | U6 (A) | `nav-wrap/recording/` from the real recorder run, plus README (D11) |

Workers: U1, U2, U3 in wave 1; U4, U5 in wave 2; each in its own detached worktree under `/home/ivan/.akrogon/worktrees/framework/label-lines-u<N>`, cherry-picked serially, worktrees removed. Briefs: `implementation/brief-1.md` … `brief-5.md`. No mismatch returns. The U2 brief warned about a `measurementIdentity` test; none exists by that name, and nothing went red.

## Changed files and reasons

- `.claude/skills/_shared/libraries/page-measure.mjs`: D1–D5. The shared list discovery and label walk feed both header evals. `label_lines` is added to both shapes, including the phone null-root return. `broken_labels` reads nested text through the walk with an unchanged scope.
- `.claude/skills/_shared/libraries/page-measure.d.mts`: D6 field on `HeaderFitMeasure` and `PhoneHeaderMeasure`.
- `.claude/skills/_shared/libraries/satellite-site-capture.ts`: D6 stub constants.
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md`: D7. `broken_labels` code meaning, the `label_lines` field, the P1 fail condition (inline-bar or CTA label in `label_lines` broken in the PNG gives a `design` finding naming each label; a rail between-word wrap passes), and the line-77 reword naming only that condition as PNG-judged.
- `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`: D8 sentence "Inline bar labels and the header CTA stay on one line at 1024 and wider."
- `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/build-review-cases.ts`, `case-nav-labels.ts`, `nav-wrap/case/**`: D9 case. The builder's pre-launch gate passed: 1024 lists all four labels (3/3/2/3 lines), and 1440, 360 and 390 give `[]`. Every other judge measured field is in its pass state.
- `.../rendered-review/stub/**`, `.../distinct-15/**`: D10 re-derivation. Distinct-15 measured `[]` on all 60 header captures (15 sites × 4 widths) with the landed code, so no re-record was needed.
- `.../rendered-review/nav-wrap/recording/**`: C7 recording.

Docs: the rubric and site-design unit are the affected agent docs. No AREA index or human doc names `header_fit` fields. `rendered-satellite-variety.md` is unchanged (plan D12).

## Criterion proofs

| Criterion | Test | Command | Commit | Result |
|---|---|---|---|---|
| C1, C2, C3, C4, C5, C6 | page-measure.test.ts `label-lines header measure` (5 tests) plus updated shapes; package-desktop-nav.test.ts; satellite-site-capture.test.ts `stub capture adds state entries` | `bun test --isolate --timeout=240000 ./.claude/skills/_shared/libraries/page-measure.test.ts ./.claude/skills/dev-render-satellite/test/package-desktop-nav.test.ts ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts` | 4b15e22926 | 64 pass, 0 fail. `check proof-c1-c6: 0 implementation/check-proof-c1-c6-1794525068278-3162864.log`. Wall 216s with C8. |
| C8 | design-instructions.test.ts one-line sentence test | `bun test ./.claude/skills/design-satellite-homepage/test/design-instructions.test.ts` | 4b15e22926 | 20 pass, 0 fail. `check proof-c8: 0 implementation/check-proof-c8-1794525071676-3421395.log` |
| C7 | check-unit-outcome-proof.test.ts: case set with nav-wrap, nav-wrap 1024 design-finding test, replay and rubric pin for all three recordings, stub byte-identity | `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` | f928b45f8c tree (run on the identical uncommitted tree just before the commit) | 38 pass, 0 fail. `check proof-c7: 0 implementation/check-proof-c7-1794525209674-3565937.log`. Wall 7s. |

Later commits (6b2c34838b, f383b9ffe1, f928b45f8c) touch only rendered-review fixtures and the builder, which are not inputs of the C1–C6 or C8 tests. Their earlier green stands.

C7 recorded outcome: `site-review.json` result `fail`, with exactly one failing P1 entry, `/` 1024 `header`. Its single finding is `design`: "site.css selector '.site-nav a, .cta' inside '@media (max-width:1100px)' sets max-width:6rem, breaking inline-bar labels … 'Emergency Drain Repairs' (3 lines), 'Water Heater Installs' (3 lines), 'Service Area Map' (2 lines) and CTA 'Book a Same Day Visit' (3 lines) …". The existing `stub` and `distinct-15` keep `pass` under replay with the new rubric binding.

## Known limitations

- A side-rail label wrapping in a live reviewer session stays unproven, because no recorded case carries a rail (design, Standing design).
- A CTA outside the lists that links to plain `/` stays unmeasured by the brand rule (design limit, leaf-review D).
- The nav-wrap judge has no `04-content`, so `captureSite` took no scrolled or anchor captures for it.
- `re_derived.revision` (300a8c2e63) and the nav-wrap `source_revision` (f383b9ffe1) are SHAs on this branch. If merge rebases them, the rubric pin needs an evidence refresh like `3f6e2e05cd` (plan D13).
- Observed, out of scope: every distinct-15 site measures `form: none` at 1024, which the rubric fails, yet that recording passes those entries.

## Verify

`akrogon verify` on f928b45f8ce3e6411a70f023f6557efcfddbff43, run 23:13:48Z to 23:14:33Z on a fresh checkout: `verify leaf f928b45f8ce3e6411a70f023f6557efcfddbff43: green`. Base b0af6392815c5a48566cdb238d8aacf0ceddc851, head f928b45f8ce3e6411a70f023f6557efcfddbff43. No refresh moved the branch.

## Unverified criteria

None.

## Resumed pass (2026-11-13)

The operator moved the leaf back to implement after the supervisor's `failed` stop ("seat A ended 3 turns without reporting"). Refresh: origin/main is still b0af639281 and head is still f928b45f8c, so the branch did not move. The green verify receipt above applies to this head.

## check.fix after the red merge (2026-11-13)

Input: review-B.md, the merge entry. Attempt a8ba7fbf, solo.

- **Rejected run:** base origin/main 0345a2e6e9, rebased head c93d89ec0f (prior reviewed head f928b45f8c on base b0af639281).
- **Recorded command and failing output:** `bun test ./.claude/workflow/scripts/check-unit-outcome-proof.test.ts` on c93d89ec0f gave `check merge-c7-rebased: 1 implementation/check-merge-c7-rebased-1794533101173-3686604.log`, 42 pass, 1 fail. The failing test was "recording revisions pin the current rubric".
- **Reproducing command:** that same narrow command. Its red result on the rejected head is the log above.
- **Cause:** main's photo-carry (258bc65a48) and label-lines D7 both changed `rendered-satellite-review.md`. No recording's bound revision held the combined bytes. On origin/main the pin test is already red for distinct-15 (filed as #622). C7 is a leaf criterion, so it was repaired here.

Repair, commit 8079663581 (25 files, a Test-Change trailer per path, no model call). Every recording is re-derived per plan D10 and re-bound to d65df229fb, the rebased D7 commit. Its rubric bytes equal the head's, because no later commit touches the rubric.
- **stub, distinct-15, nav-wrap:** a new `re_derived` block (nav-wrap's is its first). The photo-carry lines govern photos.json verdicts, the carry file and the photo finding. These cases have no photos.json entries, no carry file, an empty `photos` array and no `photo` finding, so their judgment cannot change. Only evidence.json and README changed.
- **photo-carry:** re-derived against D7. Both sites' 8 header captures were measured with the label-lines page-measure on the committed dists (`check fix-pc-measure: 0 implementation/check-fix-pc-measure-1794533333403-3775442.log`). Every capture measured `label_lines: []`, and `broken_labels` was unchanged. The 8 header JSONs in case and mirror gained `label_lines: []`, and the seeded-files.json hashes and bytes were updated.
- **Peer site-2 differences:** the same measure differs on two existing site-2 fields: form at 1024 (recorded none, measured collapsed) and links at 1440 (recorded 3, measured 2). Main's own measure code gives the identical differences (`check fix-pc-measure-main: 0 implementation/check-fix-pc-measure-main-1794533347470-3795650.log`, run from a temporary origin/main worktree, since removed). So they predate label-lines. Those fields were left as recorded, and site-2 is the peer, not the reviewed site.

Proof after the repair, on head 8079663581 (base 0345a2e6e9; the refresh did not move the branch):
- C7 (reproducing command rerun): `check fix-c7-head: 0 implementation/check-fix-c7-head-1794533427216-3867510.log`, 43 pass, 0 fail.
- photo-carry's own consumer test, `bun test ./.claude/skills/test-audit-satellite-network/test/photo-carry.test.ts`: `check fix-photo-carry: 0 implementation/check-fix-photo-carry-1794533401551-3852600.log`, 28 pass on the pre-commit tree, rerun on the head: `check fix-photo-carry-head: 0 implementation/check-fix-photo-carry-head-1794533562982-3925607.log`, 28 pass.
- C8: `check fix-c8-head: 0 implementation/check-fix-c8-head-1794533428911-3868723.log`, 20 pass.
- C1–C6: `check fix-c1-c6-head: 0 implementation/check-fix-c1-c6-head-1794533611329-3870069.log`, 64 pass, 0 fail. Wall time about 180s (01:30:25Z to 01:33:31Z with C7 and C8).
- `akrogon verify` on 8079663581055724b3c7b4392af420ca3860d2d3, 01:33:37Z to 01:34:00Z: `verify leaf 8079663581055724b3c7b4392af420ca3860d2d3: green`.

Handed-off base 0345a2e6e9, handed-off head 8079663581. Prior reviewed base b0af639281, prior reviewed head f928b45f8c. The merge seat's rebase produced c93d89ec0f, and this pass added one commit on top. A later merge rebase changes d65df229fb, so the four `re_derived.revision` values then need the D13 SHA refresh.

### Refresh in the resumed check.fix pass

The operator moved the leaf back to check.fix. Main had moved, so the branch was rebased with no conflicts.
- **Base:** 0345a2e6e9 to d7927a6b0f. Main's changes were page-measure-runtime.test.ts and package.json.
- **Head:** 8079663581 to 27a6055ff0.
- **SHA refresh (plan D13):** the rubric commit d65df229fb became 97d9a9ebb5, and its rubric bytes equal the head's. Commit 9111b58163 moves the four `re_derived.revision` values and the README notes to 97d9a9ebb5, with 8 Test-Change trailers.

Proofs on 9111b58163 (01:49:18Z to 01:52:23Z):
- **Reproducing command (C7):** `check fix2-c7: 0 implementation/check-fix2-c7-1794534559712-178480.log`, 43 pass.
- **C8:** `check fix2-c8: 0 implementation/check-fix2-c8-1794534561622-180538.log`, 20 pass.
- **photo-carry consumer test:** `check fix2-photo-carry: 0 implementation/check-fix2-photo-carry-1794534562156-184137.log`, 28 pass.
- **C1–C6:** `check fix2-c1-c6: 0 implementation/check-fix2-c1-c6-1794534743990-184875.log`, 64 pass.
- **`akrogon verify`:** green, `verify leaf 9111b581634e324cd5f2046191de48ebad9203d7: green` (01:52:26Z to 01:52:53Z).

Handed-off base d7927a6b0f, handed-off head 9111b58163.
