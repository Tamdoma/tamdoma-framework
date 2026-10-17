# no-zone-yet — implementation report

Base: `6badb4648` (rebased from `7190ac4b6` onto `origin/main` at implement start; `prep-docs` landed mid-flight — plan D7's four manifests confirmed still accurate). Head: `03a2ccb6f`.

## Changed files and reasons

Commit `f3cec6ec7` (worker U1, `sa-1`):

- `scripts/libraries/contracts.ts` — `worker.zone_id` and `PrepHandoff.inputs.zone_id` → `string | null`; `PrepEvidence` +`zone_id_replaced?: string`.
- `data/project-deploy.schema.json` — `zone_id` `["string","null"]` + `minLength: 1`; `custom_domains` drops `minItems: 1`.
- `data/deploy-handoff.schema.json` — prep branch `zone_id` `["string","null"]`, still required.
- `data/deploy-log.schema.json` — prep branch +`zone_id_replaced` `"type": "string"`, `_schema_version` stays `3.0.0`.
- `scripts/deploy-core.ts` — `projectConfigFromPrep` returns `{ config, zoneIdReplaced }`, maps `""`/`UNSET_*` → `null`; `runPrep` writes `zone_id_replaced` only when a mapping happened; `runGoLive` gate is the first statement after `readProjectConfig` halting `INVALID_CONFIG` `member: "worker.zone_id"` / `"worker.custom_domains"`, binds `const zoneId: string`, replaces all six downstream `config.worker.zone_id` reads.
- `scripts/libraries/cf-rest.ts` — `attachCustomDomain(config, hostname, zoneId)` and `createCanonicalRedirect(config, zoneId)`.
- `test/deploy-core.test.ts` — four config-literal call sites append `"zone-1"` (Test-Change trailer on the commit).

Commit `03a2ccb6f` (worker U2, `sa-2`):

- `SKILL.md`, `subroutines/prep/emit-deploy-config.md`, `subroutines/prep/resolve-deploy-target.md`, `subroutines/validation/preflight.md` — `zone_id` moved from prep variant `required:` to variant `optional:` with the null description (shape copied from `dev-cf-pages-deploy` satellite-network variant).
- `kit/quickref.md`:47 and `blueprints/local-business-website.md`:1059 — `zone_id: null`.
- `dev-build-emdash/scripts/launch-core.ts` — comment only: schema admits `custom_domains: []` with `zone_id: null`.

## Proofs

- `check leaf-zone-tests: 0` — both new hook tests pass (declaration + admission).
- `check leaf-deploy-zone: 0` — all 8 zone/go-live tests pass including the three new criterion tests.
- `check leaf-schema-full: 0` — 324 pass in validate-handoff-schema.test.ts.
- `check leaf-deploy-full: 0` — 321 pass in deploy-core.test.ts (78.69s).
- `verify leaf 03a2ccb6f…: green` — `check-cheap-1792133422261-1625605.log`.
- Worker U1 targeted runs: `u1-zone-tests`, `u1-golive-halt`, `u1-golive-regression` (38), `u1-prep-regression-2` (69), `u1-cf-rest-signatures` (3), `u1-typecheck` — all 0.
- Worker U2 targeted runs: `input-manifest-vocabulary` (27 pass), `full-validate-handoff-schema` (323/1 where the one fail is U1's own surface, proven by `leaf-zone-tests: 0`).

## Done-criterion map

- **C1** (prep admits `null`/`""`/`UNSET_*` + `custom_domains: []`): `Cloudflare prep admits zone_id null or placeholder forms…` + `prep accepts a no-zone-yet handoff…` — green.
- **C2** (prep maps to `null`, evidence `zone_id_replaced`): `prep maps zone_id placeholders…` — green.
- **C3** (go-live `INVALID_CONFIG` naming the field before any DNS read, all three modes): `go_live halts INVALID_CONFIG…` — green.
- **C4** (four manifests declare variant optional; docs show `null`): `dev-cf-workers-deploy prep declares zone_id optional…` — green.
- **C5** (`zone_id` kept required with `null` allowed in persisted config + handoff schemas): covered by the same admission tests asserting the missing-key case is still rejected.

## Deviations and notes

- D1: U1 retargeted `prep full-schema precheck protects target config writes` (deploy-core.test.ts:1414) — it used `custom_domains: []` as its schema-invalid input, which D2 now makes valid; fixture now supplies `liveness_routes: ["bad"]`, same assertion path. Recorded in the commit body + Test-Change trailer.
- D2: `join bring_up of a plain offer…` showed a 5s timeout inside the worker's whole-directory run; reproduced once at base (pre-existing flake), green at leaf head (5.25s pass).
- D3: `u1-typecheck-tests` exit 2 is pre-existing noise — 133 errors under standalone tsc flags on the test file, none touching the changed signatures.
- D4: U2 found no "Required Handoff Context" prose in `emit-deploy-config.md` and no zone_id output prose in `resolve-deploy-target.md` to soften — those bodies don't contain contradicting text; declaration is sufficient.

## Refresh record

- Fetched `origin`; rebased `no-zone-yet` onto `origin/main` (`6badb4648`) before work — `prep-docs` landed during planning and its zone_id edits did not conflict.

## Known limitations

None. All five done-criteria verified green on committed head `03a2ccb6f`.

## check.fix — 2026-10-16 (round 1, one Handed-to-A item)

Refreshed branch: prior base `6badb4648` head `03a2ccb6f` → handed-off base `b9b32e8c9` head `872bd0cc6` (B's docs repair included); committed `0d1f6ee36` on top.

### F2 (deliberate-break proof for the go-live gate)

- Break: commented out both `INVALID_CONFIG` halts in `runGoLive` (`zoneId` bound through `as unknown as string`) plus a `console.error` probe on the `client.dnsRecords` call site — transient, never committed.
- Red: `check deliberate-break: 1 implementation/check-deliberate-break-1792133945630-2549245.log` — `zone-null/dry` reaches the DNS boundary: probe records `dnsRecords called with zoneId=null hostname=www.example.test` and `…hostname=example.test` on the injected fake client; run then dies on evidence-schema validation `data/dns_preview/0/zone_id must be string` (deploy-core.ts:3475) instead of a DeployHalt. This is the old-base red's missing half: schema admission passed, DNS read occurred.
- Green after restore: `check break-restored: 0 implementation/check-break-restored-1792133966625-2623574.log` — gate restored verbatim, same command passes (63 assertions), `clientCreated` false, no `/dns_records` fetches.

### Test correction exposed by the refresh

- `Cloudflare prep admits…` used `route: 'default'`; new base `b9b32e8c9` enforces declared routes (`prep`, `bring-up`, `review-deploy`, `go-live`). Changed to `route: 'prep'` matching the canonical sibling at :1949 — committed `0d1f6ee36` with Test-Change trailer citing the route declaration check.
- `check fix-zone-tests-2: 0 implementation/check-fix-zone-tests-2-1792134000870-2771409.log` — both zone_id hook tests green on `0d1f6ee36`.
- `check fix-deploy-zone: 0 implementation/check-fix-deploy-zone-1792133978038-2654155.log` — 8/8 zone|halt deploy-core tests green on the rebased head.

### Verify

`verify leaf 0d1f6ee36…: green` — `check-cheap-1792134045887-2844464.log`. merge_checks deferred to merge per rule.
