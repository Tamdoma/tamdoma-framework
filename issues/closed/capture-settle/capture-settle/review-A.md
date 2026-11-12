# Review A: capture-settle — check.review (initial)

Base: `ee56902b25443fecdbceacfdf2300057f65a4b4e` (AKROGON_BASE). Reviewed head: `8c668c4f24fe89e1bdd03da2b09498f960527b13` (3 commits: `efec6b9d6e` criterion tests, `b0c9f4a839` settle implementation, `8c668c4f24` c2 fixture correction).

## Diff judged

`page-measure.mjs` +50/−5; `page-measure.test.ts` +394. Verified against plan D1–D8, brief done-criteria 1–5 and the design's binding decisions and exclusions.

## Conformance

- `EXPR_SETTLE`/`JS_SETTLE_BODY` implements the locked filter verbatim: `playState === 'running'`, `timeline === document.timeline`, `effect !== null`, finite `getComputedTiming().endTime`, `playbackRate !== 0`. One pass, no poll. No `try/catch`: the filter admits only states `finish()` accepts, so a rejection is a real failure — matches plan D1.
- All ten locked call sites present: `measureOnce` (post-`EXPR_MOTION`/pre-shot, post-reduced-motion, post-flip-back), `captureMenuOpen` (post-click, before shot and `EXPR_MENU_STATE`), `EXPR_NAV_GROUP_STATE` (inline between open and measure, promise-returning per design), `captureScrolled`, `captureAnchor`, `measureHeaderFit`, `measurePhoneHeader`. `EXPR_MOTION` correctly moved ahead of the first settle; `evidence.afterScreenshot` still follows the screenshot. Tab walk, tap close, JS-off tab and the script-off `EXPR_TEXT_CHARS` carry no settle. Instant-scroll overrides untouched.
- No exported signature change; `page-measure.d.mts` remains accurate. No doc/index pointers in the diff; consumer comments (`site-capture.ts`, `satellite-site-capture.ts`, `review-variants.mjs`) make no timing claims that the settle contradicts.
- Evidence: `check-full-green-…2543198.log` 50/50 on `page-measure` + `satellite-site-capture`; `check-cheap-…2645320.log` verify green on the reviewed head; per-criterion red logs at plan and green logs at implement are in `implementation/` and match the commands plan.md names.
- Mid-pass fixture correction (`8c668c4f24`) is legitimate: real output showed `finish()` reverts a non-fill animation to its underlying style; the trailer cites it. Not a hidden product change.

## Findings

No Fix found. Every candidate traced to the design rather than a defect: `EXPR_NAV_GROUP_STATE` awaiting `fonts.ready` (design-literal); a hung font turning a capture into the op's own 30 s timeout (locked `fonts.ready` semantics, and louder than a silent mid-state capture); `getAnimations()` not reaching shadow DOM (out of scope: package chrome is light DOM).

### Nits

- N1 — the criterion-5 test does not assert `held.requests` received `/font.woff2`, so if the fixture script stopped requesting the font both runs would capture the identical fallback strip and pass vacuously. Deferred: the discriminating assertion exists and was shown red at base (23 px delta) and green at head; the request-wait loop already fails on a missing request only via a 30 s spin, not a named assertion. Promotion evidence: a run where the test passes while `held.requests` lacks the font path.
- N2 — the criterion-1 mid-fade red relies on click→screenshot latency staying under 220 ms on the host (plan records this); post-fix green is deterministic regardless. Deferred: the assertion that matters (settled colour) cannot false-fail.

## Verdict

`nits` — both Nits are test-robustness notes with the discriminating assertions already proven red→green on this leaf.

No AREA.md files in the diff. No count lines or grants to audit (no covered operations). No docs or command changes outside the two files. Tests locked after planning: the one test change carries a `Test-Change:` trailer citing real output.
