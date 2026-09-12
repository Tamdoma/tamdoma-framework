# Brief: script-execution-gate

## What
Add a runtime gate proving declared third-party scripts actually fire in the built site.

## Why
Report script-firing-unverified. `dev-build-astro/verification-gates.json` has 14 static gates and none at runtime; `subroutines/analytics/gtm.md:235` tells the operator to check DevTools by hand.

## Done-criteria
1. `verification-gates.json` gains a `script-execution` gate backed by `dev-build-astro/scripts/verify-script-execution.js`, which drives the built site through browser-core, asserts `window.google_tag_manager[<id>]` exists and a `gtm.js` request completed for every id declared in analytics-config, and no-ops with a recorded reason when analytics-config declares nothing.
2. The browser-policy hook approves the invocation without change (it already approves the browser-core entry).
3. A fixture build with GTM declared but not injected fails; with GTM injected passes; with nothing declared no-ops. The gate leaves a JSON artifact per run.
4. `gtm.md` drops the manual DevTools instruction and points at the gate.
