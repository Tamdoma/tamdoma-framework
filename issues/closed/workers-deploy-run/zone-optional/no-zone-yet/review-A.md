# review-A — no-zone-yet

Base: `6badb4648`. Reviewed head: `03a2ccb6f` (commits `fa0c568b4` tests, `f3cec6ec7` U1, `03a2ccb6f` U2).

## Verification evidence

- `check leaf-zone-tests: 0` — both new hook tests green (declaration + admission incl. missing-key still rejected).
- `check leaf-deploy-zone: 0` — all 8 zone/go-live tests green.
- `check leaf-schema-full: 0` — 324 pass; `check leaf-deploy-full: 0` — 321 pass on committed head.
- `verify leaf 03a2ccb6f…: green` — check-cheap receipt.
- Diff read in full: contracts `zone_id: string | null` at :101 (worker) and :276 (prep handoff input); `:226`, `:239`, `domain-readiness.ts:19` stay `string`. Schemas: `zone_id` union `["string","null"]` + `minLength 1`, `minItems` dropped, keys still in `required:` (verified programmatically). `zone_id_replaced` added to deploy-log prep branch, version untouched.
- Gate read in place: `runGoLive` :3381-3389, first statement after `readProjectConfig`, before `assertConfigSyncSmokeSettled`/:3390, `readRegistry`/:3392 and the DNS preview/:3399; `zoneId: string` bound once, all six downstream reads use it; cf-rest signatures and bodies use `zoneId`.
- Prep mapping read in place: `projectConfigFromPrep` maps `""`/`UNSET_*` → `null`, returns `zoneIdReplaced`; `runPrep` writes `zone_id_replaced` only when a mapping occurred.
- Manifests: `zone_id` under prep-variant `optional:` in all four files (SKILL.md:72, emit-deploy-config:101, resolve-deploy-target:93, preflight:93) — the fourth file, missed by design's list of three, is included. Variant-level `optional:` has live precedent (`dev-cf-pages-deploy` satellite-network variant). YAML parses — `input-manifest-vocabulary` 27/27 green.
- Docs: `quickref.md:47` and `local-business-website.md:1059` show `zone_id: null`; no stale zone-id prose in subroutine bodies (grep clean). `launch-core.ts` comment now truthful.
- AREA.md check: no AREA.md in diff; `skills/AREA.md`, `hooks/AREA.md`, `workflow/AREA.md` name no zone_id/custom_domains claims — verified grep against the touched files, no dead pointers.
- Join route untouched; gate sits after the `deployModeFor === "join"` early return, matching the plan's scope.

## Test-Change judgment

`f3cec6ec7` trailer covers `deploy-core.test.ts`: four call sites get `"zone-1"` as the new parameter (mechanical, matches the signature change) and the `prep full-schema precheck` fixture retarget (`custom_domains: []` → `liveness_routes: ["bad"]`). Both reasons cited in the commit body. The retarget is a legitimate cited-source change — the old fixture input is now valid by D2, so it no longer exercised the precheck. The test's assertion path (precheck halts before target writes) is unchanged. Acceptable.

`fa0c568b4` (planner) carries the same trailer for the three added criterion tests — new cases, no existing expectation changed. Acceptable.

## Findings

### Nit N1 — variant-level `optional:` entries get no manifest-level type/required enforcement

`zone_id` under `variants[].optional` participates in neither `activeVariantInputs` (required-only) nor `providedOptionalTypedInputs` (top-level optional only) in `validate-handoff-schema.ts`. Realistic source: a prep handoff omitting `zone_id` gets no "Missing required input" diagnostic from the hook layer. Consequence today: none for this leaf — the authoritative validator is `deploy-handoff.schema.json` (`runPrep` at deploy-core.ts:173), which keeps the key required and rejects both absence and non-string; the JSON schema is a stricter gate than the manifest layer. Deferred because the variant-optional enforcement gap is a hook concern, not this leaf's. Promoted to Fix if a caller validates prep admission only via `validateHandoffSchema` and treats its output as sufficient.

### Nit N2 — dry_run/confirmed gate ordering is contract-shaped, not documented

`assertConfigSyncSmokeSettled` now runs only after the zone/domains gate, so a confirmed go-live on a bad config reports `INVALID_CONFIG` rather than a missing `config_sync_smoke`. That ordering is the design's requirement ("before any DNS read in all modes"), but a future reader moving the gate could silently change which error a confirmed run reports first. Comment-free code is the repo norm; deferred as a judgment call with no defect today. Promoted to Fix only if a test or doc asserts the smoke-check priority.

## Verdict: ready
