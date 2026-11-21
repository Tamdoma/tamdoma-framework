# Implementation report: deferred-gtm-start

Mode: serial-solo (plan holds one unit; no workers, no sub-briefs).

Base: `6c41df5204dd4388ce05b8d054e482157a3a467c` (AKROGON_BASE). Head after the second check.repair: `0781edba7`. Refresh: fetched origin, rebase no-op, base unchanged.

## Changed files

- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — `### 1` component: parse-time IIFE replaced by idempotent `startGtm()` owning the `{'gtm.start', event:'gtm.js'}` push and the `googletagmanager.com/gtm.js?id=` `.src` assignment; triggers `load`+1500 ms (`#786` source comment), `{once:true}` pointerdown/keydown/scroll/touchstart, and `DOMContentLoaded` when `location.search` has `form`. Layout comment, Placement Notes, Validation checklist and Notes updated; recorded costs list added to Notes. Commit `ca538b8d92`.
- `.claude/skills/dev-build-astro/test/lead-trigger/run.js` — extraction from `gtm.md`/`consent-lifecycle.md` fences, extracted-component phase on shared-gtm (build, spec, restore), three dist gates under an isolated `mintBrowserRuntime` env with `shim/blepsis` on PATH. Commit `3bd42ff737`.
- `.claude/skills/dev-build-astro/test/lead-trigger/e2e/extracted-gtm.spec.ts` — 8 cases: idle timer, 4 inputs, `?form=` DCL order + repeat visit, direct visit, consent-before-`gtm.js`. Commits `3bd42ff737`, `d47b4d5e1f`, `5fd826224f` (two test corrections, see below), `435788654` (check.fix timing-structure correction).
- `projects/shared-gtm/`: `astro.config.mjs` (buildOrigin integration), `build-origin.cjs` (byte copy of `kit/pattern-build-origin.cjs`), `analytics-config.yaml` (gtm / mode none / granted / `[us]`), `public/gtm.js` (container-global stub). Commit `3bd42ff737`; B's repair `9d828578ec` made `public/gtm.js` the intercepted response and removed `shim/blepsis`.

## Test corrections (exception: one wrong expectation, own commit, Test-Change trailer)

1. `d47b4d5e1f` — `expect(gtmHits).toHaveLength(1)` right after `waitUntil:'domcontentloaded'` was wrong: the routed hit lands a tick after goto resolves. Replaced with `expect.poll(...).toBe(1)`; the frozen clock still makes any pre-fastForward hit the DCL path. Red log: `check lead-trigger-implement: 1`.
2. `5fd826224f` — repeat-visit expected `getLeads()` length 1, but `__leads` is per-document; after the second navigation it resets. Now reads the second document's dataLayer (no `form_name` entry) and asserts `__leads` empty after the timer fires. Red log: `check lead-trigger-green: 1`.

## check.repair (review-B verdict fix)

B repaired F3 (`9d828578ec`: the blepsis browser routes `googletagmanager.com/gtm.js` to the built fixture response before gate navigation; `shim/blepsis` removed) and F5 (`bf75047c5e`: early-leaver note qualified, #786 figures moved to Notes). Handed to A: F1, F2, F4.

- F1/F2 — `435788654` restructures the spec's timing proof (test correction, own commit, `Test-Change` trailer). `holdWindowLoad(page)` routes one pending image injected by `addInitScript` so `load` stays pending through `domcontentloaded`; `page.clock.pauseAt` freezes clock time; `release()` resolves the route so `waitForLoadState('load')` anchors the 1500 ms timer at the real load boundary. A 400 ms real `settle()` wait after the timer step separates a second dispatch from late route delivery. The `?form=` hit is asserted while load is still held, so it is the DOMContentLoaded start.
- Red evidence for the corrected expectations: `check lead-trigger-tempedit2: 1` (moving the `?form=` start into the `load` handler fails only the DCL case at its held-load assertion) and `check lead-trigger-tempedit3: 1` (arming the timer at DOMContentLoaded instead of load fails both boundary cases — a pre-load hit lands inside the 60 s held fast-forward).
- F4 — `run-check` scrubs env (copied/pass_env lists; `akrogon.yaml` has none), so `TAMDOMA_DIAGNOSTIC_RERUN=1` cannot reach a checked command. The traced final run executed the same command directly (`TAMDOMA_DIAGNOSTIC_RERUN=1 bun run test:lead-trigger`, exit 0) and its traces were copied into the leaf before anything could remove them: `implementation/traces/` holds 18 trace.zip files, one per case across all six specs including the 8 extracted cases (`traces/shared-gtm-extracted-/`).

## check.repair round 2 (F1 boundary expectation)

B's recheck reproduced a 1499 ms loader passing all eight cases (async `gtmHits` sampling could not see the dispatch). `0781edba7` adds a synchronous check at each pre-deadline point: `hasLoaderScript(page)` asserts no `script[src]` exists in the current document — the loader creates the element before its request can be dispatched — while the routed-request count stays the +1500 ms assertion. Applied at all three +1499 ms points (ordinary, repeat thank-you, direct thank-you) and both pre-load points.

- Red evidence: `check lead-trigger-1499red: 1` — the same 1499 ms break now fails exactly the three +1499 ms cases (B's `check-lead-trigger-review-1499` log passed all eight on the same break).
- Green: `check lead-trigger-fix2: 0` on `0781edba7`; `verify leaf 0781edba7: green`. Fresh traces for the corrected spec replaced `implementation/traces/` (18 trace.zip, exit-0 traced run).

## Proof results

- C1–C3, C5 + gates: `akrogon run-check --name lead-trigger-green2 -- bun run test:lead-trigger` on `5fd826224f` → `check lead-trigger-green2: 0` (all 8 extracted cases pass; shared-gtm ×2, distinct-ga4 ×2, owned-none ×2, formspark-wired ×3, shared-gtm[defer_gtm] ×1 all pass; verify-consent-lifecycle/analytics-id/script-execution exit 0 on the extracted dist). Wall time ~4.5 min.
- C4 self-tests: `akrogon run-check --name gate-selftests -- sh -c 'bun run test:sb-consent-lifecycle && bun run test:analytics-id-gate && bun run test:script-execution-gate'` → `check gate-selftests: 0`. Wall time ~1 min.
- `akrogon verify` on `5fd826224f` → `verify leaf 5fd826224f...: green` (cheap suite). Wall time ~11 min.
- Post-repair: `check lead-trigger-fix1: 0` (corrected spec green, same coverage), `check lead-trigger-fixgreen: 0` (checked green on `435788654`).
- Earlier reds: `check lead-trigger-plan-red: 1` (plan-era red on main component, all 8 cases), `check lead-trigger-tempedit: 1` (condition reds: consentIdx -1 / duplicate injection), `check lead-trigger-implement: 1` (assertion corrected), `check lead-trigger-green: 1` (repeat-visit expectation corrected), `check lead-trigger-tempedit2: 1` and `check lead-trigger-tempedit3: 1` (deliberate doc breaks proving the corrected expectations). No remaining red with a cause in the diff.

## Decisions held / notes

- `for (const evt of [...])` loop for listener registration — one line per event would be four lines; the loop is the smaller diff and identical behavior.
- `dl` param dropped from the injection (`l` is always `'dataLayer'`, `dl` was always `''`).
- No `gtag` on `window`: Astro wraps each `is:inline`+`define:vars` script in an IIFE, so `gtag` is local to the first script; the consent block only works there (temp-edit evidence: consentIdx -1 via ReferenceError).
- SPA ordering: `dataLayer` queues ahead of `gtm.js` by design; nothing needed (plan D5).
- Known limitation preserved: deferred start has recorded real costs (early leavers, first-tap conversions, Conversion Linker on ad bounces, GA4 engagement shift, Lighthouse variance) — text in Notes, untested by design.

## Unverified criteria

None. All five done-criteria proven green on `0781edba7`; Playwright traces for every case preserved under `implementation/traces/`.
