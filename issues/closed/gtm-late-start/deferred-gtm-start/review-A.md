# Review A: deferred-gtm-start

Base: `6c41df5204dd4388ce05b8d054e482157a3a467c`. Reviewed head: `5fd826224fe27c43dc5aea93dd17b7494309abb5`. Diff: 8 files, +383/-12 (gtm.md + lead-trigger harness).

## Judged

- `gtm.md` `### 1` component: `startGtm()` guards on `gtmStarted` (idempotent), owns the `{'gtm.start', event:'gtm.js'}` push and the `googletagmanager.com/gtm.js?id=` `.src` assignment `verify-consent-lifecycle.js`'s `DYNAMIC_LOADER_PATTERN` requires; `ns.html?id=` noscript keeps `verify-analytics-id.js`'s ID source. Triggers match the locked drawing: `load`+1500 ms, once-listeners for the four named inputs, `DOMContentLoaded` gated on `has('form')` — semantics identical to `initStatusLead`'s `params.get('form')` (absent → null; bare `?form` → `''` falsy; `?form=x` → present). `document.head.appendChild` == `insertBefore` post-parse. `#786` comment sources the constant; recorded costs sit in Notes outside the fence.
- Ordering claim verified against `generate-status-pages.mjs`: the `is:inline slot="head"` seed inlines `initStatusLead` + call into the generated page's head after `<Analytics />`; `initStatusLead` pushes the lead at parse, `start()`'s push happens at DCL or later — `dataLayer` order holds by script order and by stub replay.
- `run.js`: extraction slices `gtm.md`'s astro fence and fills the exact placeholder comment from `consent-lifecycle.md`'s `### 2` javascript fence — never hand-copied, asserts granted-form + placeholder presence. Extracted phase runs after `defer_gtm` (which needs the fixture's own component) and restores `Analytics.astro` in `finally`. Gates run `<project> --analytics-config-path --dist-root` under `mintBrowserRuntime` with `shim/blepsis` ahead of PATH; the shim resolves the real binary first, `set -eu` fails loudly, and only injects the project-served `/gtm.js` stub after a successful navigate — the same container-global emulation `verify-script-execution`'s own fixtures use.
- `extracted-gtm.spec.ts`: `page.clock` freezes timers, so hits before `fastForward` are necessarily the DCL path and `fastForward(60000)` proves the timer cannot add a request; repeat visit reads the second document's own `dataLayer` (no `form_name` push) and `__leads` after the timer — the per-document reset is correctly handled.
- Diff respects exclusions: `kit/status-lead.js`, `generate-status-pages.mjs`, `ga4-direct.md`, `verify-*.js` gates, `defer_gtm` variant and `shared-gtm-deferred.spec.ts` all untouched; no consumer-repo edits.
- Doc check: `gtm.md` body is the affected doc and was updated (checklist reworded, layout comment, Placement Notes, cost list in Notes). `kit/status-lead.js`'s "before gtm.js executes" comment stays accurate. No `AREA.md` in diff. No other doc page names this behavior.
- Evidence: `check lead-trigger-green2: 0` — 8 extracted cases pass; shared-gtm ×2, distinct-ga4 ×2, owned-none ×2, formspark-wired ×3, shared-gtm[defer_gtm] ×1 pass; three dist gates exit 0 on the extracted build. `check gate-selftests: 0`. `verify leaf 5fd826224f: green`. Two test-expectation corrections in own commits with `Test-Change` trailers and red logs cited (`lead-trigger-implement`, `lead-trigger-green`).
- No model-choice steps, no paid launches, no env needs, `grants[]` empty — nothing to audit.
- Nits: none held.

## Verdict: ready
