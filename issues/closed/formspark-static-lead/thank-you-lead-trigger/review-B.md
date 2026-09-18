---
slot: B
phase: check.review
verdict: fix
---

# Review B — thank-you-lead-trigger

Scope reviewed: diff `bb020aac..cdfacc7` (35 files), plus the merged sibling leaf's `kit/thank-you.astro` and `page-assembly-finalize.md` in the registered checkout for contract verification.

## Findings

### F1 — Fix: the seed is never inlined into the production thank-you page

`dev-build-astro/kit/thank-you-lead-seed.js` is new, but nothing references it outside the test fixture. Repo-wide grep for `thank-you-lead-seed` under `.claude/skills/` returns only the file itself and `test/lead-trigger/` artifacts.

The merged sibling (`thank-you-page-archetype`, commit `be080909f`, landed after this leaf's base) ships `kit/thank-you.astro` with a body script that sets `data-form-key` and no seed. Its finalize subroutine (`page-assembly-finalize.md`) emits the page from that template and never mentions the seed. This leaf's plan D3 assumed "sibling leaf owns the page; this leaf owns the script," but the sibling shipped without it, so the wiring belongs to nobody.

Consequence in production builds: the GTM Page View trigger still fires `generate_lead` on `/thank-you/?form=…`, but `dlv - form_name`/`dlv - form_location` resolve empty (nothing pushes them), and `form=` is never stripped — so a reload refires the event. The dedupe and param population this leaf exists to deliver are inert. The fixture passes only because `run.js` materializes its own page with the seed inlined.

Repair direction: after rebase, add the seed inline to `kit/thank-you.astro` `<head>` immediately after the GTM snippet (per plan note N1), or extend `page-assembly-finalize.md` to emit it. A one-line `<script is:inline>` plus a finalize-step sentence is the minimal fix.

### N1 — Nit: `form_location` pushed as empty string when absent

`thank-you-lead-seed.js` sets `form_location: params.get('form_location') || ''`. Plan D8 says "omits the param otherwise." GA4 will receive an empty `form_location` parameter instead of none. Harmless but diverges from the stated design.

### N2 — Nit: Page View trigger note sits under "Custom Event Triggers"

`dev-build-astro/subroutines/analytics/gtm.md` line ~362 places "The generate_lead tag fires on a Page View trigger…" directly under the `4. Custom Event Triggers:` heading, where it reads as a fourth custom-event trigger. Move it under the trigger list or into its own line item.

### N3 — Nit: fixture `data-form-key` doesn't match the `form` param

Fixture `site/thank-you/index.html` hardcodes `data-form-key="fixture"` while the spec navigates with `?form=contact`/`?form=quote` and only asserts the attribute exists. The sibling contract makes the attribute equal the slugified form key, which equals the `form` param. Asserting equality (`data-form-key` === `form` param) would tighten the contract check at near-zero cost.

## Verified clean

- Zero `form_submit` literals under `.claude/skills/`; `__form_submits` renamed to `__submit_count` in mpa-navigation fixture consistently (spec + component).
- `formSubmission`/`FORM_SUBMISSION` enums retained for `custom` goals; `signup` keeps `form[data-track-form]`; `form_submission` goal_type name unchanged.
- Trigger JSON shape (`pageview`, `equals {{Page Path}}`, `contains {{Page URL}}` = `form=`, `oncePerEvent`) consistent across `goal-event-mapping.md`, `goal-to-gtm.md`, `generate-desired-state.md`, and regenerated gtm-import fixtures.
- Seed ordering claim holds: GTM snippet injects async `gtm.js` eagerly in `<head>` (consent mode gates tag firing inside GTM, not script injection), so a synchronous inline script after the snippet always runs first and the `script[src*="googletagmanager.com/gtm.js"]` mode check is reliable.
- `run.js` inlines the real kit file into the fixture page at assembly; POST stub, path-traversal guard, and 1MB body limit are sound. Spec covers all four brief criteria (submit→1 lead, reload→0, bare `/thank-you/`→0, second key→1).
- `test:lead-trigger` added to root `package.json` but not `verify:core` — matches `test:mpa-navigation` precedent.
- No AREA.md in diff; existence check skipped per skill rules.
- `bun run test:mpa-navigation` `browser_launch_failed` is environmental (Chrome exits before DevTools announce); spec itself passed. Not a defect of this diff.
