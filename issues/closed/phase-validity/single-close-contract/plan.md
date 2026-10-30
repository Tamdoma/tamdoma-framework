# Plan: single-close-contract

A blueprint phase cannot declare both `parallelizable: true` and `repairs_with`: the composed effective-phase list refuses it as `invalid-selection`, the two shipped `development-render-verify` declarations drop `parallelizable`, and the now-unreachable dual-flag close branch in `advance-phase.ts` is deleted.

## Decisions

- D1: `composeEffectivePhases` refuses a composed phase list holding a dual-flag phase. After the existing `selectionFailures` early return, it scans the composed list (baseline plus extension insertions) for `phase.parallelizable === true && phase.repairs_with !== undefined` and returns `{ status: 'invalid-selection', blueprint, failures }`. A dual phase anywhere in the list, not only the current one, refuses — the trap is a property of the blueprint, and resolving earlier phases under it would leave a walk that can never close.
- D2: `InvalidSelectionFailure` gains the variant `{ extensionId: <phase name>, reason: 'phase-conflict', flags: ['parallelizable', 'repairs_with'], findings: [] }`. The `reason` union discriminates: every producer and consumer of `findings` reads extension variants only, so the shared `findings` field stays `ExtensionRegistryFinding[]` and the conflict carries `[]`. This answers the design's open question: the failure lives inside the existing `failures` array of the `invalid-selection` variant, not a new field on `EffectivePhasesResult`.
- D3: `formatInvalidSelection` maps each failure: extension variants keep the current `id (reason: file:field: reason)` shape; a `phase-conflict` prints `<phase> declares parallelizable and repairs_with`, naming the phase and both flags. The `Invalid extension selection for blueprint "<name>"` prefix stays: five assertions across four test files (parallel-with-phase-flow.test.ts, phase-advance-decisions.test.ts, resolve-gate.test.ts, validate-handoff-schema.test.ts, validate-phase-sequence.test.ts) pin it, and the phase-conflict detail string is self-describing, so a prefix change buys nothing but churn.
- D4: `development-render-verify` in `national-brand-website.md` and `ecommerce-website.md` drops the `parallelizable: true` line, matching `local-business-website.md`. Both files' prose never calls that phase parallelizable, so the frontmatter line is the whole edit.
- D5: `advance-phase.ts` deletes the `needsGate && needsManifest` refusal (`"is also parallelizable: pass --manifest"`). With D1 the dual phase can never reach `decide`, making the branch dead. `needsManifest` and `needsGate` stay for the surviving checks. `checkManifestRule`'s zero-units branch stays: it serves non-dual phases today — the `test-adv-par` fixture seeds a unit-less record against a plain parallelizable `units` phase (`phase-advance-decisions.test.ts:872` "Gate-attempt shape" case) — so the design's open question resolves to keep; only its "a gate attempt in a dual-flag phase" comment is wrong and is reworded to describe a record carrying no unit obligations.
- D6: `phase-advance-decisions.test.ts`: the two deliberate dual-close tests (dual-flag missing-flag refusal at ~704, dual-flag advance at ~1033) are deleted because their fixture shape can no longer reach `decide`; the `test-adv-dual` fixture blueprint stays to prove the compose refusal path.
- D7: `.claude/schemas/blueprint.schema.yaml` `parallelizable` and `repairs_with` descriptions gain the mutual-exclusion sentence and `version` bumps `1.0.2 -> 1.0.3` (schema-producer-gate requires a version change for any byte change).

## Invalid-selection consumers census (design's second open question)

Every consumer either prints via `formatInvalidSelection` or carries `failures` opaquely; none branches on `reason` or reads failure fields: `advance-phase.ts decide`, `reconcile-phase.ts`, `handoff-route.ts` (`resolveHandoffPhaseDetailed`, reaches `gate-repairs.ts run-dir` and `skill-completion`), `checkpoint-gate`, `user-phase-gate`, `phase-sequence`, `posttool-core` (two sites), `validate-orchestrator-work`, `validate-handoff-schema`, `validate-parallel-execution`, `validate-phase-sequence`, `validate-producer-consumer-bindings`, `handoff-resolver`, `hook-state-checkpoint` (three sites), `userprompt-controls`, `business-write-gate`, `readResidueFreshness` (status check only). No consumer needs the new variant handled beyond the formatter arm.

## Read-first paths

- `.claude/hooks/infrastructure/phase-actor.ts` — `composeEffectivePhases`, `InvalidSelectionFailure`, `formatInvalidSelection`
- `.claude/workflow/scripts/advance-phase.ts` — `decide`, `checkManifestRule`, `checkGateRule`
- `.claude/workspaces/website/blueprints/{national-brand,ecommerce,local-business}-website.md` — `development-render-verify` declarations
- `.claude/hooks/tests/phase-advance-decisions.test.ts` — fixture seeding (`phaseHandoff`, `seedRecord`, `writeRepairs`, `wsBlueprintState`, `wsOrchestratorDir`, `writeRootWorkspaceSentinel`) and the local-business shipped-walk precedent at ~2083
- `.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` — live-tree `listAvailableBlueprints` sweep pattern
- `.claude/hooks/infrastructure/extension-registry.ts` — `coercePhase` drops `repairs_with`; extension phases cannot be dual
- `.claude/schemas/blueprint.schema.yaml` — phase field descriptions, version

## Needed interfaces

No new exported functions. `InvalidSelectionFailure` union extension (D2) and `formatInvalidSelection` message shape (D3) are the only contract deltas; every caller treats both opaquely.

## Units and waves

- U1 (wave 1): `.claude/hooks/infrastructure/phase-actor.ts` — compose scan, failure variant, formatter. Owns: phase-actor.ts.
- U2 (wave 1): `.claude/workspaces/website/blueprints/national-brand-website.md`, `ecommerce-website.md`, `.claude/schemas/blueprint.schema.yaml`. Disjoint from U1. T3's resolve half is red while the flags stay dual, so U2's green lands together with U1 in the leaf merge — U1's own verification (T1, T2) is green without U2.
- U3 (wave 2): `.claude/workflow/scripts/advance-phase.ts` — delete `needsGate && needsManifest` branch, reword the zero-units comment. Depends on U1 + U2: T2 asserts the compose-refusal message (needs U1) and T4 advances on the edited national-brand blueprint (needs U2); U3's own edit is dead-code removal verified by the whole `phase-advance-decisions.test.ts` file.

Serial order if run solo: U1 -> U2 -> U3.

## Files and criteria

| Criterion | Test | Command |
|---|---|---|
| 1 | T1 `phase-actor.test.ts` new case: composeEffectivePhases over a baseline holding `{ parallelizable: true, repairs_with }` returns `invalid-selection`; failure entry has `extensionId` = phase name, `reason` = `phase-conflict`; `formatInvalidSelection` output contains the phase name and both flag literals. T2 `phase-advance-decisions.test.ts`: `decide` on `test-adv-dual` refuses with message containing `d1`, `parallelizable`, `repairs_with`; dual declared phase unreachable, compose refusal fires before `from` matching. | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-actor.test.ts` ; `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` |
| 2 | T3 `blueprint-checkpoint-cadence.test.ts` new case: `listAvailableBlueprints()` sweep — every `parseAllSelectablePhases` resolves and no composed phase declares both flags; `parseBlueprintPhases` of `website/national-brand-website` and `website/ecommerce-website` holds `development-render-verify` with `repairs_with === 'dev-assemble-batch'` and `parallelizable === false`. | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/blueprint-checkpoint-cadence.test.ts` |
| 3 | T4 `phase-advance-decisions.test.ts`: copy `SOURCE_ROOT/.claude/workspaces/website` into TEMP_ROOT, `writeRootWorkspaceSentinel('website')`, `wsBlueprintState('national-brand-website', 'development-render-verify', idx)`; seed a completed `dev-assemble-batch` repair record and a later `test-verify` record with `reportDir`; `writeRepairs` `repairs.json` bound to the gate handoff id with `repairs: []`; `runDecide({ from: 'development-render-verify', gateHandoff: specRef(g.abs) })` is `advanced` to `seo-validation` with no `--manifest`. | `bun test --timeout=30000 --isolate ./.claude/hooks/tests/phase-advance-decisions.test.ts` |
| 4 | Existing tests, unchanged: `decide refuses manifest coverage naming the missing unit`, `decide refuses a parallelizable phase without --manifest` (parallelizable close guards); `decide refuses a gate close when the bound repairs list is non-empty`, `decide refuses --gate-handoff that is not the latest-opened record`, `decide refuses a gate close without a bound repairs.json`, `decide refuses a log-only gate when only the bare logs dir holds repairs.json`, `decide refuses a gate close when no admitted record exists` (gate-envelope guards). | Same command as criterion 1. |

Observations: all four criteria are proven by bun:test assertions on the real functions at their real boundaries — `composeEffectivePhases`/`parseEffectivePhases` (compose boundary), `decide` over seeded hook state and the live shipped blueprint files (close boundary), `listAvailableBlueprints` over the live blueprints tree (sweep boundary). Size: seconds each. Rerun trigger: any change to `phase-actor.ts`, `advance-phase.ts`, website blueprints, or `blueprint.schema.yaml`. No model or outside stage is involved, so no recording/replay applies.

## Criterion-condition checks

- C1 refuses a dual phase anywhere in the composed list, not only at the cursor: T1 places the dual phase before a plain phase and asserts refusal; the decide test (T2) asserts the message carries the phase name and both flag literals, which fails on the base branch's arg-missing message. A `parallel-with` cohort phase is untouched (`parallel_with` is a different field). Extension phases cannot carry the trap: `coercePhase` never reads `repairs_with`, so `normalizePhase` sees `undefined` for inserted phases — the composed-list scan still covers any future manifest field addition by construction. Composed with a selection failure present, compose reports the selection failures first and the conflict on the next resolution — acceptable since the walk already refuses.
- C2's "every shipped blueprint resolves": T3 enumerates `listAvailableBlueprints()` live, no copied list; `fixture-extension-proof` included only if it appears in the live list.
- C3's conditions: `opened_at` ordering — the gate record is seeded strictly latest (`enteredAt + 50`) so the repair-batch record never becomes `latest`; the repairs envelope binds `gate_handoff_id` exactly to the test-verify handoff id; `repairs: []` satisfies acceptance; phase-entered ordering holds (`enteredAt` from `wsBlueprintState`, records opened after). The base red is observed with the shipped unedited national-brand blueprint: `decide` hits `needsGate && needsManifest` and refuses `development-render-verify is also parallelizable: pass --manifest <path>`.
- C4: regression guards enumerated above already cover both refusals the criterion names; the bound-to-different-handoff case is the "not the latest-opened record" plus "no repairs.json bound to gate handoff" tests.

## Docs affected

`.claude/schemas/blueprint.schema.yaml` (mutual-exclusion sentence + version bump, in U2). No other agent or human doc changes: invoke-contract.md, orchestrator.md, parallel.md and state-and-modes.md already describe `parallelizable` and `repairs_with` as the two distinct close kinds and never assert a phase may declare both.

## Brief/design conflict notes

None found. The design's two open questions resolve as D2 (failure inside `failures`, discriminated by `reason`) and D5 (zero-units branch stays, comment reworded).

## Planned red output

- C1/T1 (`phase-actor.test.ts`, check `phase-actor-red`): `error: expected invalid selection, got {"status":"resolved",...}` — compose does not yet refuse the dual phase.
- C1/T2 (`phase-advance-decisions.test.ts`, check `phase-advance-red`): `Expected to contain: "repairs_with" / Received: "phase d1 is also parallelizable: pass --manifest <path>"` — decide reaches the dual branch instead of the compose refusal.
- C2/T3 (`blueprint-checkpoint-cadence.test.ts`, check `cadence-red`): `+ "website/ecommerce-website: development-render-verify declares parallelizable and repairs_with", "website/national-brand-website: development-render-verify declares parallelizable and repairs_with"` — every shipped blueprint resolved; the flag assertion is the only red.
- C3/T4 (`phase-advance-decisions.test.ts`, check `phase-advance-red`): `{"status":"refused","message":"phase development-render-verify is also parallelizable: pass --manifest <path>"}` — the exact base refusal the criterion predicts.
- C4: existing tests pass on the same red run (107 pass, 2 fail — the two expected new reds).

Check logs: `implementation/check-phase-actor-red-1793265676896-3106623.log`, `implementation/check-phase-advance-red-1793265687554-3107521.log`, `implementation/check-cadence-red-1793265693952-3107921.log`.
