# Territory map, slot E: state-field-bugs

Head: `84fd038548`. All five seeds reproduce at head; none already fixed.

## Seeds: reproduction, mechanism, class fix, later risk

#631. Scratch fixture at head (deleted after run): `assignSiteAnchors` (`.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`) with 15 placements (1 affected rank; peers rank 3/footer 3/home 8), distribution .6316/.2632/.1052/0, `usedSoFar {8,4,2,0}` prints the seed halt verbatim. Mechanism: `deficit()` subtracts `usedSoFar` (in `runPlan`, `usedByPeers` from each peer's `drawnAnchors`; `peerState` halts unless every peer has a recorded plan), then `poolLeft`/`brandedLeft`/`partialLeft` subtract `peerCapacity` again as if peers still had to draw. Peers reaching this function have always already drawn, so the second charge is always wrong. Fix: delete it; tokens are deficit counts; halts use affected capacity only. Fresh plans unchanged (peer capacity 0). Risk: peer overspend leaves fewer tokens than affected sites, so the home fallback cycle still runs, and a rank site with zero branded deficit still halts (F1). The test `anchor fallback beyond the deficit...` in `network-plan.test.ts` pins the double charge in its own comment; rewrite it to assert resulting counts (signpost 4a).

#634. By inspection. `finalize-network.ts` (write-satellite-content/scripts) reassembles unstamped evidence via `assembleMain`, rewriting page and evidence files, records no outcome, then runs `batchLaneMain(['sync', ...])` and returns 0 if sync exits 0 whatever the statuses. In `unit-outcomes.ts`, `revisionsMatch` rehashes `artifact_revision`, `unitStatus` needs `current === true`, and sync writes that into the manifest. Finalize's rewrite stales its own hashes; its sync flips the units pending. Same class as closed #516. Fix: the rewriter refreshes the record. One `unit-outcomes.ts` export rehashes `artifact_revision` for named units (precedent: `transferInventory`), called by finalize only for units it assembled this run and only when `input_revision` still matches. Finalize also returns nonzero naming units if sync leaves any pending. Risk: refresh could launder hand edits if misused; the scope and input-revision guard contain it.

#649. By inspection; the three contracts still conflict verbatim. `batch-lane.ts` `validatePartition` fails `output_path collision` on shared unit `path`. `compute-batch-assignments.md` Step 4.5 makes one unit per page with `path` as the page file; Step 2.2 inlines each route's `schema_facts` into its row (enforced as `SCHEMA_FACTS_MISSING` by batch-lane create/fit). `page-assembly.md` requires one root rest route file per family emitting every member, one binding per entry. So members cannot name the route file, and one family unit inlining 150 routes of facts hits `unit-over-limit` at Step 4.6. Mechanism: the unit assumes one page file per unit; for a family the file is one per family and per-member data was produced by an earlier phase. Options at F3.

#652. By inspection. `skill-completion.ts` calls `evaluateAttempt` for any handoff skill with a string `inputs.manifest_path`. `evaluateAttempt` accepts any file as manifest (missing becomes `{}`), then `withOutcomeLock` opens `<dir>/unit-outcomes.json.lock` and `recordOutcomes` writes the store even with zero units. `spider-findings-ingest.md` uses the same key for the crawl manifest. `verification-gates.ts` reads the key the same way but writes nothing. `parallel.md` already warns authors off the key, proving it acts as a hidden trigger. Fix at the reader: in `evaluateAttempt`, no `units` array means not a batch manifest; return before the lock, writing nothing. Every batch-lane manifest carries `units[]`. Risk: a future batch shape without `units[]` would silently stop recording; the batch-lane contract owns that shape, and L4's proof includes a real batch handoff still recording. Also update the obsolete `parallel.md` line.

#673. Scratch run at head: `resolveRepoPath` on an existing absolute in-repo path returns `<repo>/home/ivan/...`, and `parseHandoffFile` on an existing absolute JSON returns null. In `resolveRepoPath` (`.claude/hooks/infrastructure/handoff.ts`) the `/`-prefix repo-join branch runs before the `path.isAbsolute` boundary branch, making the latter dead on POSIX; null results silently drop records from scans in `hook-state-tracking.ts`, `log-facts.ts`, `walk-receipt.ts`. Fix: reorder so an absolute path that exists inside the repo root resolves to itself (precedent: `resolveDeclaredArtifact` in `repo-paths/index.ts`); all else unchanged, so `/.spec/...` and `/seo/...` forms keep working. Per signpost 3a add no "notices absolute path" check. Risk: a convention path whose first segment also exists at filesystem root now reads absolute; no convention path starts that way, and the boundary check bounds it.

## Material forks

F1 (#631) Peers overspent branded: halt, or give rank branded past the mix? O1 keep hard halts: overspend halts with counts, recovery is an operator decision. O2 placement always wins: mix drifts silently each cycle. Pick O1.

F2 (#634) O1 refresh in finalize (above). O2 delete recovery assembly, fail `EVIDENCE_UNCOMMITTED` even with a draft, recover by repair round: keeps "only batch attempts create outcomes" pure but costs a round for drafts already on disk, and no repair route from content-finalize back to writing is verified (Q1). O3 stamp check at batch close: puts a skill-specific rule in the generic evaluator. Pick O1; the nonzero-on-pending exit covers other paths to a part-pending manifest.

F3 (#649) O1 one unit per family owning the route file, emitting one binding per entry (binding `unit_id` is already the member's writer unit id in `page-assembly.md` step 8); `validatePartition` untouched; family units batched alone. O2 member units plus shared-path allowance within one `group` in `validatePartition`: parallel batches race one route file, one route edit stales 150 outcomes, and a rule every batch-lane skill relies on weakens. O3 member units owning data files plus a route unit: member assembly units would have no work. Pick O1. Sub-fork: family schema facts by reference (prep writes injector output to a file in the unit-specs lane, row carries its path, `SCHEMA_FACTS_MISSING` accepts the reference); inline stays valid so in-flight consumer phases do not break. Cost: two facts forms until inline retires.

F4 (#652) O1 shape-gate in `evaluateAttempt`: kills the class for every non-batch `manifest_path`. O2 rename the spider input: instance fixed, class intact. O3 rename the batch key everywhere: breaks in-flight consumer handoffs. Pick O1.

F5 (#673) Reorder branches, or delegate to `resolveRepoPathField`? Delegation drops the inside-repo boundary check and resolves `/seo/...` as filesystem-absolute when `seo/` does not yet exist in the repo, breaking paths to not-yet-written files. Pick the reorder; keep the not-yet-existing absolute path falling through to repo-join for the same reason.

## Practitioner questions and pitfalls

Q1 (#634) Does a repair route from content-finalize back to writing batches exist? It shapes finalize's recovery text when refresh cannot apply.

Q2 (#634) Does recovery assembly discard anchor judgments a writer hand-added to evidence (the seed's r1-b4 case)? If `assembleMain` regenerates evidence from brief plus body, those edits are already lost today and refresh would record regenerated bytes as complete. Confirm before relying on refresh.

Q3 (#631) Confirm no live peer plan's `anchor_summary` totals other than one site link (`peerState` assumes exactly one for 0.2.0 plans).

Q4 (#649) What derives render-verify and repair units for family pages: manifest units or `.page-bindings.json`? `page-assembly-finalize.md` gathers bindings from batch results and halts on pending units; verify nothing enumerates manifest units expecting one row per emitted route.

Q5 (#652) Stray empty stores already in consumer crawl folders: inert unless a batch manifest later lands in that dir (`verification-gates.ts` reads stores by manifest dir). State in the leaf that consumers are left untouched (read-only limit).

Pitfalls: L2 and L4 both edit `unit-outcomes.ts`; sequence those merges despite no logical dependency. Fit measures handoff bytes, so a family unit looks small while its worker load is the whole family; batch it alone. All proofs are framework fixtures, never live reruns.

## External operations and pre-existing parts

None outside the repo: no paid calls, client writes, or live reruns. Done-criteria rest on existing test files (`network-plan.test.ts`, `finalize-network.test.ts` covering `EVIDENCE_UNCOMMITTED`, batch-lane/unit-outcomes and hook tests): run each at head before changing it. Also `family-membership.ts check` and `inject-schema-facts.ts` output shapes, observed via their existing tests.

## Overlaps

`akrogon status` shows only satellite-proxies and planning-proxies open; none of their brief/design/plan files name any file here. `framework-model-judgment` is closed and its forks name neither batch-lane nor `manifest_path`. `framework-proxy-gates` names none of these files; it assigns part of #647 to built-output-gates, which shares the `dev-build-astro` directory with #649 but different files. Shared files inside this chart: `unit-outcomes.ts` (L2, L4), `batch-lane.ts` (L3).

## Proposed leaf split

L1 anchor-deficit-tokens (#631). Affected sites get the remaining deficit when peers spent their share; fresh plans unchanged. Proof: seed numbers assign branded to the one rank site; a truly unplaceable mix still halts. Files: `network-plan.ts`, its test.

L2 finalize-records-its-rewrites (#634). Reassembled units stay complete after sync; finalize exits nonzero on any unit pending after sync. Proof: unstamped-with-draft ends complete; unstamped-without-draft still `EVIDENCE_UNCOMMITTED`; pending-after-sync fixture returns nonzero. Files: `finalize-network.ts`, `unit-outcomes.ts`, finalize test.

L3 family-route-batching (#649). Prep on a family-heavy project writes manifest and assignments, fit exits 0, one route-owning unit per family, facts by reference. Proof: synthetic family-plus-custom fixture passes fit; two custom units sharing `path` still refuse. Files: `compute-batch-assignments.md`, `page-assembly.md`, `batch-lane.ts` facts check only.

L4 batch-manifest-shape-gate (#652). Non-batch `manifest_path` creates no store or lock; batch handoffs record as today. Proof: crawl-manifest handoff leaves its folder untouched; batch handoff writes the store. Files: `unit-outcomes.ts`, `parallel.md` line, tests.

L5 absolute-handoff-path-resolution (#673). Absolute in-repo `handoff_path` parses; convention paths unchanged. Proof: absolute existing in-repo path parses; absolute outside repo returns null; `/.spec/...` and `/seo/...` resolve as before. Files: `.claude/hooks/infrastructure/handoff.ts`, hook tests.

Blocked-by: none. Five independent mechanisms (signpost 7a); only the L2/L4 merge sequencing above applies.
