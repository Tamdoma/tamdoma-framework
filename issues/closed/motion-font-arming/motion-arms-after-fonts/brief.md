# Brief: motion-arms-after-fonts

## What

Port #776 D1 to D5 from Buffalo Exterminators commit f772a0b07 (`/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators`, read only, `git show f772a0b07 -- <path>`) into framework:

- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js`: `initMotion()` keeps the reduced-motion branch synchronous and runs `armMotion()` in `document.fonts.ready.then(...)`, returning that promise; `teardownMotion()` bumps `initSeq` so a pending arm on a torn-down page never runs; the IntersectionObserver takes default options (D1 to D3).
- `test/mpa-navigation/src/scripts/motion-observer.js` byte-identical to the kit; `kit/fixtures/motion-runtime/init-failure.html` awaits `initMotion()` and `scripts/motion-runtime-fixtures.js` waits for the page to publish `__initThrew` (D5) (B).
- `scripts/verify-first-paint.js` pass A only: hold font responses until the page's DOMContentLoaded, then await `document.fonts.ready` before the read (D4). The parallel pool and the reuse hunks of that Buffalo file are not ported here (`first-paint-parallel-pairs`, `first-paint-reuse`).
- Keep main's `_shared/libraries/motion-vocabulary` (newer than Buffalo's).
- One synthetic first-paint case in `test/hero-first-paint` (C1): a real woff2 copied from main (for example `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case/sites/site-10/07-build/dist/assets/fonts/merriweather-latin-400-normal.woff2`) whose swap moves a `[data-animate]` item into the first viewport. Main's pre-leaf observer is committed as a frozen fixture file under `test/hero-first-paint/` for the old-copy half (D). Each font case writes its observer bytes both to `<site>/public/motion/pattern-motion-observer.js`, which the page loads (`copyKitMotion`), and to `<site>/src/scripts/motion-observer.js`, which the re-copy line compares (D).
- Re-copy line (signpost 6a): when a run reports at least one `FIRST_PAINT_HIDDEN` and `<project>/src/scripts/motion-observer.js` exists and differs in bytes from `kit/pattern-motion-observer.js`, `verify-first-paint.js` prints one extra line saying the files differ and to re-copy the kit file when the site copy is an unmodified older kit copy, naming `libraries/motion-mount-guide.md`. `subroutines/phases/post-build-gate.md` gains the remedy row.

Observable outcome: a reveal item the font swap moves into view is visible at first paint, and first-paint gives one result for one build.

## Why

#776: the kit observer measured and armed before web fonts settled, so a font swap could leave an armed item hidden in the first viewport, and the gate caught it only when fonts lost a race (Buffalo: 1 finding on one run, 0 on the next; 6 with the fixed gate). Main has no font fixture, so the lock's real-site proof has no equivalent here (signpost 5a).

## Done-criteria

1. #776 Done when, clause 2 ("a reveal item that the font swap moves into the first viewport is visible at first paint"): in the new font-shift case, the gate run on the frozen pre-leaf observer copy reports `FIRST_PAINT_HIDDEN` naming the moved `[data-animate]` item at the viewport where the swap moves it across the fold, and the same case on the new kit observer passes (C1). Proof: `test:sb-hero-first-paint`.
2. #776 Done when, clause 1 ("first-paint gives the same result on every run for the same build"): the font-shift case runs three times per observer copy, each a cold run with no stored verdict for the case's project, and the target route is measured on every run; old copy fails all three, kit copy passes all three (C1, B F3). Proof: `test:sb-hero-first-paint`.
3. The kit observer and the pinned mpa copy are byte-identical, an init failure still rolls back to all-visible, reduced motion still shows every item, and the kit shape check accepts the new observer (lock D5 and its Verification) (B). Proof: `test:mpa-navigation`, `test:sb-motion-astro`, `test:motion-coverage`, `validators:verify-motion-vocabulary-fixtures`.
4. Re-copy line: the old-copy font case prints the extra line once, after its findings, and its finding lines are byte-identical to the same run without that line; the kit-copy case and a run with a hidden finding whose copy equals the kit print no such line (signpost 6a, recopy-line correction). Proof: `test:sb-hero-first-paint`.
