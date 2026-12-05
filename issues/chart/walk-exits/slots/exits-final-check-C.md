# Final-shape check, slot C: exits (round 1)

Five concrete failures found in current source against `Taken`:

1. **Q1 — `deferred_progressions` survives both phase advance and later blueprint entry (`hook-state-checkpoint.ts:1088-1159, 1348-1366`).**
   - `Findings` and `Taken` rely on blueprint entry (`hook-state-checkpoint.ts:1360-1363`) to prune superseded deferrals. That sweep deletes `deferred[dispatchId]` only for `deletedDispatchIds` collected from surviving `state.skill_dispatches` (`:1348-1354`).
   - When a non-final phase advances (e.g. `content-writing -> content-finalize`), `advance-phase.ts:1244` runs `deleteBlueprintPhaseRecords` (`hook-state-checkpoint.ts:1088-1159`), which deletes the phase's `skill_dispatches` (`:1098-1103`) **without deleting `state.deferred_progressions`**. By the time the next walk enters the blueprint, that dispatch is already gone from `skill_dispatches`, so `:1360-1363` never removes its deferral. The orphaned entry survives into the next walk and blocks `advance-phase.ts:981-991` on the next `content-writing` close; before walk end, `effort-evidence-reconcile.ts:375,224,271-274` also still targets it with `liveDispatch === null`.
   - **Fix inside Q1:** Sweep `state.deferred_progressions` in `deleteBlueprintPhaseRecords` (`hook-state-checkpoint.ts:1088-1159`, matching `effort_failures` at `:1137-1142` and `rewindChecked` at `:1676-1683`).

2. **Q2 — `network-plan.ts:246` and `link-allocator.ts:389-417` skip `{ status: 'applied', slugs, dilutor_url: null }`, breaking update replans with `PLAN_DRIFT`.**
   - `arch-plan-satellite-network/scripts/network-plan.ts:246` (`collectSwaps`) filters `entry.outcome.dilutor_url !== null`, and `arch-plan-satellite-network/scripts/link-allocator.ts:392,414` (`applyDilutorSwaps`) accepts only `dilutor_url: string` and only replaces `target.url = swap.dilutor_url`.
   - After Q2 drops the URL from `dilutors.json` and records `{ status: 'applied', slugs, dilutor_url: null }`, any subsequent `network-plan.ts` update replan (`:403,1651`) recomputes `dilutors.json` with the withdrawn URL still present and halts `PLAN_DRIFT`.
   - **Fix inside Q2:** Allow `dilutor_url: string | null` on `DilutorSwap` (`link-allocator.ts:392`), drop matching `replace_url` rows (retaining `{ slug, dilutors: [] }`) in `applyDilutorSwaps` (`:398-417`), and drop `&& entry.outcome.dilutor_url !== null` at `network-plan.ts:246`.

3. **Q2 — `prepare-briefs.ts:516-594` emits a `dilutor_choice` unit over `candidate_urls: []`.**
   - When `predeploy-dilutor-swap.ts` opens a `dilutor_refresh` idea with `candidate_urls: []` (including on a deployed site entering an update cycle), `prepare-briefs.ts:516-594` does not check `idea.candidate_urls.length` and emits a `dilutor_choice` brief and batch unit (`:567-593`) asking a worker to pick from an empty candidate list.
   - **Fix inside Q2:** Skip emitting a `dilutor_choice` unit in `prepare-briefs.ts:518-520` when `idea.replace_url` is in `withdrawn_dilutors` and `idea.candidate_urls` has no non-withdrawn URL (leaving `resolveCycleSite` / `applyDilutorResolutions` to drop it directly).

4. **Q2 — 10 unnamed `PREDEPLOY_NO_CANDIDATES` tests in `predeploy-dilutor-swap.test.ts` contradict the new empty-candidate idea behavior (plus `:284` and `:342-347` in `predeploy-dilutor-swap.ts`).**
   - `predeploy-dilutor-swap.test.ts` asserts `PREDEPLOY_NO_CANDIDATES` at lines `846, 857, 942, 1261, 1952, 1999, 2025, 2059, 2066, 2126`, covering both initial exhaustion (`predeploy-dilutor-swap.ts:245`) and `unreplanned` drain exhaustion (`:344`). None of these are named as turned false in `exits.md` or `exits-merged.md`.
   - Also, `predeploy-dilutor-swap.ts:284` (`byIndex.get(index)!`) assumes every `ideas` entry was assigned candidates by `selectSwapCandidates`, and `:342-347` still halts `PREDEPLOY_NO_CANDIDATES` on `unreplanned` drained pendings unless aligned with the same empty-candidate idea path.

5. **Q3 — Throwing the repo-escape refusal inside `parseArgs` exits `2`, contradicting `Taken`'s exit `1`.**
   - `build-providers.ts:698-704` and `build-pools.ts:1530-1536` (and sibling `dilutor-fit.ts:234`, `topic-facts.ts:620`) catch any error thrown from `parseArgs` and return **exit `2`** without a `HALT: <CODE>:` line, while exit `1` comes from `HaltError` in the body `try` block (`build-pools.ts:1638-1641`, `build-providers.ts:705+`).
   - **Fix inside Q3:** Throw `HaltError` for repo-escaping paths after `parseArgs` (or let `HaltError` bypass the exit-2 catch block) so the scripts actually exit `1` with `HALT: <CODE>:` as `Taken` and `SKILL.md:128` require.
