# Brief: csp-finds-fonts-and-outputs

## What

`_shared/libraries/csp/scripts/write-policy.ts` and `dev-build-astro/scripts/verify-csp-freshness.ts` find `<project>/font-delivery.json` and `<project>/src/offers/*/font-delivery.json` by name through one shared discovery function. Remove `--font-delivery`, `--out-headers` and `--out-policy`. The writer writes `<project>/public/_headers` and `<project>/csp-policy.json`, and also `<project>/src/emdash/csp-policy.json` when `<project>/src/emdash/` exists. Remove the flags from every caller: `phases/setup.md` (and its EmDash second run), `phases/build-verify.md` (its `font_delivery_path` input and restore prose), `post-build-gate.md`, `csp-security-guide.md`, the `font_delivery_path` input on development-build-verify in five blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, `global/blueprints/_template.md`), `dev-cf-workers-deploy/scripts/deploy-core.ts` `readExpectedGoLiveCspHeader` remedy string, and the tests.

## Why

A build-verify CSP compile dropped the font sources and exited 0 because the caller left `--font-delivery` out (Tamdoma/tamdoma-framework#810, font part, not fixed by the walk). A compile given relative `--out-headers website/public/_headers` with `--project website` wrote `website/website/public/_headers` (Tamdoma/tamdoma-framework#825). Both come from the caller passing what the script can find itself.

## Done-criteria

1. A compile on a project copy with `font-delivery.json` at its root (and one under `src/offers/<slug>/`) and no font flag grants the font origins; the same compile today without the flag drops them.
2. Every compile writes `<project>/public/_headers` and `<project>/csp-policy.json`, whatever the cwd, and writes `<project>/src/emdash/csp-policy.json` only when `src/emdash/` exists. Passing a removed flag exits 2 naming it.
3. `rg -- '--font-delivery|--out-headers|--out-policy'` finds no caller outside recorded transcripts, no blueprint binds `font_delivery_path` on build-verify, and the go-live remedy test asserts the printed command holds none of the removed flags.
4. The CSP tests, `blueprint-phase-split.test.ts`, `write-profile.test.ts` and `deploy-core.test.ts` pass.
