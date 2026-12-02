# Script-tag presence detection misclassifies under delayed injection

## Case

thank-you-lead-trigger's seed picks its transport by `document.querySelector('script[src*="googletagmanager.com/gtm.js"]')`: tag present → GTM dataLayer push, absent → gtag-style push. The check is correct only because the GTM snippet injects its `gtm.js` script tag synchronously in `<head>` before the seed runs. A consent-gated or otherwise deferred GTM loader injects the tag later, so the seed would take the ga4-direct branch and push an `arguments` entry GTM cannot read into `dlv` variables — the lead is silently lost.

## Evidence

Review A N4 on `kit/thank-you.astro` (was `kit/thank-you-lead-seed.js`): mode detection keys on DOM state at seed execution time, not on the configured analytics transport. Rated a Nit because consent is design-excluded and the standard snippet always injects eagerly.

## Learning

Detecting "which analytics stack is active" by probing for an injected script tag encodes a load-order assumption, not a configuration fact. Where the transport is known at build time (analytics config), stamp it into the page (data attribute, baked constant) instead of inferring it from DOM timing.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/979

Applied 2026-12-02 by kit/status-lead.js: the only sniffing copy (kit/thank-you.astro) is deleted and the emitter takes the transport as a stamped argument
