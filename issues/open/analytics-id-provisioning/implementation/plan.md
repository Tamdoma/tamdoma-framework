# Implementation Brief — analytics-id-provisioning

## Inherited Intent Snapshot

- **Requested change:** Make the framework own the full lifecycle of public analytics IDs (GTM container ID; GA4 measurement ID in the `ga4-direct` path) — resolve the real value at the analytics phase, persist it to a committed build-readable home, and fail loudly if it is missing or a placeholder at build.
- **Execution outcome sought:** A generated site can never again ship the literal placeholder `GTM-XXXXXXX` into production HTML. The real ID is greppable, diffable, and reviewable in one committed file, with no `.env`, dashboard, or out-of-band CI configuration in the path.
- **Why this implementation matters now:** The defect lives in shared, blueprint-agnostic surfaces (the arch schema that models IDs as env-var names, and the dev-build subroutines that read `import.meta.env` and silently suppress missing IDs), so every analytics-bearing blueprint carries the same latent failure until the shared surfaces are fixed.
- **Constraints and exclusions:** Public IDs are non-secret and committed — never route them through the secret/env path. `container.type` stays mutually exclusive (`gtm` xor `ga4-direct`). No per-environment override layer (YAGNI). No per-blueprint edits — delivery is via shared subroutines/schema only. The `consent-lifecycle` gate is untouched. See `## Non-Goals`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reshape the existing arch/dev-build surfaces in place — delete the dead env-name channel, add one committed sink, add one `dist` gate cloned from the consent verifier — rather than layering a new validation framework.
- **Execution trigger:** Planning synthesized and approved (Forks A–F operator-locked); implementation positions and rebuttals complete; this brief synthesized. Ready for the operator to approve execution.

## Implementation Scope

Two skills own the defect; their shared surfaces propagate the fix to all blueprints by construction. The whole change lands as **one atomic commit** (see `## Rollout Notes`).

**`arch-create-analytics-config` (architecture phase) — the schema/contract that models IDs as env-var names:**
- `kit/config-schema.yaml` — remove `container.public_env.container_id` / `analytics.ga4.public_env.measurement_id` and both `public_env` example blocks; add a committed-sink descriptor.
- `subroutines/decisions/container-type.md` — drop the `*_env` name assignment, the Step 3 `public_env` YAML, and the Step 5 `--- ENV_VARS ---` placeholder block; emit the sink descriptor instead.
- `kit/templates/analytics-config.yaml.j2` — stop rendering the `public_env:` block; render the descriptor.
- `subroutines/output/write-deliverables.md` — update the `{container_id_env_var}` / `{measurement_id_env_var}` template-var table.

**`dev-build-astro` (implementation phase) — the value lifecycle:**
- `subroutines/analytics/apply-config.md` — host the strict resolve ladder + sink write + `HALT: MISSING_ANALYTICS_ID`; replace the Step 4/5 env-var checklist lines with the sink path.
- `subroutines/analytics/gtm.md` — import the sink, drop the `import.meta.env` read, the `hasGtm` silent guard, and the `.env.example` append step.
- `subroutines/analytics/ga4-direct.md` — identical reshape for the measurement ID.
- `scripts/analytics-id-rules.js` (NEW) — single-purpose shared validity literals (CommonJS).
- `scripts/verify-analytics-id.js` (NEW) — the `dist` gate, cloned from `verify-consent-lifecycle.js`.
- `scripts/fixtures/analytics-id/` (NEW) — five self-test fixtures + an in-script parity assertion.
- `verification-gates.json` — register `analytics-id-presence`.

**Test/CI + doc surfaces:**
- `.claude/hooks/tests/test-analytics-config-contracts.ts` — assert the sink descriptor and reject the `public_env` ID contract, same commit.
- `package.json` — add `test:analytics-id-gate` and chain it into `framework:verify`.
- Docs: `arch-create-analytics-config/kit/quickref.md`, `kit/contracts.md` (Rules 6 & 7), `SKILL.md`, `subroutines/planning/generate-desired-state.md`, `.claude/docs/analytics-tracking.md`, `.claude/docs/reference-index.md`.

## Non-Goals

- No per-blueprint logic edits — all five analytics-bearing blueprints purely delegate to the shared subroutines.
- No in-repo website remediation — this is a framework repo that *generates* Astro projects; the sink lives in the generated project, proven in-repo via gate fixtures (see `## Doc/Code Tensions`).
- No Cloudflare dashboard / CI env-var injection automation — the committed-config direction dissolves that need.
- No per-environment analytics override layer (YAGNI) — the committed sink is the single source of truth.
- No change to the `consent-lifecycle` gate, to `container.type` mutual exclusivity, or to genuine secret/env handling.
- Do not retrofit the consent gate's un-wired `--self-test`; that latent gap is logged, not actioned here.

## Deliverables

1. **Committed JSON sink** in the generated project at the framework-constant path `src/data/analytics.public.json`, keyed per provider (`gtm_container_id` xor `ga4_measurement_id`); the generated `Analytics.astro` imports it directly. Path/key are documented framework constants, not operator-tunable fields.
2. **Strict resolve ladder** in `apply-config.md` after config validation and before provider dispatch: fresh `outputs.json` always wins (apply mode) → else the committed sink supplies rerun idempotency only when no fresh `outputs.json` exists → else `AskUserQuestion` for the real ID (naming the exact file+key) → else `HALT: MISSING_ANALYTICS_ID`. The resolved value is written into the sink. Concrete `outputs.json` read paths: GTM from `container.public_id`; GA4-direct from `data_stream.measurement_id`.
3. **Silent-guard removal**: delete the `gtmId && gtmId !== 'undefined'` no-op (and the `ga4-direct` equivalent) and the `.env.example` placeholder-append steps; the component renders unconditionally from the guaranteed-real resolved value.
4. **New `verify-analytics-id.js` gate** over `dist/**/*.html`: extract the shipped id from the loader query param (`gtm.js?id=`, `ns.html?id=`, `gtag/js?id=`), assert provider-appropriate positive format + placeholder denylist, fail the config-declares-container-but-no-real-id-in-`dist` case, pass cleanly when no analytics output exists; registered in `verification-gates.json` as `analytics-id-presence`.
5. **Shared validity-literals source** `scripts/analytics-id-rules.js` (CommonJS, `module.exports`) imported by the gate and referenced **by path** from `apply-config.md`'s HALT rule; an in-script parity assertion in the gate's `--self-test` proves the gate and the HALT prose share one physical literals source.
6. **Schema/contract migration** (Fork D): remove `public_env` ID fields across schema/decision/template/deliverables, add the committed-sink descriptor, update `test-analytics-config-contracts.ts` in the same commit.
7. **Self-test wiring**: `test:analytics-id-gate` package script chained into `framework:verify` (new gate only).
8. **Doc/anchor accuracy updates** per `## Implementation Scope`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The gate clones `verify-consent-lifecycle.js` verbatim in shape; the self-test lane mirrors the existing `test:canonical-data-sources` / `test:section-required-fields` pattern; no new abstraction, no hook-code change.

## Risks

- **Mid-migration red CI (highest).** The schema removal strips `public_env` while `test-analytics-config-contracts.ts` (run by `hooks:selftest` → `framework:verify`) parses that schema, and the provider subroutines still read `import.meta.env`. A staged landing leaves the repo asserting a dead contract or makes the generated config disagree with its consumer. **Mitigation:** one atomic commit; the schema, decision source, template, both generators, the contract test, the gate, and the docs move together; run `bun run framework:verify` before finalizing.
- **Self-test lane misidentification (corrected from the planning brief).** The planning brief's Judge-Synthesis point 4 banked that the new gate's fixtures "wire into the existing `test-verification-gates.ts` / `validators:verify-fixtures` chain." Live code refutes this: `test-verification-gates.ts` validates gate *infrastructure* (lifecycle, recovery, phase arrays) and never shells a gate's `--self-test`; `validators:verify-fixtures` is humanizer-validator-scoped. Following the brief verbatim would register the gate and silently ship its fixtures un-run, reproducing the exact latent gap this issue exists to close. **Mitigation:** a dedicated `test:analytics-id-gate` lane in `framework:verify`, matching the existing `test:section-required-fields` shape (captured in `## Doc/Code Tensions`).
- **Gate id-extraction brittleness.** The id rides a loader query param across three shapes. A regex matching the positive format *anywhere* in the document would false-pass a file whose visible id is a placeholder but whose script body contains a well-formed string. **Mitigation:** extract from the loader URL param, not free text; the config-declares-but-`dist`-empty branch backstops a missed extraction; fixtures cover both gtm and ga4-direct loaders.
- **Stale sink precedence.** An already-committed sink must never override a fresh `outputs.json` value. **Mitigation:** the strict ladder makes a present `outputs.json` always win; a fixture/wording check pins the precedence.
- **JSON sink mistaken for a forbidden bundle.** A new `src/data/*.json` must not trip the architecture-compliance or data-granularity gates. It will not (single-purpose, tiny), but `analytics-tracking.md` states the file is exempt by purpose so a reviewer does not "fix" it.
- **Astro import path.** `Analytics.astro` lives in `src/components/`, so the sink import is `../data/analytics.public.json`; the sink must be written by the resolve step before `astro build` runs. Both are in this phase, so ordering holds.

## Ordered Execution Structure

This is **reviewability order inside one commit**, not a staged sequence of separate commits.

1. **Shared validity literals — `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` (NEW).** CommonJS sibling exporting `module.exports = { GTM_ID_PATTERN, GA4_ID_PATTERN, DENYLIST }` (positive `^GTM-[A-Z0-9]+$` / `^G-[A-Z0-9]+$`; denylist `GTM-XXXXXXX`, `G-XXXXXXXXXX`, `''`, `'undefined'`). Format is not a free choice — the gate is `#!/usr/bin/env node` + `require`, so an ESM or `.ts` module would not load.
2. **New gate — `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js` (NEW).** Clone `verify-consent-lifecycle.js`: same `parseArgs` (`--analytics-config-path` / `--self-test`), `readDistHtml`, analytics-output predicate, `readConfig`. Logic: when analytics output is present, extract the id from the loader URL param, assert provider-appropriate positive pattern + not in denylist, and fail config-says-yes-but-`dist`-empty; pass when no analytics output exists. Mirror the `selfTest()` / `runFixture()` mechanism verbatim. Add an in-script parity assertion that the denylist/pattern source is `analytics-id-rules.js` (the same file `apply-config.md` cites).
3. **Fixtures — `.claude/skills/dev-build-astro/scripts/fixtures/analytics-id/` (NEW).** Five dirs each with `dist/index.html` (+ `analytics-config.yaml` where the case needs config): `real-id-pass`, `placeholder-fail`, `empty-undefined-fail`, `wrong-provider-fail` (a `G-…` id under a `gtm` container), `no-analytics-pass`. Wire the case table into `selfTest()`. Parity is the in-script assertion from step 2, not a sixth dist-style fixture.
4. **Registry — `.claude/skills/dev-build-astro/verification-gates.json`.** Append `{ "id": "analytics-id-presence", "phases": ["development"], "blocking": true, "script": "scripts/verify-analytics-id.js", "args": ["${project_path}", "--analytics-config-path", "${analytics_config_path}"], "description": "...", "timeout_ms": 15000 }`. Both tokens are already runner-resolved; no hook-code change.
5. **Resolve ladder + HALT — `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md`.** Insert a resolve step after "Validate Config File" and before "Dispatch to Provider": strict ladder (fresh `outputs.json` from `container.public_id` / `data_stream.measurement_id` wins → committed sink rerun-fallback → `AskUserQuestion` naming the exact file+key → `HALT: MISSING_ANALYTICS_ID`), validity per `scripts/analytics-id-rules.js` cited by path. Write the resolved value to the sink. Replace the Step 4 verify checklist and Step 5 Return env lines with the sink path.
6. **Generators — `gtm.md` and `ga4-direct.md`.** Replace `const gtmId = import.meta.env.PUBLIC_GTM_CONTAINER_ID;` + the `const hasGtm = gtmId && gtmId !== 'undefined';` guard with `import analytics from '../data/analytics.public.json';` + `const gtmId = analytics.gtm_container_id;`; render unconditionally. Delete the "Update Environment Variable Template" step that appends `GTM-XXXXXXX` / `G-XXXXXXXXXX` to `.env.example`, plus the `.env.example` validation/output bullets. Identical reshape in `ga4-direct.md` for `ga4_measurement_id`.
7. **Arch schema/decision/template — atomic with the generators.** `config-schema.yaml`: remove the two `public_env` ID fields and both `public_env` example blocks; add the committed-sink descriptor (constant path/key, not operator-tunable). `container-type.md`: drop the Step 3 `public_env` YAML, the Step 4 `*_env` name assignment, and the Step 5 `--- ENV_VARS ---` block; emit the sink descriptor. `analytics-config.yaml.j2`: stop rendering `public_env:`; render the descriptor. `write-deliverables.md`: update the template-var table.
8. **Contract test — `test-analytics-config-contracts.ts`, same commit.** Add assertions that the schema/example carry the sink descriptor and that no `public_env` id field remains, so the migration self-guards and stays green.
9. **Self-test wiring — `package.json`.** Add `"test:analytics-id-gate": "node .claude/skills/dev-build-astro/scripts/verify-analytics-id.js --self-test"` and chain it into `framework:verify` next to `test:section-required-fields`. New gate only; do not retrofit the consent gate.
10. **Docs accuracy.** `quickref.md`, `contracts.md` (Rules 6 & 7), `SKILL.md`, `generate-desired-state.md` example, `analytics-tracking.md` diagrams, `reference-index.md`. Finish with a `grep` for `public_env` / `PUBLIC_GTM_CONTAINER_ID` / `PUBLIC_GA4_MEASUREMENT_ID` / `GTM-XXXXXXX` / `G-XXXXXXXXXX` returning only historical/issue files.

## Review Addendum

Pending — populated during the check phase.

## Regression Checklist

- [ ] `consent-lifecycle` gate behavior unchanged (script, fixtures, registry entry untouched).
- [ ] `container.type` mutual exclusivity (`gtm` xor `ga4-direct`) preserved.
- [ ] Secret/env handling for genuinely secret values unchanged.
- [ ] GA4-measurement-ID-inside-GTM single-stack rule preserved (no second client script under `gtm`).
- [ ] No new per-blueprint coupling; all five analytics-bearing blueprints still purely delegate.
- [ ] The new `src/data/analytics.public.json` is not flagged by the architecture-compliance or data-granularity gates.
- [ ] `hooks:selftest` → `test-analytics-config-contracts.ts` green after `public_env` removal.
- [ ] `test:analytics-id-gate` runs all five fixtures + the parity assertion in CI.
- [ ] `bun run framework:verify` green on the single commit.
- [ ] Final `grep` proves no live surface still asserts the env-var contract.

## Rollout Notes

- **One atomic commit.** The schema, decision source, template, both generators, contract test, gate, registry, self-test lane, and docs land together. The ordered structure above is in-commit reviewability, not a staged sequence. A cross-commit split is rejected outright: deferring the gate ships the migration with only half its enforcement during the gap — the exact placeholder-reaches-`dist`-silently failure this issue was filed to kill — and the operator locked dual enforcement (Fork E).
- Verify before finalizing with `bun run hooks:analytics-contracts`, `bun run test:analytics-id-gate`, the verification-gates test lane, `bun run framework:verify`, and the final grep.

## Done Means

Every analytics-bearing blueprint, by construction, resolves the real public ID at the analytics phase, writes it to one committed greppable home in `src/data/` that the build reads directly, and fails loudly at build (`HALT: MISSING_ANALYTICS_ID`) and at the new `analytics-id-presence` gate if the value is missing or still a placeholder — with no `.env`, dashboard, or CI env configuration anywhere in the path, and `framework:verify` green on a single commit.

## Grounding Anchors

- `package.json` (verification lanes: `framework:verify`, `hooks:selftest`, `hooks:analytics-contracts`, `validators:verify-fixtures`, the `test:*` per-gate pattern)
- `.claude/hooks/tests/test-verification-gates.ts` (gate-infrastructure test; does not run gate `--self-test`)
- `.claude/hooks/tests/test-analytics-config-contracts.ts`
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, `scripts/fixtures/consent-lifecycle/` (gate + fixture clone pattern)
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js`, `scripts/verify-section-required-fields-fixtures.js` (`test:*` self-test lane pattern)
- `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/hooks/posttool/posttool-skill.ts` (data-driven runner; token resolution)
- `.claude/skills/dev-build-astro/subroutines/analytics/{apply-config,gtm,ga4-direct}.md`
- `.claude/skills/arch-create-analytics-config/kit/{config-schema.yaml,contracts.md,quickref.md}`, `kit/templates/{analytics-config.yaml.j2,outputs.json.j2}`, `SKILL.md`
- `.claude/skills/arch-create-analytics-config/subroutines/decisions/container-type.md`, `subroutines/output/write-deliverables.md`
- `.claude/docs/analytics-tracking.md`, `.claude/docs/reference-index.md`
- `issues/open/analytics-id-provisioning/planning/plan.md` (inherited decision brief)

## Doc/Code Tensions

- **Planning brief's self-test-wiring assumption diverged (corrected here).** The planning `plan.md` Judge-Synthesis point 4 and Workstream 4 say the new gate's fixtures "wire into the existing `test-verification-gates.ts` / `validators:verify-fixtures` chain." Confirmed against live code: `test-verification-gates.ts` has no `--self-test`/fixture execution (it tests gate infrastructure and the registry shape loop only), and `validators:verify-fixtures` (`package.json:41`) runs the humanizer validator only. The in-pattern home is a dedicated `test:analytics-id-gate` lane chained into `framework:verify`, matching `test:canonical-data-sources` / `test:section-required-fields` (`package.json:33-34,47`). The implementation follows the corrected lane; both consultants independently reached this correction.
- **Parity coverage form resolved (in-script, not a sixth fixture).** The planning brief's deliverable 5 calls for a "parity fixture." Resolved to an in-script `--self-test` assertion that the gate and `apply-config.md` reference one `analytics-id-rules.js` source — a rules-source check, not a rendered-output scenario — keeping the fixture corpus focused on shipped-`dist` behavior. (Codex rebuttal; uncontested by Claude.)
- **Shared literals module format pinned to CommonJS.** The planning brief says "single-purpose shared literals source under `scripts/`" without naming the module system; the gate's `#!/usr/bin/env node` + `require` shape forces a CommonJS `.js` sibling. Pinned in the execution plan, not left to build-time discretion.
- **`website/` anchors do not resolve (inherited).** The seed's `website/` surfaces do not exist; this repo generates Astro projects. "The build inlines the real ID" is proven via gate fixtures, not a committed `website/` project. Carried forward from the planning brief unchanged.

## Addendum Log

- Scaffolded during planning import; implementation planning not yet started.
- Implementation synthesis: migrated the placeholder brief into an execution-grade plan from the synthesized `planning/plan.md`, both implementation positions, and both rebuttal addendums. Zero synthesis-blocking forks — both consultants converged on the contract-migration spine (committed `src/data/analytics.public.json` sink, strict `outputs.json`-wins resolve ladder, dual enforcement, CommonJS shared literals, gate cloned from the consent verifier, one atomic commit). Banked the one inherited-brief correction (self-test lane: dedicated `test:analytics-id-gate` in `framework:verify`, confirmed against `package.json` and `test-verification-gates.ts`), pinned gate id-extraction from loader query params, pinned CommonJS module format, and resolved parity coverage to an in-script `--self-test` assertion rather than a sixth fixture.
