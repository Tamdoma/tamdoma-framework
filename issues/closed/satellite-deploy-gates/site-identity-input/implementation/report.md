# Implementation report: site-identity-input

## What landed

- `site_url` is a required `type: string` input on `dev-build-astro/subroutines/phases/whole-skill-default.md` and optional on `SKILL.md`; the satellite `per-site-build` default route resolves that subroutine, so `validateHandoffSchema` fails with `Missing required input: site_url` when absent.
- `orchestrator-wrapper.ts`: `DevBuildAstroHandoffInputs.site_url`; `buildDevBuildAstroHandoffInputs(ledger, siteId, siteRoot)` resolves `https://<sites[].domain.name>` with `SATELLITE_SITE_NOT_FOUND` / `SATELLITE_SITE_DOMAIN_MISSING` halts; `resolveDevBuildAstroHandoffInputs` + `dev-build-astro-handoff-inputs` CLI branch.
- `satellite-ledger.ts`: typed `SiteLedgerDomain` on `SiteLedger` matching `domain_state`.
- `kit/pattern-site-url.cjs` (new, copied helper): `resolveSiteUrl(processEnv, fileEnv)` → `SITE` → `CF_PAGES_URL` → file `SITE`, else throws `astro-config: SITE_URL_MISSING`. Template `site:` calls it; `https://[your-domain].com` deleted.
- `whole-skill-default` Phase 2: copies `site-url.cjs`, writes `.env` with `SITE=<site_url>`.
- `environment-check.md` Step 3C: placeholder `site:` migrates to the helper call; unrecognized expressions halt `SITE_URL_MIGRATION_REQUIRED`.
- `site-url-check.js` + `test/site-url-fixtures/` (current/placeholder/missing-helper) wired as Check 27 behind `--self-test-site-url`; `test:site-url` script added to `framework:verify:core`.
- `runbook.md`: phase-11 resolve instruction; foundation-init seeds `sites[].domain` from config with `status: planned`.
- `pattern-env.example`, `kit/README.md`: fallback tier removed, `.env` + halt documented.
- Test fixtures updated: `orchestrator-wrapper.test.ts` (domain record, site_url assertions, resolver/CLI parity, halts, `.env`→resolveSiteUrl→sitemap-loc chain), `handoff-resolver.test.ts` (site_url in fixture + negative assertion), `validate-handoff-schema.test.ts` (site_url in two fixtures + `whole-skill-default:site_url` known-conflict entry), `context-loading-coverage.md` regenerated.

## Tests run

- `bun test ./.claude/hooks/tests/orchestrator-wrapper.test.ts` — 12 pass, 0 fail
- `bun test ./.claude/hooks/tests/handoff-resolver.test.ts` — 50 pass, 0 fail
- `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` — 269 pass, 0 fail
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-site-url` — PASS (red on placeholder/missing-helper, green on current)
- `bun run hooks:typecheck` + `hooks:typecheck:state-fixtures` — clean
- `bun run hooks:selftest` — 1323 pass, 0 fail
- `bun run hooks:parity` — 13 pass, 0 fail
- `bun run contracts:verify` — ok (pre-existing warnings only)
- `bun run skills:scan` — compliant=78, failures=0
- Full `framework:verify:core` chain executed step by step — every step green except five failures reproduced identically on clean base `7e08439ca` (Nits, unrelated to this diff):
  - `hooks:verify-libraries` — `write-content` `finalize/sync-manifest` library-target-uncovered
  - `lifecycle.ts --self-test` — recursive-yaml-alias expected malformed, got unsupported-future
  - `docs:check-merge-recipe-coverage` — unmatched operator actions
  - `test:integrations` — Lens resolve closure boundary (262 pass, 1 fail)
  - `test:audit-design-impeccable` — smoke-website/landing-pages hard-fail fixtures; `test:schema-version-bumps` — resume-state version repair

## Known limitations

- A domain-record change after `per-site-build` completes does not retrigger the phase (ledger not a declared phase input; adding it would break skip hashing). Republish/force-reset is the path.
- Nothing in code seeds `sites[].domain` before build; the runbook foundation-init instruction is the mechanism. If init omits it, build halts `SATELLITE_SITE_DOMAIN_MISSING` — intended fail-closed.
- The sitemap-host evidence uses a fixture chain (`.env` → `resolveSiteUrl` → sitemap locs), not a real `astro build` — the repo has no astro dependency.
- `site_url` is always `https://`; the ledger record carries no scheme.

## Unverified criteria

None.
