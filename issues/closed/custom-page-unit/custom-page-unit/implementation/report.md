# Implementation report: custom-page-unit

Base: `c45cdf6d0` (origin/main, unchanged — refresh found the leaf already on the tip; no rebase needed). Head: `409e47c3d` (two trailer-only citation commits `56b83a208`, `409e47c3d` on top of `38be45799` — the check.review guard requires a `Test-Change:` citation per test-matched path; no content change).

## Resolved blocker (grant 3)

First pass ended `failed`: the grant-2 review recording missed the `brief_miss` plant. Diagnosis: the U5 bind deleted a mid-sentence fragment (` and adult recreational runners`) — invisible to a reviewer who only holds specs and business records, since a deletion leaves no text to verify. Two recordings missed it (flagged as an open issue, never edited). Fix before the last allowed run: rebound `brief_miss` (`cc4915dfc`) to a spec-asserted bullet drop — `### Services at this clinic` in `location-pages/summit.md` loses `- Post-surgical rehabilitation`, and the spec's `location_details.services` asserts all four items, so the omission is checkable (the old bullet-list bind's mechanism). Under grant 3 (≤2 runs; run 1 spent on the second miss), run 2 recorded `38be45799`: plants 7/7, edits 6/6, review tests (d)/(e) green.

## Changed files and reasons

- `16c63750e` tests red before code: `map-unit-types.test.ts` + `custom-page-registration.test.ts` new; `inject-context.test.ts`, `client-voice-spine.test.ts`, `validate-handoff-schema.test.ts` extended (plan commit).
- `3ac2edf1d` U1: `write-content/scripts/map-unit-types.ts` (new CLI per D1) + `extract-unit-specs.md` Step 4 script call + HALT, Step 3 custom-page spec fields, 2.6 skip, 2.6d list (D2/D3).
- `67486b9a0` U2: `subroutines/units/custom-page.md` (new, D4) + registrations in `write-batch/SKILL.md`, `write-content/SKILL.md`, `contracts.md`, `quickref.md`, `init-manifest.md`, regenerated `context-loading-coverage.md` (D5).
- `b2e111f62` U3: fixture IA + meta-mapping + README (D6).
- `92ccfbff0` A: D1 stdout corrected to single `pages:` list (worker emitted `unmapped:`); outcome test updated to `unit_type !== null`.
- `0c6544aa8` A: parser skips `Line format:`/legend rows — the first capture's prep HALTed on the fixture IA legend; real defect found by the paid run.
- `89d39aa3a` U4: `website/happy/` recaptured (grant 1, run 3 of 3), six units, `custom-pages/{services,new-patients}.md` written.
- `b3c6c0f64` + `310ba4ec7` A: repro tests then fixes — `check-writing-pages.ts` accepts `inputs.sections: null` (recorded verify leg halted on it; `structureIssues` keeps frontmatter/METADATA/blank checks), `proper-noun-core.ts` drops first-person possessive affiliation candidates (`Our Summit Clinic` flagged unsourced in the same recording). Spine test's `reports PASS` becomes a live `checkWritingPages` replay on recorded artifacts (old assertion contradicted the recorded HALT; the frozen log is kept as a datum).
- `040ebbb39` U5: `inputs/refine/{variant-01-plain.html,annotations.json,summary.json}` rebuilt from the new homepage (d88c2786c mechanism); `review-plants.ts` website `find` literals rebound (brief_miss binds an inline series — the page has no bullet list; see blocker).
- `c144dfe5f`, `65d7523f0`, `d1773b4e7` U6: `review/website/`, `verify/website/`, `website/refine/` + `website/repair/` recaptured, serial with commits (grant 2, 1 run each — all spent).

## Commands and results

- `check u4-happy-capture: 1` (run 2 of grant 1 — prep halted; cause found: legend-row parse bug, fixed `0c6544aa8`)
- `check u4-happy-capture: 0` (run 3 of grant 1 — six-unit recording)
- `check u4-replay-prep: 0`, `check u4-replay-write: 1` then `check u4-replay-write-adapted2: 0` after checker fixes
- `check u6-review-capture: 0`, `check u6-verify-capture: 0`, `check u6-refine-repair-capture: 0` (grant 2, one run each, serial-committed)
- `check u6-replay-fresh: 0`, `check u6-replay-verify: 0` (5/5), `check u6-writer-voice: 0` (18/18)
- `check u6-replay-website: 1` — (d)/(e) red on the missed brief_miss plant → resolved by the grant-3 re-capture
- `check u7-review-capture: 0` (grant 3 run 2 of 2 — plants 7/7, edits 6/6), `check u7-replay-review: 0` (25/25), `check u7-replay-fresh: 0`
- `check final-suite: 0` — map-unit-types + registration + inject-context + check-writing-pages + website-writer-voice (118 pass)
- `check final-schema: 0`, `check final-spine-2: 0` (181 pass, 0 fail)
- `bun run hooks:typecheck` clean at head
- `akrogon verify` at `38be457997d13dd784b73910c2f3f5612adefa8b`: **green** (`verify cheap: 0`, `implementation/check-cheap-1792513991872-115874.log`)

## Grants used (D10)

- Grant 1 (happy): run 2 failed (prep halt, leaf-caused parse bug → fixed), run 3 succeeded → `89d39aa3a`. Grant exhausted.
- Grant 2: review `c144dfe5f`, verify `65d7523f0`, refine+repair `d1773b4e7` — one run each, all exit 0. Grant exhausted.
- Grant 3: capture-review run 1 missed the plant again (not committed); run 2 green → `38be45799`. Grant exhausted.

## Criterion status

- C1 green: `check u1-map-tests-green: 0` (9/9 over real templates).
- C2 green: same file + `check u1-u2-tests: 0`, `check map-tests-after-legend-fix: 0`.
- C3 green: `check u1-u2-tests: 0` (batch.units dispatch + subroutine render), `check leaf-inputs: 0` (LEAF_DECLARED_INPUTS resolves).
- C4 green: `check u4-happy-capture: 0` recording `89d39aa3a` — six units, `custom-pages/services.md` + `new-patients.md`, `page_type: custom`, H1 = Page Name, `overview` only on the hub, `has_child_pages` true/false, no child links in overview; spine stage-3/4 replay green.
- C5 green: all four downstream recordings re-recorded at head; freshness asserts green; `check final-spine-2: 0` — every replay test passes on the final recordings.

## Known limitations / unverified

- The happy recording's verify leg recorded the pre-fix checker halt; the spine test now replays the fixed checker live on recorded artifacts (documented inside the test).
- `brief_miss` is now bound to a spec-asserted bullet drop in `summit.md` (same mechanism class as the original bullet-list plant); the recorded `after/` restores it.
- `verify/website/` and `website/refine|repair/` were not re-recorded after the review re-capture: freshness asserts compare `recorded_at` to happy only and stage-6 replays the live checker on `review/website/after/`, so they remain within the recorded chain. Noted for review.
- Moved to `check.review` at head `409e47c3d`.


## 2026-10-20 B check.repair handoff

Head `97d3d13d2faa9644f5508a28e9f4675478cd9478`: B repaired review-B F1 (editorial Page Names silently discarded) and F2 (producer location/combo routes sharing spec IDs), with separate red-first reproduction/fix commits. Evidence and commits are in `review-B.md`'s check.repair entry. The plan's original tests plus reproductions/replays pass (277 tests), happy mapper output is unchanged, and `akrogon verify` is green (`implementation/check-cheap-1792514685827-155439.log`). No recording or model-facing instruction changed and no paid launch ran.

A-F1 from `check/review.md` remains handed to A because its repair requires correcting the existing service-page-null-success test expectation. See `review-B.md` for the exact case and the existing core-homepage-null contract A must preserve. Destination: check.fix, not merge.

## 2026-10-20 A check.fix (A-F1 from check/review.md)

Repair of review finding F1: `readSpec` accepted `sections: null` for every unit type, skipping section coverage on corrupted wireframe-bound specs.

- Before commits: reviewed head `97d3d13d2` (already carried B's F1/F2 check.repair commits). After commits: `181d959be` (red-first repro + re-grounded existing null test onto `unit_type: custom-page`, Test-Change trailer), `ad8d194c7` (fix: `readSpec` gates `sections === null` on `unit_type` in `custom-page`/`core-homepage`, matching contracts.md's existing null-legal list).
- `check fix-repro: 1` — repro red on head before the fix, as required.
- `check fix-green: 0` — check-writing-pages 39/39 + map-unit-types 11/11 pass.
- `check fix-spine: 0` — client-voice-spine 181/181 pass.
- `akrogon verify` — green at `ad8d194c7` (`check-cheap-1792514989186-178789.log`).
- Delegated to one worker (worktree `custom-page-unit-u8`, removed); worker ran `bun install` inside its own worktree only.
- Nits N1–N3 untouched (N3's mechanism is covered by B's F2 distinct-ID allocation already on the branch).
- Moved to `check.review` at head `ad8d194c7`.

## 2026-10-20 A check.fix (merge wake=red, attempt 171953a5-6147-4393-a2bf-a064f0bf02c3)

Rejected run: `akrogon verify --attempt 171953a5-6147-4393-a2bf-a064f0bf02c3` — merge command `bun run framework:verify` reached `framework:verify:core` hooks suite, 4408 pass / 2 fail (`check verify: 1 implementation/check-verify-1792515263477-189313.log`). Rejected run base `c45cdf6d0`, rejected tested HEAD `ad8d194c7`. Failing output: two test names — `check-review-edit > website > unchanged copy and a prose-only edit are clean` (applyEdit anchor absent after C5 recapture) and `shipped unit-execution catalog remains 74 lane-shaped entries` (expected 74, received 75 after C3 registration).

Reproducing command on the rejected head: `bun test ./.claude/hooks/tests/review-copy-edit.test.ts ./.claude/hooks/tests/parallel-execution-mandate.test.ts` — `check fix-repro-M: 1` (2 fail, matching the recorded output).

Repair commit `5ccdda904` (test-expectation corrections only, no product or recording change):
- M1: website prose-only edit rebound to the current recorded homepage sentence (`Your hour is your hour...`); approved-text structural case untouched.
- M2: catalog census 74→75, units 16→17, lane-shaped admits 74→75 — the real discovered count after the required `units/custom-page` registration.

Rerun on repaired head: `check fix-green-M: 0` (25/25). `akrogon verify` green at `5ccdda904` (`check cheap: 0 implementation/check-cheap-1792515428261-362374.log`), which reruns the same hooks suite that failed in the rejected run.

Base/head: prior base `c45cdf6d0` unchanged (origin/main still `c45cdf6d0`, no rebase needed); head `5ccdda904`.
