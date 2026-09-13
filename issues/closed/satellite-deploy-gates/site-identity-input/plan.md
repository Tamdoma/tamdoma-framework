# Plan: site-identity-input

## Decisions

- D1 — `site_url` is a required `type: string` input on `dev-build-astro/subroutines/phases/whole-skill-default.md` `inputs.required`, and an optional `type: string` input on `dev-build-astro/SKILL.md` `inputs.optional`. Rationale: `resolveEffectiveInputManifest` (`.claude/hooks/validation/validate-handoff-schema.ts:1169`) flatMaps routed subroutine manifests and replaces the skill manifest; the satellite `per-site-build` phase has no `route:` so `resolveRouteEntries` (`.claude/hooks/infrastructure/subroutine-registry.ts:131`) resolves `default` → `phases/whole-skill-default`. Required on that subroutine covers both the satellite blueprint handoff and direct-mode default handoffs; optional on the skill manifest keeps the key declared for other routes. No new manifest input type (design M5, foreclosed `type: env`).
- D2 — `site_url` is sourced from the ledger domain record: `NetworkLedger.sites[].domain` (`{mode, name, status} | null`, `schemas/ledger.schema.json` `site_ledger.domain` → `domain_state`). `site_url` = `https://${domain.name}`. Halt `HALT: SATELLITE_SITE_NOT_FOUND: [siteId]` when the site is absent (mirrors `buildImageBootstrapHandoffInputs`); halt `HALT: SATELLITE_SITE_DOMAIN_MISSING: [siteId]` when `domain` is null, `name` is empty, or `mode` is `deferred`. Any non-deferred record with a name is accepted regardless of `status` — `planned` is the pre-purchase state and the build needs the intended host before purchase runs.
- D3 — `buildDevBuildAstroHandoffInputs` becomes `(ledger, siteId, siteRoot)` and stays synchronous, mirroring `buildImageBootstrapHandoffInputs(config, siteId, siteRoot)`. New `resolveDevBuildAstroHandoffInputs(networkId, siteId, siteRoot)` reads the ledger via `readNetworkLedger` and composes the builder, mirroring `resolveImageBootstrapHandoffInputs`. New CLI branch `dev-build-astro-handoff-inputs <network-id> <site-id> <site-root>` in `main()`; runbook phase-11 row gets the same resolve-and-assign instruction the image-bootstrap row carries.
- D4 — The site-URL resolution moves into a copied kit helper `kit/pattern-site-url.cjs` exporting `resolveSiteUrl(processEnv, fileEnv)` which returns the first non-empty of `processEnv.SITE`, `processEnv.CF_PAGES_URL`, `fileEnv.SITE` or throws `new Error('astro-config: SITE_URL_MISSING: no site URL in process.env.SITE, process.env.CF_PAGES_URL, or loaded env files')`. The template calls `resolveSiteUrl(process.env, loadEnv(...))` (two args, not a pre-merged object — a merge would let file `SITE` shadow `process.env.CF_PAGES_URL`) and assigns the result to `site:`; the `'https://[your-domain].com'` literal is deleted. Extraction (not inline) because the repo has no `astro` dependency — fixtures cannot import the template, but they can require the `.cjs` helper and exercise the halt and the returned host. Same pattern as `pattern-sitemap-finalizer.cjs`.
- D5 — The handoff-derived value reaches the build through `.env`: `whole-skill-default` Phase 2 writes `<output_path>/.env` with `SITE=<site_url>` (`.env` loads in every `loadEnv` mode; `.env.development` does not apply to `astro build`). `pattern-gitignore` already ignores `.env`, so the file is build-local, which is correct — the handoff remains the authority.
- D6 — `environment-check.md` gains a site-URL migration step beside Step 3B: an existing config whose `site:` is the placeholder literal is migrated to the helper call and `site-url.cjs` is copied byte-unchanged; a config already calling `resolveSiteUrl` with a byte-equal helper passes; any other `site:` expression halts `SITE_URL_MIGRATION_REQUIRED`. The placeholder literal in a live project can never silently survive a rerun.
- D7 — `phase-input-map.json` `per-site-build` is unchanged (`04-content/pages`, `05-design-system/tokens.yaml`, `06-images`). Adding `ledger.json` would defeat `decidePhaseRun` skipping because `phase_log` mutates every run. Consequence: a domain-record change after build does not retrigger the phase; republish/force-reset is the documented path (open limitation O1).
- D8 — `SiteLedger` gains a typed `domain` field (`{mode, name, status} | null`) matching `domain_state`; the index signature already permits it.

## Read-first

- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` — builder, resolver, CLI `main()` to extend
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `SiteLedger`, `readNetworkLedger`
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — `site_ledger.domain`, `domain_state` (lines ~160-215, 376)
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` — `site:` line 42 area, `loadEnv` usage
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md` — frontmatter inputs + Phase 2 setup section (~lines 178-205)
- `.claude/skills/dev-build-astro/subroutines/phases/environment-check.md` — Step 3B migration pattern to mirror
- `.claude/skills/dev-build-astro/SKILL.md` — `inputs` manifest, subroutine table row for `whole-skill-default`
- `.claude/skills/dev-build-astro/kit/pattern-env.example`, `kit/README.md` (tier table ~lines 160-200), `kit/pattern-env.development` — docs that describe the removed fallback
- `.claude/hooks/tests/orchestrator-wrapper.test.ts` — builder/resolver/CLI test pattern to extend
- `.claude/hooks/tests/handoff-resolver.test.ts:1100-1130` — direct-mode `dev-build-astro` handoff fixture that must gain `site_url`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `resolveEffectiveInputManifest`, `validateHandoffSchema` signature for the negative test
- `.claude/skills/dev-build-astro/scripts/lib/architecture/sitemap-finalizer-check.js` — checker shape to mirror for the site-url check
- `.claude/skills/dev-build-astro/scripts/verify-astro-architecture.js` — self-test registration (~lines 140-175)
- `.claude/workspaces/seo/satellite-network/runbook.md` — phase table rows 8 and 11, foundation-init row 1
- `learnings/LESSONS.md` — routed-subroutine manifest replacement; kit-doc sync on input changes

## Interfaces

- `DevBuildAstroHandoffInputs` gains `site_url: string` (six fields total).
- `buildDevBuildAstroHandoffInputs(ledger: NetworkLedger, siteId: string, siteRoot: string): DevBuildAstroHandoffInputs` — throws the two named halts.
- `resolveDevBuildAstroHandoffInputs(networkId: string, siteId: string, siteRoot: string): Promise<DevBuildAstroHandoffInputs>`.
- CLI: `orchestrator-wrapper.ts dev-build-astro-handoff-inputs <network-id> <site-id> <site-root>` → JSON on stdout.
- `kit/pattern-site-url.cjs`: `resolveSiteUrl(processEnv: Record<string, string|undefined>, fileEnv: Record<string, string|undefined>): string`, throws `astro-config: SITE_URL_MISSING: ...`.
- Manifest: `site_url` required on `phases/whole-skill-default`, optional on `dev-build-astro` SKILL.md.

## Ordered checklist

1. `satellite-ledger.ts` — add typed `domain` to `SiteLedger`.
2. `orchestrator-wrapper.ts` — `site_url` on `DevBuildAstroHandoffInputs`; builder takes `(ledger, siteId, siteRoot)` with both halts; add resolver and CLI branch.
3. `kit/pattern-site-url.cjs` — new helper.
4. `kit/pattern-astro-config-template.mjs` — import helper, replace `site:` expression, delete placeholder and stale resolution comment.
5. `dev-build-astro/SKILL.md` — `site_url` optional input; subroutine table key-inputs for `whole-skill-default`.
6. `whole-skill-default.md` — `site_url` required input; Phase 2 writes `.env` with `SITE=<site_url>`; copy `site-url.cjs` beside `astro.config.mjs`.
7. `environment-check.md` — site-URL migration step (placeholder → helper call; unrecognized → `SITE_URL_MIGRATION_REQUIRED`).
8. `kit/pattern-env.example`, `kit/README.md`, `kit/pattern-env.development` — remove tier-4 fallback, document `.env` + halt.
9. `scripts/lib/architecture/site-url-check.js` + fixtures under `test/site-url-fixtures/` (current / placeholder / missing-helper) — mirror sitemap-finalizer-check; wire into `verify-astro-architecture.js` and its self-test.
10. `runbook.md` — phase-11 resolve command; foundation-init row seeds `sites[].domain` from `config.sites[].domain` (`status: planned`) so the record exists before build.
11. `orchestrator-wrapper.test.ts` — update builder call; assert `site_url`, resolver, CLI output, both halts; handoff-validation negative (missing `site_url` fails `validateHandoffSchema` for `dev-build-astro`); fixture-build positive (`.env` written from resolved inputs → `resolveSiteUrl` returns `https://site-1.example` → emitted sitemap locs carry that host).
12. `handoff-resolver.test.ts` — add `site_url` to the direct-mode `dev-build-astro` fixture handoff.

## Verification

- `bun test .claude/hooks/tests/orchestrator-wrapper.test.ts`
- `bun test .claude/hooks/tests/handoff-resolver.test.ts`
- `node .claude/skills/dev-build-astro/scripts/verify-astro-architecture.js --self-test-sitemap-finalizer` (extended to cover site-url fixtures)
- `bun run hooks:parity && bun run contracts:verify` (the configured `checks.test`)
- `bun run hooks:typecheck`

## Acceptance criteria

1. `DevBuildAstroHandoffInputs` carries required `site_url`, resolved from `sites[].domain.name` in the network ledger; the CLI emits it.
2. `pattern-astro-config-template.mjs` contains no placeholder fallback; absent URL throws `astro-config: SITE_URL_MISSING`.
3. A handoff for `dev-build-astro` default route without `site_url` fails `validateHandoffSchema`; with it, the fixture chain (`.env` → `resolveSiteUrl` → sitemap locs) carries `https://site-1.example`.

## Open limitations

- O1 — A domain-record change after `per-site-build` completes does not retrigger the phase (ledger is not a declared phase input; adding it would break skip hashing). Republish or force-reset is the path.
- O2 — Nothing in code seeds `sites[].domain` before build; the runbook foundation-init instruction (step 10) is the mechanism. If init omits it, build halts `SATELLITE_SITE_DOMAIN_MISSING` — intended fail-closed behavior.
