# Review A — analytics-early-install (initial)

- Base: `e3b3d39b425db79e46ac39ae9f2be6ec26b20e12`
- Reviewed head: `ee310ca0c` (commits `4b49cc2c2`, `3853ebc9b`, `ee310ca0c`)
- Verdict: **ready**

## Evidence

- `AKROGON_BASE=e3b3d39b4 bun run hooks:parity` → 17 pass, 0 fail (leaf worktree)
- `bun run contracts:verify` → `contracts: ok` (pre-existing backlink-portfolio warnings, unchanged)
- `bun test --isolate inject-context.test.ts analytics-config-contracts.test.ts` → 34 pass
- `bun run test:analytics-apply-gate` / `test:gtm-import-gate` → `[PASS]` both
- `bun test declined-import.test.ts` → 3 pass (real serializer + verifier)
- `bun run hooks:verify-libraries` → PASS 96; `skills:typecheck` → 0

## Per-criterion check

1. Four flat entries sit between `phases/layouts` and `phases/pre-page-gate`; `analytics` route lists all four; injector test pins the list.
2. Each of the four docs carries the `offer_slug` guard plus a `container.type` guard on the providers; `apply-config` reads `/.spec/shared/business/integrations/google-analytics.yaml` nested keys, halts `MISSING_ANALYTICS_ID` naming file+key, writes `analytics.public.json` (`spa_mode: false` retained), dispatch block removed, verification last.
3. `execute` = `[apply/execute-api-sequence, apply/declined-import]`; the new doc reads the branch artifact's `existing_targets.*`, maps goals via `_shared/mapping/goal-to-gtm`, applies generate-desired-state Steps 2-5, runs the serializer, writes the api-log note, and names every exclusion.
4. `verify-analytics-apply.js` declined branch reads `analytics-config.yaml` (ga4-direct passes; gtm or absent requires the import and propagates `verify-gtm-import.js` via spawnSync); redundant `gtm-container-import` gate removed from `verification-gates.json`.
5. `test/declined-import.test.ts` runs the real serializer and verifier; asserts envelope/publicId/measurementId/zero `__PENDING`, `MISSING_IMPORT_INPUT`, and enabled-Clarity.
6. `component-build` gains the optional input + `cta_click`/`data-track-cta` markup rule.
7. Three website blueprints wire `analytics_config_path` and replace the parent-account wording with the operator keys + `analytics_apply.decision: declined`; phase order untouched.

## Checked and rejected as findings

- Offer-bound `page-assembly-prep` (landing blueprint): `bindings: [offer_slug]` is enforced by `enterBlueprintChecked` (`hook-state-checkpoint.ts:688-698`); the project binding cannot be absent, so the required `analytics_config_path` never blocks an offer run. No defect.
- Skill-level `analytics` route still exists and requires `analytics_config_path` at entry level; no blueprint binds it today, and manifest enforcement is skill-level, so it stays usable as a direct-call path.
- `gtm.md`/`ga4-direct.md` comment "consent pieces come from `analytics/consent-lifecycle`" is still accurate mechanism-wise (the consent entry emits the contract the provider embeds); wording, not behavior.

## Fixes

None.

## Nits

- N1. `declined-import.md` Step 5 shows `rm -f` before the serializer although the serializer deletes prior output itself; harmless duplication of the spec'd command block.
- N2. `verify-analytics-apply.js` treats absent `container.type` as gtm for the declined import check; matches the documented "unknown implies gtm" rule and is a fails-closed default.
