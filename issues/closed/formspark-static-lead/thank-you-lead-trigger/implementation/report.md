# Implementation report: thank-you-lead-trigger

Base: `bb020aacf48ecc6b84f452ce777a9d4b6efe067d`
Head: `cdfacc71961ea8a496e13f037e757fc5bef10bea` (`thank-you-lead-trigger: Page View trigger + session dedupe for generate_lead`)

Four sequential workers (briefs 1-4 in `implementation/`), B ran the full suite and remaining checks.

## Changed files and reasons

### Goal mapping (brief 1)
- `.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md` — `form_submission` row → `generate_lead` / Page View / thank-you path + `form=` query; Form Submission spec replaced by Page View spec; `{{Form Element}}` note scoped to `custom` goals.
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` — 2a resolves `form_submission` to `pageview` + `thank_you_path` (default `/thank-you/`); 2b Page View trigger payload (equals `{{Page Path}}` + contains `{{Page URL}}` `form=`); 2c lead tag with `eventParameters` `form_name`/`form_location` + `tagFiringOption: oncePerEvent`; step 3 emits `dlv - form_name`/`dlv - form_location`; usage example updated.
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — keyword row maps `form_submission` to thank-you path, not `form[data-track-form]`.
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` — example trigger now the Page View shape.
- `.claude/skills/arch-create-analytics-config/kit/goals-schema.yaml` — optional `thank_you_path` on goals; example uses it.

### Listener/config deletions + seed (brief 2)
- `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md` — `submit` listener deleted; setup doc drops `CE - form_submit`, adds `dlv - form_location` and the Page View trigger + `oncePerEvent` line.
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` — `submit` listener deleted; note that the thank-you seed emits `generate_lead`.
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` — `form_submit` custom_events entry deleted.
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — `form_submit` entry under `tracking.custom_events` deleted.
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` — `form_submit` example deleted.
- `.claude/skills/arch-create-analytics-config/libraries/spa-tracking.md` — Form Submission Tracking section deleted.
- `.claude/skills/dev-build-astro/kit/thank-you-lead-seed.js` — NEW. Head-inline seed: `?form=<key>` present + `sessionStorage["lead:<key>"]` unset → set flag, push `{form_name, form_location}` to dataLayer (GTM mode, detected via injected `gtm.js` script tag) or `gtag('event','generate_lead',…)` (ga4-direct). Flag set → `history.replaceState` strips `form`/`form_name`/`form_location` so the Page View trigger cannot refire.

### E2E fixture (brief 3)
- `.claude/skills/dev-build-astro/test/lead-trigger/` — NEW static fixture: `site/contact.html` + `site/quote.html` POST to a local `/formspark-stub` (302 to `_redirect`); `site/thank-you/index.html` carries `data-form-key` on `<main>`, real GTM snippet (`GTM-FIXTURE`) + seed inlined from the kit file at assembly; `site/gtm-stub.js` emulates the Page View trigger + GA4 tag into `window.__leads`; `run.js` (mpa-navigation shape), `playwright.config.ts` (trace on, video off, chromium), `e2e/lead.spec.ts`, `package.json` (`@playwright/test` 1.63.0), `.gitignore`, `bun.lock`.
- `package.json` — added `test:lead-trigger`.

### Fixtures + rename (brief 4)
- `gtm-import/structural-pass/` + `clarity-disabled-pass/` — desired-states model the new mapping (Page View `goal_0`, no `CE - form_submit`, `dlv - form_location`, tag params + `oncePerEvent`); imports regenerated via `serialize-gtm-import.js` (byte-identical verified).
- `gtm-import/{literal-filter-arg-fail,missing-container-fail,noncanonical-type-fail}/` — `form_submit`→`newsletter_signup` rename only; each still fails for its named reason.
- `dev-build-astro/test/mpa-navigation/{e2e/mpa.spec.ts,src/components/ContactForm.astro}` — `__form_submits`→`__submit_count` (literal-substring criterion).

## Commands run

- `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing test-audit-backlink warnings only).
- `bun run test:gtm-import-gate` — `[PASS] GTM import structural and fidelity fixtures verified`; fail fixtures fail with their original codes.
- `bun run test:lead-trigger` — 1 passed (chromium); trace: `.claude/skills/dev-build-astro/test/lead-trigger/test-results/lead-lead-trigger-one-generate-lead-per-form-key-per-session-chromium/trace.zip`. Assertions: one `generate_lead` with `form_name` after stub submission; reload → none + `form=` stripped from URL; direct `/thank-you/` without `form=` → none; second form key same session → one more.
- `bun run hooks:selftest` — 1498 pass, 0 fail (full suite, run by B).
- `grep -rn "form_submit" .claude/skills/ --exclude-dir=node_modules` — zero hits.
- `bun run test:mpa-navigation` — Playwright spec passed (trace produced); `script-execution` gate FAILED with `browser_launch_failed` (system Chrome exits before announcing DevTools, before any fixture code runs — environmental, unrelated to the rename; see limitations).

## Known limitations

- `test:mpa-navigation` `script-execution` gate fails in this environment: `BrowserCoreError browser_launch_failed` on `/usr/bin/google-chrome-stable` at `open_tab`, before any page load. The failure is independent of the diff (a variable rename cannot affect browser launch); not reproduced on clean base because the gate never reaches fixture code.
- ga4-direct seed branch (`gtag('event','generate_lead')`) is verified by code review only; the e2e fixture exercises the GTM transport per criterion 4's "the configured analytics transport".
- `data-form-key` on `<main>` is not read by the seed (head position precedes body parse); the `form` query param carries the same slug per the sibling contract. Recorded as plan note N1 for review.
- `form_location` source is an optional `form_location` query param; the sibling interface fixes only `form=<form-key>` (plan D8 note for review).

## Unverified criteria

- Criterion 4 staging analog: none required — criterion 4 is the Playwright run, verified. The Formspark `_redirect` query-preservation check belongs to sibling leaf `thank-you-page-archetype` (its criterion 4), not this leaf.

## Repair round 1 (check.fix, review-B)

Rebased onto `origin/main` (sibling `thank-you-page-archetype` merge included); repair head pending commit on top of `b87557d99`.

### Findings repaired

- **F1 (Fix):** seed was dead code — nothing inlined it into the production thank-you page. The seed moved into `kit/thank-you.astro` as `<script is:inline slot="head">`; the layout's head slot renders last in `<head>`, after the Analytics/GTM snippet, so ordering is deterministic and `page-assembly-finalize.md`'s byte-identical copy carries it unchanged. `kit/thank-you-lead-seed.js` deleted; the template is the single source.
- **N1:** `form_location` now added to the pushed object only when the query param is present (no empty-string param).
- **N2:** `gtm.md` — the `generate_lead` Page View line is now numbered item `5. Goal Trigger (form_submission goals)`; Naming Convention renumbered to 6.
- **N3:** fixture page mirrors production — `<main id="main-content">` with the `BAKED_FORM_KEY` body script instead of a static `data-form-key`; spec asserts the attribute equals `contact`/`quote` and is absent after a bare `/thank-you/` load; `quote.html` `_redirect` gains `&form_location=hero` and the spec asserts `form_location` `'hero'` (quote) vs `''` (contact).
- `test/lead-trigger/run.js` extracts the seed from `kit/thank-you.astro` via regex on the exact `<script is:inline slot="head">` tag and fails loudly when absent.

### Repair commands run

- `AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity` — 17 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings only).
- `bun run test:lead-trigger` — 1 passed (chromium); trace produced.
- `bun run test:gtm-import-gate` — `[PASS]`.
- `bun run hooks:selftest` — 1498 pass, 0 fail (full suite rerun after repair).
- `grep -rn "thank-you-lead-seed" .claude/skills/` — zero hits.

Before/after commits: `cdfacc719` (reviewed head, pre-rebase) → rebased `b87557d99` → repair commit (this round).
