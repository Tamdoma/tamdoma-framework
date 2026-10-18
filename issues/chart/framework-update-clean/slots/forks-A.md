# framework-update-clean fork notes (slot A)

Written 2026-10-17 at ef896529d, before reading B's notes.

## Stray rule files
1. Pick: load each registered rule from `rules/<id>.ts` and never load a file outside the registry. A registered rule that is missing, fails to load, exports a different id or has no run function still throws. The framework's own tests refuse a shipped `rules/` file that is not registered. Reason: the sensor has the wrong target. Its goal is "every registered rule runs", but it also treats any extra file as lost integrity, so every update leftover becomes a stop on every Skill call (#283). An unloaded stray file reduces no enforcement. Cost: amends the closed 2026-09-13 lock for the unexpected-file case only, and changes two pinned tests.
2. Rejected: keep the refusal. The retired-files fix keeps locally edited files, and `new-rules-pilot` deletes `pending-halt.ts`, so the total block returns for any consumer whose copy is edited or markerless. Also rejected: a stderr warning for stray files, because it adds a moving part that nobody reads in a hook.
3. Evidence (code, 2026-10-17):
   - `.claude/hooks/infrastructure/enforcement/engine.ts:61-80` requires each `.ts` file before checking its id, so stray code runs at load.
   - `engine.ts:24-40` registry. Every shipped file name equals its id (`rules/` listing).
   - `git ls-tree new-rules-pilot` has no `rules/pending-halt.ts`.
   - `.claude/hooks/tests/engine.test.ts:91-97` and `:107-113` pin the rogue-file and duplicate-file throws.
   - Closed lock `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md:5-6`.
4. Pitfalls:
   - A rule file renamed away from its id stops loading. The missing-registered-rule throw removes it.
   - A consumer adds a rule file without registering it and expects it to run. Today that already needs an `engine.ts` edit, and the file is refused. Afterwards it is ignored. The shipped-file test only covers the framework repo. Accepted, because consumer rules are not a supported extension point.
   - The duplicate-id test becomes unreachable by construction and is deleted with that reason.
5. Extra question: none.

## Retired files
1. Pick: one standing rule for every update, markerless or stamped. A path at HEAD, absent from the incoming release, outside the protected set, whose exact path, mode and blob was shipped by some release between genesis and incoming, is removed. A path whose content was never shipped is kept and listed in the preview. No separate one-time repair pass. Reason: a stamped repo's leftovers come from its earlier markerless adoption, and they never re-enter ownership because ownership only covers the installed and incoming trees (`run-factory-update.ts:325-343`). One rule removes both cases. It runs every time, so it also repairs a consumer whenever it updates. Cost: amends the closed "removes nothing retired" lock. Stamped updates walk release history every run, as markerless updates already do.
2. Rejected: keep the lock, because stale files keep accumulating with no outflow (#255, #283). Rejected: trusting main history, because it is foreclosed (legacy-update-adoption first-adoption line 21). Rejected: a one-time repair pass, because it is a second mode with its own trigger and state.
3. Evidence (code, 2026-10-17):
   - Markerless plan skips paths missing upstream (`run-factory-update.ts:368-370`).
   - Stamped removal covers only installed paths (`:404-412`).
   - `readShippedTuples` walks release history for any path set (`:555-611`).
   - Shipped tuples are already the markerless overwrite filter (`:379-382`).
4. Pitfalls:
   - A consumer that still relies on a retired file kept verbatim loses it. The preview lists every removal, and git history keeps the file.
   - A consumer file identical to a once-shipped framework file is removed. Exact path, mode and blob matching keeps this to real framework copies.
   - Tests that use this checkout instead of an isolated fixture. Isolated consumer fixtures remove it.
   - A shallow clone. The existing unshallow step covers it.
5. Extra question: does the preview distinguish retired removals from installed-tree removals? A's view is that both print as `remove:` with no new mode.

## Release workflow
1. Pick: strip `.github/workflows/release-branch.yml` from the release index next to `issues`. It is the only `.github` file shipped (`git ls-tree HEAD .github`). Installed copies then leave through ownership (stamped) or through the retired-files rule (markerless). Reason: the file only runs in the framework repo, and shipping it makes every consumer push need the `workflow` token scope. Cost: amends the closed "Foreclosed: producer strip list beyond issues/" lock for one file.
2. Rejected: keep shipping it. Consumer pushes keep failing (#250).
3. Evidence: `.github/workflows/release-branch.yml:39` (code), #250 source (operator material).
4. Pitfalls:
   - A later workflow added under `.github/` ships again. A test asserting the release tree holds no `.github/workflows/` path removes it.
   - A consumer that deleted the file by hand. Deleted paths are skipped (`:404-407`), so no halt.
5. Extra question: none.

## Lens pull-asset
1. Pick: close #249 as not a framework defect. Reason: the framework never held `pull-asset.ts`. Cost: the consumer keeps its local registration and the update keeps reporting it as a local edit until the consumer contributes the source as a new seed.
2. Rejected: hold for provenance, because the provenance is now settled (below) and a hold is a stock with no outflow. Rejected: write it in the framework, because there is no source, and registering it alone would import a missing file.
3. Evidence:
   - `gh api repos/Tamdoma/tamdoma-framework/commits/76b36b75f` returned HTTP 422 "No commit found" (2026-10-17, primary).
   - Absent from local history and from the local registered consumer repos (clinique-la-roya, lens, Himne, mdcny-ghl-data-pulls, boulevard-automation), checked 2026-10-17.
   - `integrations/lens/index.ts:12,32,40` registers no pull-asset.
4. Pitfalls:
   - Closing hides a consumer need. The close note names the route: file the source as a new seed.
5. Extra question: none.
