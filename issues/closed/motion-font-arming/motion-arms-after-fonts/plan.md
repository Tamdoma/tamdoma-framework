# Plan: motion-arms-after-fonts

Slot A plan.synthesis, 2026-11-20. Source: brief.md + design.md in this folder; mechanism port of Buffalo Exterminators `f772a0b07` (read-only reference), locks D1–D5 + correction C1 + recopy-line fork (3a). No env vars required (`akrogon status` shows no `Missing:` lines); no grants, no paid or live operations; no operator blockers.

## Decisions

- **D1** — Port the Buffalo observer diff to `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` and byte-identically to `.claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/motion-observer.js`: `initSeq` counter, reduced-motion branch synchronous returning `Promise.resolve()`, deferred `armMotion()` inside `document.fonts.ready.then(() => { if (seq === initSeq) armMotion(); })`, `teardownMotion()` bumping `initSeq`, IntersectionObserver with default options. Verbatim; the two files are one byte stream, so this is one diff applied twice.
- **D2** — `kit/fixtures/motion-runtime/init-failure.html` awaits both `initMotion()` calls; `scripts/motion-runtime-fixtures.js` waits `'__initThrew' in window` before asserting and drops the stale `-10%` rootMargin comment. Shared runner is used by `test:sb-motion-pitch` too: pitch fixtures publish `__initThrew` synchronously and keep the old synchronous `initMotion`, so the wait is a no-op there. Pitch observer and kit are untouched (lock D5).
- **D3** — `scripts/verify-first-paint.js` `passA` gains only the font-determinism hunks: `domReady` promise, `page.route('**/*')` holding `resourceType() === 'font'` until `domcontentloaded` (falls back into the context `guard`, which continues local requests), and `await page.evaluate(() => document.fonts.ready)` before `READ_CANDIDATES`. Excluded from the Buffalo file: `route-verdicts` open/reused/pass/save (leaf `first-paint-reuse`) and the parallel-pool worker hunks (leaf `first-paint-parallel-pairs`). Main's sequential per-route loop stays.
- **D4** — Re-copy line (resolves the design's open question): in `main()`, after the sentinel check and inside the `findings.length > 0` exit block, iff some finding starts `FIRST_PAINT_HIDDEN` and `path.join(projectPath,'src','scripts','motion-observer.js')` exists and differs in bytes from `path.join(__dirname,'..','kit','pattern-motion-observer.js')`, print one line and return 1. Wording: `first-paint: src/scripts/motion-observer.js differs from kit/pattern-motion-observer.js. Re-copy the kit file when the site copy is an unmodified older kit copy (libraries/motion-mount-guide.md)`. Deliberately: no `FIRST_PAINT_` prefix (byte-compare of finding lines holds), states drift + remedy, never claims cause. Both reads wrapped so absent kit/src files print nothing.
- **D5** — `subroutines/phases/post-build-gate.md` Failure Recovery table gains one row: `Post-build | FIRST_PAINT_HIDDEN with a differing src/scripts/motion-observer.js | Re-copy kit/pattern-motion-observer.js per libraries/motion-mount-guide.md when the site copy is an unmodified older kit copy, then rerun the canonical Astro build closure`.
- **D6** — Font case inputs (already committed): page `src/pages/font-shift.astro` with a real woff2 `@font-face` compressed via `size-adjust: 55%` (+ascent/descent/line-gap overrides), so the swap shrinks the fixed-width lead text and pulls `.font-shift-item[data-animate="fade-up"]` up across the 1440x900 fold. `motion-observer-pre-leaf.js` is the frozen pre-leaf kit observer. The case writes each variant's bytes to `dist-font-shift/motion/pattern-motion-observer.js` (post-`makeDist`, `.build-*` unaffected) and `src/scripts/motion-observer.js` (the re-copy compare surface). Cold-run proof: each gate run's `font-shift-1440x900-passA.zip` trace is deleted before and required after the run.
- **D7** — No new proof machinery; no doc changes beyond the post-build-gate row; `kit/README.md`, `contracts.md`, `libraries/motion-mount-guide.md`, SKILL.md unchanged (the observer's external contract — `initMotion`/`teardownMotion` names and lifecycle bindings — is unchanged). Brief vs design: no conflicts.

## Read-first

- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` — the file being replaced.
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` — `passA` (~line 262), `main()` findings tail (~line 510).
- `.claude/skills/dev-build-astro/test/hero-first-paint/run.js` — case machinery (`makeDist`, `runGate`, `copyKitMotion`), new font-shift section (committed).
- `.claude/skills/dev-build-astro/test/hero-first-paint/site/src/pages/font-shift.astro` + `motion-observer-pre-leaf.js` + `site/public/fonts/merriweather-latin-400-normal.woff2` — committed case inputs.
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` + `kit/fixtures/motion-runtime/init-failure.html` — D5 surface.
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — `KIT_OBSERVER_DRIFT` byte-compare (line ~129) keeps kit and pin in lockstep.
- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` — `extractObserverContract` (selector/visibleClass only); `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` — the doc the re-copy line names.
- Buffalo `f772a0b07` hunks (read-only): `git -C "/home/ivan/Work/personal/Net Reach Consulting/Buffalo Exterminators" show f772a0b07 -- <path>` for the five ported files.

## Interfaces

- `initMotion(): Promise<void>` — resolves after arming (or immediately under reduced motion); `teardownMotion()` unchanged signature, cancels pending arm via `initSeq`.
- Re-copy line contract: exactly one `first-paint: src/scripts/motion-observer.js differs ...` line, printed after all `FIRST_PAINT_*` lines, only when ≥1 `FIRST_PAINT_HIDDEN` finding and the site copy exists and differs; never a new failing condition.
- Pass A must reach `READ_CANDIDATES` only after `document.fonts.ready` resolves; fonts are released at the page's `domcontentloaded`.

## Implementation waves

Run shape: two units, disjoint owned paths, no shared test resource, no prerequisite — share one wave (2 ≤ 3). The committed criterion test stays red until both land; each unit reports which criteria its half unblocks.

### U1 — Observer port + runtime fixtures

Owns:
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` (D1)
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/motion-observer.js` (D1, byte-identical copy)
- `.claude/skills/dev-build-astro/kit/fixtures/motion-runtime/init-failure.html` (D2)
- `.claude/skills/dev-build-astro/scripts/motion-runtime-fixtures.js` (D2)

Verifies with: `test:sb-motion-astro`, `test:motion-coverage`, `test:mpa-navigation`, `validators:verify-motion-vocabulary-fixtures` (criterion 3); the kit-copy half of the font-shift section (criteria 1–2).

### U2 — Gate determinism + re-copy line + remedy row

Owns:
- `.claude/skills/dev-build-astro/scripts/verify-first-paint.js` (D3, D4)
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (D5)

Verifies with: `test:sb-hero-first-paint` whole (criteria 1, 2, 4).

Docs affected: `subroutines/phases/post-build-gate.md` (remedy row). `libraries/motion-mount-guide.md` is named by the printed line, not edited. No agent docs affected.

## Verification per done-criterion

| # | Boundary / state before→after | Failure it catches | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Gate run on `/font-shift` dist; before: pre-leaf observer, post-swap armed item hidden in view → `FIRST_PAINT_HIDDEN`; after: kit observer, item revealed → ok | Observer that measures before fonts settle (the #776 bug) | `bun run test:sb-hero-first-paint` | minutes (~3) | Any change to the observer, the gate, the fixture page/font, or the pre-leaf copy |
| 2 | Three cold gate runs per copy; before: every run measures (no route-verdicts exists; pass-A trace proves measurement); stored-verdict skip prints `ok` while unmeasured → probe fails | Verdict reuse masking a real measurement; nondeterminism | `bun run test:sb-hero-first-paint` | same run | Same inputs; plus `first-paint-reuse` landing must keep these cold runs (design note) |
| 3 | Kit↔pin byte compare in `test:mpa-navigation` (KIT_OBSERVER_DRIFT); `init-failure` fixture roll-back and `reduced-motion` fixture through `test:sb-motion-astro`; kit shape through `validators:verify-motion-vocabulary-fixtures` | Drifted pin, broken rollback/reduced-motion, contract drift | `bun run test:mpa-navigation`; `bun run test:motion-coverage`; `bun run validators:verify-motion-vocabulary-fixtures` | minutes (mpa is the long pole, ~15–20) | Observer, fixture or vocabulary changes |
| 4 | Old-copy run prints the line once, after findings; `font-shift-no-recopy-line` run (old dist copy, kit-equal src copy) prints none and its `FIRST_PAINT_*` lines are byte-identical to the old run's | Cause-guessing text, line-before-findings, extra failing condition | `bun run test:sb-hero-first-paint` | same run | Gate print path or line wording changes |

Condition checks traced from decisions (each shown red at planning where a product violation can exist on this base; the recorded red output below stands where it cannot):

- C1 (finding names the moved item at the fold viewport): decision = page design (swap moves the item). Violation demoed: `@font-face` commented out → no swap, item never crosses the fold, run prints `first-paint: ok (1 routes x 2 viewports)`, `expectFinding(...1440x900, font-shift-item)` fails. Recorded.
- C2 (three cold runs, measured each): decision = gate must measure, never reuse. Violation demoed: gate copy patched to replace `/font-shift` with `/` → prints `first-paint: ok`, writes only `index-*` traces, `measured()` (pass-A trace existence) fails. Recorded.
- C2 (old copy fails all three, kit passes all three): decision = font hold makes the pre-swap measurement deterministic. Violation on main shown by the intended red itself: without the hold, all three old runs pass (`first-paint: ok`). The deferred-arm violation (arm before fonts settle) cannot run on base — the new observer does not exist yet; covered post-land by the same three-run asserts.
- D2 teardown-cancellation (`seq === initSeq`): no criterion case can reach a pending-arm race on a static fixture page (single init per load, no pagehide before fonts.ready). Traced: unreachable at the case level on these inputs; the mpa e2e trace spec asserts arm mutations after persisted pageshow, exercising re-init but not a race loss. No case added — criteria don't name it (per design: D2/D3 carry no separate test).
- C4 (line once, after findings, absent on byte-equal copy, no new failing condition): the product line does not exist on base, so no violation can be demoed; the committed asserts cover all four conditions directly (count, index after last finding, zero on equal copy + zero on kit run, byte-identical finding lines). Kit-copy runs currently pass on base with the old observer — expected; they verify nothing until U1+U2 land.

## Planned-test red output

`akrogon run-check --name font-shift-case2 -- bun run test:sb-hero-first-paint` → exit 1 (kept log: `implementation/check-font-shift-case2-1795210770155-2170551.log`):

```
[FAIL] gate case font-shift-old run 1: exit 0 :: first-paint: ok (1 routes x 2 viewports)
[FAIL] gate case font-shift-old run 2: exit 0 :: first-paint: ok (1 routes x 2 viewports)
[FAIL] gate case font-shift-old run 3: exit 0 :: first-paint: ok (1 routes x 2 viewports)
[FAIL] gate case font-shift-no-recopy-line: exit 0 :: first-paint: ok (1 routes x 2 viewports)
```

All 26 pre-existing cases PASS on the same run; `font-shift-kit` runs pass on base (old observer + no hold is correct-looking by accident — meaningless until product lands). An earlier run (`check-font-shift-case-*.log`) showed all cases red with `FIRST_PAINT_PLAYWRIGHT_MISSING` — infrastructure gap, fixed by `bun install --frozen-lockfile --backend=copyfile` (configured setup), not a leaf red.

Test commit: `e93f4d5420` (run.js + pre-leaf observer + page + woff2, before any product code).

## Standing-design notes

- No model or outside stage; every check is local Chromium/node. No re-record, no grant.
- `first-paint-reuse` edits this gate too and lands after this leaf; whichever lands second keeps criterion 2's cold runs (route-verdicts reuse changes the ok line shape — `ran N, reused M` — so the suite's `first-paint: ok` assert tolerates that wording).
- Serial-solo does not apply: one wave holds two units.
