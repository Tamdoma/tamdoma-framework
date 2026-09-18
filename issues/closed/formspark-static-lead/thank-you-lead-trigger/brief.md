# Brief: thank-you-lead-trigger

## What
The `form_submission` goal fires `generate_lead` from a Page View trigger on the thank-you route guarded by the `form` query key and a client-side once-per-session flag. The form-side `submit` listener that pushed `form_submit` and its `tracking.custom_events` entry are deleted from the analytics skill and the dev-build-astro GTM subroutine.

## Why
With static POST forms there is no JavaScript at submit time, and the `form_submit` name collides with GA4 Enhanced Measurement's built-in event, which is the double-count class the reporter hit (GitHub Tamdoma/tamdoma-framework#23). Direct hits, crawlers and reloads of a thank-you page inflate a bare Page View trigger.

## Done-criteria
1. `libraries/goal-event-mapping.md:18,56-70` maps `form_submission` to a Page View trigger whose filter is Page Path equals `/thank-you/` (or the entry's `thank_you_path`) AND Page URL contains `form=`; the Form Submission trigger JSON is removed; `subroutines/prep/analyze-requirements.md:98-111` goal mapping and `subroutines/planning/generate-desired-state.md` examples follow.
2. `dev-build-astro/subroutines/analytics/gtm.md:225-243` document `submit` listener is deleted; `kit/config-schema.yaml:238-243` `form_submit` custom event entry is deleted; `kit/quickref.md` and `libraries/spa-tracking.md` no longer reference `form_submit`; `form_name`/`form_location` are pushed to the dataLayer from the thank-you page seed, read from the page's `data-form-key` attribute, before the container loads.
3. The thank-you page seed sets `sessionStorage` key `lead:<form-key>` on first load and skips the dataLayer push when it is already set; the GA4 event tag keeps `oncePerEvent`.
4. Playwright on the skill's materialized fixture (headless Chromium, trace on, no video) observing the configured analytics transport: one submission through the local stub yields exactly one `generate_lead` with `form_name`; a reload of the thank-you page yields none; a direct load of `/thank-you/` without `form=` yields none; a second form key in the same session yields one.
5. `bun run hooks:parity && bun run contracts:verify && bun run test:gtm-import-gate` pass; no `form_submit` string remains under `.claude/skills/`.
