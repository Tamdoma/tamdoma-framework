---
leaf: astro-mpa-generation
slot: B
phase: check.review
base: 0bde7fe637326d74c36e718787f5623dc61b7549
head: 778bf8468
---

# Review B — astro-mpa-generation

## Scope checked

Diff `0bde7fe..778bf8468` (~84 files, +3414/−584): dev-build-astro kit templates, motion-check.js, mockup-prefix lib + verifier + fixtures, subroutine/library docs, arch-create-analytics-config defaults, new `test/mpa-navigation/` Playwright fixture, root package.json.

Verified against plan.md D1–D10, design.md exclusions, and done criteria 1–10.

## Findings

### F1 — Fix — `run.js` omits the `motion-coverage` gate

`test/mpa-navigation/run.js` invokes 14 gates; `verification-gates.json` defines 15. `verify-motion-coverage.js` is never run. Done criterion 6 requires "existing verification gates pass" — the gate exists, passes on the fixture (`motion-coverage: ok`, verified locally), but the runner does not demonstrate it.

Evidence: `run.js` gates array lists `mockup-prefix` last; no `motion-coverage` entry. `verification-gates.json` line 60 defines `"id": "motion-coverage"`.

Fix: add `['motion-coverage', 'node', [scriptsDir + '/verify-motion-coverage.js', here]]` to the gates array.

### F2 — Nit — stale `ClientRouter.js` comment in config template

`kit/pattern-astro-config-template.mjs:93` still reads `// This prevents: document → ClientRouter.js → styles.css chain`. The router no longer exists in generated output; the comment describes a chain that cannot occur. Cosmetic.

### F3 — Nit — quickref SPA example pairs `spa_mode: false` with the SPA listener

`arch-create-analytics-config/kit/quickref.md` SPA Tracking section shows `spa_mode: false  # MPA default` then "Build skill will implement:" followed by the `astro:page-load` listener — which only applies when `spa_mode` is true. The example config contradicts the shown output. Cosmetic; consider `spa_mode: true` in the example or a note.

## Verified clean

- Layout/header templates: router import removed, `enableViewTransitions` prop gone, DOMContentLoaded + persisted-pageshow + pagehide triple present, init idempotent via `data-*-ready` guards.
- Check 23 inversion: router import/tag fails, `fade`/`slide` helper imports pass, MPA triple required; `--self-test-motion-mount` covers all three cases.
- mockup-prefix: `bridgeMarkers` detection correct (inline non-module script containing both `DOMContentLoaded` and `astro:page-load`); router violation fails on router OR bridge; 26 fixtures stripped; `bridge-emitted` negative fixture added; kit template correctly emits no `astro:transitions` import.
- Docs: `view-transitions-guide.md` rewritten to CSS `@view-transition` at-rule with reduced-motion opt-out; router-only directives marked out of scope; `build-mockup.md`, `verification-gates.md`, `whole-skill-default.md` updated; no stale `astro:page-load`/`ViewTransitions` references remain outside intentional `spa_mode: true` branches and router-only documentation.
- Analytics: `spa_mode` default `false` in schema, quickref, analyze-requirements; no import inference in apply-config; non-SPA branches emit `pageshow`+`persisted` re-measurement (D8).
- Fixture: composition-only pages, byte-equal `sitemap-finalizer.cjs`/`site-url.cjs`, `NoBfcache` unload-listener forces reload on `/about`, Playwright stubs `gtag/js` via route interception while real request is emitted for `verify-script-execution`; spec asserts doc identity via `__doc_id`, persisted flags, single `config` per navigation including bfcache restores, no loader refetch on restore, menu/form single-flight after each transition.
- `test:mpa-navigation` exits 0 with all 14 listed gates passing (F1 covers the 15th).

## Verdict

One Fix (F1), two Nits. Not clean — return for repair.
