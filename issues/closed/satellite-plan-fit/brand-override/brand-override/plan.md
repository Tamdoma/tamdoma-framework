# Plan: brand-override

Debate: off (`debate: "no"`). Synthesized directly from `brief.md`, `design.md`, and the live surfaces below. No `Open for the plan:` questions in the design.

## Read-first paths

- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` `$defs.site` — site entry, `additionalProperties: false`, `working_title` required.
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts:112-116` (`PlanConfigFull`), `:204-227` (`EffectiveSite`, `effectiveSite`), `:843-870` (config-order site loop, `generatePersona` handoff).
- `.claude/skills/arch-define-entity/scripts/generate-persona.ts:301-310` (handoff accepts and validates `business_name_override`), `:549` (`renderBusinessName` returns the override verbatim, pattern-guarded at :182 `BUSINESS_NAME_PATTERN`).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts:263-271` (`assertValidSatelliteConfig` — the config-load boundary, `HALT: SATELLITE_CONFIG_INVALID` naming `instancePath`).
- Tests: `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (`testSite`, `setupNetwork`, `probePersonas`); `.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` (`assertValidSatelliteConfig` cases).

## Findings

1. `generate-persona.ts` already accepts and honors `business_name_override`; `renderBusinessName` returns it verbatim before any pool draw. The only missing surfaces are schema admission and the forward.
2. `runPlan`/`runInit` validate through `assertValidSatelliteConfig`; an unlisted site property fails today at `/sites/N: must NOT have additional properties` (observed red for both new tests).
3. `EffectiveSite` is where per-site values resolve inside `planSites`; the draw loop reads `site.*` for every handoff field. `business_name_override` lives on the site entry, not `per_site_overrides` (design: owned surface is the site entry).
4. `working_title` is required by the schema and read by nothing; it stays unread (locked fork decision).
5. A `business_name_override` on one site changes `configHash`, which reseeds every site, so "byte-identical" is per-site at fixed config, observed against a same-input no-override persona (the `probePersonas` artifact the suite already writes).

## Decisions

- **D1 — Schema admits an optional `business_name_override` on the site entry.** `$defs/site.properties` gains `"business_name_override": { "type": "string", "minLength": 1 }` with a description; it is not added to `required`. No display-name `pattern` at the boundary: shape is checked at config load, and `generate-persona.ts:303` already enforces `BUSINESS_NAME_PATTERN` at draw with `invalid_business_name_override`. A pattern rejected there would surface as a plan halt rather than a config error; the brief requires only empty/non-string at load, so mirroring the pattern at the boundary would be a stricter contract than asked. (Deliberate scope: only the two stated rejections are boundary guarantees.) Non-goal: schema `pattern` mirroring `BUSINESS_NAME_PATTERN`.
- **D2 — `EffectiveSite` carries the override; the draw loop forwards it conditionally.** `PlanConfigFull.sites` entries gain `business_name_override?: string`; `EffectiveSite` gains the field (`string | undefined`); `effectiveSite` copies `site.business_name_override`; the `generatePersona` inputs object gains `...(site.business_name_override === undefined ? {} : { business_name_override: site.business_name_override })` — the same conditional-spread the codebase uses (`generate-persona.ts:318-320`, `schemaClient`). The key is never emitted for a site without it.
- **D3 — Absence is the byte-identity guarantee.** With the key absent the handoff carries no `business_name_override`, `renderBusinessName` draws from the name pools exactly as before, and `persona.json` writes stay byte-identical for the same config/seed/pools. No no-op branches added.
- **D4 — `working_title` stays required-and-unread.** No reader added, no removal (removal is a seed offer per the taken fork).
- **D5 — Errors name the site by `instancePath`.** `assertValidSatelliteConfig` reports the first failing Ajv error as `HALT: SATELLITE_CONFIG_INVALID: <path>: /sites/<i>/business_name_override: <message>`; the `/sites/<i>` index names the offending site under the existing error contract. No index→`site_id` remapping.

## Needed interfaces

- Config site entry: `business_name_override?: string` (schema-admitted).
- `generatePersona` handoff: `inputs.business_name_override?: string` — already exists (`HandoffInputs`, `PartialHandoffInputs`); no change in `generate-persona.ts`.

## Checklist — waves

Wave 1 (2 units, disjoint paths, no shared test resource, no ordering):

- **U1 — schema** owns `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json`.
  - [ ] Add `business_name_override` to `$defs.site.properties` per D1: `type: string`, `minLength: 1`, descriptive line matching sibling property style. Not in `required`.
  - Criteria: 3 (also unblocks the config carrying criterion 1's fixture).

- **U2 — forward** owns `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`.
  - [ ] `PlanConfigFull.sites` entry: add `business_name_override?: string` to the intersection.
  - [ ] `EffectiveSite`: add `business_name_override: string | undefined`; `effectiveSite` populates it from `site.business_name_override`.
  - [ ] `generatePersona` inputs: conditional spread per D2.
  - Criteria: 1, 2.

Prerequisites: none between U1/U2 (each compiles and lands alone; criterion-1's test needs both, which the wave delivers).

Tests (both committed this pass, red verified):

- [x] `network-plan.test.ts` — `a site business_name_override names the persona; a site without keeps its generated name` (criteria 1+2, real plumbing-fixture run).
- [x] `satellite-ledger-core.test.ts` — `assertValidSatelliteConfig accepts a site business_name_override and rejects empty or non-string values naming the site` (criterion 3).

## Criterion → proof

| Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Override site gets that business name | `persona.json` `business_name` reads `Cottonwood Plumbing & Heating` on a real `runPlan`; before: field rejected at config load | `akrogon run-check --name 'brand-override persona forwarding' -- bun test ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` | minutes | any edit to `network-plan.ts` or `generate-persona.ts` |
| 2. No override → persona byte-identical | planned `site-2/01-persona/persona.json` bytes equal the no-override probe bytes `writeSizedPools` produced pre-run; product failure caught: forwarding a phantom key to override-free sites | same command; corroborated by existing `a rerun with the same --now produces byte-identical artifacts` in the same file | minutes | same |
| 3. Empty/non-string override fails at config load naming the site | `HALT: SATELLITE_CONFIG_INVALID` whose message carries `/sites/0/business_name_override` for `''` and `42`; a valid string passes; failure is not the unknown-property guard | `akrogon run-check --name 'brand-override persona boundary' -- bun test ./.claude/workspaces/seo/satellite-network/test/satellite-ledger-core.test.ts` | seconds | any edit to `$defs.site` or `assertValidSatelliteConfig` |

Leaf `checks` command (repo-configured): `cheap` — `bun run framework:verify:cheap` under install lock and `akrogon guard own-modules`.

Red evidence recorded: criterion 1/2 test failed `HALT: SATELLITE_CONFIG_INVALID: …/config.json: /sites/0: must NOT have additional properties` (run-hdUJZX log `check-brand-override%20persona%20forwarding-1792272875819-2120778.log`); criterion 3 test failed `HALT: SATELLITE_CONFIG_INVALID: /tmp/config.json: /sites/0: must NOT have additional properties` (log `check-brand-override%20persona%20boundary-1792272871666-2119914.log`). Intended red is not compared at plan.synthesis.

## Docs

No agent or human doc is affected: the field is self-documented by its schema description; `README.md`/`runbook.md` name no per-site config fields. The example config is left untouched — adding the field there would reseed every fixture persona.

## Limitations / notes for review

- `working_title` remains a dead required field; removal is out of scope (taken fork).
- Brief says "fails at config load naming the site"; the named site is the `/sites/<i>` index under the existing Ajv contract, not the `site_id` string. Design's verbatim scope lists the schema file only, so no error-enrichment change is planned.
- `BUSINESS_NAME_PATTERN` violations surface at `runPlan`/`runInit` draw time as `invalid_business_name_override`, not as `SATELLITE_CONFIG_INVALID` — per D1, a deliberate boundary scope.
- No env vars named by the design; `akrogon status` shows no `Missing:` lines.
