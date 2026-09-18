# Brief 1: Layout template, kit listeners, Check 23 inversion

## 1. Goal

Convert the kit layout and its remaining kit listener to the MPA init contract, and invert architecture Check 23 so it fails router-bearing layouts and passes the MPA shape. Plan decisions D1, D2, D3, D5.

## 2. Numbered acceptance criteria

1. `kit/pattern-layout-template.astro` contains no `astro:transitions` import, no `<ViewTransitions />`/`<ClientRouter />`, no `enableViewTransitions` prop, no `transition:persist`/`transition:animate` attributes, and no `DOMContentLoaded`→`astro:page-load` bridge script.
2. The layout script initializes on `DOMContentLoaded`, re-runs on `pageshow` only when `event.persisted` is true, and tears down on `pagehide`; `init()` calls `initMotion()`; no `astro:page-load` or `astro:before-swap` listeners remain.
3. `kit/typed-header-template.astro` uses the same listener contract (`DOMContentLoaded` + `pageshow`-persisted), keeping its `data-typed-nav-ready` idempotency guard.
4. `scripts/lib/architecture/motion-check.js` Check 23 fails a layout importing `ViewTransitions` or `ClientRouter` from `astro:transitions` or rendering them; passes a layout importing only non-router helpers (`fade`, `slide`) from `astro:transitions`; requires `DOMContentLoaded` init, `pageshow`-persisted re-run, `pagehide` teardown; keeps the existing app.css/motion.css/reduced-motion/component-IntersectionObserver assertions.
5. `verify-astro-architecture.js` gains a `--self-test-motion-mount` self-test with three fixtures: MPA pass, router-bearing fail, helper-import pass; the self-test passes.
6. Check 23's description string in `verify-astro-architecture.js` (:22) no longer says "View Transitions teardown".

## 3. Read-first list

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` (whole file)
- `.claude/skills/dev-build-astro/kit/typed-header-template.astro` (:310-365)
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` (whole file)
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` (:120-200 self-test pattern, :643-651, :709-720)
- `.claude/skills/dev-build-astro/test/layout-head-slot-fixtures/` — fixture layout pattern to copy
- `~/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `kit/pattern-layout-template.astro`: remove router import/prop/emission/transition attrs/bridge; rewrite script block to D1 contract; update header comment and the "INLINE SCRIPT COMPLIANCE" comment to MPA wording.
- `kit/typed-header-template.astro`: replace `document.addEventListener('astro:page-load', initTypedNav)` with `DOMContentLoaded` + `pageshow`-persisted listeners.
- `scripts/lib/architecture/motion-check.js`: replace the three layout regex assertions with: (a) fail on `import { ViewTransitions }`/`import { ClientRouter }` from `astro:transitions` or `<ViewTransitions`/`<ClientRouter` usage; (b) require `document.addEventListener('DOMContentLoaded', init)`; (c) require `pageshow` listener gated on `persisted` calling `init`; (d) require `pagehide` listener calling `teardownMotion`; keep `initMotion()` call requirement and all CSS/component assertions.
- `scripts/verify-astro-architecture.js`: add `runMotionMountSelfTest` following `runLayoutHeadSlotSelfTest` (:127-141) writing fixture projects to `os.tmpdir()` like `runSitemapFinalizerSelfTest` (:143-165); register `['--self-test-motion-mount', runMotionMountSelfTest]`; update Check 23 description at :22.
- Fixture projects for the self-test need: `src/layouts/BaseLayout.astro`, `src/styles/app.css` (one `@import "./motion.css" layer(components)`), `src/styles/motion.css` (with `prefers-reduced-motion` query), `src/components/` (empty or no IntersectionObserver).

## 5. Do-not, reasons and exceptions

- Do not touch `scripts/lib/mockup-prefix/`, `scripts/verify-mockup-prefix.js`, or `scripts/fixtures/mockup-prefix/` — brief 2 owns them.
- Do not touch any `.md` docs — briefs 3 and 4 own them.
- Do not change the `initMotion`/`teardownMotion` signatures in `kit/pattern-motion-observer.js` — `initMotion` already calls `teardownMotion()` internally, which is what makes re-init idempotent.
- Do not add a `pagehide`/`pageshow` requirement to component-level scripts — the contract lives at layout level only.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

Restated: stay inside the four files above plus the new self-test fixtures; any conflict with the plan returns as a mismatch, not a scope change.

## 6. Ordered steps

1. Write the three motion-mount fixtures and `runMotionMountSelfTest` in `verify-astro-architecture.js`; run it — red (current check expects `astro:page-load`). Criteria 5.
2. Rewrite `motion-check.js` Check 23 assertions; run self-test — green. Criteria 4, 5, 6.
3. Edit `pattern-layout-template.astro` per D2. Criteria 1, 2.
4. Edit `typed-header-template.astro` listener. Criterion 3.
5. Run the commands in section 7.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

```
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-motion-mount
```

## 8. Done-when, evidence and report

All six criteria hold; self-test output pasted showing pass for MPA + helper-import fixtures and fail for router fixture; `hooks:parity` and `contracts:verify` output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
