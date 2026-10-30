# Brief: consent-script-execution

## What

`dev-build-astro/scripts/verify-script-execution.js` reads the analytics config's consent mode and default. On a deny-first site it grants consent through the site's declared path right after the page loads (click `[data-consent-accept]` for `simple_banner`; dispatch the declared `window` `consent_update` event for `external_cmp`), then runs today's provider polls. A site that loads the provider on first paint with denied defaults still passes, and a valid `none`/granted site runs as today.

## Why

#485: a site that loads GA4 only after the visitor accepts, as its analytics config requires, fails script-execution on every round because the gate polls for the loader on first load without granting consent, while consent-lifecycle passes the same build. The config already declares the consent mode and the accept control. The framework's own provider instructions load the loader on first paint with denied defaults, so the gate must pass both loading patterns.

## Done-criteria

1. On a deny-first `simple_banner` site whose loader is injected after the accept click, the gate passes, and `.script-execution-report.json` records the consent mode, the grant step and both provider checks; on the base commit the same site fails with "checks did not hold within deadline".
2. A deny-first `simple_banner` site that loads the provider on first paint with denied defaults passes with the grant step recorded; a deny-first `simple_banner` site with no `[data-consent-accept]` fails with the accept-control-missing reason; an `external_cmp` site whose `window` bridge loads the provider on `consent_update` passes with the report naming bridge coverage; one whose bridge does not load it fails naming the consent step; a container config with no `privacy.consent` fails `SCRIPT_EXECUTION_CONSENT_MISSING`.
3. Granted-default GTM and GA4 sites still pass, a missing container still fails, launch retries, the no-config noop and the missing-config-path noop (exit 0) behave as today, and the EmDash wrapper's dist and live-base-URL runs keep their verdicts.
4. `consent-lifecycle.md` declares the `external_cmp` bridge contract (listens on `window` for `consent_update`, reads Consent Mode keys from `event.detail`) and states that the runtime gate grants through `[data-consent-accept]` on deny-first `simple_banner` sites.
