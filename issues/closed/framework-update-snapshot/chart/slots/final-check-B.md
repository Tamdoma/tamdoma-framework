# Final check B — disagreements only

Read CHART.md and all seven forks. This check does not reopen the operator's chosen ownership, snapshot mechanism, or remote setup. Paths below are framework-relative. No updater or replay was executed.

## B1 — Static imports establish continued execution, not a complete transition contract

`forks/transition.md:10` overstates what loading modules before the merge proves.

**Specific answer for AACC:** removing the helper files does not, by itself, break the already-running single-skill process. Its imports are loaded at `.claude/skills/admin-factory-update/scripts/run-factory-update.ts:8-13`. The subsequent lockfile operation invokes Bun, not a deleted updater module (`root-artifact-merge.ts:662-666,889-891`). The temporary commit invokes Git (`run-factory-update.ts:450-459`). Delta classification and version checking call loaded functions (`:484-492`), with schema blobs read through Git (`schema-version-check.ts:113-114,149-157`). Reconciliation likewise calls a loaded function, although it still reads current workspace/blueprint files (`reconcile.ts:985-995,1045`). Thus the uninterrupted success path is plausible. It is not an inevitable missing-import failure.

The unresolved case is **a halt after the merge replaced the runner**. Schema halts explicitly instruct a new invocation with old flags (`run-factory-update.ts:503-520`), and reconciliation/commit failures leave the merge paused (`:541-542,791-796`). That invocation now loads the new snapshot runner, whose chosen contract rejects an unfinished merge and does not include the old confirmation/resume flags. Keeping static imports alive in the first process cannot fix the next process. Current indexed schema blobs are already LF, so I am not claiming L1 normalization necessarily triggers this for today's AACC.

**Required correction:** test the actual AACC single-skill transition, including one post-merge failure/recovery case, before declaring Q6 implemented. Define recovery explicitly. Either retain a restart-capable legacy path for the transition release or document and verify the supported abort/retry path through the original runner. An abort/retry cannot solve a gate that predictably recurs unless the required old flags are supplied before replacement. Do not promise general resume compatibility from static imports alone.

## B2 — The retained five-skill forward is incompatible with the proposed new runner

`.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts:7-10` spawns a **new process** at the replacement runner's path with `--resume-paused-merge`. This occurs after the old chain has started its merge. The proposed new runner refuses that merge state. Unlike B1, no loaded old implementation survives inside this newly spawned process.

Also, the retained `admin-schema-sync/SKILL.md:33` and `admin-apply-framework-update/SKILL.md:33` still inspect `.spec` reports. Keeping them verbatim contradicts the new no-spec-read entrypoint contract. Running the old runner once also necessarily retains its old `.spec` behavior during that transition, including reporting (`run-factory-update.ts:149,529-535,800`). The chart must distinguish that legacy transition from the new updater's guarantee.

**Required correction:** preserving filenames is not preserving compatibility. Specify a functional one-release legacy adapter, or retain the legacy runner/dependency closure needed by those forwards while the new command lives separately. The two report-only forwards must become genuine no-ops if they are covered by Q5. This can retain Q6's single-release/no-bootstrap choice, but it conflicts with deleting all legacy implementation in L2 immediately. Test a five-skill consumer as well as AACC. Existing fixtures against the September runner do not prove these forwards work against its replacement.

## B3 — The marker needs one explicit metadata exception, including comparisons

`forks/local-edits.md:13` puts a tracked marker inside the owned set and compares that set with a release that never ships the marker. Consequently, an ordinary second run reports the marker itself as a committed local edit. Checkout of its parent with `--no-overlay` also deletes the marker. L3's unqualified “owned tree == release” assertion (`forks/measurement.md:10`) cannot pass when the generated marker is present. Source: [Git checkout's no-overlay semantics](https://git-scm.com/docs/git-checkout/2.51.0).

**Simplest fix:** keep the marker where chosen, but declare exactly one generated-metadata exception. Read/validate its old value before checkout. Exclude its path from payload/local-edit comparisons and release-equality assertions. Allow checkout to delete it, then rewrite the successfully installed SHA and stage it in the same update commit. A same-release no-op leaves it alone. No producer placeholder or self-referential release SHA is needed. Preserve normal dirty-file protection for user edits to the marker. An interrupted application must fail clearly rather than treating the missing marker as completed installation.

## B4 — Incoming top-level paths alone cannot remove retired top-level machinery

`forks/ownership.md:10` defines the set from the incoming release only, while also selecting deletion of `muse-audit.md`. Once absent from that release, `muse-audit.md` is not selected by `git checkout --no-overlay <new> -- <incoming-top-level-paths>`. It remains in a consumer updated directly by the new snapshot command. The final legacy merge may remove this particular file, but that does not implement deletion of the next retired top-level machinery file. The same Git checkout documentation establishes that deletion applies only within the selected pathspec.

**Required correction:** use the union of installed-release and incoming-release top-level paths for replacement/removal, with the chosen consumer exclusions. Use explicit path-scoped removal where a retired path cannot be restored from the new tree. This derives from the two release trees and needs no per-file ownership registry. Define first-adoption handling separately when no installed marker exists. The harness must test deletion of an entire former top-level file or directory, not only deletion below `.claude`.

## B5 — Deleting schema-version-check.ts breaks the producer check

`.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts:12-18` imports `formatKnownError`, `hydrateSchemaChangeInputs`, `isKnownGateError`, `resolveCommit`, and `runGit` from `./schema-version-check`. `package.json:58` runs this producer gate, and `package.json:77` includes it in core verification.

**Required correction:** remove this module from the updater dependency graph, but retain it for the producer or move the required helpers and update the producer imports in L2. The proposed unconditional file deletion leaves a live broken import. Account for this before deleting its fixtures, rather than relying on the final replay to discover it.

## B6 — The chosen replay does not cover the chosen transition, and publication precedes proof unless explicitly gated

`forks/measurement.md:10` starts at AACC `22c894bc9`. `forks/transition.md:10` identifies materially different current generations: AACC's single-skill runner and other consumers' five-skill chains. A direct new-updater replay from the historical commit tests adoption but does not prove “each consumer runs its current updater one last time.” In particular, it misses B1's replaced-runner recovery and B2's spawned forward.

`.github/workflows/release-branch.yml:3-5,30-39` publishes on main changes. If L2 reaches main before the L3 transition evidence exists, consumers can receive the incompatible transition while the proof is still pending.

**Required correction:** keep the selected historical performance replay, but add both legacy entrypoint generations and the first subsequent snapshot/no-op to acceptance. Run these against the actual candidate release before publishing L2. L3 may deliver the reusable harness afterward only if the transition proof already gates L2. Baseline/legacy reporting writes must be recorded separately from the new updater's strict unchanged-state assertion. For each hyperfine replacement sample, restore the same starting scratch snapshot outside the timed command, otherwise later repetitions measure no-op instead of replacement.
