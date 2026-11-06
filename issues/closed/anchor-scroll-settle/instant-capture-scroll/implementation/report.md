# Implementation report: instant-capture-scroll

Slot A, phase implement, 2026-11-05. Serial-solo run (one unit owns `page-measure.mjs`); no workers, no grants, no env needs (`akrogon status` showed no `Missing:` lines).

## Changed files and reasons

- `.claude/skills/_shared/libraries/page-measure.mjs` — D1: `captureAnchor` sets `scroll-behavior: auto !important` on `documentElement` and `body` via one `evalVoid` after the first `navigateTab` returns (tab opens on `about:blank`, so the override needs a loaded document) and before the first-visible-h2 pick and fragment navigation; the `url#id` navigation then lands synchronously on smooth pages. D2: `captureScrolled` replaces the `innerHeight` probe + `blepsis scroll` pair with one `evalVoid` `window.scrollBy({ top: Math.round(window.innerHeight * 1.5), behavior: "instant" })`, which ignores CSS `scroll-behavior`; state reads (`EXPR_ANCHOR_STATE`, `EXPR_SCROLLED_STATE`), screenshot order, `:target`, `scroll-margin-top` and the pinned-cover hit-test are unchanged. Nothing else changed: no package, renderer bundle or blepsis file.
- `.claude/skills/_shared/libraries/page-measure.test.ts` — planned smooth-scroll cases committed at `3a707d3aa1` before product code (shown red at planning); one implement-time correction at `e0b7399336` under the wrong-expectation exception: the FIXTURE_HTML-derived short page measured 1518px tall (h2 margins), clamping at 718 not 600; replaced with plain markup of exactly 1400px (50px sticky header + 1350px div) so the 1200px instant scroll clamps at the deterministic 600. Real output cited; no existing expectation changed.
- No doc affected: no document describes the scroll op call; `page-measure.d.mts` types and satellite-capture comments stay accurate (plan checklist).

## Commits

- `3a707d3aa1` test: smooth-scroll landing cases (`Test-Change:` trailer).
- `830f98bf53` fix: the two capture edits.
- `e0b7399336` test: deterministic short-page clamp (`Test-Change:` trailer).

## Refresh

- Fetched `origin`, rebased `instant-capture-scroll` onto `origin/main`: prior base `e429308afb88`, new base `d3ea4ee1b0` (`AKROGON_BASE`), prior head `cc733cebc58c`, new head after rebase `3a707d3aa1`; implementation commits sit on top. Head at report time: `e0b7399336`.

## Criterion proofs (all green on head `e0b7399336`)

- Criterion 1 — `akrogon run-check --name c1-smooth-landing -- bun test ./.claude/skills/_shared/libraries/page-measure.test.ts -t 'smooth scroll pages land at the destination'`: green, `check c1-smooth-landing: 0` (implementation/check-c1-smooth-landing-1793875687841-396078.log). Covers smooth anchor `target_visible:true`/`covered_by_pinned:false` with PNG, exact `scroll_y` 1200, clamped 600, smooth-covered case. Wall time ~4s. (First run after the fix, `-383265`, was red only on the stale 600-vs-718 expectation — the test-correction above, not product.)
- Criterion 2 — `akrogon run-check --name c2-hidden-covered -- bun test ... -t 'every h2 id is hidden|still reports covered'`: green, `check c2-hidden-covered: 0` (…-1793875696367-399270.log), ~3s.
- Criterion 3 — `akrogon run-check --name c3-non-smooth -- bun test ... -t 'synthetic fixture page|first rendered-visible h2|first visible h2 when it is the covered target'`: green, `check c3-non-smooth: 0` (…-1793875712387-401810.log), ~14s.
- Criterion 4 — `akrogon run-check --name c4-measurement-id -- bun test ./.claude/skills/_shared/libraries/satellite-site-capture.test.ts -t 'measurement_hash over the three measurement sources'`: green, `check c4-measurement-id: 0` (…-1793875696630-400834.log), <1s. Plus diff scope: `git diff d3ea4ee1b0..HEAD --stat` touches only `page-measure.mjs` + its test — no package, renderer bundle or blepsis file.

## Verify

- `akrogon verify` on committed head `e0b7399336`: **green** (`verify leaf e0b739933663bd0fcd0b820faca923728e9db038: green`); `checks.cheap` receipt written. No slow runs; nothing blocked. No advisory checks configured.

## Limitations

- None. All four done-criteria are proven by the commands above on the committed head.
