# Position

Codex's implementation position is that this phase must first turn the placeholder implementation brief into an execution contract before anyone starts code changes. The lifecycle is already in `I-draft`, but `implementation/plan.md` still says "Pending planning approval"; implementing directly from that placeholder would skip the issue workflow's control point. The planning synthesis is strong enough to inherit, so the implementation plan should be migrated from it without reopening the settled Forks A-F.

The actual code change should be one coordinated contract migration, not a local patch to the Astro provider snippets. The old contract is distributed across the architecture skill that emits `analytics-config.yaml`, the dev-build analytics subroutines that consume it, and the gate/test lanes that decide whether built output is acceptable. The schema still models ID fields as env-var names under `public_env`, and the template still renders those names into generated configs. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`

The live failure path is confirmed on the dev side: `analytics/apply-config` validates the config, dispatches provider and consent subroutines, then expects `.env.example` variables as the output contract; `analytics/gtm` and `analytics/ga4-direct` read `import.meta.env`, guard missing IDs with `hasGtm` / `hasGa4`, and append placeholder values to `.env.example`. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`

The lowest-net-complexity implementation is to reshape those existing surfaces in place: remove the env-name channel, add the committed public JSON sink, make `apply-config.md` own ID resolution and sink writing, update provider snippets to import the sink, and add one built-output gate beside the existing consent gate. The existing gate registry is data-driven through `verification-gates.json`, and the consent gate already provides the script plus fixture pattern for scanning `dist/**/*.html` with `analytics_config_path`. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`; `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/`

The implementation should not create a new general validation framework. The planning decision only needs one single-purpose analytics ID rule source under the dev-build scripts area, imported by the new gate and referenced by path from `apply-config.md`. That matches the repo's pattern of narrow verifier scripts while avoiding copy-pasted regex and denylist literals. `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`; `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`

# Recommended Direction

First, rewrite `implementation/plan.md` from the synthesized planning brief into an execution-grade plan. The migration should preserve the inherited intent, the settled Forks A-F, and the "no per-blueprint edits" constraint. It should also record that the implementation plan was placeholder-only at the start of `I-draft`.

Then implement in this order:

1. Update the architecture contract surfaces as a single group. Replace `public_env` ID fields in `config-schema.yaml`, `decisions/container-type.md`, `analytics-config.yaml.j2`, and `write-deliverables.md` with a committed-sink descriptor that documents the constant generated path `src/data/analytics.public.json` and the provider key. The descriptor must not let operators configure a different path or key. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/subroutines/decisions/container-type.md`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/arch-create-analytics-config/subroutines/output/write-deliverables.md`

2. Update the contract tests in the same change group. `test-analytics-config-contracts.ts` already parses the analytics schema and checks the example object; it should assert the new committed-sink shape and reject the old `public_env` ID contract. This keeps the existing `hooks:selftest` and `framework:verify` path meaningful after the schema migration. `.claude/hooks/tests/test-analytics-config-contracts.ts`; `package.json`

3. Add a single-purpose analytics ID rules module under the dev-build scripts area. It should expose the provider-specific positive formats and denylist values needed by the gate: GTM IDs, GA4 measurement IDs, placeholders, empty string, and `undefined`. Keep this file small and analytics-ID-specific. `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`

4. Update `analytics/apply-config.md` to resolve the public ID immediately after config validation and before provider dispatch. The ordered source ladder should be: fresh `outputs.json` first, existing committed sink only when no fresh output exists, operator prompt last, then `HALT: MISSING_ANALYTICS_ID`. The `outputs.json` template already exposes `container.public_id` and `data_stream.measurement_id`, so the plan should name those paths explicitly for GTM and GA4-direct resolution. `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/skills/arch-create-analytics-config/kit/templates/outputs.json.j2`

5. Update `analytics/gtm.md` and `analytics/ga4-direct.md` so generated `Analytics.astro` imports `src/data/analytics.public.json`, reads the provider-specific key, and emits analytics unconditionally from the resolved value. Remove the `import.meta.env` reads, the `hasGtm` / `hasGa4` silent guards, and the `.env.example` placeholder append sections. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`

6. Add `scripts/verify-analytics-id.js` beside the existing verifier scripts and register it in `verification-gates.json` with the same project/config argument shape as `consent-lifecycle`. The gate should scan built `dist/**/*.html`, fail placeholders and wrong-provider IDs, fail config-declares-analytics with no real shipped ID, and pass non-analytics output. `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`; `.claude/skills/dev-build-astro/verification-gates.json`

7. Add fixtures for real-ID pass, placeholder fail, empty/undefined fail, wrong-provider fail, and no-analytics pass. Wire the new gate's fixture/self-test coverage into `framework:verify` through a dedicated package script for this gate, because `test-verification-gates.ts` validates registry shape but does not execute gate `--self-test` fixtures. `.claude/hooks/tests/test-verification-gates.ts`; `package.json`

8. Update docs and references only where they currently assert the old env-var contract. The final grep should prove live framework surfaces no longer recommend `PUBLIC_GTM_CONTAINER_ID`, `PUBLIC_GA4_MEASUREMENT_ID`, or `public_env` for this public-ID lifecycle except in historical issue artifacts or explicit migration notes. `.claude/docs/reference-index.md`; `.claude/docs/analytics-tracking.md`

# Risks

The highest implementation risk is contract skew: if the arch skill stops emitting `public_env` before dev-build stops reading it, analytics generation breaks. Keep schema/template/consumer edits in the same implementation unit and verify with the contract tests before moving on. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`; `.claude/hooks/tests/test-analytics-config-contracts.ts`

The second risk is stale sink precedence. The existing `outputs.json` template can carry fresh `container.public_id` and `data_stream.measurement_id`; an already-committed sink must never override those fresh values. The execution plan should make that precedence explicit in the apply-config step and in fixtures. `.claude/skills/arch-create-analytics-config/kit/templates/outputs.json.j2`; `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`

The third risk is making the new JSON sink look like a forbidden multi-page bundle. The sink is acceptable only because it is a single-purpose public integration config, not page/content data. The implementation plan should call that out and avoid naming that broadens it beyond analytics IDs. `.claude/docs/canonical-data-sources.md`; `.claude/docs/framework-overview.md`

The fourth risk is under-testing the "wrong provider" case. A `G-...` ID shipped through the GTM path or a `GTM-...` ID shipped through the GA4-direct path is exactly the kind of false-positive a generic "contains something analytics-like" scan would miss. The gate should bind expected format to `container.type`. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/dev-build-astro/verification-gates.json`

# Simpler Alternative

The tempting simpler patch is to remove the silent guard and make `Analytics.astro` fail when `import.meta.env.PUBLIC_GTM_CONTAINER_ID` or `PUBLIC_GA4_MEASUREMENT_ID` is missing. That would be smaller, but it keeps the public ID in the env/dashboard/CI channel the planning decision explicitly rejected, and it leaves the generated config modeling names instead of values. `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`; `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`

If implementation pressure forces a temporary reduction, the only acceptable scoped reduction is to land the schema/template/provider/sink migration first and defer only the new gate registration to a named follow-up. I do not recommend that reduction for this issue, because the operator locked dual enforcement and the gate shape can reuse the existing `verification-gates.json` and consent verifier pattern. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`

# Checklist

- [ ] Rewrite `implementation/plan.md` from the synthesized planning decision before coding; do not execute from the current placeholder brief.
- [ ] Keep the implementation scoped to framework surfaces: arch analytics config generation, dev-build analytics consumption, gate fixtures/tests, and docs that name the old env contract.
- [ ] Remove `public_env` ID semantics from `config-schema.yaml`, `container-type.md`, `analytics-config.yaml.j2`, and `write-deliverables.md`.
- [ ] Update `test-analytics-config-contracts.ts` to assert the committed-sink descriptor and reject drift back to env-var ID names.
- [ ] Add the single-purpose analytics ID rules helper under dev-build scripts and keep it limited to regex/denylist literals.
- [ ] Update `apply-config.md` with the strict ladder: `outputs.json` wins, sink fallback only when no fresh output exists, prompt last, then `HALT: MISSING_ANALYTICS_ID`.
- [ ] Name the concrete `outputs.json` read paths: GTM from `container.public_id`; GA4-direct from `data_stream.measurement_id`.
- [ ] Generate/write `src/data/analytics.public.json` with exactly one provider key: `gtm_container_id` xor `ga4_measurement_id`.
- [ ] Update `gtm.md` and `ga4-direct.md` to import the committed sink and remove env reads, silent guards, and `.env.example` placeholder append instructions.
- [ ] Add `verify-analytics-id.js`, register `analytics-id-presence` in `verification-gates.json`, and keep `consent-lifecycle` behavior untouched.
- [ ] Add the five required fixtures plus parity coverage for the shared literals source.
- [ ] Add a dedicated package script for the new gate self-test and chain it into `framework:verify`; do not rely on `test-verification-gates.ts` to execute gate fixtures.
- [ ] Update docs/reference rows that still claim public analytics IDs are env vars.
- [ ] Final verification should include `bun run hooks:analytics-contracts`, the new gate self-test, the relevant verification-gates test lane, `bun run framework:verify`, and a targeted grep for `public_env`, `PUBLIC_GTM_CONTAINER_ID`, `PUBLIC_GA4_MEASUREMENT_ID`, `GTM-XXXXXXX`, and `G-XXXXXXXXXX`.

## Rebuttal Addendum

Claude's independent position is directionally right and improves my initial implementation position on one material point: the new gate fixtures should not be treated as covered merely because the gate is registered. `test-verification-gates.ts` checks verification-gate lifecycle behavior, registry shape, phase arrays, and fail-closed runner behavior; it does not invoke individual gate scripts with `--self-test`. `package.json` also shows `validators:verify-fixtures` is scoped to the humanizer validator, not dev-build gate fixtures. So I accept Claude's correction: add a dedicated `test:analytics-id-gate` script for `verify-analytics-id.js --self-test` and chain it into `framework:verify`. `.claude/hooks/tests/test-verification-gates.ts`; `package.json`

I also agree with Claude's atomicity warning. Because the current schema still exposes `public_env` and the provider subroutines still read `import.meta.env`, a partial landing would either leave the old broken channel alive or make the generated analytics config disagree with the consumer. The synthesis should explicitly require the schema, template, provider snippets, contract test, gate registration, and docs to move together. `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml`; `.claude/skills/arch-create-analytics-config/kit/templates/analytics-config.yaml.j2`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`

The one adjustment I would make to Claude's execution detail is to keep the "parity fixture" as a small `--self-test` assertion inside `verify-analytics-id.js`, not a sixth dist-style fixture that pretends to be a generated site. The useful invariant is that the gate imports `scripts/analytics-id-rules.js` and `apply-config.md` names that same file as the HALT rule source; that is a rules-source check, not a rendered-output scenario. This keeps the fixture corpus focused on shipped-output behavior while still preventing regex/denylist drift. `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`; `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`

I do not think Claude's position creates a real competing fork against the core plan. It refines the verification lane and sharpens the implementation order. The synthesized implementation brief should therefore merge Claude's CI/self-test correction into Codex's broader contract-migration plan: one committed public JSON sink, strict `outputs.json -> existing sink -> AskUserQuestion -> HALT: MISSING_ANALYTICS_ID` ladder, provider snippets that import the sink, one analytics-ID gate with provider-bound positive checks plus denylist, and no per-blueprint edits. `.claude/skills/arch-create-analytics-config/kit/templates/outputs.json.j2`; `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/docs/framework-overview.md`

## Addendum Log

- Scaffolded during planning import.
- Codex independent implementation position written from `implementation/plan.md`, synthesized `planning/plan.md`, and live framework surfaces; peer consultant file was not read.
- Codex rebuttal addendum written against Claude's independent implementation position; accepted the dedicated gate self-test wiring correction and preserved the coordinated contract-migration direction.
