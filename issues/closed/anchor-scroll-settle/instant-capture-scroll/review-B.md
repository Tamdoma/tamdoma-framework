# Review B: instant-capture-scroll

Date: 2026-11-05. Phase: check.review. Verdict: **ready**.

Base: `d3ea4ee1b0ca8b3644bfd2cc48c334eaf225d851`.
Reviewed head: `e0b739933663bd0fcd0b820faca923728e9db038`.

## Findings

No Fixes, Nits, unresolved questions or operator actions.

The whole diff matches D1/D2: the anchor override runs after initial navigation and before target selection and real fragment navigation; scrolled capture uses the rounded 1.5-viewport instant scroll. Screenshot/state order, target selection and pinned-cover checks are unchanged. Only page-measure.mjs and its test change. No AREA.md or lesson changes occur.

Opened docs/reference-index.md, .claude/skills/AREA.md and test-audit-satellite-network/subroutines/phases/rendered-review-prep.md. No documented behavior changed: captures still measure anchor arrival and the scrolled page, and measurement-source changes invalidate captured evidence as documented.

Traced the live consumers from captureSitePages to both captures, measurementIdentity's existing page-measure.mjs source entry, and peerCaptureCurrent's hash comparison. The changed source therefore invalidates stored captures without changing satellite-site-capture.ts.

## Verification evidence

Reused current kept proof rather than rerunning completed checks. Read each cited log with akrogon log. All four planned commands ran with their planned paths and selectors against the final test contents. The final C1 run follows the fixture edit and proves its 600px clamp before that edit was committed. C2-C4 and configured verification follow the final commit. No runner, config, helper, existing test or planned selector was disabled or changed.

1. E1: Criterion 1 passes all seven assertions: smooth anchor visible and uncovered, both PNGs written, scroll_y exactly 1200, short-page clamp 600, and smooth covered target still covered. `check c1-smooth-landing: 0 implementation/check-c1-smooth-landing-1793875687841-396078.log`. The planning run is genuinely red on target_visible:false: `check c1-smooth-landing: 1 implementation/check-c1-smooth-landing-1793875606283-313762.log`.
2. E2: Criterion 2 passes both existing hidden/covered tests, including the hidden target's real :target beacon. `check c2-hidden-covered: 0 implementation/check-c2-hidden-covered-1793875696367-399270.log`.
3. E3: Criterion 3 passes all three existing non-smooth/selection tests. `check c3-non-smooth: 0 implementation/check-c3-non-smooth-1793875712387-401810.log`.
4. E4: Criterion 4 passes the independent source-hash/manifest test and the two-file diff excludes packages, renderers and blepsis. `check c4-measurement-id: 0 implementation/check-c4-measurement-id-1793875696630-400834.log`.
5. E5: Configured checks have a completed green leaf receipt `feeb152d-9c70-4517-b7f7-3cdcb89f9c94` on the reviewed head, setup 0 and cheap 0, ending 10:48:52 UTC. `check cheap: 0 implementation/check-cheap-1793875732886-410941.log`. Receipt read-back: `check review-b-receipt: 0 implementation/check-review-b-receipt-1793875854971-479906.log`. No configured failure, incomplete run or known-red exemption.
6. E6: Diff, commit trailers and clean worktree: `check review-b-context: 0 implementation/check-review-b-context-1793875786016-453304.log`. Documentation and final fixture correction, including clean diff --check: `check review-b-receipt-doc: 0 implementation/check-review-b-receipt-doc-1793875845502-476149.log`.

Evidence paths above are relative to this leaf. No covered operation, paid launch or external mutation was needed or launched. No grants or counts apply. No reusable Nit remains to record.

## Test-Change trailers

The changed-file rule in akrogon's src/test-files.ts matches page-measure.test.ts. Both commits changing this existing test file have final-block trailers:

- `3a707d3aa128083966a48986855c7882b4109b07`: `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts adds the smooth-scroll landing cases for instant-capture-scroll criteria 1-3 — html{scroll-behavior:smooth} anchor and scrolled captures read at the destination (target_visible, exact 1200 scroll_y, browser-clamped 600 on a short page, pinned-covered target still covered) — shown red at plan.synthesis on the unmodified captures (target_visible:false, the site-2 halt shape); no existing expectation changed`.
- `e0b739933663bd0fcd0b820faca923728e9db038`: `Test-Change: .claude/skills/_shared/libraries/page-measure.test.ts replaces the smooth-short fixture with plain markup — the FIXTURE_HTML-derived page measured 1518px tall (h2 margins), so its browser clamp was 718 not the expected 600; the plain page is exactly 1400px (50px sticky header + 1350px div) clamping at 600 — no existing expectation changed`.

The first adds the brief's criterion cases and preserves existing tests. The second is supported by actual browser output in `check c1-smooth-landing: 1 implementation/check-c1-smooth-landing-1793875667853-383265.log` (expected 600, received 718). It corrects fixture geometry while keeping the required browser-clamp outcome and every assertion. The final green E1 run follows that edit. No proof command was corrected, so the proof-command equivalence exception is not used.
