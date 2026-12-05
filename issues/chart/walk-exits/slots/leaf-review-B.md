# Leaf review, slot B: walk-exits (2026-12-03)

Read: ISSUE.md and the three leaves' brief.md, design.md and readiness.yaml, against current source. Paths are relative to `.claude/`. `WSC` = `skills/write-satellite-content`. Disagreements only.

## deferral-unit-supersede

**D1 · The "later dispatch" comparison needs no key match.** The design leaves open whether the deferral key matches a `PhaseRecord` key. `DeferredProgression` carries its own `opened_at` (`hooks/infrastructure/hook-state-core.ts:404`). Entries written before that field "can never pass the checked completion and must drain" (`:401-403`).
- Change the second "Open for the plan" line to: "Later dispatch means `opened_at` greater than the deferral's own `opened_at` (`hook-state-core.ts:404`). No key match to a `PhaseRecord` is needed. A legacy entry without `opened_at` keeps blocking."
- Add to criterion 3: "and when the deferral has no recorded opening time".

**D2 · The reorder line misses the exported signature and its callers.** `pendingRefusals(state, from, { enteredAt })` is called with that exact shape in `hooks/tests/residue-disposition-branches.test.ts:143`, `:157-166`, `hooks/tests/retirement-signals.test.ts:156`, `:232` and `hooks/tests/unit-outcome-spine.test.ts:660`, `:666`, `:760`. A reorder at `workflow/scripts/advance-phase.ts:1159-1164` that passes records in changes all of them.
- Change the third "Open for the plan" line to: "`pendingRefusals` builds the records it needs itself and keeps its exported signature, because seven test call sites use it (list above). No reorder at `advance-phase.ts:1159-1164`."

**D3 · The sweep has three call sites, and the design names one.** `deleteBlueprintPhaseRecords` is called from `advance-phase.ts:1244`, `hooks/infrastructure/hook-state-checkpoint.ts:650` and `hooks/posttool/posttool-core.ts:504`. Only the first runs after `pendingRefusals`. At the other two the sweep deletes a deferral that nothing judged.
- Add under "Changed state and its consumers": "The sweep runs at all three callers of `deleteBlueprintPhaseRecords` (`advance-phase.ts:1244`, `hook-state-checkpoint.ts:650`, `posttool-core.ts:504`), as the `effort_failures` sweep does. Open for the plan: confirm the two hook callers cannot advance a phase that holds an unproven deferral. If they can, the sweep is limited to the `advance-phase.ts` caller."

## withdrawn-dilutor-drop

**W1 · A candidate list that mixes withdrawn and usable URLs has no exit in the design.** Verify emits no choice unit when any candidate is withdrawn (`WSC/scripts/verify-network.ts:1081`). The design drops only when no non-withdrawn candidate is left, and keeps the halt only for "a site with no idea yet". An idea with one withdrawn and one usable candidate then gets no unit, no drop and no halt. Today the predeploy rerun drains withdrawn candidates from pending ideas (`workspaces/seo/satellite-network/lib/update-cycle.ts:71-76`), and that remedy completes.
- Change the `verify-network.ts` owned-surface line to end: "The `WITHDRAWN_DILUTOR_LINK` halt and remedy are kept for a withdrawn link whose site has no idea yet, for a pending idea whose candidate list holds both withdrawn and non-withdrawn URLs (the predeploy rerun drains it), and for read-only peers."
- Add criterion 8: "A pending idea whose candidates include a withdrawn URL and a usable one still halts `WITHDRAWN_DILUTOR_LINK`, and one predeploy rerun leaves it with only usable candidates and a choice unit."

**W2 · `repeatsRejectedCandidates` has two more users the design does not name.** It is called by `WSC/scripts/rebalance-dilutors.ts:243` and inside `WSC/scripts/dilutor-opener.ts:926`, as well as `predeploy-dilutor-swap.ts:333`. `WSC/test/rebalance-dilutors.test.ts` asserts `REBALANCE_SAME_CANDIDATES` six times. A change inside the shared function changes rebalance.
- Change the `dilutor-opener.ts` owned-surface line to: "`repeatsRejectedCandidates` returns false when `replace_url` is in the ledger's withdrawn set. Its callers are `predeploy-dilutor-swap.ts:333`, `rebalance-dilutors.ts:243` and `dilutor-opener.ts:926`. Rebalance behavior for URLs that are not withdrawn is unchanged, and `rebalance-dilutors.test.ts` stays true."

**W3 · Criterion 1 does not say which exhaustion it covers.** The halt at `predeploy-dilutor-swap.ts:245` fires for every `exhausted` entry. Its message reports four stages: `eligible_on_citing_pages`, `after_linked`, `after_cap`, `after_reserved`, plus `blocked_by` another idea (`:246-260`). "No non-withdrawn candidate" matches only the first. A second halt with the same code sits at `:344` for drained pending ideas.
- Change criterion 1 to: "For a withdrawn URL whose candidate selection ends empty at any stage (eligibility, already linked, cap, reserved, or blocked by another idea), and for a pending idea drained to no candidates, predeploy records the withdrawal, opens or keeps a refresh idea with an empty candidate list, and exits without `PREDEPLOY_NO_CANDIDATES`."
- If A wants cap and reserved exhaustion to keep halting, say so in the criterion instead. As drafted the implementer must guess.

**W4 · Deployed sites are missing from the criteria, and a pinned test covers them.** `applyDilutorResolutions` is "the pre-deploy equivalent of finalize's dilutor pass" (`verify-network.ts:1200`). `WSC/test/verify-network.test.ts:7175` pins that on a deployed site "its own pending idea gives no exemption". Criterion 2 says "in one content-verify run" for every affected site.
- Change criterion 2 to begin: "On a never-deployed site, in one content-verify run, …".
- Add criterion 9: "On a deployed site with an open cycle, finalize records the same drop for the idea, and content-verify raises no `WITHDRAWN_DILUTOR_LINK` halt for that page once the drop is recorded."
- Add to "Open for the plan": "which pass writes the drop for a deployed site, and what `verify-network.test.ts:7175` expects after it."

**W5 · One pinned test is likely false and is not named.** `WSC/test/verify-network.test.ts:7013` expects `idea-g1` to be `rejected / NO_REPLACEMENT_CHOSEN` after a null choice. If that fixture's `replace_url` is in `withdrawn_dilutors`, the drop turns it false. I did not trace the fixture.
- Add to the false-expectation list in "Interpretation": "`verify-network.test.ts:7013` if its `replace_url` is withdrawn in that fixture."

## provider-path-resolve

**P1 · Criterion 3 cannot be proven as drafted without choosing the root.** `repoRoot()` uses `CLAUDE_PROJECT_DIR` when set and throws when it names a different git checkout than the working directory (`skills/_shared/libraries/repo-paths/index.ts:75-83`). A child-process test with a temp fixture and repo-relative arguments resolves against the real repo, not the fixture.
- Change the "Interpretation" sentence to: "Criterion 3's repo-relative runs use a fixture network placed under the repo's `.temp/` or a spec root set through the existing test spec-root variable. All other criteria use absolute temp paths."

**P2 · A caller outside the skill spawns these scripts with another working directory.** `workflow/scripts/run-satellite-live-replay.ts:1431-1447` and `:2428-2431` run `build-providers.ts` and `build-pools.ts` with `consumer.root` as cwd. The paths it passes are absolute (`:355`), so they pass through. The design's consumer list does not name it.
- Add under "Changed state and its consumers": "`workflow/scripts/run-satellite-live-replay.ts:1431-1447`, `:2428-2431` spawns both scripts with absolute paths from another working directory. Absolute paths pass through `resolveRepoPathField` unchanged, so it is unaffected. The leaf's test for criterion 3 covers an absolute path outside the repo."
