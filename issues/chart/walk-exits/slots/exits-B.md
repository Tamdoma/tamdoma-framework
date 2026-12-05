# Fork notes, slot B: exits (2026-12-03)

Written blind. Read: forks/exits.md (Question, Carries), map-merged.md, map-rebuttal-C.md points 1 and 2, my own map and rebuttal, and current source. Paths are relative to `.claude/`. `WSC` = `skills/write-satellite-content`. Evidence tiers: T1 = current source read today, T2 = a report's account of a consumer run, T3 = inference not yet run.

## Q1 (#1010) · When does a deferred progression stop blocking a phase?

### Pick
**Behavior a leaf must deliver:** `advance-phase.ts --from <phase>` does not list a `deferred_progressions` entry when every unit of the deferred handoff is proven complete at the current revision by a later clear dispatch of the same skill. One rewrite or several may supply the proof. An entry with any unproven unit still blocks. No state file is edited by hand and no new command exists.

**Design:** in the deferred loop of `pendingRefusals` (`workflow/scripts/advance-phase.ts:981-991`), skip an entry that passes the unit-proof rule failed records already use. That rule is the replacement arm of `unitsProvenComplete` (`advance-phase.ts:639-663`): every unit is `complete` and `current` in unit-outcomes, and its `attempt_id` belongs to a later same-skill dispatch that is `dispatchClear`. Extract that arm as one predicate and call it from both places. The stored entry is not deleted. It is history, as `supersededWindows` already treats failed windows (`advance-phase.ts:886-901`).

**Reason:** the judgment runs at read time from durable unit-outcomes, so the order of hook events cannot leave a stale record blocking. It is one predicate used twice, not a second rule.

**Cost:** the entry stays in `.hook-state.json`, so `recheck-completion.ts` and `effort-evidence-reconcile.ts` still report it unresolved if someone runs them. Nothing requires running them once the phase closes.

**Position change:** in my rebuttal I took A's form (widen `takeDeferredProgressionsForRerun`). C's rebuttal point 1 changes that. Two facts decide it: a deferred batch's units can be rewritten across two round-2 batches, and a write-time retire depends on unit-outcomes already being written when the completion hook fires.

**Test expectations turned false:** none found that pins "a deferral covered by a later rewrite still refuses". `hooks/tests/manual-phase-close.test.ts:872-873` and `:1051-1052` seed and prune deferrals by phase and should stay true. The leaf adds the covering-rewrite case and the partial-coverage case.

### Rejected
- **A · widen `takeDeferredProgressionsForRerun` to "the verified rerun covers every unit"** (`hooks/infrastructure/hook-state-tracking.ts:2578-2612`, called at `hooks/posttool/skill-completion.ts:915`). It judges one rerun against one deferral, so coverage split over two reruns never retires. It also adds unit reading to a hook that today compares only skill, phase and path.
- **My map's form · reuse `recordSupersededByRerun`.** C is right that it has no unit-coverage test, so an unrelated sibling batch that opens later would clear the deferral.
- **C's eager retire at `skill-completion.ts:915` in addition to the read-time rule.** Two places then decide the same thing, and the write-time one runs before `batch-lane.ts sync` may have recorded outcomes (T3, order not verified).
- **Re-judging the frozen shell snapshot or a TaskStop marker.** A shell may still write files. The proof rule does not need it.

### Evidence
- T1, 2026-12-03: `advance-phase.ts:981-991` refuses every deferral of the phase unless `signalOriginRetired`. `:639-663` holds the unit-proof rule with the replacement arm. `hook-state-tracking.ts:2600-2605` retires on equal handoff path only.
- T2, #1010 (2026-12-02): after `rewrite --units`, `sync` reported 243 complete and `advance-phase` still refused on the deferral for the six units.
- T3: the deferral key is a dispatch id, so it can be matched to a `PhaseRecord` for the "later dispatch" comparison. The report's key `<session>:toolu_…` supports this. Verify in the leaf.

### Pitfalls
- A deferral cleared while its worker still runs. Removed by leaving the existing "unfinished dispatch records" refusal untouched. It fired first in the report and needed TaskStop.
- The deferred dispatch's own outcome counts as its proof. Removed by requiring `attempt_id` from a later dispatch, which the replacement arm already does.
- A deferral with no handoff or no units. Removed by keeping today's behavior for it: `handoff_path === null` is already skipped at `:982`, and an empty unit list must keep blocking, not pass vacuously.
- The extracted predicate drifts from `unitsProvenComplete`. Removed by having `unitsProvenComplete` call it.

### Question the fork does not ask
Why did a worker that wrote all six pages leave no unit-outcome record and unverified effort? That is the producer of the deferral. This fork only gives the exit. If the cause is "a worker handed back with a shell running", it will recur on every such handback.

## Q2 (#1003) · Where does a withdrawn dilutor with no fitting replacement leave the plan?

### Pick
**Behavior a leaf must deliver:** when a page still links a withdrawn URL and no actionable repair covers it in this run, verify removes that URL from the page's planned dilutors and reports the body link as `outbound_link_unplanned`. The existing links repair removes the link and rewords the sentence. The next verify passes with the page carrying one dilutor fewer. A page with a pending swap that has usable candidates is untouched. `WITHDRAWN_DILUTOR_LINK` no longer exists.

**Design:** `withdrawnRows` already computes exactly the set to act on: (site, page, URL) hits with no emitted repair (`WSC/scripts/verify-network.ts:1137-1186`, coverage collected at `:1067-1100`). Feed those rows to the writer the swap apply pass already uses for `dilutors.json` and manifest rows (`verify-network.ts:1205-1260`): filter the URL out of the page's `dilutors` and drop its manifest link. Keep the page row even when it becomes empty. Delete the halt (`:2822-2829`) and the remedy line (`:2952`). The generic allowlist check (`:750`, built from manifest links) then emits `outbound_link_unplanned` (`WSC/scripts/finding-records.ts:55`) with no new code. `NO_REPLACEMENT_CHOSEN` stays as the idea's record.

**Reason:** one existing scan, one existing writer, one existing finding. It covers the null choice and the case with no idea at all (`predeploy-dilutor-swap.ts:245`, `:344` halt `PREDEPLOY_NO_CANDIDATES` after the withdrawal is already written).

**Cost:** verify gains one more plan write. Pages ship with fewer dilutor links, accepted by signpost 2a.

**Test expectations turned false** in `WSC/test/verify-network.test.ts`:
- `:7116` criterion 1, the halt naming the predeploy remedy.
- `:7175` criterion 1 for a deployed site, if deployed sites are in scope (see the question below).
- `:7253` criterion 3, "rejected NO_REPLACEMENT_CHOSEN gives no exemption; the still-linking page halts".
- `:7281` criterion 4, "the residual links halt once it settles".
- `:7211` criterion 2 stays true.

### Rejected
- **A · allowlist reads `withdrawn_dilutors` as unplanned.** It flags the link while a swap with valid candidates is still pending (C, rebuttal 2). The URL also stays in `dilutors.json`, so the repair brief still tells the writer to link it and `dilutor_link_missing` (`finding-records.ts:51`) fires after removal.
- **My map's form · drop the `dilutors.json` row.** A page with no row falls back to the brief's dilutors (`WSC/scripts/finalize-network.ts:237-238`), which restores the URL.
- **C · record `applied` with `dilutor_url: null` and gate on the idea.** It needs an idea to exist. The no-candidate case has none. The type already allows it (`workspaces/seo/satellite-network/lib/update-cycle.ts:13`), but a second outcome meaning for "applied" adds a state to explain.
- **Withdrawal edits the plan at once in `predeploy-dilutor-swap.ts`.** A fitting swap then loses the row it rewrites.

### Evidence
- T1, 2026-12-03: `verify-network.ts:1216` records the reject and changes no plan file. `:2822-2829` halts with a remedy naming `predeploy-dilutor-swap.ts`. `finalize-network.ts:237-238` falls back to brief dilutors. `verify-network.ts:1078-1081` emits nothing for an empty or tainted candidate list.
- T2, #1003 (2026-12): removing the rows by hand produced `outbound_link_unplanned` repairs, one batch round removed the links, and verify passed. This is the picked path done by hand.
- T3: prepare-briefs builds repair briefs from `dilutors.json`, so the filtered row reaches the writer. Verify in the leaf.

### Pitfalls
- Read-only ledger peers appear in `withdrawnRows` (`:1131-1136`) and cannot be written. Removed by acting only on affected sites and deciding the peer case explicitly (see the question below).
- A page-level minimum dilutor count fires after the drop. Removed by a fixture with a page going from one dilutor to zero.
- The empty row is later treated as "no row". Removed by a test that finalize keeps `dilutors: []` and does not read the brief.
- `finalize-network.ts:287-310` holds the same null-choice branch for update cycles and keeps looping there. Removed by using the same scan-and-filter in finalize, or by proving finalize's verify pass runs it.
- Tests are rewritten to the new single case only. Removed by stating acceptance over the set: null choice, empty candidates, tainted candidates, no idea.

### Question the fork does not ask
What happens on a deployed site and on a read-only peer? Today both halt. A deployed site needs a republish for the link to leave the live page. A peer belongs to another network. I would pick: deployed sites take the same removal through their update cycle, and peers are reported as a warning with no halt, because this network cannot fix them. A needs to confirm the repair lane reaches deployed sites before the leaf is cut.

## Q3 (#1005) · Which path form, and what does `--check` refuse first?

### Pick
**Behavior a leaf must deliver:** both scripts take repo-relative or absolute paths and give the same result from any working directory. `build-providers.ts --check` with a `--network-config` that cannot be read exits 1 with a halt naming the path, and never prints `MISSING`. `MISSING provider-observations.json` with exit 3 appears only when the config was read and the observations file is absent. A missing `--output-dir` is not an error.

**Design:** resolve each path argument once through `resolveRepoPathField` (`skills/_shared/libraries/repo-paths/index.ts:178`) where the flags are parsed (`skills/arch-discover-providers/scripts/build-providers.ts:586-601`, `build-pools.ts:1244-1281`). In `runCheck`, load the config before the observations test (`build-providers.ts:642-649`), so the existing config loader's halt is the first refusal. In the docs, replace "Run from the skill directory" with the repo-root command (`subroutines/finalize/build-providers-file.md:10`, `build-pools-file.md:11`, `SKILL.md` step 2).

**Reason:** the handoff carries repo-relative paths, so the scripts should accept what the handoff holds. Reading the config first uses a check that already exists.

**Cost:** none in function. Fixtures that pass absolute temp paths keep working, since the helper returns an absolute path outside the repo markers unchanged (`repo-paths/index.ts:167-170`).

**Test expectations turned false:** none. `test/build-providers.test.ts:311` ("exits 3 when provider-observations.json is absent") stays true because its config is readable. The leaf adds the unreadable-config case and a run from another working directory.

### Rejected
- **Keep cwd-relative paths and fix only the docs.** The handoff still holds repo-relative paths, so each run depends on where the agent stands.
- **Also refuse a missing `--output-dir`.** A fresh network has none before first research.
- **A new exit code for path errors.** Exit 1 with `HALT` already means "stop and surface", and SKILL.md step 2 already routes it.

### Evidence
- T1, 2026-12-03: `build-providers.ts:646-648` returns 3 on a missing observations file before any config read. `repo-paths/index.ts:178-195` resolves repo-relative input against the repo root.
- T2, #1005 (2026-12-02): `--network-config /nonexistent/x.json` printed `MISSING provider-observations.json`, exit 3, every time.
- T3: `build-pools.ts` mixes cwd and project-root resolution, as the report says. I did not trace it. The single resolve at flag parsing removes the question either way.

### Pitfalls
- `repoRoot()` caches its first value in a shared test process (LESSONS 2026-09-28). Removed by the reset the existing fixtures use, or by absolute paths in tests.
- Other docs in the skill keep the old convention. Removed by a grep of the skill's SKILL.md, subroutines and kit for "skill directory" in the same leaf.
- Other scripts in the skill (`dilutor-fit.ts`, `topic-facts.ts`) keep raw paths and drift again. Removed by checking them in the leaf and resolving the same way where they take the same flags.

### Question the fork does not ask
Should exit 3 keep routing straight to a paid research session with no second look? After this fix exit 3 is truthful, so I would leave the routing alone.
