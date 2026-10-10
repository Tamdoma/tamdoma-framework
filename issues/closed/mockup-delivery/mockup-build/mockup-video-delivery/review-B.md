# Review B: mockup-video-delivery

Date: 2026-10-09
Phase: check.review (initial blind review)
Base: 36d3c7f9839f3c18df466ef03f80581b744dd6ee
Reviewed head: 4c9030990dea41deca9b945b21dfff1c443ec814
Verdict: fix

Read brief.md, plan.md, design.md, implementation/report.md, readiness.yaml and the check-issue/ponytail instructions before reviewing the diff. Debate is disabled, so no positions/rebuttal artifacts apply. No peer review was read or requested.

## Fixes

### F1: Visitors cannot pause a successfully autoplaying background video

Source: a visitor opens either real builder-produced recorded homepage under normal motion preferences and the bg-loop hero autoplays. `kit/video-playback.md:24,39-41,67` requires a hidden toggle and reveals it only when play rejects. Both recorded pages implement that behavior and omit native background controls. The first page's video is at line 154 and its hidden button at line 156.

Consequence today: successful autoplay leaves the visitor no visible or keyboard-accessible pause action. The video is also aria-hidden. A persistent internal pause flag cannot satisfy visitor pause when the visitor cannot reach the control. This breaks brief criterion 2 and the role playback decision.

Live verification: launched the locally installed Playwright Chromium, served the committed delivery through the acceptance spec's assets-prefix transform, aborted external requests, opened each recorded page, scrolled the background into view, and waited for playback progress. Exact states:

```json
{"page":"variant-01-dock-ledger","playing":true,"native_controls":false,"toggle_hidden":true,"toggle_visible":false,"video_aria_hidden":"true"}
{"page":"variant-02-harbor-logbook","playing":true,"native_controls":false,"toggle_hidden":true,"toggle_visible":false,"video_aria_hidden":"true"}
```

The acceptance spec's background test calls `v.pause()` through `page.evaluate` instead of using a visitor control. The product probe's PAUSE_PERSIST_EXPR does the same. These assertions pass while the control is inaccessible. Capture-time assertVideoMarkup additionally requires the toggle to be hidden, so simply fixing a recorded page is insufficient.

Repair: make a usable pause/play control available during successful playback, update the contract and producing/capture instructions, re-record the builder/assembler run, and prove pause plus persistence through the actual visible control. Preserve denial and reduced-motion behavior. This involves model-stage instructions and a required real re-record, so check.repair should hand the instruction/recording portion to A rather than hand-patching recordings.

### F2: The content playback probe never measures pause

Source: rendered review maps the real recorded `intro-clip` content video to runPlaybackProbe. `lib/playback-probe.mjs:414-479` measures initial no-autoplay, play, mute, seek and cues, then closes the page. There is no content pause action, pause measurement or pause result, even as unknown.

Consequence today: rendered review has no content pause evidence and cannot distinguish a working pause from a broken one. This directly misses the brief's required automated content role states (play, pause, seek, sound, caption cues), and criterion 5's requirement to record each use's role states as pass, fail or unknown. This is a required outcome, not a request for a particular test file.

Live verification: ran the actual product runPlaybackProbe through its isolated browser/page-measure helpers against the builder-produced variant-01 and intro-clip, with the acceptance assets-prefix transform and real request log. Saved its complete output in `implementation/review-B-content-probe.json`. It records measured play, unmuted state, seek and three loaded/active cues, but no pause field. Initial `no_autoplay` checks a video before playback and is not evidence that a visitor can pause an already playing video.

Repair: measure content pause after successful visitor-started playback, record its pass/fail/unknown state, teach rendered review to judge it, and add the smallest browser-bound check that catches a broken pause. Keep the existing play/seek/cue checks.

## Verification and remaining criteria

- Installed dependencies using the configured flock-protected frozen-lockfile setup. No dependency changes.
- Targeted rerun for the staging/inventory/spine integration and new Range handling: `bun test --isolate ./.claude/hooks/tests/mockup-bundle.test.ts ./.claude/hooks/tests/media-intake-spine.test.ts ./.claude/skills/_shared/libraries/static-http.test.ts ./.claude/skills/dev-lens-connector/test/selection-publish.test.ts` completed exit 0: 47 pass, 0 fail, 534 assertions. This checks the real adapter chain and inventory while investigating the playback evidence gaps.
- Live Chromium inspection established F1. The separate live product-probe stage established F2, with output retained above.
- Accepted the report's completed parity/contracts/typecheck/full-selftest, canonical composition and 12-case Playwright runs as existing evidence. No code changed during review, so repeating all reported checks is unnecessary. Passing browser results do not resolve F1 because that test bypasses the control.
- C1/C9: staging groups, hashes, captions, adapter independence, real stage 5 and stand-in deletion checked in the diff and passing targeted tests. The dependency scanner's existing src match also captures data-src. The composition videos[] key remains separate from images[].
- C3/C4/C7: recorded content markup, captions, alternative and the existing browser acceptance evidence inspected. Live product probe additionally showed intro-clip play/seek/cues working.
- C6: readiness.yaml records the real-identity empty-preflight/upload/MIME/Range/delete/list-and-served-URL absence proof for all four written paths. The retained project is separately labelled retained. No live mutation was needed in this review, and no new resources were created.
- C8: recording provenance, model/date/source revision/capture command, transcripts, producing script and real staging/adapter replay checked. The F1 instruction repair requires a new recording.
- Documentation: reviewed the changed role authority, builder/assembler/planner pointers, composition contract and rendered-review instructions. F1 is a documented behavior defect, and F2 is an omitted required probe state. No AREA.md changed. No missing changed documentation pointer found.
- No code commits or worktree edits. No operator actions or additional Nits.

## Test-Change trailers

All trailers in base..HEAD are listed verbatim below. Judgments:

- bad7c9010: new staging/adapter/inventory cases. No existing assertion weakened. Brief C1 is the source.
- 48af7d9c2: added Range cases, playback self-test cases and summary-field cases. Additions need no contradiction source. The pause gap is F2, not a trailer-format finding.
- ed7a6c3b7: stage-5 additions and stand-in deletion are required by C8/C9. The real stage-5 block replaces the deleted fixture.
- 03d8d1f10 and 5547465ff: complete real re-records. C4 supplies the silent-alternative source, and the changed playback instructions supply the later re-record source. No hand-patched evidence found.
- b5b62ec74: the recorded third use requires the three-use expectation. It strengthens C4 coverage.
- 5002d3b9f: adds the silent alternative assertion and rejects vacuous absence. No old expectation weakened.
- 4c9030990: recorded variant-01 contains services/ and contact/ navigation links. Excluding these route references from asset-only containment is supported by that real output. Native video/poster/caption file references remain checked. The browser entrypoint allowance matches the brief's consumer-local acceptance requirement.

```text
4c9030990
Test-Change: media-intake-spine pageAssetRefs drops trailing-slash refs — the re-recorded variant-01 nav links site routes (services/, contact/) the bundle does not ship; recording is the source. default-browser-policy allowlists the U6 playback spec (sanctioned Playwright entrypoint, same as mockup-bundle.spec.mjs).

5547465ff
Test-Change: .claude/hooks/tests/fixtures/mockup-video/ re-recorded evidence under hardened contract

ac03df63b

ca9cb60f6

5002d3b9f
Test-Change: spec file changed - added live assertion for silent-tour alternative, no existing expectation changed

b5b62ec74
Test-Change: .claude/hooks/tests/media-intake-spine.test.ts <stage-5 assertions updated for the re-recorded three-use walk adding silent-tour; no existing expectation weakened>

03d8d1f10
Test-Change: .claude/hooks/tests/fixtures/mockup-video/ re-recorded evidence for the added silent-meaningful use; no existing expectation changed

f889d391b

ed7a6c3b7
Test-Change: .claude/hooks/tests/media-intake-spine.test.ts added the stage-5 describe block (session/tier replay, binary-write scan, connected video_groups replay through real staging and the adapter, page ref and role-markup assertions); existing expectations unchanged
Test-Change: .claude/hooks/tests/fixtures/media-intake/stage-5-video-group.standin.json deleted; replaced by the real stage-5 block in media-intake-spine.test.ts

cea48f624

f14bd487c

a8a5d0dd7

48af7d9c2
Test-Change: .claude/skills/_shared/libraries/static-http.test.ts added two Range-request cases (206 single range, 416 unsatisfiable); no existing expectation changed
Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs added playback-content, playback-background-reduced-motion, playback-corrupt, playback-no-map --self-test cases; no existing expectation changed
Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts added playback-probe-null-accepted, playback-probe-path-accepted, playback-probe-empty-string-rejected self-test cases; no existing expectation changed

f36de7708

2292d4f06

bad7c9010
Test-Change: .claude/hooks/tests/mockup-bundle.test.ts brief-1 AC7: video staging, currency-rerun, adapter and absent-map cases added
Test-Change: .claude/skills/dev-lens-connector/test/selection-publish.test.ts brief-1 AC8: selectedArtifactDeps video-members case added

```

## 2026-10-09 check.repair (slot B)

Reviewed input: both initial reviews for 4c9030990dea41deca9b945b21dfff1c443ec814.
Repair head: e9367bd4fed08db26ae5009c2c04fc751b1cdfa9.

### Repaired

B/F2: content pause is now measured after successful playback. The probe clicks Chromium's native pause button and samples playback time for 500ms. It records `paused_after_start: true` only when the video is paused, has not merely ended, and playback time stays stopped. It records false when the action fails and unknown when playback cannot reach a running pause scenario. The rendered reviewer now judges false and requires an unknown pause state to be resolved before passing content pause. Existing play, sound, seek and caption checks remain.

Commits:
- 1b66c6666: add the content pause regression assertion. Existing assertions unchanged. The commit's Test-Change trailer cites the brief's required content pause state.
- e9367bd4f: implement native pause measurement and rendered-review judgment.

Fail-before/pass-after, same command: `bun .claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs --self-test`.
- Before: exit 1, exactly one failed case: `FAIL playback-content (51.7s): paused_after_start=undefined`. Other 21 cases passed. Saved in `implementation/review-B-repair/probe-before.log`.
- After: exit 0, all 22 cases passed, including playback-content (52.5s), reduced-motion background and corrupt MP4 denial/decode separation. Saved in `implementation/review-B-repair/probe-after.log` and `probe-after-detail.log`. `content-regression-after.json` retains the successful pause state with existing seek/cues still passing.
- Real builder output: ran the actual product probe separately against recorded variant-01's intro-clip. `implementation/review-B-content-probe-after.json` records plays=true, paused_after_start=true, muted_false=true, seeked=true, cue_count=3 and active_cue_seen=true. The pre-repair record remains intact for comparison.
- Documentation before: required content states named play/sound/seek/cues but omitted pause. After: native pause with stopped playback time, false fails P1, and unknown remains an unresolved pause evidence gap.

Known implementation ceiling: this probe targets Chromium's native playback-button geometry, as marked by its ponytail comment. The specified browser and both the existing fixture and real recorded page demonstrated the action. No new fallback or dependency was added.

### Handed to A

- B/F1: accessible background pause control, producing/capture instructions, and acceptance through the actual visitor control require a real builder/assembler re-record. This is a required live model run, assigned to A by check.repair's handoff rule. Do not patch committed recordings. Make the pause control usable during successful autoplay, preserve reduced-motion zero background requests and denial play affordance, and prove persistence through that visible control.
- A/F1: reconcile the background playback authority and its builder pointers with the actual behavior emitted by the new recording. Changing the builder authority triggers the same mandatory re-record, so this goes to A with B/F1. Follow the operator's function-first rule: verify the required behavior rather than exact emitted JavaScript wording. If permitting a controller-initiated off-screen pause, keep it distinct from the visitor pause so re-entry never overrides the visitor's choice.

No plan/design edits and no operator actions. A's N1/N3 remain deferred comment-only concerns outside these Fixes. A's N2 is not held: serveStatic already clamps the suffix range start with Math.max, and the Content-Range uses that same clamped start.

### Checks and done-criterion proofs

All configured checks were run using their configured frozen-lockfile setup and commands. AKROGON_BASE was exported as 36d3c7f9839f3c18df466ef03f80581b744dd6ee for test_changed.

- parity: exit 0, 23 pass / 0 fail (`review-B-repair/parity.log`).
- contracts: exit 0, existing backlink-portfolio warnings only (`contracts.log`).
- test: exit 0 (`checks-test.log`).
- test_changed: exit 0 (`checks-test-changed.log`).
- selftest: exit 0, 3315 pass / 3 todo / 0 fail, 21875 assertions (`hooks-selftest.log`). C1/C8/C9 real staging/inventory/adapter and stage-5 recording replay pass. The recording change needed for F1 remains assigned to A.
- Additional plan checks: hooks:typecheck and skills:typecheck clean, canonical composition fixtures pass, review-summary selftest 17/17 (`additional.log`).
- C2/C3/C4/C7: consumer-local headless Playwright, trace on and video off, against the committed real builder-output fixture. Exit 0, 12/12 passed (28.4s), including reduced motion, content playback/cues and silent alternative. `playwright.log` and the retained `playwright/` traces/request logs are under `implementation/review-B-repair/`. These original tests still bypass the background pause control, so C2's visitor-pause outcome remains open under B/F1 despite this passing run.
- C5: product probe selftest 22/22 plus the separate real recorded-page probe above. Pause is now recorded alongside the other content role states.
- C6: reran `bun --env-file=<framework root>/.env integrations/lens/scripts/prove-mockup-video.ts`. Compared the process's target to readiness grants[0] inside the env-loaded process before running; it matched the approved retained project. Identity: LENS_PROJECT_API_KEY_PROD, exchanged for the agent token, name only. Grant reference: readiness.yaml grants[0], project 012e1556-e25e-45c8-8630-233b30214988. Preflight listed 0 files. MP4 served 200 video/mp4 with byte-identical sha256 59e7a64d7ac3877e6e1b144584c811d6a7213a0a75ef5ffd8e6cf9ee7f9089d5, Range 206 bytes 0-1023/39302, VTT 200 text/vtt. Written IDs: assets/provenance.json, assets/videos/clips/lens-proof.mp4, assets/videos/clips/lens-proof.webp, assets/videos/clips/lens-proof-en.vtt. All four DELETEs returned 200, list read-back showed 0, and every served URL read back 404. No leftovers. Full evidence: `review-B-repair/lens.log`. The Lens Upload Verification project is retained under readiness.retained[], not a cleanup remainder. Removed the locally seeded fixture after proof.

No merge_checks were run. Preserved verification evidence under the leaf and removed this pass's temporary proof outputs. Worktree clean after the two F2 commits. Next destination: check.fix for the two Handed to A items.

## 2026-10-09 check.review re-check after A check.fix

Initial base: 36d3c7f9839f3c18df466ef03f80581b744dd6ee.
Repair diff base: e9367bd4fed08db26ae5009c2c04fc751b1cdfa9 (B's recorded repair head).
Reviewed head: fc7e76d7236dfb65255027e4404d1369edf96b67.
Verdict: fix.

Scope: A's four repair commits only. Inspected revised playback contract and builder pointers, recorder assertions, playback-probe repair, browser assertions, selftest fixture, and newly captured builder/assembler evidence. No AREA.md changed. No code changes or commits during this review.

### Earlier findings

- A/F1 resolved: the contract now permits functionally equivalent compensated off-screen pause, the new pages implement the sanctioned controller, and browser acceptance proves off-screen pause/resume and visitor toggle persistence. Literal controller wording is not an additional acceptance criterion.
- B/F1 delivered-page defect resolved: the new pages have visible pause/play toggles and the browser spec uses real page.click on them. The remaining product-probe part below is unresolved.
- B/F2 remains repaired: content paused_after_start measurement and its regression assertion are retained; the report records the 22-case probe suite passing after A's changes. No content-pause implementation was altered by A.

### Fix: B/F1 remains open in the product probe

Location: `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs`, PAUSE_PERSIST_EXPR now calls `t.click()` inside page evaluation. It checks only whether the toggle exists. Hidden, covered or otherwise unreachable controls can still receive that programmatic click. The revised comment calls this a real click on the visible toggle, but neither visibility nor physical interaction is measured.

Realistic source: the original real builder-produced variant-01-dock-ledger delivery at 4c9030990, already demonstrated during the initial review to autoplay with controls=false, toggle_hidden=true and toggle_visible=false. This is a retained real model output in Git, not handcrafted HTML. Extracted its delivery verbatim with git archive into a temporary folder and served it with the same asset-prefix transform used by browser acceptance. Ran the current fc7e76d72 product runPlaybackProbe against its bg-loop through the normal isolated browser/page-measure surface. No source modification was needed.

Observed output: status=measured, autoplayed_on_screen=true, paused_persists=true, attrs.controls=false, reduced_motion.video_requests=0 and poster_visible=true. Full probe output is `implementation/recheck-B-hidden-toggle.json` (artifact sha256 c51dfa586d63a559375c24f968f8ef0a1f982168ce262d3b1a6a0d329e7499b3). The original hidden-toggle visibility evidence is retained in the initial review above. The current product probe therefore passes the exact real output that previously failed visitor accessibility.

Consequence today: local rendered review still receives successful visitor-pause evidence for a control the visitor cannot reach. The browser acceptance fixture is now correct, but the product probe used on arbitrary rendered mockups can still silently pass that defect. This leaves B/F1's requested proof through the actual visible control and brief criterion 5's required per-use visitor-pause state unfulfilled.

Repair: resolve the toggle's visible, positive viewport rectangle, perform a real browser input action through the existing page-measure/blepsis click surface, and record false or unknown when it cannot be reached or does not pause the video. Verify pause immediately before scroll, then persistence after actual exit and re-entry. Add the smallest regression using the retained real hidden-control output so this scenario cannot again record successful visitor pause. Do not repair this by adding another page-side t.click or v.pause. No new builder/assembler recording is required for this probe-only repair.

### Verification

- Configured flock-protected bun install --frozen-lockfile: completed, no dependency changes.
- Consumer-local Playwright using the current real recording, headless Chromium, trace on and video off: exit 0, 12 passed (28.4s). Compared the consumer spec with this worktree spec: byte-identical. Captures actual visible-toggle click, off-screen pause/resume, reduced-motion manual start, denial affordance, content/captions and text alternative. Evidence in `implementation/recheck-B-1/playwright.log` and `playwright/`.
- `bun test --isolate ./.claude/hooks/tests/media-intake-spine.test.ts`: exit 0, 18 pass, 0 fail, 332 assertions. New recording replay and real staging/adapter chain pass. Evidence in `implementation/recheck-B-1/spine.log`.
- Separate product probe on the unmodified original real hidden-control output established the remaining B/F1 defect, with full output retained above. Removed temporary extracted fixtures after execution.
- Accepted A's report of 22/22 probe selftest, 3315 pass/3 todo/0 fail hooks:selftest, parity/contracts/typecheck and capture success as existing evidence. Reran only the changed recording/browser surface and the specific probe concern. No live Lens mutations were needed; the adapter output shape is unchanged by this repair.
- No operator actions, no additional Nits, no new blocking findings unrelated to the repair.

### Repair Test-Change trailers

Listed verbatim below. The 7858a40cb browser assertions strengthen B/F1 with actual input and the visible-control rule. Its background fixture/map update is sourced by the revised contract and preserves coverage; the probe's source change attempts the same repair but retains the defect above. The 3208d3ea9 browser changes prove newly sanctioned off-screen compensation and reduced-motion manual play. Recorder assertions are sourced by the revised contract. fc7e76d72 is a complete real re-record required by the changed builder authority; spine replay verifies its sessions and output. No old assertion was deleted without a cited behavior source.

```text
fc7e76d72
Test-Change: .claude/hooks/tests/fixtures/mockup-video/ re-recorded evidence under the revised contract; no hand-patching

3208d3ea9
Test-Change: .claude/workflow/scripts/record-mockup-video.ts — capture assertions now check functional invariants (toggle emitted visible, userPaused marked on the toggle click, autoplay gated on the flag, no unconditional pause-listener mark alongside an unflagged controller pause(), reduced-motion check, controls on denial). Source: revised contract + parent ruling scoping persistence to the toggle path.
Test-Change: .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs — persist test now proves the compensated off-screen pause (scroll away pauses, re-entry resumes) before the visitor toggle click; reduced-motion test ends with a real toggle click that binds and plays. Source: revised contract required behaviors.

7858a40cb
Test-Change: .claude/workflow/scripts/e2e/mockup-video-playback.spec.mjs — background pause-persist now clicks the visible [data-video-toggle] control instead of v.pause(); asserts toggle visible during autoplay (B/F1 gap); denial asserts controls added; static check requires the toggle emitted non-hidden. Source: B/F1 + revised kit/video-playback.md contract.
Test-Change: .claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.mjs — PAUSE_PERSIST_EXPR clicks the toggle derived from use_id; ran:false/no_toggle records paused_persists 'unknown'; away scroll goes to document end. Source: B/F1 + revised contract.
Test-Change: .claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/playback-background-reduced-motion/ — fixture gains the visible toggle and the revised verbatim controller so paused_persists stays exercised; map sha256 updated. Source: revised contract.
Test-Change: .claude/workflow/scripts/record-mockup-video.ts — capture asserts the toggle exists and is not emitted hidden, userPaused present, a system-pause flag precedes controller video.pause(), and the pause listener consults it. Source: revised contract.
Test-Change: .claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-variant-review.md — background paused_persists 'unknown' named an unevidenced-persistence gap (toggle unresolvable). Source: B/F1.

901e9051f

```

## 2026-10-09 check.repair: remaining B/F1 probe defect

Reviewed input: B's latest re-check at fc7e76d7236dfb65255027e4404d1369edf96b67.
Repair head: 73d9d36c8216a4ad8939c55d1818dd4f23a572a1.

B/F1 is resolved. The product probe now finds a visible, enabled control with a positive viewport rectangle and an uncovered hit-test point, then sends real browser click_xy input. It requires immediate pause before measuring persistence through actual viewport exit and re-entry. Hidden or unreachable controls and ineffective clicks record false. Missing controls, a video that cannot reach a running pause scenario, and unmeasurable scrolling remain unknown. Content-pause behavior is unchanged.

Commits:
- 4b0f4d5e5: new regression through the actual product probe, using the unmodified original real variant-01 recording from 4c9030990 and the current real visible-control recording. The archived page's sha256 is c51dfa586d63a559375c24f968f8ef0a1f982168ce262d3b1a6a0d329e7499b3, matching the re-check source. No existing test or recording was edited.
- 73d9d36c8: browser-input pause measurement and its rendered-review instructions. Neither modified file matches src/test-files.ts, so no Test-Change trailer is required.

Same regression command before and after: `bun test --isolate ./.claude/hooks/tests/playback-probe.test.ts`.
- Before: exit 1, expected false but received true for regressions/variant-01-hidden-toggle.html. 0 pass, 1 fail (37.95s).
- After: exit 0, 1 pass, 0 fail, 2 assertions (74.02s). Hidden original records false and current visible control records true. The final code also passed this regression in the full hook suite (73.78s).
- Documentation before: claimed the probe used a visible button and unknown meant no resolvable toggle. After: specifies real browser input, immediate pause, actual exit/re-entry, false for unreachable/ineffective controls and all permitted unknown scenarios.

Evidence is saved under `implementation/review-B-repair-2/`, including regression-before.log, regression-after.log, probe-detail.log and browser traces.

All configured checks ran with the configured flock-protected frozen-lockfile setup. AKROGON_BASE=36d3c7f9839f3c18df466ef03f80581b744dd6ee was exported for test_changed.
- parity: exit 0, 23 pass / 0 fail (parity.log).
- contracts: exit 0, existing backlink-portfolio warnings only (contracts.log).
- test: exit 0 (checks-test.log).
- test_changed: exit 0 (checks-test-changed.log).
- selftest: exit 0, 3316 pass / 3 todo / 0 fail, 21876 assertions, 3319 tests across 227 files (218.95s, hooks-selftest.log).
- Additional plan checks: hooks:typecheck and skills:typecheck exit 0 (typechecks.log). Canonical composition fixtures pass, including videos and duplicate-slot rejection (composition.log).

Done-criterion proofs:
- C1/C8/C9: full hook suite passes real staging, group hashes/adapter/inventory, recorded builder session replay, role markup and real spine stage 5. Existing recording is retained unchanged.
- C2/C3/C4/C7: consumer-local headless Playwright, trace on and video off, against the current real recording: exit 0, 12/12 pass (28.6s). Real visitor toggle, off-screen pause/resume, reduced motion zero requests, denial affordance, content playback/seek/cues and text alternatives pass. Native content pause is covered by the C5 probe proof. See playwright.log and playwright/.
- C5: review-variants.mjs --self-test exit 0, 22/22 cases pass, including background pause/reduced motion, content native pause and corrupt-MP4 denial/decode distinction (probe-selftest.log and retained per-role JSON). The real hidden-control regression above catches the original accessibility false positive.
- C6: grants[0] authorized the rerun. Compared the env-loaded process target with the grant before mutation: Lens Upload Verification project 012e1556-e25e-45c8-8630-233b30214988 matched. Identity: LENS_PROJECT_API_KEY_PROD, name only, exchanged for the agent token. Empty-project preflight passed. Written IDs: assets/provenance.json, assets/videos/clips/lens-proof.mp4, assets/videos/clips/lens-proof.webp, assets/videos/clips/lens-proof-en.vtt. MP4 served 200 video/mp4, 39302 bytes, sha256 59e7a64d7ac3877e6e1b144584c811d6a7213a0a75ef5ffd8e6cf9ee7f9089d5 equal to local bytes. Range served 206 bytes 0-1023/39302, VTT served 200 text/vtt. All four DELETEs returned 200, authenticated list read-back showed 0 and every served URL returned 404. No leftovers. The project is separately retained under readiness.retained[]. Local fixture removed. See lens.log.

### Handed to A

None. A/F1 and the delivered-page part of B/F1 were resolved by A's previous repair. B/F2 remains repaired. No operator actions, new Nits or held reusable Nits remain. No plan/design edits, builder instruction edits, model recapture or merge_checks were performed. Worktree is clean after the two repair commits. All current Fixes are resolved. Destination: merge.

## 2026-10-09 merge: applied stack verification

Attempt: 7940e4d9-12f3-4633-960d-4923147356d2.
Configured remote/default branch: origin/main.
AKROGON_BASE refreshed from config: 7d849e9fd61a9b5a2a74cb4fda051680a9ae2d5e.
Applied top and tested HEAD: 93951b58933ee704b2cac3b52a10f48e8ba7d1c4.
Batch: holder mockup-video-delivery, no carried members. HEAD matched the prompted top before verification. No commits, fetch or rebase performed during this applied-stack pass.

merge_covers is empty. Ran all five configured checks with their configured flock-protected frozen-lockfile setup, then the configured merge check:
- parity: exit 0, 23 pass / 0 fail.
- contracts: exit 0, existing backlink-portfolio warnings only.
- test: exit 0.
- test_changed: exit 0 with refreshed AKROGON_BASE exported.
- selftest: exit 0, 3463 pass / 0 fail, 22636 assertions across 231 files (218.11s).
- verify (`bun run framework:verify`): exit 0. Fast validation and all core validation lanes passed; core completed in 436.03s. Includes full hook regression (real hidden/visible control case passes), types, lint, browser and integration suites, and variant-review playback selftests. No advisory checks are configured.

Full logs retained in implementation/merge-7940e4d9/. Test-generated Python cache was removed; browser capture fixtures cleaned themselves up. No live Lens mutations were performed in this merge pass. Read the completed review repairs and retained live proof/cleanup evidence. No remaining review Fixes or operator actions.

Gathered the briefs of all eight leaves under mockup-delivery. All seven sibling leaves are already merged, so this batch can complete the epic mockup-delivery. The required completion broadcast will use this epic context and the configured Discord targets DISCORD_WEBHOOK_URL_1 and DISCORD_WEBHOOK_URL_2.
