# Plan: deferred-gtm-start

## Read-first

- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — the component under edit ("### 1. Create Analytics Component"), its checklist and Notes.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` "### 2. Map Consent Defaults" — consent-default fill source.
- `.claude/skills/dev-build-astro/kit/status-lead.js` — `initStatusLead`; the `form` param reader; unchanged.
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js`, `e2e/helpers.ts`, `e2e/shared-gtm.spec.ts`, `e2e/shared-gtm-deferred.spec.ts` — harness, gtm.js stub, existing cases.
- `.claude/skills/dev-build-astro/test/lead-trigger/projects/shared-gtm/` — fixture project (Analytics.astro, analytics.public.json, astro.config.mjs).
- `.claude/skills/dev-build-astro/test/ga4-click-binding/run.js` — `extractHandlerSource` extraction precedent.
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — gate block + `mintBrowserRuntime` precedent.
- `.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` and `.claude/skills/dev-build-emdash/test/fixture/public/gtm.js` — local stub precedents; `script-execution`'s `containerGlobal` is always satisfied by a local stub, never real Google.
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, `verify-analytics-id.js`, `verify-script-execution.js`, `scripts/lib/dist-dir.js` — `--dist-root` contract needs matching `.build-origin.json` / `.build-published.json`.
- `.claude/skills/dev-build-astro/scripts/generate-status-pages.mjs` — `is:inline slot="head"` lead seed ordering.
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — integration that stamps the build record.

## Decisions

- D1 — `start()` shape (locked design): the second inline script defines `start()` which owns the `{'gtm.start', event: 'gtm.js'}` dataLayer push and the `j.src = 'https://www.googletagmanager.com/gtm.js?id=' + i` injection (the exact `DYNAMIC_LOADER_PATTERN` literal `verify-consent-lifecycle.js` requires). One `started` flag makes it idempotent; a second call returns early.
- D2 — Trigger set (locked): `window 'load'` → `setTimeout(start, 1500)`; `pointerdown`, `keydown`, `scroll`, `touchstart` on `window`; `document 'DOMContentLoaded'` gated on `new URLSearchParams(window.location.search).has('form')` — `params.get('form')` falsy check equivalent to `initStatusLead`'s reader (`params.get('form')` absent → null; a bare `?form` returns `''`, treated absent the same way in both). One listener arm per event, `{ once: true }`.
- D3 — Constant: `1500` once, comment `#786 measured LCP`. Kept inline per correction ("the component keeps only the constant's source comment").
- D4 — Consent default stays in the first script, before `start()` (locked binding avoidance). Harness fills the `// Insert analytics/consent-lifecycle output here before GTM loads.` placeholder.
- D5 — SPA ordering (answers "Open for the plan"): no ordering needed. `start()` only delays the container request; `dataLayer` is a queue, so `spa_mode`'s `astro:page-load` page_view pushes sit ahead of `gtm.js` and the container replays them. No code change.
- D6 — Harness extraction: `run.js` reads `gtm.md`, slices at `### 1. Create Analytics Component`, takes the first ` ```astro ` block, replaces the exact placeholder comment with the first ` ```javascript ` block under `consent-lifecycle.md` `### 2. Map Consent Defaults` (the `granted` block — matches the fixture's `mode: none, default: granted`), writes it over `projects/shared-gtm/src/components/Analytics.astro`, builds, specs, then restores the file in `finally`. Never a hand-written copy.
- D7 — Phase order in `run.js`: extracted phase runs AFTER the `defer_gtm` phase, which needs the fixture's own consent-gated Analytics.astro.
- D8 — Controlled clock: Playwright `page.clock` (installed before `goto`; `@playwright/test` 1.63). `fastForward(1500 - 1)` → zero hits; `fastForward(1)` → one hit. After an input, `fastForward(60000)` must add none.
- D9 — Criterion-3 timing: `waitUntil: 'domcontentloaded'` returns after DCL handlers; the `?form=` hit must already be 1 and the `dataLayer` must hold consent < lead < `gtm.js`. DOM-event timing comes from `performance.getEntriesByType('navigation')` (`domContentLoadedEventEnd` < hit < `loadEventEnd`); asserted via hit count + `dataLayer` order, which also separates DCL from parse-time injection (parse injects `gtm.js` BEFORE the lead push).
- D10 — Gates: `projects/shared-gtm` gains `analytics-config.yaml` (`container.type: gtm`, `public_id_sink` → `analytics.public.json`/`gtm_container_id`, `privacy.consent: {mode: none, default: granted, regions: [us]}`), `build-origin.cjs` (byte copy of `kit/pattern-build-origin.cjs`) wired into `astro.config.mjs`, and `public/gtm.js` (local stub, emdash shape). The three gates run on the built dist with a `mintBrowserRuntime` env.
- D11 — `containerGlobal` under blepsis: blepsis cannot intercept `www.googletagmanager.com` and no fixture may hit real Google. `test/lead-trigger/shim/blepsis` (prepended to gate `PATH`, `LEAD_TRIGGER_REAL_BLEPSIS` = absolute real binary resolved before) forwards every call, and after each successful `navigate` evaluates `(…createElement('script'); s.src='/gtm.js'; append…)` so the project-served stub sets `window.google_tag_manager` — the same emulation `script-execution`'s own fixtures use (`script src="/gtm.js"`). The real loader request is what `loaderMatch` reads in `blepsis network` output.
- D12 — Events: `pointerdown` via `page.mouse.down()`, `keydown` via `page.keyboard.press('a')`, `scroll` via `page.evaluate(window.scrollBy)` after shrinking the viewport below content height (asserts `scrollY > 0`), `touchstart` via a dispatched `TouchEvent` on `document` (real event object through the real listener; no fake-clock or stubbed function calls).
- D13 — `noscript` iframe, SPA/persisted page_view scripts, CTA delegation, Layout notes kept; only wording that claims the container loads at parse / "must be early in <head>" is updated. Recorded costs go to `gtm.md` Notes outside the fence.
- D14 — `verify-script-execution.js`, `verify-consent-lifecycle.js`, `verify-analytics-id.js`, `kit/status-lead.js`, `generate-status-pages.mjs`, `defer_gtm` variant and `shared-gtm-deferred.spec.ts` unchanged.

## Units / waves

U1 (only unit, serial-solo per implement-issue rule; every path is shared):

- Owns: `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/test/lead-trigger/{run.js,e2e/extracted-gtm.spec.ts,shim/blepsis,projects/shared-gtm/{astro.config.mjs,build-origin.cjs,analytics-config.yaml,public/gtm.js}}`.
- Doc checklist: `gtm.md` body (component, checklist lines "dataLayer initialized BEFORE GTM script loads" → reworded to the deferred start, "must be early in <head>" layout comment, Placement Notes, "## Document GTM Setup" nothing to change, Notes gains the cost list). No agent doc affected; `kit/status-lead.js` comments stay (the param name agreement is covered by criterion 3).
- Content: (a) rewrite the loader script inside `gtm.md`'s fenced component to `start()` + triggers, consent block ahead of it; (b) `gtm.md` Notes records the costs (early leavers, first-tap native click conversions, late Conversion Linker on fast ad bounces, GA4 engagement shift on rebuild, Lighthouse run-to-run variance) and the `#786` source for 1500 ms; (c) extraction + fill + new spec + gates in run.js as D6–D11.

## Criterion → proof map

- C1 (idle): Playwright resource log `gtmHits` on `/contact` built with the extracted component; `page.clock` controls `setTimeout`. State before/after: hits 0 through load+1499 ms, 1 at +1500. Catches: parse-time injection, wrong timer base, double request. Proof: `bun run test:lead-trigger`, spec `e2e/extracted-gtm.spec.ts`, test `ordinary page requests gtm.js once, 1500ms after window load`. Size: minutes (suite). Rerun: any gtm.md or run.js change. Shown failing on main: main's `gtm.md` injects at parse → hits > 0 before +1500.
- C2 (inputs): same harness; `<input> before the timer requests gtm.js once; timer adds none` for each of pointerdown/keydown/scroll/touchstart before the timer → exactly 1 hit; `fastForward(60000)` adds none. Catches: missing listener, missing once/idempotence, timer still firing. Same command. Shown failing on main: parse injection means hits > 0 before input.
- C3 (thank-you): `thank-you ?form= requests gtm.js at DOMContentLoaded after the lead push` — `/thank-you/?form=contact` `waitUntil:'domcontentloaded'` → exactly 1 hit; `dataLayer` indices consent(≥0) < lead < `gtm.js`; `__leads` = 1 `{form_name:'contact'}`; repeat `?form=` visit adds no lead and takes the timer path (strip → `has('form')` false → 0 hits until fastForward); `direct thank-you visit without form uses the timer` likewise. Same command. Shown failing on main: parse injection puts `gtm.js` before the lead and requests before DCL.
- C4 (consent order + gates): `consent default precedes the gtm.js message in dataLayer` (consent < `gtm.js` index on the built page); then inside the same `bun run test:lead-trigger` phase `node .claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, `verify-analytics-id.js`, `verify-script-execution.js` each as `<projectDir> --analytics-config-path <cfg> --dist-root <dist>`; plus unchanged `bun run test:sb-consent-lifecycle`, `bun run test:analytics-id-gate`, `bun run test:script-execution-gate`. Catches: fill in wrong slot, consent after loader, broken dist contract, missing container global/request. Consent-order red shown via temporary edit (placeholder moved after the `gtm.js` IIFE → `consentIdx -1`); gate self-tests already green on main (readiness proofs).
- C5 (unchanged cases): `distinct-ga4`, `owned-none`, `shared-gtm[defer_gtm]` cases of `bun run test:lead-trigger`.

## Condition-trace (D-checks)

- "consent default precedes start()" → D4 → order index case. Surface note: Astro wraps each `is:inline`+`define:vars` script in its own IIFE, so `gtag` is visible only inside the first script — the placeholder position itself forces the consent block before `start()`; a consent fill inside `start()` would need `dataLayer` direct and is a deviation from the doc's marked slot. Breakable by moving the placeholder after the `gtm.js` push → temp edit shown red (consentIdx -1, `gtag` ReferenceError).
- "exactly one request; second start() does nothing" → D1 → hit-count assertions; breakable by missing guard → temp edit on `gtm.md` (duplicated IIFE) shown red.
- "timer adds none after input" → D2 once-set → `fastForward` tail assertion; on old code naturally red.
- "form param triggers at DCL, not earlier, not via timer" → D2 → hit-at-DCL + order; on old code naturally red.
- "repeat visit / direct visit take timer" → initStatusLead strip ordering (listener checks live `location.search` at DCL, after parse-time strip) → covered by C3 cases; the strip happens at parse, the DCL check after → holds by script order, no separate case needed beyond the repeat-visit nav.

## Evidence notes

- Model-choice: none — no model or outside call; all mechanical.
- Limitations preserved: the recorded costs list is text read by review, untested by design.
- Proof machinery: all runners exist at base (`node`, `bun run`, `bunx playwright`, `bunx astro`, `blepsis` on PATH). The shim is a test asset, not new proof machinery: the criterion's runner is unchanged `bun run test:lead-trigger`.
- Restart boundaries: none needed (single harness run).

## Run records

- `check lead-trigger-plan-red: 1` — `akrogon run-check --name lead-trigger-plan-red -- bun run test:lead-trigger` on unmodified `gtm.md`: all 8 extracted cases red on the extracted main component.
  - C1: `expect(gtmHits).toHaveLength(0)` got 1 — main requests `gtm.js` at parse. Failing-on-main evidence, criterion 1.
  - C2 ×4 (pointerdown/keydown/scroll/touchstart): same `hits=1` before input — the input produces no second request and the "timer adds none" tail is unprovable on main; red as designed.
  - C3: `leadIdx(2) < gtmIdx(1)` fails — main pushes `gtm.js` before the thank-you lead; hit count at DCL was already 1 (parse, not DCL).
  - Direct `/thank-you/`: `hits=1` at DCL — parse injection, not timer.
  - Consent-order case (old component): consent index 0 < `gtm.js` 1 < lead 2 — the consent-before-start half holds on main (placeholder sits in script 1); the case still went red on the lead-order assertion.
  - Gates initially failed `MODULE_NOT_FOUND js-yaml` — the worktree had no `node_modules`; fixed by `bun install --frozen-lockfile --backend=copyfile` (environment, not a leaf defect).
- `check lead-trigger-tempedit: 1` — `bun run test:lead-trigger` with temp `gtm.md` edits (consent placeholder moved after the `gtm.js` IIFE + duplicated injection IIFE), discarded after:
  - Consent-order red: `consentIdx -1` — the fill inside the second IIFE threw `gtag` ReferenceError, proving the case detects a consent block landing after/outside the first script.
  - Timing/order cases stayed red (parse injection still present).
  - All three dist gates exited 0 on the extracted dist in the same run (consent-lifecycle, analytics-id, script-execution via the shim) — green baseline for criterion 4's machinery.
- Test commit: `3bd42ff73` on `deferred-gtm-start`, `Test-Change` trailers per touched test path.

## Implementation notes

- 2026-11-21: For C4 and the design's no-outside-call requirement, attach the installed Playwright browser routing to the isolated Blepsis browser before the gate navigates. Fulfill the GTM request with the built fixture script.
