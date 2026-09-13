# Brief: site-identity-input

## What
The site URL is a required build input; a missing value halts instead of building with a placeholder.

## Why
`dev-build-astro/kit/pattern-astro-config-template.mjs:42` falls back to `https://[your-domain].com` when `SITE` is unset, and the satellite wrapper never passes it, so canonical links and sitemaps carried a placeholder host.

## Done-criteria
1. `site_url` is a required string input on the satellite build handoff built by `orchestrator-wrapper.ts` (`buildDevBuildAstroHandoffInputs`), sourced from the ledger domain record.
2. The template reads the value from the handoff-derived config; the placeholder fallback is removed and an absent value halts the build with a named code.
3. A fixture build without `site_url` fails handoff validation; with it the built sitemap carries the real host.
