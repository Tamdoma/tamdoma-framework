# Map D: state-field-bugs

Head: 84fd038548. All five seeds reproduce at head. None is already fixed.

## 1-2. Seeds: reproduction, mechanism, fix

### S631 anchor double charge

- Reproduces. Scratch run of `assignSiteAnchors` (network-plan.ts) with the seed's numbers (15 sites, peers rank 3, footer 3, home 8, `usedSoFar` 8/4/2, affected `site-8` rank): `bun r631.ts` printed `HALT: ANCHOR_MIX_UNPLACEABLE: {"needed":{"branded":1},"available":{"rank":1,"footer":0,"home":0},"reason":"rank sites need branded"}`.
- Mechanism: `deficit()` subtracts `usedSoFar`. `poolLeft`, `partialLeft` and `brandedLeft` then subtract `peerCapacity` again. `peerState` always loads a recorded `anchor_summary` (`PLAN_PEER_INPUT_MISSING` otherwise), so a peer never has an undrawn anchor. The capacity charge is wrong on every run that has peers, not only this case.
- Fix: delete `peerCapacity` and the three subtractions. Tokens become the plain deficits. Keep the one use in the `partial_match needs a home site` halt as a count of peer homes, or drop that clause too.
- Breaks: test `anchor fallback beyond the deficit cycles placeable types, never exact_match` (network-plan.test.ts) pins the double charge. Its expected result is branded 6, partial 1, naked 1 against a desired 5/2/1. It must be rewritten, not kept. The comment block above the function and `anchor-allocation.md` describe the charge and need the same edit. Live networks replan with different anchors for affected sites than the old code would give. That is the intended change, but `PLAN_DRIFT` checks on recorded plans should be run on a fixture.

### S634 finalize makes its own units pending

- Reproduces by reading. finalize-network.ts `main`: the unstamped-evidence block calls `assembleMain`, which rewrites page and evidence. No outcome is recorded. `batchLaneMain(['sync', ...])` then calls `unitStatus` (unit-outcomes.ts), which returns `pending` when `revisionsMatch` fails. `main` checks only `sync.code`, so it returns 0.
- Mechanism: two writers for artifacts that one outcome record covers. The batch lane records hashes, then finalize rewrites the files. Upstream cause: `domainCheck` (unit-outcomes.ts) passes an `ordinary` unit on file presence, so an unstamped page closes as complete.
- Fix: remove the second writer. Delete the recovery assembly block (added by 479ff0b54c). Unstamped evidence in the keep-set fails `EVIDENCE_UNCOMMITTED` naming the unit and the repair-batch recovery. Finalize then never changes a recorded artifact, so sync cannot flip a unit it touched.
- Breaks: a network where a writer skipped assembly now stops at finalize instead of healing. See F2.

### S649 family pages cannot be batched

- Reproduces by reading. compute-batch-assignments.md Step 4.5: one unit per page, `path` is "the unit's assembled page file". page-assembly.md Page File Strategy Gate: family members share `src/pages/[...<param>].astro`. `validatePartition` (batch-lane.ts) fails `output_path collision` on a shared path. Step 2.2 inlines `schema_facts` per unit row.
- Mechanism: `path` means "file this unit owns" to the lane and "file this page renders through" to page assembly.
- Fix: one unit per template family. `path` is the route file, `members` lists member unit ids, and schema facts go in a per-family file the unit references. The compositions lane already uses `members:` (design-create-compositions/subroutines/prep/page-planner.md), and `sync` in batch-lane.ts already skips nested member ids.
- Breaks: anything that expects one page-assembly unit per page: bindings in page-assembly-finalize, render-coverage, repair routing by `unit_id`, `schema_unit_ids` and `SCHEMA_FACTS_MISSING:<unit_id>`. This is a design-sized leaf, not a point fix.

### S652 `manifest_path` read as a batch manifest

- Reproduces by reading. skill-completion.ts runs `evaluateAttempt` for any handoff skill with a string `inputs.manifest_path`. `withOutcomeLock` opens `<dir>/unit-outcomes.json.lock` and the store is written even with zero units. spider-findings-ingest.md still declares `manifest_path` as the crawl manifest. At least 10 other skills name a `manifest_path` input.
- Mechanism: a path key is used as the "this is a unit dispatch" signal.
- Fix: the signal is `work.items`, which `evaluateUnits` already reads as the dispatched unit set. One exported predicate in unit-outcomes.ts, used by skill-completion.ts and both reads in verification-gates.ts (`unitArtifactPaths`, the `ctx.manifest` block). Then delete the warning sentence in parallel.md ("Add no `manifest_path`...").
- Breaks: a batch handoff with no `work.items` stops recording outcomes. See P3.

### S673 absolute handoff path drops silently

- Reproduces. Scratch run: `resolveRepoPath('<repo>/package.json')` returned `<repo>/home/ivan/.../package.json`, `parseHandoffFile` returned `null`, and `/package.json` parsed.
- Mechanism: in `resolveRepoPath` (handoff.ts) the `startsWith('/')` branch runs before `path.isAbsolute`, so on POSIX the absolute branch is dead code.
- Fix: before the join, return the path unchanged when it already sits under `repoRoot()`. The existing realpath boundary check then applies to it.
- Breaks: a repo-relative path that begins with the repo root's own absolute path would change meaning. That needs a nested `home/...` tree inside the repo, which does not exist.

## 3. Forks

- F1 (S631) Peer capacity. O1: delete it. O2: keep it only when peers have no recorded anchors. O2 guards a state `peerState` already makes impossible. Pick O1.
- F2 (S634) Where an unstamped unit is caught. O1: finalize fails named, nothing else. O2: O1 plus `domainCheck` requires the `generation` stamp for write-satellite-batch page units, so the unit never closes complete. O3: finalize re-records the outcome after assembling. O3 makes finalize a second recorder without a handoff or attempt. O1 alone lets the phase close and stops one phase late. Pick O2. The check has an owner (assemble-page.ts), evidence (the stamp), a meaningful failure (unit stays unresolved) and a recovery (rerun assembly in a repair batch), which meets 3a.
- F3 (S634) Should finalize also fail when sync leaves any unit pending? With F2-O2 finalize no longer writes unit files, so it cannot cause this. Pick no. It would duplicate the phase-advance manifest check.
- F4 (S649) O1: family unit with `members`. O2: per-member units with no `path` (the lane skips empty paths), which gives 150 writers on one route file. O3: per-member page files, which breaks the dynamic-route rule. O4: allow shared paths in `validatePartition`, which removes the collision protection for everyone. Pick O1.
- F5 (S652) O1: `work.items` predicate. O2: rename the spider input. O2 fixes one skill and leaves the other `manifest_path` inputs armed. Pick O1 and no rename.
- F6 (S673) O1: accept in-repo absolute paths. O2: `parseHandoffFile` throws on unresolvable paths. O2 changes about 17 callers that treat null as "no handoff". Pick O1.

## 4. Practitioner questions and pitfalls

- P1 (S631) Does `planSitePlacements` move a peer between placements on an update run? After F1-O1 it no longer matters for anchors. Confirm with one test where a peer's recorded anchor does not fit its current placement.
- P2 (S634) The r1-b4 writer edited evidence after assembly. Does a hand edit keep the stamp? If yes, F2-O2 needs `generation.body_sha256` compared to the body file, not only stamp presence. `loadSite` in finalize already compares it for cycle ideas.
- P3 (S652) Confirm every batch-lane `create` handoff carries `work.items`, including repair and review-only rounds, before switching the predicate. A killed run must still record its units unresolved.
- P4 (S652) Stores already written into client crawl folders stay there. Cleanup is a client write and is out of scope.
- P5 (S649) Family size: can one unit assemble a 150-member route within the `fit` limit once facts move to a file? Members' data files come from extraction, so the unit writes one route file. Prove with a `fit` run on a synthetic 150-member manifest.
- P6 (S649) A repair for one family member must route to the family unit. Check `batch-lane.ts` repair coalescing handles a member id.
- P7 (S673) The lesson says production never writes absolute paths. The fix value is that a wrong seed resolves instead of vanishing. Keep the leaf small.

## 5. External operations and key parts

- E1 `bun test .claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` runs the anchor tests. Free.
- E2 `batch-lane.ts fit` and `create` on a synthetic manifest prove S649 and P3. Free.
- E3 A fixture network with one unstamped evidence file proves S634 before and after. Free, exists in write-satellite-content tests.
- No outside system, paid call or client write is needed.

## 6. Overlaps

- issues/open/satellite-proxies/satellite-research-counts (check.fix) edits `network-plan.test.ts`. S631 edits the same file. Expect a rebase, no logic conflict.
- issues/open/satellite-proxies/satellite-spread-copy (implement) edits write-satellite-content `subroutines/units/network-plan.md`, not the scripts. No conflict found.
- issues/chart/framework-model-judgment leaf judgment-unit-close edits a parallel.md passage. S652 deletes one sentence in parallel.md. Check the passages differ at plan time.
- issues/chart/framework-proxy-gates: no file overlap found in CHART.md.

## 7. Leaf split

- L1 anchor-peer-charge: an update cycle on a network whose peers spent their share plans the remaining anchors. Proves #631. Blocked by: none.
- L2 finalize-single-writer: an unstamped page unit cannot close complete, and finalize never rewrites a recorded artifact. Proves #634. Blocked by: none.
- L3 unit-dispatch-signal: outcome bookkeeping runs only for handoffs that dispatch units. Proves #652. Blocked by: none.
- L4 handoff-absolute-path: an in-repo absolute handoff path resolves to its file. Proves #673. Blocked by: none.
- L5 family-route-unit: page-assembly prep batches a template family as one unit on its route file. Proves #649. Blocked by: none. Largest leaf. It needs a design pass, and it should not ride with L1 to L4.

L2 and L3 both edit unit-outcomes.ts in different functions (`domainCheck`, a new predicate). That is a merge order matter, not a dependency.
