# Fork notes, slot C: rerun-state

Evidence tier for all code claims: better-than-training, inspected in this repo (design-prep.ts, render-sites.ts, design-prep.test.ts, verify-network.ts) on 2026-10-29 at HEAD 654f303d, during the opening map and this pass.

## Q1 display-copy identity

### Pick
One shared `emitDisplayCopyHandoff(siteId)` used by both emit branches, with a `displayCopyId(siteId)` that counts from 1 past every DONE log using the existing `logIsDone`, and replaces an existing handoff only when the log at its recorded `outputs.log_path` is DONE. Reason: it reuses the exact rule `planGeneration` already runs for plan handoffs in the same file, needs no new state (no generation field in a spec to keep in sync), and satisfies both halves of the question in one place: a DONE successor gets a fresh id, an outstanding handoff file is kept byte-identical so its id cannot move. Cost: one extra log-frontmatter read per needed site per prep run, negligible. The reporter's consumer fix had this shape and passed 60/60 there.

### Rejected options
- Derive the id from package cycle/revision like `siteHandoff`: rejected because copy removal does not move the package revision, so two display-copy dispatches inside one revision would collide again; display copy has no revision of its own to borrow.
- Delete the handoff file once its log is DONE: rejected because deletion at prep time is the same work as replacing, and it destroys the on-disk record of what was dispatched between runs.
- Fresh suffix per prep run (counter, timestamp): rejected because an outstanding, not-yet-dispatched handoff would change id on every rerun, breaking the keep-its-id requirement and inviting duplicate dispatches of the same copy work.

### Evidence
- `design-prep.ts:displayCopyHandoff` is the only handoff in the file with a hardcoded `-1`; a grep for `'-1'` id suffixes across design-satellite-homepage scripts and photo-gate.ts finds only this line (2026-10-29).
- `planGeneration` plus `logIsDone` already implement count-past-DONE in this file; the 2026-10-18 outcome-store lesson in learnings/LESSONS.md states the same rule (suffix the attempt id past a surviving DONE log).
- `record-design-step.ts` matches effort evidence by handoff path, and the manifest lists design units only, so no other surface needs the generation.

### Pitfalls
- Fixing only one emit branch repeats the defect at the other; removed by the single shared emit function and a test per branch.
- Handoff file deleted by hand while DONE logs remain: counting from generation 1 by log state, not from the existing file, still lands past every DONE log; removed by deriving the id from logs first, not from the previous file.
- A PARTIAL log counts as DONE under `logIsDone` (result partial / status partial), so a partly-written copy dispatch is re-dispatched whole; acceptable because if home-display.json exists at all, prep emits no display-copy handoff for that site.

### Question the fork does not ask
Which other satellite-lane prep scripts emit handoffs whose ids do not count past DONE logs? This is the second recurrence of the 433 class; a one-time grep sweep over handoff-emitting scripts costs minutes and could close the class, while fixing design-prep alone leaves any sibling to be reported a third time.

## Q2 renderer-upgrade lifecycle

### Pick
Prep owns the file and recomputes it from readable state every full run: site_ids = (existing file's site_ids ∪ this run's designed sites), intersected with config site ids whose build record pins a renderer below the target; `to_version` stays as it works today, written as the current RENDERER_VERSION each full run. Reason: the pending intent is already recorded in the file itself, so reading it back is the only source that survives a zero-unit rerun; the build-record filter gives the drop-out rule the question requires, since a site built at the target has that version in its record and falls out on the next prep with no other writer needing to stamp or clear anything. Cost: prep must parse its own prior output (absent file = empty set; malformed file should halt loudly, not silently reset an intent), and a pending site retargets upward if the floor moves before it is built.

### Rejected options
- Leave the file untouched when no units were admitted (extend the plan-only behavior): rejected because it fixes only the reported run shape. A later partial run that admits a different site still rewrites the file from that run's units and drops earlier sites still awaiting a build, and no site ever drops out after being built.
- Derive site_ids purely from package and build-record state (any packaged site pinned below the floor): rejected because it widens selection to sites never redesigned, changing their next build's renderer and breaking the narrow-pin rule the code states (built sites re-render reproducibly on their recorded version).
- network-build stamps or clears the file once consumed: rejected because the file is an explicit `--upgrade` input passed in by the operator, and photo-gate consumes it before the build; a consumer mutating its own input splits ownership across two skills when the build record already records consumption.

### Evidence
- `design-prep.ts` is the only production writer of renderer-upgrade.json (grep across .claude/skills, 2026-10-29); hand-written files (the #431 workaround) are operator input the union preserves rather than deletes.
- `render-sites.ts:resolveRendererVersion` returns the build record's version for any site not upgrade-listed, so the build record is the authoritative "built at target" signal, and the first build under the intent writes the target into it.
- `verify-network.ts` also reads `00-network/renderer-upgrade.json` to decide the nav_routes expectation, so a clobbered file flips content-verify's rule as well as the build version; keeping the intent steady protects both readers.
- Plan-only runs already leave the file untouched and a test pins that; the unconditional write happens only on full runs.

### Pitfalls
- Retargeting: a site pending across a floor rise gets the newer renderer, which it was not design-checked against. Reduced, not removed, by the fact that the same run's chrome migration already resolves against the current floor; fully removed only by storing a per-site target, which is more state than this fix should add.
- A site removed from the network config would be carried forever; removed by intersecting with the current run's config site ids.
- A hand-edited file naming a never-built site: the build-record filter drops it. That is correct, not a loss, because a never-built site resolves RENDERER_VERSION without the file.
- Malformed existing file silently treated as empty would recreate 499 for hand-written files; removed by halting on a parse failure naming the path.

### Question the fork does not ask
Is renderer-upgrade.json ever an operator-authored pin to a specific non-floor version (for example holding a redesigned site at 1.13.0 after the floor moves to 1.13.2)? If yes, prep rewriting `to_version` to the current floor each run is already destroying that today, and the lifecycle needs a per-site target rather than my single-target pick. Code shows prep as the only writer, so I judge the answer is no, but only the operator can confirm the hand-writing practice from #431.

## Q3 split

### Pick
One leaf. Reason: both fixes land in design-prep.ts and its one test file, both are the same defect pattern (prep must read back state a previous run left: DONE logs, its own upgrade file), and one leaf gets one review of one coherent rule, "a prep rerun never loses or blocks pending work." Cost: if the Q2 lifecycle pick draws a repair round in review, the Q1 fix, which is a hard dispatch blocker, lands one round later than it could alone.

### Rejected options
- Two leaves, one per seed: rejected because the second leaf rebases the same file and test regions the first touched, doubling review and merge cost for a few dozen lines, and neither half carries design risk once this fork is settled. The only real benefit, independent landing, matters if one half stalls; nothing in either fix is likely to stall.

### Evidence
- Both defects sit in design-prep.ts (displayCopyHandoff and the renderer-upgrade selection calling writeJson in the same run), and both reporters' reproductions are deterministic from that one file, which both slots verified at HEAD 654f303d.

### Pitfalls
- A merged leaf can smuggle a behavior change in Q2 past a reviewer focused on Q1's obvious blocker; removed by keeping the two test groups separate and named per seed in the leaf contract.

### Question the fork does not ask
Should the leaf's regression tests include a true two-cycle replay (cycle 1 completes, copy removed, prep reruns, dispatch accepted; repairs recorded, prep reruns, upgrade intact, fake build at target, prep reruns, site dropped) rather than single-run unit cases? Every defect in this chart is invisible in a single run; single-run tests would pass against the current broken code paths for the reported sequences.
