# Brief: status-page-obligations

## What

Per contracts pick 2, under `.claude/skills/dev-build-astro/`:

- `subroutines/finalize/page-assembly-finalize.md` `outputs_written` drops `src/pages/thank-you.astro`, `src/pages/form-error.astro` and `src/data/pages/`; 404, robots, intent, bindings, writer and StatusPanel stay. Consumes the panel postcondition from `status-panel-from-design` (Step 8 always ends with `StatusPanel.astro`).
- `scripts/verify-form-declarations.js` (from `form-declarations-gate`) gains one finding for a rendered Formspark form whose `_redirect` or `_error` target, compared by path on the build's own origin, is not a built route. formspark.md Step 3 emits `<site_url>/thank-you/?form=<key>` and `<site_url>/form-error/`.

Observable outcome: a formless finalize passes completion check 4 without operator acceptance, and a form site cannot ship a post-submit redirect to a missing page.

## Why

#762: `collectRouteObligations` turns every `outputs_written` path into a required file, and a formless Korvat finalize failed on three paths the subroutine produces only conditionally. Main fixed this class at the producer three times (#245, #338, #454); #454 also rejected dropping a declaration without keeping its form-bearing check, so the check moves to the gate that reads rendered forms.

## Done-criteria

1. #762 Expected behavior ("The documented no-forms outcome passes completion verification without operator acceptance"): a finalize with no forms, a project 404 and an authored panel passes check 4, and an offer-bound landing finalize with no forms and page data only under `src/offers/<slug>/data/` passes check 4. Proof: `bun test --isolate ./.claude/hooks/tests/deliverable-verification.test.ts`.
2. The same finalize with `404.astro` or `StatusPanel.astro` absent still fails check 4 naming that path. Proof: same command.
3. On a form site, a built page whose `_redirect` or `_error` path is not built fails `form-declarations` with the new finding naming route, form and target; correct absolute URLs with a query pass; a target on another origin is not compared. Proof: `npm run -s test:sb-forms-declaration`.
