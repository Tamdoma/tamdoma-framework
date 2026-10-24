# Review A: focus-walk-identity

Base `aa152acfc`, reviewed head `70dde4d32`. Diff: `page-measure.mjs` (+43/−11) and `page-measure.test.ts` (+173/−1). Serial-solo run, no workers.

## Checks against plan and design

- D1–D5 implemented as planned: `window[Symbol.for('tamdoma.pageMeasure.focusWalk')] = { seen: WeakSet, prev: null }` installed by `evalVoid` setup; per-Tab eval returns `{ desc, verdict }` checked in order `prev` → `seen` → `new`; cleanup `evalVoid` in `finally`; descriptor text identical to old `EXPR_FOCUS_DESC`; only `desc` enters `focus_order`; loop keeps `i < 20` counting every press; `null` desc and `return` break before recording.
- Design exclusions respected: blepsis untouched, `captureMenuOpen` untouched, `page-measure.d.mts` unchanged (shape `{tag, id, text}` preserved), `review-variants.mjs` unchanged.
- Boundaries: walk state is page-side per locked decision 1a; verdict order matches locked 3a (consecutive repeats continue, earlier element stops).
- Test file: five new tests in one `describe` sharing one `launchIsolatedBrowser` via memoized `sharedBrowser`; fixtures served by `serveStatic` including a second origin for the cross-origin iframe; `afterAll` closes servers, browser and roots. No existing expectation changed; test commit `2de5b0d7e` carries the `Test-Change` trailer.

## Live verification evidence

- Base red: `check focus-walk-base: 1` — T1 returned `[Home, Read more]`; T2 reached zero `x-host` (implementation/check-focus-walk-base-1792604880024-103065.log).
- Deliberate breaks red: `check c3-break-raised-bound: 1` (26 vs 20), `check c4-break-key-leak: 1` (`key: true`), `check c5-break-no-return-stop: 1` (20 vs 2).
- Head green: `check focus-walk-criteria: 0` (5 pass) and `check page-measure-suite: 0` (21 pass incl. nav-chrome, session and runtime neighbors).
- `akrogon verify` on `70dde4d32`: green (check-cheap-1792605135893-151341.log).
- No `.env` reads; no `Missing:` lines; no grants consumed.

## Docs and consumers

- `rendered-satellite-review.md:67` and `rendered-variant-review.md:130` judge `focus_order` by reach only — still accurate; `review-variants.mjs:186,315` copies and length-checks it — contract preserved. No documented behavior claim changed; no `AREA.md` in the diff.

## Findings

No Fixes. No Nits worth deferring: the only deviation from a strict reading is that a page able to delete the symbol key mid-walk would lose dedup tracking — unreachable in measurement of a serving page that does not know the key, and the design's malformed-state fallback (`new`) is deliberate.

## Verdict

`ready` — all five done-criteria proven green on the reviewed head, breaks shown red at plan, full suite and verify green, no doc or consumer contract drift.
