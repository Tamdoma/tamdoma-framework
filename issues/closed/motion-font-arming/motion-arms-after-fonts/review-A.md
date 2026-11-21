# Review A: motion-arms-after-fonts

check.review, slot A, 2026-11-20. Base `ba779b22280a8f2ddee21e125ed0e0ebac45d049`; reviewed head `0977bcd96ba7f169a6514377834a76e9af3b7c81` (5 commits: `9ff40b2b0c` tests, `f7b8eed0ed` gate, `af4c856131` observer, `bab70d63f1` fixture retune, `0977bcd96b` trailer-only).

## Diff judgment against plan/brief/design

- Observer (`af4c856131`): matches the Buffalo `f772a0b07` hunks verbatim — `initSeq`, reduced-motion synchronous `Promise.resolve()`, deferred `armMotion` under `document.fonts.ready.then` with seq guard, IO default options, `teardownMotion` bump. mpa pin byte-identical (worker `check byte-identity: 0`; `cmp` confirmed).
- `init-failure.html` + `motion-runtime-fixtures.js` (D5): both `initMotion()` awaited, `__initThrew` published; runner waits for the flag. Pitch fixtures publish it synchronously, so the shared runner is safe there — confirmed by my `test:sb-motion-pitch` run below.
- Gate (`f7b8eed0ed`): only the D4 hunks — `domReady`/`page.route` font hold, `fonts.ready` read wait, plus the re-copy line inside the `findings.length > 0` exit block, gated on ≥1 `FIRST_PAINT_HIDDEN` + byte-differing `src/scripts/motion-observer.js`, both reads `existsSync`-guarded. No route-verdicts/pool/`playwrightVersion`/`relFor` hunks — correctly excluded per plan D3.
- `post-build-gate.md`: one remedy row in Failure Recovery; `motion-mount-guide.md` untouched as planned.
- Tests (`9ff40b2b0c`, `bab70d63f1`): page + frozen pre-leaf observer + committed woff2; 3+3 cold runs with pass-A trace probe; re-copy assertions (once, after findings, absent on byte-equal copy, byte-identical finding lines). The `transition-duration:0s` override is honest: pass A's `setPlaybackRate(0)` freezes the animation timeline, so any transition created mid-run sits at its start value — without the snap, an armed element reads `opacity:1` forever. Verified in direct probe (armed `top:803`, `opacity:0` at 1440x900).

## Verification evidence

- Criteria 1/2/4: `check font-shift-retuned2: 0` — `check-font-shift-retuned2-1795212120693-3197236.log`, 33/33 PASS on `bab70d63f1`. Old copy: 3/3 `FIRST_PAINT_HIDDEN:/font-shift:1440x900` naming `.font-shift-item` + exactly one `first-paint:` re-copy line after findings; kit copy: 3/3 `first-paint: ok`, all runs with fresh pass-A traces (cold/measured); mixed-copy run: finding lines byte-identical, no advisory.
- Criterion 3: `check sb-motion-astro: 0` (fixtures incl. init-failure/reduced-motion), `check mpa-navigation: 0` (12 gates + drift checks), `check motion-vocab-fixtures: 0` (76 corpus, 9 drift), plus `check sb-motion-pitch-review: 0` — `check-sb-motion-pitch-review-1795212286159-3562842.log` — run by this seat as missing evidence (shared-runner change affects pitch fixtures; the `MOTION_HIDE_WITHOUT_DRIVER` line is the intentional fail fixture).
- `akrogon verify`: `verify leaf bab70d63f1…: green`; the later `0977bcd96b` commit is trailer-only (no code).

## Docs and contract sweep

- `motion-mount-guide.md`: mount contract unchanged (`initMotion()` fire-and-forget still valid; promise is un-awaited by design).
- `post-build-gate.md` first-paint bullet: still accurate (frozen-animation stubbed-IO pass vs settle-then-scroll pass; font hold is internal mechanism).
- No `AREA.md` in diff; no doc claims broken; re-copy line names `libraries/motion-mount-guide.md`, which exists and prescribes the copy.
- No lesson-line removals claimed. No grants, no env, no covered operations — count audit trivially clean.

## Noted non-blocking observations

- `font-shift` finding asserts 1440x900 only (design: "the viewport where the swap moves it across the fold"); the 412x823 layout viewport reports 1958px so no armed→in-view crossing is expected there — recorded in report.md, consistent with the criterion.
- `initMotion()` un-awaited at a site mount emits an unhandled-rejection if `armMotion` throws — the same visibility as the old synchronous throw; no criterion named; unchanged contract.

## Findings

No Fixes, no Nits.

## Verdict

ready
