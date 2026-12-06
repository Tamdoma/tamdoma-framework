# Implementation report: release-only-history

Base: `b295fd21d1944cce2eeb8497f4a7904c4e890a52` (after the opening refresh rebase from `b898c6dba1`; no further main movement).
Committed head: `7918654cbf3427867fea304022a9cb297dd1bbf4`.
Mode: inline (config `implement: inline`) — no workers, no sub-briefs; A implemented everything itself. `## Gap decisions` in plan.md applied as written.

## Refresh record

- Opening refresh: branch rebased from base `b898c6dba1` (head `1ff1cc6078`) onto `b295fd21d1` (head `c5afc87d7f`), no conflicts, one commit replayed.
- Closing refresh: `origin/main` unchanged at `b295fd21d1`; no rebase needed.

## Changed files and reasons

1. `.claude/skills/admin-factory-update/scripts/release-build.ts`
   - `buildReleaseCommit` parents now `[previous release]` or `[]` for a first release; the main SHA survives only in the message (`commit-tree` no longer gets `-p <refSha>`). Locked decision A/C.
   - New `rewriteCommitParents` (raw commit-object rewrite keeping tree, author/committer headers and message bytes verbatim — D3) and `rebuildReleaseChain` (D2: first-parent enumeration of `refs/heads/release` with `--not main`, release-only rewrite, ref moved in place, map file written uncommitted at `.claude/skills/admin-factory-update/scripts/release-rewrite-map.json` — D1). New `rebuild` CLI mode beside the publish mode.
2. `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`
   - `narrowRemote` inside `ensureRemote` (both branches): `git config --replace-all` collapses any wildcard refspec into exactly `+refs/heads/release:refs/remotes/tamdomasource/release`, plus `tagOpt --no-tags`; first fetch, regular fetches and unshallow all ride the narrowed refspec.
   - The rewrite map is read from the incoming release tree's blob (D6), never client disk; translation is identity for absent entries (D5) and applies to the genesis argument and the installed marker for tree reads alone — raw comparisons (`installed === incoming`, the post-abort marker comparison) are untouched (correction (a)).
   - After every successful update commit (D4): other `refs/remotes/tamdomasource/*` refs deleted with `git update-ref --no-deref -d` (the `tamdomasource/HEAD` symref included, correction (b/c)) and `tamdomasource/*` reflogs expired where they exist; no forced prune.
   - `loadReleaseTrees` reads the map copy from the worktree scripts folder and resolves the marker through it; failures stay `ReleaseIdentityMissing`, and the map parse throws rather than exiting to keep the no-exit importer contract.
   - Runner-handover `differs` comparison now covers `.ts` files only: the map file under the scripts dir is data the runner reads from the incoming tree, and its absence beside the running copy must not delegate (recorded in plan.md implementation notes; without this every migration delegated needlessly and the fixture genesis entry broke).
3. Test-side repairs (committed separately with `Test-Change:` trailers):
   - `test/repair commit 14707f3c19`: `fixture-harness.ts` gained `publishOldStyleFixtureRelease` (same tree/message as the real builder, old-style `[prev, main]` parents); `transition-single`, `transition-five`, `project-wrangler` publish through it because they replay the pre-rewrite world; `accept-validation.fixtures.ts` merges gained `--allow-unrelated-histories` because release commits no longer share main ancestry.
   - `test/repair commit 7918654cbf`: `release-drop.test.ts` execution probe now writes `.claude/installed-release` and strips the leaf-only `AKROGON_BASE`, simulating the consumer shape — the schema producer gate's merge-base requirement cannot hold on a parentless release commit, exactly why the gate skips for consumers.

## Commands run and results

- `check-criteria-proof-1796530144543-1433473.log` exit 0 on head `14707f3c19`-plus working tree, rerun content-identical at final head `7918654cbf` inputs (no product change since): criteria 2-5 `release-only-history.fixtures.ts` all four sections PASS (`rebuild-chain`, `migration-clients`, `refusing-client`, `load-release-trees-map`); criterion 1 `release-strip.fixtures.ts` all five sections PASS including `builder-check` (first release parents `[]`; second release parents `[first]`; message names the main SHA); `fixture-harness-proof.test.ts` 11 pass / 0 fail (detached-publish parent shape).
- `check-factory-suite-2-1796530072958-1379415.log` exit 0 on head `14707f3c19` (~10 min wall): the whole `test:factory-update` fixture suite green, including the repaired transition fixtures, `accept-validation`, `refusals` and the shallow/markerless legs.
- `check-deliberate-break-1796529276308-1258386.log` exit 1 as designed (~8 min wall): deliberate break of `rewriteCommitParents` (parents kept) turned `release-only-history.fixtures.ts` red in all four sections — `rebuild-chain` red at chain shape (`new chain length 3 != old chain length 2`), `migration-clients`/`refusing-client` red at main-only blob reachability, `load-release-trees-map` red at its premise guard — while the criterion-1 kept tests (`release-strip.fixtures.ts` sections and `fixture-harness-proof.test.ts`) stayed green. Break reverted before committing; per the gap-decisions rule this single break covers criteria 2-5's new file, and criterion 1's red sensitivity was already shown by the planning red run (`check-criteria-red-1796527522878-1049986.log`).
- `check-cheap-1796530468426-1512697.log` exit 0 (~5 min wall for the cheap lane inside verify): `akrogon verify` on the committed head `7918654cbf` reports `verify leaf 7918654cbf...: green` (setup exit 0, cheap exit 0; the receipt is written as required).
- Type-check: `bun run hooks:typecheck` exit 0.
- Git behavior probes (scratch repos, seconds): `--no-deref` symref deletion, `reflog expire` exit 255 on missing reflog / success on emptied reflog, `config --replace-all` collapse semantics, `hash-object -t commit` roundtrip, `rev-list --first-parent release --not main` enumeration — all verified before use.
- Rejected first verify run: `check-cheap-1796530191331-1437015.log` exit 1 at `test:stop-census`'s release cheap-lane probe (schema gate merge-base failure); root-caused to the fixture's bare-clone premise, fixed in `7918654cbf`, rerun green.

## Proof linkage per done-criterion

1. Release commit has exactly one parent the previous release / none for a first release; message names the main SHA — `release-strip.fixtures.ts` `builder-check` PASS plus `fixture-harness-proof.test.ts` detached-publish test PASS (criteria-proof log).
2. Rebuild produces release-only parents, byte-identical trees in first-parent order, map naming every old SHA — `rebuild-chain` PASS.
3. Fresh, markerless and old clients each end with only `refs/remotes/tamdomasource/release`, nothing reaching the main-only blob, narrowed refspec, `tagOpt --no-tags`, marker at the new tip, one update commit across both runs — `migration-clients` PASS.
4. Old-client premise (wildcard refspec, `tamdomasource/HEAD` symref, release reflog, blob reachable before) then same end state — the old-client leg of `migration-clients` PASS.
5. Local-edits client refuses first (exit 2, marker/HEAD/edit/refs kept), `loadReleaseTrees` probe succeeds on it, `--overwrite` migrates, repeat is a no-op; the map-distinguishing negative control passes — `refusing-client` and `load-release-trees-map` PASS.

## Known limitations and unverified criteria

- None unverified. Operator steps (running the rebuild on origin, committing the map on main, force-push, client cutover) are excluded per the design.
- `git reflog expire` after deletion skips refs that no longer exist or never had a reflog by probing `git reflog show` first; an empty-but-present reflog expires cleanly (verified).
- The production literal genesis `b8026b2b...` will translate through the shipped map at the rewrite step; until the operator commits the map on main and it rides a release, translation is identity everywhere and behavior is unchanged — verified by the synthetic-suite runs, which carry no map.
