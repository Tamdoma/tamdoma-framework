# Brief: consent-ad-signals

## What

The privacy-context record gains optional `advertising: on | off`; `arch-create-analytics-config` derives `privacy.consent.ad_signals` from it as a record-owned key, and `ad_signals: true` makes consent required. In `dev-build-astro`, `consent-lifecycle.md` owns the consent contract: a `data-consent-reject` marker, the stored choice in `localStorage` under one fixed key (scope shown plus accept or reject), and the restore rules. With `ad_signals: true` accept grants all four signals. Restated consent copies point to the owner; the dead `CONSENT_AD_SIGNAL_UNSUPPORTED` halt and `$us_defaults` are deleted. `verify-script-execution.js` proves accept, reject and restore in a real browser, and `verify-consent-lifecycle.js` replaces its in-callback literal pin with a page-level update-call check.

## Why

A site whose consent text covers advertising cannot grant Google's ad signals: the schema has no field, the builder's instructions forbid it, and no verifier checks what accept grants (D) (Tamdoma/tamdoma-framework#648). The rule is restated in five files, so every change touches all of them.

## Done-criteria

1. A privacy-context record with `advertising: on` yields `privacy.consent.ad_signals: true` and `consent.required: true`, `off` or absent yields `false`, and a differing overlay value keeps the record value with HANDOFF_CONFLICT; a config rendered from `kit/templates/analytics-config.yaml.j2` carries the key (B,E). Proof: `bun run test:consent-jurisdiction` cases, red before and green after, plus a template render case.
2. On built fixture pages in a real browser with `ad_signals: true`: accept queues an update granting all four signals; reject denies them; a reload without seeding repeats the saved choice; reject then scope expands stays denied and shows the banner; accept then scope changes keeps only purposes still offered and shows the banner (B); legacy `'granted'` restores analytics only and shows the banner. Reject and reload read the effective state folded across `dataLayer`; the banner showing means `[data-consent-accept]` visible (C). The fixture page references only a local loader served on loopback and no Google host (B). Each case has a broken fixture that fails. Proof: own Bun test running `verify-script-execution.js` with real `blepsis`.
3. With `ad_signals` absent or false, accept must queue an update granting `analytics_storage` and no ad signal, and an installed-style banner without a reject marker or restore call passes. Proof: same test, one good and one broken fixture.
4. `verify-consent-lifecycle.js` fails a `simple_banner` page with no `gtag('consent', 'update', ...)` call, a page with the update call but no reference to the fixed storage key (E), and a config with `mode: none` and `ad_signals: true`, and passes a shared-helper banner and the existing `external_cmp` cases. Proof: its `--self-test` cases and `deferred-gates-enable.test.ts`.
5. Outside fixtures and tests, the consent block lives only in `consent-lifecycle.md`, whose `external_cmp` text says the CMP decision is forwarded as given (B,E). Proof: `grep -rn "CONSENT_AD_SIGNAL_UNSUPPORTED\|us_defaults" .claude` returns nothing, and `grep -rln "ad_personalization" .claude/skills/*/subroutines .claude/skills/*/libraries .claude/docs` returns `consent-lifecycle.md` only (D).
