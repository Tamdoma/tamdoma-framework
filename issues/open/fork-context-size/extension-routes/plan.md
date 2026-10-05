# Plan: extension-routes

Slot A synthesis. `debate: no` — built directly from `brief.md` and `design.md` against the worktree checkout.

## Read-first list

- `.claude/hooks/infrastructure/extension-registry.ts` — manifest schema loader, `validateExtensionManifest`, `ExtensionContribution.subroutines` at :47 and `coerceContribution` at :307.
- `.claude/schemas/extension.schema.yaml` — `contributions.item_fields.subroutines` at :102-108; `phases.item_fields` ends at `invokes_blueprint`.
- `.claude/hooks/tests/extension-verify-gates.test.ts` — `contributionSubroutineFindings` (:264), `mergeConflictFindings` subroutine-dup block (:334-361), `collectExtensionVerifyFindings`, fixture layout under `fixtures/extension-verify-gates/`.
- `.claude/extensions/redirect-continuity/extension.yaml` — six inserted phases carrying `subroutines:` at :14, :26, :39, :48, :58, :71.
- `.claude/extensions/fixture-extension-proof/extension.yaml` + `extension.md` — fixture manifest (`fixture-evidence-capture` `subroutines:` at :14, contribution `verify/invariant-adherence` at :21) and proven-claims doc :64-71.
- `.claude/skills/{dev-build-astro,test-audit-technical-seo,dev-build-redirects,test-verify}/SKILL.md` — `routes:` maps receiving the new route names.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md:1375-1390` — sitemap finalizer note to move into `phases/build-verify.md`.
- `.claude/workflow/orchestrator/extension-composition.md` (:58, :62-66, :116, :165, :175) and `.claude/docs/extensions.md` (:35, :39-45, :105) — contribution `subroutines` claims to rewrite.
- `.claude/skills/meta-create-extension/` — `SKILL.md`, `subroutines/finalize/write-definition.md:43`, `subroutines/analysis/intent-normalization.md` (:20, :58, :60, :92), `subroutines/validation/sufficiency-analysis.md` (:52-74, :100).
- `.claude/hooks/tests/inject-context.test.ts` — 'inserted extension phase resolves its declared route' (:146) as the pattern for the new review-phase assertion.

## Decisions

- D1: Contributions carry `target_phase` and `inputs` only. Remove `subroutines?: string[]` from `ExtensionContribution` (extension-registry.ts:47) and its coercion (:307), and remove `contributions.item_fields.subroutines` from `schemas/extension.schema.yaml:102-108`. No live consumer exists: only `phase-actor.ts` reads `manifest.phases` (composeEffectivePhases :437); nothing merges contribution entries into a dispatch (`handoff-resolver` reads only `contribution.inputs` via phase `inputs` — actually no live merge at all; note below).
- D2: Rejection is schema-driven, not hardcoded. Extend `ExtensionSchemaFieldRules` with `reject?: boolean`; `validateRule` emits a finding when `rules.reject === true` and the value is present. Declare `subroutines: { reject: true, required: false }` under both `phases.item_fields` and `contributions.item_fields` in `extension.schema.yaml`. To satisfy the "names the extension, phase and key" criterion, `validateArrayItems` interpolates the item's `name`/`target_phase` (when a string) into the rejection reason: `key "subroutines" is not allowed on phase "<name>"`. The finding already carries `extension_id` and `file` (the manifest path); `field` is `phases[0].subroutines` / `contributions[0].subroutines`, which names the key.
- D3: Inserted-phase `subroutines:` becomes `route:` per the locked rows. In `redirect-continuity/extension.yaml`: `redirect-inventory-crawl` → `route: redirect-inventory` (W4), `redirect-map-proposal` → `route: proposal` (N6), `redirect-map-review` → `route: review-and-freeze` (N6), `redirect-map-emission` → `route: emission` (N6), `redirect-rebuild` → `route: build-verify` (W2), `redirect-continuity-verify` → `route: redirect-continuity` (N1). New `routes:` entries: `dev-build-astro` gains `build-verify: [phases/build-verify]` (no verification-gates — would make it 163K); `test-audit-technical-seo` gains `redirect-inventory: [prep/redirect-inventory]`; `dev-build-redirects` gains `proposal`, `review-and-freeze`, `emission`, each listing its single `phases/*` subroutine. `test-verify` already ships `redirect-continuity: [verify/redirect-continuity]` and `invariant-adherence: [verify/invariant-adherence]`; no change.
- D4: Sitemap note moves with the route. The `astro:build:done` sitemap finalizer note at `whole-skill-default.md:1375-1390` is the only post-build sitemap mutation doc; since W2's `build-verify` route no longer loads whole-skill-default, append the note to `phases/build-verify.md` (C: check, not copy-invent — the note stays in whole-skill-default too if it still applies to the 207K default route; the cheap form is adding the same short note to build-verify).
- D5: Fixture manifest: `fixture-evidence-capture` drops `subroutines:` (its `route: fixture-final` stays), `fixture-evidence-review` gains `route: invariant-adherence`, and the contribution drops `verify/invariant-adherence` keeping `inputs` only.
- D6: Fixture tree updates: every `fixtures/extension-verify-gates/*/extension.yaml` phase drops `subroutines:` (it is now rejected by schema, which would mask each fixture's real failure). `fail-subroutine` keeps `route: missing-phase-route` to prove the `phases[0].route` finding and drops its contribution `subroutines` (that check is gone). One new fixture `fail-subroutines-key` (a `quality-audit` manifest with `subroutines:` on one phase and one contribution, plus an `extension.md`) replaces the contribution half of `fail-subroutine` and all three `fail-merge-subroutine-*` trees, which are deleted outright. The test gets a new assertion: exactly two `extension-schema` findings, fields `phases[0].subroutines` and `contributions[0].subroutines`, each reason naming the key and the phase/target name, and no `subroutine` or `merge-conflict` findings.
- D7: Test file deletions as one batch (named in the test diff, per design): `BlueprintPhase.subroutines` (:16), the `subroutineOwners`/`for (const entry of phase.subroutines ?? [])` block and contribution-`subroutines` dup block inside `mergeConflictFindings` (:334-361 — the "duplicate check" the design deletes, not ports), the per-subroutine existence loop inside `contributionSubroutineFindings` (:287-301) keeping only the `target_phase` existence check (rename function to `contributionTargetFindings`), and the three `fail-merge-subroutine-*` tests plus the contribution-half assertions in the `fail-subroutine` test.
- D8: Docs rewrite — `extension-composition.md` and `.claude/docs/extensions.md` stop offering contribution `subroutines` and claim only structural route resolution for inserted phases (route selects the subroutine set; contributions merge `inputs` only). `fixture-extension-proof/extension.md:64-71` drops the merged-subroutine claim `[verify/render-coverage, verify/invariant-adherence]` and states: the review phase resolves `route: invariant-adherence`, the contribution merges `fixture_evidence_path` only. meta-create-extension: `write-definition.md:43` selected-target field sentence becomes "contributions carry `inputs` only"; `intent-normalization.md` drops the `subroutines`-conditional rows (:58 `Include subroutines or inputs…` → inputs only, :60 halt-on-`subroutines` → require `candidate_target_blueprints` whenever contributions exist since `target_phase` existence is still validated, :92 checklist row); `sufficiency-analysis.md` Step 3 (:52-74) becomes "validate each contribution's `target_phase` exists in a candidate target blueprint" (drop the subroutine path-checks and `missing_consumer_subroutine` row — that gap kind leaves the skill; SKILL.md :57 and :143 checklist rows updated to match, :75 sufficiency description kept).
- D9: Open limitation, preserved: contributed `inputs` still have no runtime merge (no code reads `manifest.contributions` outside the registry/tests — verified: only `extension-registry.ts` and `phase-actor.ts` reference extensions, and `phase-actor` reads only `manifest.phases`). The docs will keep describing the merge contract as the authoring contract; implementing the merge is a separate off-route issue. Record this as a plan note for review, not a code change.
- D10: Order of operations inside U2 (manifests) — rewrite manifests before/with validator landing so the `production extension registry` test and `contracts:verify` never see a `subroutines:` key under the new reject rule. Since units land in order, U3 must land before U2.

## File/criterion checklist (waves)

### Wave 1

- **U3 — Production manifests, skill routes, sitemap note** (lands first; makes the tree `subroutines`-free before the validator learns to reject it)
  - Owns: `.claude/extensions/redirect-continuity/extension.yaml`, `.claude/extensions/fixture-extension-proof/extension.yaml`, `.claude/skills/dev-build-astro/SKILL.md` (routes map only), `.claude/skills/test-audit-technical-seo/SKILL.md` (routes map only), `.claude/skills/dev-build-redirects/SKILL.md` (routes map only), `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`.
  - Proves: done-criteria 2 (production manifests validate under new rules — verified after U2 lands via `hooks:parity`), 3 (six rows resolve), 4 (review phase route).
- **U4 — Docs rewrite**
  - Owns: `.claude/workflow/orchestrator/extension-composition.md`, `.claude/docs/extensions.md`, `.claude/extensions/fixture-extension-proof/extension.md`, `.claude/skills/meta-create-extension/SKILL.md`, `.claude/skills/meta-create-extension/subroutines/finalize/write-definition.md`, `.claude/skills/meta-create-extension/subroutines/analysis/intent-normalization.md`, `.claude/skills/meta-create-extension/subroutines/validation/sufficiency-analysis.md`.
  - Proves: done-criterion 5.

### Wave 2

- **U2 — Validator + schema rejection**
  - Owns: `.claude/hooks/infrastructure/extension-registry.ts`, `.claude/schemas/extension.schema.yaml`.
  - Requires: U3 (production manifests must be `subroutines`-free when rejection activates).
  - Proves: done-criteria 1, 6 (rejection mechanism; exercised by U1's fixtures).

### Wave 3

- **U1 — Verify-gates test + fixtures**
  - Owns: `.claude/hooks/tests/extension-verify-gates.test.ts`, `.claude/hooks/tests/fixtures/extension-verify-gates/**` (rewrite `pass`, `pass-input-dedupe`, `fail-merge-input-{ext,phase,self}`, `fail-subroutine`; add `fail-subroutines-key`; delete `fail-merge-subroutine-{ext,phase,self}`).
  - Requires: U2 (new reject findings must exist to assert), U3 (production test asserts the shipped tree).
  - Proves: done-criteria 1, 2, 6.
- **U5 — Injector test for the review phase**
  - Owns: `.claude/hooks/tests/inject-context.test.ts` (one new test asserting `fixture-evidence-review` resolves `verify/invariant-adherence` and excludes `verify/render-coverage`).
  - Requires: U3 (fixture extension manifest change).
  - Proves: done-criterion 4.

Doc line (criterion 5 checklist): affected docs are `.claude/workflow/orchestrator/extension-composition.md`, `.claude/docs/extensions.md`, `.claude/extensions/fixture-extension-proof/extension.md`, `.claude/extensions/redirect-continuity/extension.yaml` (manifest, not doc), `.claude/schemas/extension.schema.yaml`, and meta-create-extension (`SKILL.md`, `write-definition.md`, `intent-normalization.md`, `sufficiency-analysis.md`). No other agent or human doc is affected: `redirect-continuity/extension.md` makes no subroutine claims (verified), `_template.md` "Typical subroutines" is prose guidance not an extension key, `handoff-schema.md`/`skill-shape-contract.md` fallback wording is owned by the route-required leaf, not this one.

## Verification

| Done-criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Validator rejects `subroutines` in contributions and inserted phases | `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` | Missing `reject` rule, missing item-name in reason, manifest still coerced | seconds | Any edit to extension-registry.ts, extension.schema.yaml, or fixtures |
| 2. Shipped extensions + fixture manifest validate | `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` (production registry test) + `bun run hooks:parity` + `bun run contracts:verify` | A `subroutines:` key left in a shipped `extension.yaml`, an unknown `route:` name | minutes (parity), seconds (contracts) | Any edit to `.claude/extensions/**` or a routes map |
| 3. Rows W2/W4/N1/N6 resolve to named routes | `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` (route-in-routes-map check) + `bun run hooks:parity` | Route named in manifest but absent from the skill's `routes:` map | seconds | Any edit to the three SKILL.md routes maps or the extension yaml |
| 4. `fixture-evidence-review` gets `invariant-adherence`, not render coverage | `bun test ./.claude/hooks/tests/inject-context.test.ts` | Route not resolved for inserted phase; default `fixture-final` route leaks render coverage | seconds | Any edit to fixture extension.yaml, test-verify routes, inject-context.ts, handoff-route.ts |
| 5. Docs no longer offer contribution `subroutines` | `grep -rn "subroutines" .claude/workflow/orchestrator/extension-composition.md .claude/docs/extensions.md .claude/extensions/fixture-extension-proof/extension.md .claude/skills/meta-create-extension/` returning no contribution-offering claims | Stale claims teaching the removed key | seconds | Any doc edit |
| 6. Rejection survives obsolete-expectation removal | `bun test ./.claude/hooks/tests/extension-verify-gates.test.ts` (`fail-subroutines-key` assertions) | A future change that removes the `reject` rule while the old fixtures are gone | seconds | Any edit to extension.schema.yaml |

`bun test` paths keep the `./` prefix (lesson 2026-09-13: bare paths are name filters and run zero tests green). `hooks:parity` is the leaf's `checks.test` command; `contracts:verify` covers schema/frontmatter shape. `merge_checks` (`bun run framework:verify`) is the merge slot's gate, not added here.

Restart boundaries: none — all sizes are seconds or minutes.

## Implementation notes

- 2026-10-05: U1 and U2 merge into one delegated unit. The new `subroutines:` rejection lives in schema+registry (U2) while the fixture manifests and assertions that must change atomically with it live in the test file and fixture trees (U1); a validator that rejects before fixtures are rewritten turns the shared `extension-verify-gates.test.ts` red mid-wave, and U1's new reject assertions need U2 landed in the same worker run. Same shared test resource, same wave rule, executed as one unit after Wave 1. Refines D2/D6/D7, changes no locked decision.
- 2026-10-05: `route:` replaces `subroutines:` at the same YAML position in each edited phase (after `inputs:` in redirect-continuity, where it was declared). Refines D3 formatting only.

## Human-only blockers

None. `akrogon status extension-routes` prints no `Missing:` lines; the design names no credentials or env values.
