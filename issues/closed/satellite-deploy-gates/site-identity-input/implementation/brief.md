# Implementation brief: site-identity-input

## 1. Goal

Make `site_url` a required input on the satellite `dev-build-astro` handoff, sourced from the ledger domain record, and turn the astro config template's placeholder fallback into a named halt. Plan decisions D1-D8 in `../plan.md`.

## 2. Acceptance criteria

1. `DevBuildAstroHandoffInputs` carries required `site_url: string`, resolved from `sites[].domain.name` in the network ledger as `https://<name>`; `resolveDevBuildAstroHandoffInputs` and a `dev-build-astro-handoff-inputs` CLI branch emit it. Missing site → `HALT: SATELLITE_SITE_NOT_FOUND: [siteId]`; null/empty/deferred domain → `HALT: SATELLITE_SITE_DOMAIN_MISSING: [siteId]`.
2. `pattern-astro-config-template.mjs` resolves `site:` through a copied `site-url.cjs` helper (`SITE` → `CF_PAGES_URL` → loaded env `SITE`); absent value throws `astro-config: SITE_URL_MISSING: ...`. The `https://[your-domain].com` literal is gone.
3. A `dev-build-astro` default-route handoff without `site_url` fails `validateHandoffSchema`; with it, the fixture chain (resolved inputs → `.env` `SITE=` → `resolveSiteUrl` → sitemap locs) carries `https://site-1.example`.

## 3. Read-first

`../plan.md` (decisions, read-first list, ordered checklist). Skill folder `ponytail.md`.

## 4. Units

- brief-1: dev-build-astro kit + subroutine + docs + architecture check (helper, template, manifests, migration step, env docs, site-url-check + fixtures).
- brief-2: satellite wrapper + ledger typing + runbook + tests (builder/resolver/CLI, orchestrator-wrapper.test.ts, handoff-resolver.test.ts fixture + negative test, fixture-build chain test).

brief-2 depends on brief-1's `kit/pattern-site-url.cjs` for the fixture-chain test.

## 5. Do-not

- No new manifest input type (`type: env` foreclosed by design M5).
- Do not add `ledger.json` to `phase-input-map.json` (D7: breaks skip hashing).
- Do not change `sitemap-finalizer` contract or its fixtures.
- Do not make `site_url` required on the skill-level manifest (breaks non-default routes); required on `phases/whole-skill-default` only, optional on SKILL.md.
- Mismatch → return evidence, don't change scope.

## 6. Order

brief-1, then brief-2. Then B runs full suite + blocking checks.

## 7. Commands

Changed-tests (blocking): `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7e08439ca36c5556af144e1f16444f9591fad6b6`.

## 8. Done-when

All three acceptance criteria verified with pasted command output; full suite green; code committed on the leaf branch.
