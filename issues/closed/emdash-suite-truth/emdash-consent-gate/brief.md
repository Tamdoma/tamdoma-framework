# Brief: emdash-consent-gate

## What

The converted-site `script-execution` gate (`.claude/skills/dev-build-emdash/scripts/gate-script-execution.ts`, over `dev-build-astro/scripts/verify-script-execution.js`) passes on the converted EmDash fixture, fixed on the conversion side. The first step runs the gate against the production twin `startProductionEmDash` instead of `astro dev` (`startLocalEmDash` today). The `external_cmp` bridge follows its written contract: `dev-build-astro/subroutines/analytics/consent-lifecycle.md` (`external_cmp` row) and `verification-gates.json` (`script-execution`) say the bridge listens on `window`, so the EmDash fixtures' `document` listeners are the wrong copy and move to `window` (B,C). Both checkers of that rule (the script-execution gate and `verify-consent-lifecycle.js`) refuse a bridge that listens elsewhere (B). The spine test gets its own short browser runtime instead of the shared `/tmp/bc-sp` directory.

## Why

The spine (#941) and the route-fidelity conversion stop at `SCRIPT_EXECUTION_FAILED ... containerGlobal=false loaderRequest=false (consent step: consent_update dispatch)`. The static fixture build passes the same gate and the converted build fails, so the conversion side changes. The static pass also reports bridge coverage although its `document` listener never receives the gate's `window` dispatch: a gate that passes that would pass a client site whose consent bridge is broken. The shared `/tmp/bc-sp` directory breaks when two browser tests run at once, which the directory lane needs.

## Done-criteria

1. The spine run on the repo's EmDash fixture passes its conversion stage, including `script-execution`. Proof: the spine test reaches past the conversion stage on the leaf head while route-fidelity runs beside it (end-to-end form; red on base first). A red in a later spine stage is reported to the door as its own leaf; the spine full run passing is proven by `emdash-directory-lane`'s whole-directory pass (B).
2. The route-fidelity conversion passes the `script-execution` gate. Proof: route-fidelity's own test passes on the leaf head (red on base first).
3. Under `external_cmp`, the script-execution gate and the consent-lifecycle check both refuse a bridge that listens for `consent_update` anywhere but `window`, naming the bridge, and pass one that listens on `window`. Proof: one gate fixture case with a `document` listener fails (red-first: the gate passes it on base), and the existing `external-cmp-pass` case still passes; the consent-lifecycle check gets the same pair.
