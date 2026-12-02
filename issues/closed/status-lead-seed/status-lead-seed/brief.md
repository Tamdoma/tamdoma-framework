# Brief: status-lead-seed

## What

Delete `dev-build-astro/kit/thank-you.astro` and point its three readers at `kit/status-lead.js`.

1. Delete `.claude/skills/dev-build-astro/kit/thank-you.astro`.
2. `arch-create-analytics-config/test/open-event-items.test.ts` reads `kit/status-lead.js` where it read the seed.
3. `dev-build-astro/subroutines/analytics/ga4-direct.md` and `gtm.md` say the `generate_lead` event comes from `kit/status-lead.js`.

Observable result: no file under `.claude/` names `kit/thank-you.astro`, and the analytics test checks the code sites actually run.

## Why

No worker is handed `kit/thank-you.astro`. Sites get `kit/status-lead.js` through `generate-status-pages.mjs` (#979). The seed still holds a transport sniff (`script[src*="googletagmanager.com/gtm.js"]`) that `status-lead.js` says never to do, and the test and docs read it as truth. Deleting it removes a second, wrong copy of the lead rule.

## Done-criteria

1. `kit/thank-you.astro` is gone and `bun run test:open-event-items` passes reading `kit/status-lead.js`. Proof: the test run; one deliberate break (the `generate_lead` literal renamed in a scratch copy, or the test pointed at an empty file) shows the test can fail.
2. A grep of `.claude/` for `kit/thank-you.astro`, excluding `**/recordings/**`, finds nothing, and `ga4-direct.md`, `gtm.md` and `open-event-items.test.ts` no longer say "thank-you seed", "thank-you lead seed" or "thank-you page seed" for the deleted file. `kit/status-lead.js`'s own header comment and committed recordings are not edited. Proof: the grep in the implementation report. (B,C)
3. The 2026-09-18 lesson line ("detecting the active analytics transport by probing for an injected script tag …") is removed from `learnings/LESSONS.md` with `Applied` appended to its history file per the lesson rule.
