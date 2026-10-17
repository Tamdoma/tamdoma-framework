# Plan: no-zone-yet

Debate off (`debate: "no"`); direct synthesis from brief and design.

## Decisions

- **D1 — Types.** `ProjectDeployConfig.worker.zone_id` and `PrepHandoff.inputs.zone_id` become `string | null` in `scripts/libraries/contracts.ts`. `CutoverPlanEntry.zone_id` (:226), `PrecutoverSnapshot.zone_id` (:239), `ReadinessCollectorInput.zone_id` (domain-readiness.ts:19) keep `string`: all exist only after the go-live gate.
- **D2 — Persisted schema.** `data/project-deploy.schema.json`: `zone_id` becomes `type: ["string","null"]` with `minLength: 1` applying to strings, still `required`, in the base `worker` block. The EmDash `allOf` branch inherits the base declaration (`"zone_id": true`). `custom_domains` loses `minItems: 1`.
- **D3 — Handoff schema.** `data/deploy-handoff.schema.json` prep branch: `zone_id` becomes `type: ["string","null"]` with no `minLength`, still required. A missing key still fails `INVALID_HANDOFF` at `parseHandoff`.
- **D4 — Placeholder mapping.** `projectConfigFromPrep` (`deploy-core.ts`) maps `""` and any value starting `UNSET_` to `null`; a real zone id passes unchanged; no other value rewritten. Prep evidence gains optional `zone_id_replaced: string` holding the verbatim replaced value (`""` included, so no `minLength`). `PrepEvidence` type + the prep branch of `data/deploy-log.schema.json` gain the key; `_schema_version` stays `3.0.0` (additive optional field).
- **D5 — Go-live gate.** One check runs as the first statement after `readProjectConfig` in `runGoLive`, before `assertConfigSyncSmokeSettled`, the registry read, client creation and the DNS preview: `zone_id` that is `null`, `""` or starts `UNSET_` halts `INVALID_CONFIG` with context `member: "worker.zone_id"` and the value; `custom_domains.length === 0` halts `INVALID_CONFIG` with `member: "worker.custom_domains"`. (`""` in a persisted config never reaches this gate: D2's `minLength` rejects it at schema validation.)
- **D6 — Narrowed zone propagation.** The gate returns `zoneId: string`, bound once as a `const`; `rollbackState`, `dnsRecords`, `buildCutoverPlan`, `writePrecutoverSnapshot`, `deleteDnsRecord` and `collectCustomDomainReadiness` take `zoneId`. `CfRestClient.attachCustomDomain(config, hostname, zoneId)` and `createCanonicalRedirect(config, zoneId)` gain the checked value as an argument (same pattern as `dnsRecords(zoneId, hostname)`). No cast, no second null check.
- **D7 — Admission manifests.** `zone_id` moves from the prep variant's `required:` to its `optional:` in `subroutines/prep/emit-deploy-config.md`, `subroutines/prep/resolve-deploy-target.md`, `SKILL.md` — and `subroutines/validation/preflight.md`, a fourth declaration of the same contract the design's list missed. Description everywhere: "Cloudflare zone id for go-live DNS and redirect calls; `null` means no zone yet." Optional plain-string inputs are not value-checked at admission, so `null`, `""` and `UNSET_*` pass; a missing key still fails the runner schema per D3.
- **D8 — Docs.** `kit/quickref.md` seed and `.claude/workspaces/website/blueprints/local-business-website.md` deploy.yaml seed show `zone_id: null`, each with a note that go-live needs a real zone and at least one custom domain.
- **D9 — Out of scope.** Join prep/go-live untouched (join go-live returns before reading the project's own config). `canonical_host` stays required. `hub-check.ts` already treats `[]` as "no recorded hub". No migration: prep rewrites deploy.yaml each run. `dev-cf-workers-setup` keeps passing a `zone_id` it owns; `setup-contracts.ts` is an independent type, unchanged.

## Read-first

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `projectConfigFromPrep` ~:422, `runPrep` ~:2036, `runGoLive` ~:3354, `readProjectConfig` ~:854
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — :101, :270 (PrepHandoff), :452 (PrepEvidence)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — :535, :557
- `.claude/skills/dev-cf-workers-deploy/data/{project-deploy,deploy-handoff,deploy-log}.schema.json`
- `.claude/hooks/validation/validate-handoff-schema.ts` — `manifestInputsToValidate` :825, `validateManifestInput` :995 (optional plain strings are not value-checked)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `createRollbackClient` :514, `writePrepFixtureHandoff`/`createFixture` ~:780-860, `prepareConfirmedGoLiveConfig` :461
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — `prepDeployHandoff` ~:1964, `canonicalCloudflarePrepHandoff` ~:2633, `getSkillInputs` usage ~:2345
- `.claude/skills/dev-cf-workers-deploy/{SKILL.md,kit/quickref.md,subroutines/prep/emit-deploy-config.md,subroutines/prep/resolve-deploy-target.md,subroutines/validation/preflight.md}`
- `.claude/workspaces/website/blueprints/local-business-website.md` ~:1059

## Interface deltas

```ts
// contracts.ts
worker.zone_id: string | null;            // was string
PrepHandoff.inputs.zone_id: string | null; // was string
PrepEvidence.zone_id_replaced?: string;    // new

// cf-rest.ts
attachCustomDomain(config: ProjectDeployConfig, hostname: string, zoneId: string): Promise<string>;
createCanonicalRedirect(config: ProjectDeployConfig, zoneId: string): Promise<string>;
```

## Units

### Wave 1

- **U1 — contracts and enforcement.** Owns: `scripts/libraries/contracts.ts`, `scripts/libraries/cf-rest.ts`, `scripts/deploy-core.ts`, `data/project-deploy.schema.json`, `data/deploy-handoff.schema.json`, `data/deploy-log.schema.json`, `test/deploy-core.test.ts` (signature call-site updates only — A already committed the criterion tests). No shared test resource; no prerequisites.
- **U2 — admission manifests and docs.** Owns: `SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `subroutines/prep/resolve-deploy-target.md`, `subroutines/validation/preflight.md`, `kit/quickref.md`, `.claude/workspaces/website/blueprints/local-business-website.md`. No shared test resource; no prerequisites.

### Doc checklist

- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — prep variant `zone_id` → optional, null description.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` — same.
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/resolve-deploy-target.md` — same.
- `.claude/skills/dev-cf-workers-deploy/subroutines/validation/preflight.md` — same (design-listed docs extended: it declares the identical prep contract).
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md` — seed shows `zone_id: null` + go-live note.
- `.claude/workspaces/website/blueprints/local-business-website.md` — seed shows `zone_id: null` + go-live note.
- `.claude/skills/dev-build-emdash/scripts/launch-core.ts:78` — stale comment claiming `custom_domains minItems 1`; corrected while touching the schema that drops it.

## Criterion proofs

### C1 — prep `zone_id: null` + `custom_domains: []` admitted, deploy.yaml holds `null`/`[]`

- Test (new, in `test/deploy-core.test.ts`): `prep accepts no-zone-yet handoff and writes zone_id null with empty custom_domains`. Fixture handoff overrides `zone_id: null`, `custom_domains: []`; asserts `runPrep` resolves, `config.worker.zone_id === null`, `custom_domains` `[]`, and `workers-prep.json` carries no `zone_id_replaced`.
- Admission (new, in `.claude/hooks/tests/validate-handoff-schema.test.ts`): `prepDeployHandoff({ zone_id: null, custom_domains: [] })` passes `validateHandoffSchema` and the local `deploy-handoff.schema.json`.
- Boundary: real `runPrep` + admission hook on live front matter. Before: `INVALID_HANDOFF` (schema `"type":"string"`). After: written config holds `null`/`[]`. Catches: contract requiring invented zone/domain values.
- Command: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "no-zone-yet"` and `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "zone"`. Size: seconds. Rerun: any change to schemas, `projectConfigFromPrep`, or prep variant manifests.

### C2 — `""`/`UNSET_ZONE` map to `null`, evidence names the value, real id unchanged

- Test (new, `deploy-core.test.ts`): `prep maps zone_id placeholders to null and records the replaced value`. Three cases: `""` → `null` + `zone_id_replaced: ""`; `"UNSET_ZONE"` → `null` + `zone_id_replaced: "UNSET_ZONE"`; `"zone-1"` → `"zone-1"`, no `zone_id_replaced`. Asserts `zone_id_replaced` in `workers-prep.json` validates against `deployLogSchema`.
- Boundary: same real `runPrep`. Before (after schema fix allows `""`): value written verbatim → red on `toBeNull()`/evidence assertions. Catches: placeholder strings persisted as real zone ids.
- Command: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "zone_id"`. Size: seconds. Rerun: changes to `projectConfigFromPrep` or prep evidence schema.

### C3 — go-live halts `INVALID_CONFIG` naming the field, before any DNS read

- Test (new, `deploy-core.test.ts`): `go_live halts INVALID_CONFIG for missing zone or domains before Cloudflare calls`. Matrix over 2 bad configs (`zone_id: null`; `zone_id: "UNSET_ZONE"`) and 1 (`custom_domains: []` with real zone) × 3 modes (dry run; unconfirmed live `confirm_cutover: false`; confirmed live with smoke evidence written). Asserts `DeployHalt` `code: "INVALID_CONFIG"`, `context.member` names the field, the injected `createCfRestClient` factory is never invoked, and no `/dns_records` fetch occurs. Confirmed mode works on base because the gate precedes `assertConfigSyncSmokeSettled`.
- Boundary: real `runGoLive` against a written deploy.yaml, fake client + fetch recorder. Before: `null`/`UNSET_` reach the DNS preview or the factory throws `unexpected createCfRestClient` (≠ INVALID_CONFIG/member); `[]` halts at schema `minItems` without `member` context. Deliberate break: removing the gate turns the red into an observed DNS read on the fake client. Catches: invented placeholders reaching Cloudflare calls.
- Command: `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "go_live halts INVALID_CONFIG"`. Size: seconds. Rerun: changes to `runGoLive`, the gate, or the persisted schema.

### C4 — docs show `null` means no zone yet

- Test (new, `validate-handoff-schema.test.ts`, inside `input-manifest-vocabulary` where `getSkillInputs`/`loadSubroutineInputs` live): `dev-cf-workers-deploy prep declares zone_id optional and seeds show null`. Asserts `zone_id` sits in the prep variant `optional` of all four manifests (SKILL.md via `getSkillInputs`, the three subroutine docs via `loadSubroutineInputs`) with a description containing `null`, and that `kit/quickref.md` + the blueprint seed contain `zone_id: null`.
- Command: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "zone_id"`. Size: seconds. Rerun: changes to any named manifest or doc.

## Red evidence (base 7190ac4b6)

All recorded through `akrogon run-check`; logs under `implementation/`.

- `check zone-tests-deploy: 1 implementation/check-zone-tests-deploy-1792132492976-764907.log` — `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "zone_id"`: (C1) `INVALID_HANDOFF: data/inputs/zone_id must be string` for `zone_id: null`; (C2) `zone_id` written verbatim `""` where `null` expected.
- `check zone-tests-golive: 1 implementation/check-zone-tests-golive-1792132504350-770312.log` — `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "go_live halts INVALID_CONFIG"`: (C3) `zone-null/dry` fails on `context.member` `undefined` vs `worker.zone_id` (schema rejection has no member context).
- `check zone-tests-schema: 1 implementation/check-zone-tests-schema-1792132510628-773973.log` — `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "zone_id"`: (C4) `SKILL.md prep variant must declare zone_id optional` false; (C1/C2 admission) `prep admission should accept zone_id null: Missing required input: zone_id`.

## Notes

- `zone_id` moved to `variants[].optional`, not top-level `optional`: the lint `requiredOptionalConflicts` in `validate-handoff-schema.test.ts` would otherwise flag every prep-variant `zone_id` entry, and the runner schema (D3) keeps the key required.
- No credential names in the design; `akrogon status` shows no `Missing:` lines.
- Existing fixtures using `zone-1` + domains stay unchanged (prove the go-live path with a zone).
