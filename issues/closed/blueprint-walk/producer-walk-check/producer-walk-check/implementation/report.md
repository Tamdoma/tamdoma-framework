# Implementation report — producer-walk-check

## Scope

Mode: subagents config, serial-solo in effect — both wave-1 units (U1 validator + tests, U2 chain describe) were implemented by A in this seat. Committed on branch `producer-walk-check` over base `origin/main` `10aa51d88`.

## Commits

- `0a2802017` test(producer-walk-check): consumer-to-producer walk cases and landing chain proof — tests + committed business fixtures before product code.
- `51922adcf` feat(producer-walk-check): walk consumers to producers across all shipped blueprints — validator.

## Changed files and reasons

| Path | Change | Reason |
|------|--------|--------|
| `.claude/hooks/validation/validate-producer-consumer-bindings.ts` | `checkConsumerProducerWalk` export; `listAvailableBlueprints` enumeration replacing `LIVE_BLUEPRINTS`; route-scoped `CONSUMER_ROUTE_UNKNOWN`/`CONSUMER_INPUT_UNDECLARED`; `WalkFinding`, `UnmodelledInput`, classification lanes; `ProducerConsumerBindingScanResult` with `coveredBlueprints`; `BLUEPRINT_KEY_MISSING` restricted to manifest-required keys | D1–D4 of plan |
| `.claude/hooks/tests/producer-consumer-bindings.test.ts` | 8 synthetic walk cases + live coverage test; `.claude/workflow` added to copied subtrees; dev-build-astro fixture manifest moved to `required` | criterion proofs 1–4 |
| `.claude/hooks/tests/client-voice-spine.test.ts` | `describe('landing chain proof')` — drafts through `draft()`+admission for copy-prep/copy-execution/copy-verify/composition-maps-prep/finalize, recorded batch handoff admission, real census + `checkWritingPages`, provenance meta asserts, Gate 0 + Gate 12 replay, plan-vs-census order | criterion 5 (D5) |
| `.claude/hooks/tests/fixtures/client-voice-spine/landing/happy/artifacts/business/` | New committed fixture tree: `campaigns/brief.md`, `goals/conversion.md`, `brand/approved-copy.md`, plus `audience.md`, `voice.md`, `testimonials.md`, `info.md`, `voc/research.md` | issues-tree business fixture is not in the worktree; chain drafts need these canonical paths on disk |

## Deviations from plan (recorded in plan.md Pass notes)

1. Live `walkFindings` are census output, not asserted-zero — 8 live `PRODUCER_PHASE_MISSING` findings are real mid-chain gaps (landing `ia_path`/`content_path` on mockups/composition-maps phases; `technical-seo-fix` redirect-rebuild `component_library_path`/`composition_maps_path`/`analytics_config_path`). Hard assertions stay on `violations`/`compositionFailures` = 0 and finding naming.
2. `BLUEPRINT_KEY_MISSING` fires only for manifest-required keys: all-blueprints routing produced 100+ false violations for optional `schema_recommendations_path`/`meta_mapping_path` on `dev-*-batch` skills reused without SEO producers.
3. `ReceivingContractError` falls back to `consumerSkillInputs` (SKILL.md/batch-parent manifest), mirroring the legacy blind lookup.
4. `undetermined` `when` variants are evaluated as their own branch (keys checked, never merged into the active set) — implemented and asserted.

## Proofs

| Criterion | Command (via `akrogon run-check`) | Head | Result | Log |
|-----------|-----------------------------------|------|--------|-----|
| 1–4 (walk check, naming, classes, branches) | `bun test ./.claude/hooks/tests/producer-consumer-bindings.test.ts` | `51922adcf` | 20 pass / 0 fail | `implementation/check-pwc-bindings-1792304267747-1224821.log` |
| 5 (landing chain proof) | `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'landing chain proof'` | `51922adcf` | 5 pass / 0 fail | `implementation/check-pwc-spine-1792304269624-1225925.log` |
| Leaf check (configured cheap) | `akrogon verify` → `verify cheap` (`framework:verify:cheap` incl. `hooks:typecheck`) | `51922adcf` | `verify leaf 51922adcf…: green`, exit 0 | `implementation/check-cheap-1792304299501-1226948.log` |
| Full selftest sweep | `bun run hooks:selftest` | `51922adcf` (worktree identical content) | 4252 pass / 0 fail | `implementation/check-hooks-selftest-1792304225823-1178846.log` |

## Refresh

- `git fetch origin` exit 0; `origin/main` = `10aa51d88` = merge-base; branch already up to date, no rebase needed. Head `51922adcf`.

## Known limitations / census output

- 739 `unmodelled` required inputs are listed by `{blueprint, phase, route, key}` and counted (739 = list length asserted); they are non-violations by design (operator/business/resolver-owned keys with no `input_producers` entry).
- 8 `walkFindings` above are reported findings for review, not failing checks.
- `producer_skill` array values (none today) treated as any-producer-satisfies (plan R4).
- No `merge_checks.verify` run (merge-time only; `hooks:selftest` already swept all 285 hook test files green).

## Wall time

- `akrogon verify` (cheap stage): ~3 min.
- `hooks:selftest`: ~30 s.
- Targeted suites: <1 s each.

## check.fix repair — 2026-10-18 (head `5a629ca2e`)

B's check.repair handed two items to A; B repaired B-F2 (selector), B-F3+A-N1 (phase slots) and A-F1 (variant-required gate) itself on heads through `fae81ecd2`.

| Handed item | Test commit | Fix commit | Evidence |
|-------------|-------------|------------|----------|
| B-F1: non-excluded producer edges never failed the check | `f7d26365b` | `5a629ca2e` | Synthetic missing/later cases now assert the finding lands in `blockedFindings` (the output the gate fails on); undetermined-lane findings assert they report but never block; live scan asserts `blockedFindings` empty. Red before fix: `check fix-b-f1-f4-red: 1` (`implementation/check-fix-b-f1-f4-red-1792304966822-1775079.log`); green: `check fix-b-f1-f4-green: 0` (`implementation/check-fix-b-f1-f4-green-1792305013114-1793633.log`) |
| B-F4: unmodelled census absent from check output | `f7d26365b` | `5a629ca2e` | The live test emits `unmodelled` names, `unmodelledCount` and `operatorFindings` through the check output on success (JSON line in the kept log). Same red/green logs |

Mechanism: `WalkFinding.lane` ('active' | 'undetermined'); `checkConsumerProducerWalk` accepts an injected `exclusions` matcher and returns `blockedFindings` (active, non-excluded) + `operatorFindings` (active, excluded). The scan supplies `EXCLUDED_WALK_GAPS` — the five design-excluded out-of-chart gaps (landing `content_path` on `mockups-refine`/`design-components`; technical-seo-fix `redirect-rebuild` `component_library_path`/`composition_maps_path`/`analytics_config_path`). Undetermined-variant findings (e.g. the four `design_system_path` `when: subroutines` self-producer artifacts) report in `walkFindings` only and never block.

Plan correction: one dated entry under `## Implementation notes` in `plan.md` records the lane split and exclusion table.

### Post-repair proofs (head `5a629ca2e`)

| Command | Result | Log |
|---------|--------|-----|
| `bun test ./.claude/hooks/tests/producer-consumer-bindings.test.ts` | 23 pass / 0 fail | `implementation/check-pwc-bindings-final-1792305061494-1817339.log` |
| `bun test ./.claude/hooks/tests/client-voice-spine.test.ts -t 'landing chain proof'` | 5 pass / 0 fail | `implementation/check-pwc-spine-final-1792305062119-1817567.log` |
| `akrogon verify` (checks.cheap) | `verify leaf 5a629ca2e…: green` | `implementation/check-cheap-1792305092279-1818579.log` |

Refresh: `origin/main` unchanged at `10aa51d88`; no rebase needed. One typecheck red inside the pass (`TS2353` — scan result fields) was fixed by amending the fix commit before re-verify; the failed verify run is `implementation/check-cheap-1792305049945-1797035.log`.
