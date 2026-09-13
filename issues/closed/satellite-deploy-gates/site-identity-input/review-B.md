# Review B: site-identity-input

Base: `7e08439ca` — Reviewed head: `15a6571b` (impl `39bcb6cf6` + doc fix `15a6571b`)

## Verdict: nits

## Criteria check

1. `site_url` required on the satellite build handoff from the ledger domain record — met. `whole-skill-default` `inputs.required` carries it (the route `per-site-build` resolves); `buildDevBuildAstroHandoffInputs(ledger, siteId, siteRoot)` derives `https://<domain.name>` with `SATELLITE_SITE_NOT_FOUND` / `SATELLITE_SITE_DOMAIN_MISSING` halts; `resolveDevBuildAstroHandoffInputs` + `dev-build-astro-handoff-inputs` CLI branch emit it. Test evidence: `orchestrator-wrapper.test.ts` 12/12.
2. Template reads handoff-derived config; placeholder fallback removed, absent value halts with a named code — met. `site:` calls `resolveSiteUrl(process.env, loadEnv(...))` from copied `site-url.cjs`; `.env` `SITE=<site_url>` written at Phase 2; `astro-config: SITE_URL_MISSING` thrown when unresolved; `[your-domain]` literal gone. Step 3C migrates or halts (`SITE_URL_MIGRATION_REQUIRED`) existing configs.
3. Fixture build without `site_url` fails handoff validation; with it the sitemap carries the real host — met. `handoff-resolver.test.ts` asserts `Missing required input: site_url`; the chain test resolves inputs → writes `.env` → `resolveSiteUrl` → sitemap locs all carry `https://site-1.example`.

## Checks

- `hooks:parity` 13/13, `contracts:verify` ok, `hooks:selftest` 1323/0, `skills:scan` 78/0, `test:site-url` PASS, `test:satellite-network-blueprint` 24 PASS.
- Full `framework:verify:core` chain run stepwise: all green except five failures reproduced identically on detached clean base `7e08439ca` — `hooks:verify-libraries` (write-content sync-manifest), `lifecycle.ts --self-test` (recursive-yaml-alias), `docs:check-merge-recipe-coverage`, `test:integrations` (Lens closure), `test:audit-design-impeccable` + `test:schema-version-bumps`. Pre-existing, unrelated.

## Nits

- N1 — Sitemap-host evidence is a fixture chain (`.env` → `resolveSiteUrl` → hand-written sitemap locs), not a real `astro build`; the repo has no astro dependency. Matches brief scope.
- N2 — `site_url` is always `https://`; the ledger domain record carries no scheme.
- N3 — `resolveSiteUrl.resolveSiteUrl` self-alias on the function export exists only for named-import interop; the template uses the default import. Harmless, slightly unusual.
- N4 — A domain-record change after `per-site-build` does not retrigger the phase (ledger deliberately not a declared phase input — would break skip hashing). Republish/force-reset is the path; recorded in plan O1.
- N5 — Nothing in code seeds `sites[].domain` before build; runbook foundation-init instruction is the mechanism. Missing record halts `SATELLITE_SITE_DOMAIN_MISSING` — intended fail-closed; recorded in plan O2.

## Fixes

None. Doc gap found during review (Check 27 absent from `verification-gates.md` enumerations/repair table) was repaired in `15a6571b` before this review closed.
