# Plan: site-client-target

Per-site `client_target_url` routes client links to a location page on the client's own origin; client identity stays on `client.primary_site`. Debate off (`debate: "no"`): synthesized directly from brief and design.

## Read-first

- `brief.md`, `design.md` in this folder.
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` — `$defs/site` is `additionalProperties: false` (rejects the field at base).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `assertValidSatelliteConfig` (L266), `readSatelliteConfig` (L276), `SatelliteNetworkConfig.sites` type (L118).
- `.claude/workspaces/seo/satellite-network/lib/origin.ts` — `normalizeOrigin` (scheme, host, effective port via `URL.origin`).
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `planSites` reads `clientUrl = config.client.primary_site` once (L605) and passes it to every `allocateSiteLinks` call (L912); `CONFIG_HASH_MISMATCH` at L532.
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` — `checkLinkPayload` (L1007) host-selects anchors via `isClientHost` (L963); violation shape L952.
- `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` — deterministic plan-to-audit fixture path.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — `setupNetwork`/`runPlan` harness, `questionDetailAuthors` (L510), `localQaConfig` (L528).
- `.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` — reader test harness.
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` — `makeClientLinkSite` (L880), `expectedFooterViolations`, `violationRows`, `writeLinkPlan` (L480).
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` + `fixtures/config-two-review-cities.json`.
- `learnings/LESSONS.md` — `bun test <path>` needs `./` prefix (2026-09-13).

## Decisions

- **D1.** `$defs/site` gains optional `client_target_url` (`{"type": "string", "format": "uri"}`) in `satellite-network-config.schema.json`. ajv `format: uri` accepts absolute URIs only, so `''`, relative, and non-absolute values fail schema validation naming `/sites/<i>/client_target_url`. `SatelliteNetworkConfig.sites[]` in `satellite-ledger.ts` gains `client_target_url?: string`. Effective target = `site.client_target_url ?? config.client.primary_site`; the field is never materialized into a site that omits it and never enters `per_site_overrides`.
- **D2.** One shared origin guard `assertClientTargetOrigins(config, configPath)` lives in `satellite-ledger.ts`, called after schema validation in both `assertValidSatelliteConfig` and `readSatelliteConfig`: `normalizeOrigin(site.client_target_url)` must equal `normalizeOrigin(config.client.primary_site)`, else `HALT: SATELLITE_CONFIG_INVALID: <configPath>: site <site_id>: client_target_url "<v>" shares no origin with client.primary_site "<p>"`. Design said "one helper, no second copy"; one code keeps the assert/read error taxonomy consistent.
- **D3.** `planSites`: `clientUrl` becomes per-site — `const effectiveTarget = configSite.client_target_url ?? clientUrl` inside the affected-site loop, passed as `clientUrl: effectiveTarget` to `allocateSiteLinks`. `schemaClient.primary_site` keeps `config.client.primary_site`.
- **D4.** Link-plan consumers confirmed to read the per-site plan, not the config (the design's "Open for the plan" is resolved): `prepare-briefs.ts:245` reads `linkPlan.client_url`, `assemble-page.ts:367` reads the brief, `verify-network.ts:546-550` prefers the committed client link then brief then dossier. The only remaining `config.client.primary_site` readers are identity surfaces: `build-providers.ts:390` (dossier `client.website`), `schema-mapper.ts` `client.primary_site`/`answer_author` tokens, `audit-core.ts` `checkSchemaValidity` and `checkDilutorProvenance` origin checks — all stay on `primary_site`, which stays valid because targets are same-origin.
- **D5.** `checkLinkPayload`: after the existing count/placement checks on an expected route, the rendered client anchor's `new URL(href).href` must equal the planned URL's `new URL(url).href` where `url = linkBySlug.get(slug)?.url ?? plan.client_url`. Mismatch adds `{slug, route, reason: 'link_target_mismatch', expected: <planned href>, actual: <rendered href>}`. `isClientHost` (host/subdomain selection), count, placement and text checks are unchanged.
- **D6.** Bound-network hash refusal needs no new code: `runPlan` halts `CONFIG_HASH_MISMATCH` when the staged config hash differs from `ledger.config_hash`. Adding or changing `client_target_url` on a bound config changes `stableJsonForHash` bytes. Proof is a `runPlan` call over `setupNetwork` output with the field injected after init.
- **D7.** The e2e runner gets `client_target_url` on a subset of sites covering footer, rank and home placements, asserts each plan's `client_url` and rendered anchor `href`s equal the effective target, and adds a negative leg: after rendering, one site's dist anchor is rewritten to another same-host location URL, `check-link-payload` must exit non-zero naming `link_target_mismatch` with planned and rendered URLs, then the file is restored and the check passes. Test expectations in `one-client-link-e2e.test.ts` gain `client_url`/negative-leg assertions.
- **D8.** Docs: `runbook.md` network-config description gains one line naming `client_target_url` (optional per-site client link target, same origin as `client.primary_site`, set before the network is bound). `test-audit-satellite-network/SKILL.md`'s `check-link-payload` row gains "and full planned URL". The README artifact table does not name the field; no other doc affected.

## Criterion proofs

| # | Criterion | Proof command | Size | Rerun trigger |
|---|-----------|---------------|------|----------------|
| 1 | 10-site config, five `client_target_url`s pass readers and plan writes each site's own target | `bun test ./.claude/workspaces/seo/satellite-network/test/` (new `client-target-url.test.ts`) and `bun test ./.claude/skills/arch-plan-satellite-network/test/` (new `network-plan.test.ts` case) | minutes | any schema, ledger, plan or test change |
| 2 | Mixed config: omitted sites get `primary_site`; JSON-LD client/author, providers dossier stay `primary_site` | same two suites + `bun test ./.claude/skills/arch-discover-providers/test/` | minutes | any config reader, mapper, providers or plan change |
| 3 | Off-scheme/host/port, empty or non-absolute `client_target_url` refuses naming the site | `bun test ./.claude/workspaces/seo/satellite-network/test/` | seconds | config reader or schema change |
| 4 | Plan-to-audit: rendered link equal to planned location passes; wrong same-host URL fails naming planned and rendered | `bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts` and `bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts` | hours (e2e ~minutes; fixtures minutes) | e2e runner, audit-core, or render pipeline change |
| 5 | Configs without the field keep identical link plans and hash | `bun test ./.claude/workspaces/seo/satellite-network/test/` (hash/no-materialization assertions) + unchanged `run-fixture-network` determinism via `bun run test:satellite-fixture-network` | hours | schema defaulting, validator mutation, or allocator signature change |
| 6 | Adding/changing `client_target_url` on a bound network refuses `CONFIG_HASH_MISMATCH` | `bun test ./.claude/skills/arch-plan-satellite-network/test/` | seconds | runPlan hash binding change |

No criterion needs a model, an outside call, or new proof machinery: all commands are existing runners/tests.

## Waves

### Wave 1 (disjoint paths, ≤3 units)

- **U1 — config boundary**: `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`$defs/site`), `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` (type, shared origin helper, both readers). Tests: new `client-target-url.test.ts` cases in `satellite-ledger` test dir covering criteria 1-readers, 3, 5.
- **U2 — plan**: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`planSites` per-site effective target). Tests: `network-plan.test.ts` cases covering criteria 1-plan, 2 (link plans, question_detail author url/sameAs), 6.
- **U3 — audit**: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`link_target_mismatch`). Tests: `run-fixtures.ts` `'wrong-target'` scenario + `'subdomain'` moved to failure expectations (criterion 4 fixture leg).

### Wave 2 (depends on U1 schema acceptance — the runner config carries the field)

- **U4 — e2e**: `.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e-runner.ts` + `one-client-link-e2e.test.ts` (per-site targets, rendered-URL assertions, negative leg). Proof for criteria 1/2/4 through the deterministic stage path.
- **U5 — providers**: `.claude/skills/arch-discover-providers/test/build-providers.test.ts` (validated config with the field → `client.website` stays `primary_site`). Depends on U2's helper import path settling. Criterion 2 dossier leg.
- **U6 — docs**: `runbook.md` + `test-audit-satellite-network/SKILL.md` lines per D8. No test resource.

U4/U5/U6 are disjoint in owned paths and share no test resource; U4 observes the U1 schema surface, so it lands after U1 only if U1's test file changes gate it — the runner is independent product-wise (tests can land in the same commit wave).

## Verification

- `bun run framework:verify:cheap` (brief names the repo's configured cheap check as the merge cover; `merge_covers` lists it).
- Red evidence at synthesis: each new test's failing output recorded below.
- `bun run test:satellite-network test:satellite-network-plan test:audit-satellite-network test:provider-discovery` as the touched-surface suites during implement.

## Notes

- Design/brief agreement holds; the design resolves every "Open for the plan" it names (consumer reads confirmed live: D4).
- Shared file `satellite-ledger.ts`/schema overlap with sibling leaf `legacy-config-compat` is noted in the design as non-blocking; second landing rebases.
- The e2e runner corrupts and restores one rendered file in tmp only; no worktree writes.

## Red evidence (plan.synthesis)

Each run used `akrogon run-check`.

- `check client-target-readers` (`bun test ./.claude/workspaces/seo/satellite-network/test/client-target-url.test.ts`): 6 fail / 1 pass — `HALT: SATELLITE_CONFIG_INVALID: /tmp/config.json: /sites/0: must NOT have additional properties`. The pass is the no-field case (criterion 5's green baseline, unchanged behavior). Log: `implementation/check-client-target-readers-1792447445206-1434229.log`.
- `check client-target-plan` (`bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts -t client_target_url`): 3 fail — ten-site, mixed and bound-copy cases all halt `SATELLITE_CONFIG_INVALID` on the unknown property; the bound case therefore never reaches `CONFIG_HASH_MISMATCH`. Log: `implementation/check-client-target-plan-1792447449295-1434578.log`.
- `check client-target-providers` (`bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t client_target_url`): 1 fail — `SATELLITE_CONFIG_INVALID` on the field. Log: `implementation/check-client-target-providers-1792447465958-1435930.log`.
- `check client-target-audit` (`bun .claude/skills/test-audit-satellite-network/test/run-fixtures.ts --only "client-link footer"`): failures `client-link footer subdomain` and `client-link footer wrong-target`, both `runPerSite did not halt` — the audit accepts a rendered client anchor whose URL differs from the planned URL. Log: `implementation/check-client-target-audit-1792447499709-1438617.log`. (`footer-text-mismatch`/`footer-position-in-plan` expectations were widened to include the `expected`/`actual` fields the violation rows already emit.)
- `check client-target-e2e` (`bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts`): 1 fail — init halts `SATELLITE_CONFIG_INVALID` on the field. Log: `implementation/check-client-target-e2e-1792447502982-1439532.log`.
